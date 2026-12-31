//! A single household can supervise a protected relay by correspondence.
//! The governor keeps a day job. Nobody inherits an open mandate.
use super::super::{
    engine::{Entity, Outcome},
    town::{BIN, Town, Witness},
};
use super::{Campaign, Event, Holder, Orders, Policy, Region, authorized, branches};
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy)]
struct GovernorRules {
    ambition_min: u8,
    ambition_max: u8,
    affinity_bonus: u8,
    supervised_yield: u8,
    independent_yield: u8,
    skill_per_yield: u8,
    supervised_turns: u8,
    free_turns: u8,
    dance_turns: u8,
    vote_turns: u8,
    loyalty_loss: u8,
    hearing_cost: u32,
    hearing_gain: u8,
    renewal_trust: u8,
    rebel_rank: u8,
}

const RULES: GovernorRules = include!(concat!(env!("OUT_DIR"), "/governor_policy.rs"));

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Appoint {
        site: u8,
        household: u8,
        generation: u32,
    },
    Order {
        site: u8,
        serial: u32,
        action: Action,
    },
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Empower,
    Hear,
    Ballot { away: bool },
    Amend { away: bool },
    Limit,
    Recall,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Stage {
    Supervised,
    Free,
    Dance,
    Petition,
    Vote,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Candidate {
    signer: Witness,
    skill: u8,
    ambition: u8,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Office {
    pub(super) site: u8,
    pub(super) signer: Witness,
    generation: u32,
    serial: u32,
    stage: Stage,
    turns: u8,
    away: bool,
    loyalty: u8,
    ambition: u8,
    skill: u8,
    heard: Option<u32>,
    // Frozen at petition. A regular ballot deliberately drops it.
    #[serde(default)]
    motion: i8,
    // Projection of the next yield. It is always recomputed at collection.
    bonus: u8,
}
use Stage::*;

impl Office {
    fn paused(self, policy: Policy, away: Option<Orders>) -> bool {
        policy == Policy::March
            || away.is_some_and(|orders| {
                orders == Orders::Watch
                    || self.stage == Vote && !(self.away && orders == Orders::Patrol)
            })
    }
    fn yield_bonus(self, rules: &GovernorRules) -> u8 {
        match self.stage {
            Petition => 0, // A pending vote cannot farm risk-free enhanced output.
            Supervised => rules
                .supervised_yield
                .saturating_add(self.skill / rules.skill_per_yield),
            Free | Dance | Vote => rules
                .independent_yield
                .saturating_add(self.skill / rules.skill_per_yield),
        }
    }
    fn enter(&mut self, stage: Stage, sequence: &mut u32, rules: &GovernorRules) {
        *sequence = sequence.saturating_add(1);
        self.serial = *sequence;
        self.stage = stage;
        self.turns = 0;
        self.away = false;
        self.motion = 0;
        self.bonus = self.yield_bonus(rules);
    }
}

pub(super) fn limit(r: &mut Region) {
    limit_with(r, &RULES);
}

fn limit_with(r: &mut Region, rules: &GovernorRules) {
    if let Some(g) = r.governor.as_mut().filter(|g| g.stage != Supervised) {
        g.enter(Supervised, &mut r.sequence, rules);
    }
}

pub(super) fn sync(c: &mut Campaign) {
    let enabled = authorized(c, Policy::Trade);
    let r = &mut c.region;
    r.candidates.clear();
    if enabled && r.sites.iter().any(|s| s.holder == Holder::Relay) {
        for i in 0..c.town.population().min(8) {
            let Some(skill) = c.town.council_skill(i) else {
                continue;
            };
            let generation = c.town.fair_generation(i);
            // Ambition belongs to a person, not their current office. Reassigning
            // the same household cannot redraw a more convenient personality.
            let span = 1 + u32::from(RULES.ambition_max - RULES.ambition_min);
            let ambition =
                RULES.ambition_min + ((generation.wrapping_mul(17) ^ (i as u32 * 23)) % span) as u8;
            r.candidates.push(Candidate {
                signer: c.town.witness(i),
                skill,
                ambition,
            });
        }
    }
    if let Some(g) = r.governor.as_mut() {
        let candidate = r.candidates.iter().find(|x| x.signer == g.signer);
        if let Some(person) = candidate.filter(|_| {
            c.town
                .person(
                    (g.signer.household, g.generation),
                    super::super::town::people::Duty::Office,
                )
                .is_some()
                && r.sites
                    .get(g.site as usize)
                    .is_some_and(|s| s.holder == Holder::Relay && s.obeys(&Entity::Hero))
        }) {
            g.skill = person.skill;
            g.ambition = person.ambition;
            g.bonus = if g.paused(r.policy, None) {
                0
            } else {
                g.yield_bonus(&RULES)
                    .saturating_sub(u8::from(share(&r.sites[g.site as usize], &c.town)))
            };
        } else {
            let site = g.site as usize;
            r.governor = None;
            if site < r.sites.len() {
                r.report(site, Event::Recall);
            }
        }
    }
}

pub(super) fn assignments(r: &Region, world: &mut super::super::engine::World) {
    if let Some(g) = r.governor {
        world.assign(
            Entity::Resident(g.signer.household, g.generation),
            super::super::engine::Role::Governs,
            r.identity(g.site),
        );
    }
}
// Negative motions entrust one unit to the kitchens, positive ones
// to the school. The magnitude preserves the argument heard at the time.
// After the first amendment the relay's own hearings take precedence
// over imported workshop custom. A newly appointed governor must listen
// again, and a hearing after a petition cannot rewrite its terms.
fn propose(g: Office, site: &super::Site, town: &Town) -> i8 {
    if g.heard
        .is_some_and(|heard| site.statute.is_none_or(|(_, adopted, _)| heard > adopted))
    {
        -2
    } else if site.statute.is_some() {
        2
    } else {
        match town.custom().signum() {
            0 if g.signer.diplomatic_affinity(town.witness(g.site as usize)) => -3,
            0 => 3,
            other => other,
        }
    }
}

fn share(site: &super::Site, town: &Town) -> bool {
    site.statute.is_some_and(|(law, _, _)| match law {
        -3..=-1 => town.food < BIN,
        1..=3 => town.notes < BIN,
        _ => false,
    })
}

pub(super) fn collect(r: &mut Region, town: &mut Town, away: Option<Orders>) -> (usize, u8) {
    let Some(g) = r.governor.filter(|g| !g.paused(r.policy, away)) else {
        return (0, 0);
    };
    let i = g.site as usize;
    let site = &mut r.sites[i];
    let mut bonus = g.yield_bonus(&RULES);
    // No office, no shipment. A full destination restores the ordinary
    // bonus. Neither the base yield nor the player's reserves are at risk.
    if bonus > 0
        && site.connected
        && site.holder == Holder::Relay
        && site.obeys(&Entity::Hero)
        && share(site, town)
        && let Some((law, _, count)) = &mut site.statute
    {
        let stock = if *law < 0 {
            &mut town.food
        } else {
            &mut town.notes
        };
        *stock += 1;
        *count = count.saturating_add(1);
        bonus -= 1;
    }
    (i, bonus)
}

fn report(c: &mut Campaign, officer: Office, event: Event, price: u32) {
    let i = officer.site;
    c.region.report(i as usize, event);
    let actors = vec![
        Entity::Resident(officer.signer.household, officer.generation),
        c.region.identity(i),
    ];
    // The appointment starts a new term, even if the same person returns.
    let cause = if event == Event::Appointed {
        None
    } else {
        c.world.latest(|e| {
            matches!(e.outcome, Outcome::Region(action, _) if action.governance())
                && e.participants == actors
        })
    };
    c.world
        .record(Outcome::Region(event, price), actors.clone(), actors, cause);
}

pub(super) fn issue(c: &mut Campaign, order: Command) -> bool {
    issue_with(c, order, &RULES)
}

fn issue_with(c: &mut Campaign, order: Command, rules: &GovernorRules) -> bool {
    let r = &mut c.region;
    let (officer, event, price) = match order {
        Command::Appoint {
            site,
            household,
            generation,
        } => {
            if r.governor.is_some()
                || r.policy == Policy::March
                || r.network.escorting(household, generation)
                || !r.sites.get(site as usize).is_some_and(|s| {
                    s.connected && s.holder == Holder::Relay && s.obeys(&Entity::Hero)
                })
            {
                return false;
            }
            let Some(candidate) = r.candidates.get(household as usize) else {
                return false;
            };
            if c.town
                .person(
                    (household, generation),
                    super::super::town::people::Duty::Office,
                )
                .is_none()
            {
                return false;
            }
            let signer = candidate.signer;
            let affinity = signer.diplomatic_affinity(c.town.witness(site as usize));
            let loyalty = c
                .town
                .trust
                .saturating_add(if affinity { rules.affinity_bonus } else { 0 })
                .min(100);
            let mut g = Office {
                site,
                signer,
                generation,
                serial: 0,
                stage: Supervised,
                turns: 0,
                away: false,
                loyalty,
                ambition: candidate.ambition,
                skill: candidate.skill,
                heard: None,
                bonus: 0,
                motion: 0,
            };
            g.enter(Supervised, &mut r.sequence, rules);
            r.governor = Some(g);
            (g, Event::Appointed, 0)
        }
        Command::Order {
            site,
            serial,
            action,
        } => {
            let Some(g) = r
                .governor
                .as_mut()
                .filter(|g| g.site == site && g.serial == serial)
            else {
                return false;
            };
            let live = r.sites[site as usize].connected && r.policy != Policy::March;
            match action {
                Action::Recall => (r.governor.take().unwrap(), Event::Recall, 0),
                Action::Limit if g.stage != Supervised => {
                    limit_with(r, rules);
                    (r.governor.unwrap(), Event::Limited, 0)
                }
                Action::Hear if live && g.heard != Some(r.turn) && g.loyalty < 100 => {
                    let Some(ticket) =
                        super::Charge::reserve(&mut c.town.supplies, rules.hearing_cost, 0)
                    else {
                        return false;
                    };
                    ticket.settle();
                    g.heard = Some(r.turn);
                    r.sequence = r.sequence.saturating_add(1);
                    g.serial = r.sequence;
                    g.loyalty = g.loyalty.saturating_add(rules.hearing_gain).min(100);
                    (*g, Event::Hearing, rules.hearing_cost)
                }
                Action::Empower
                    if live && g.stage == Supervised && g.turns >= rules.supervised_turns =>
                {
                    g.enter(Free, &mut r.sequence, rules);
                    (*g, Event::Empowered, 0)
                }
                Action::Ballot { away } | Action::Amend { away }
                    if live && g.stage == Petition && (!away || c.orders == Orders::Patrol) =>
                {
                    let motion = g.motion;
                    let amend = matches!(action, Action::Amend { .. });
                    if amend
                        && (motion == 0
                            || !(-3..=3).contains(&motion)
                            || r.sites[site as usize]
                                .statute
                                .is_some_and(|(law, _, _)| law.signum() == motion.signum()))
                    {
                        return false;
                    }
                    g.enter(Vote, &mut r.sequence, rules);
                    if amend {
                        g.motion = motion;
                    }
                    g.away = away;
                    (
                        *g,
                        match (amend, away) {
                            (true, true) => Event::AwayAssembly,
                            (true, false) => Event::Assembly,
                            (false, true) => Event::AwayBallot,
                            (false, false) => Event::Ballot,
                        },
                        0,
                    )
                }
                _ => return false,
            }
        }
    };
    report(c, officer, event, price);
    true
}

pub(super) fn advance(c: &mut Campaign, offline: bool) {
    advance_with(c, offline, &RULES);
}

fn advance_with(c: &mut Campaign, offline: bool, rules: &GovernorRules) {
    let r = &mut c.region;
    let Some(g) = r.governor.as_mut() else { return };
    let i = g.site as usize;
    if !r.sites[i].connected || g.paused(r.policy, offline.then_some(c.orders)) {
        return;
    }
    g.turns = g.turns.saturating_add(1);
    let event = match g.stage {
        Free | Dance => {
            g.loyalty = g.loyalty.saturating_sub(rules.loyalty_loss);
            let duration = if g.stage == Free {
                rules.free_turns
            } else {
                rules.dance_turns
            };
            if g.turns < duration {
                return;
            }
            if g.stage == Free {
                g.enter(Dance, &mut r.sequence, rules);
                Event::Dance
            } else {
                g.enter(Petition, &mut r.sequence, rules);
                g.motion = propose(*g, &r.sites[i], &c.town);
                Event::Petition
            }
        }
        Vote if g.turns >= rules.vote_turns => {
            if g.loyalty < g.ambition {
                let officer = *g;
                r.governor = None;
                branches::charter(r, &c.town, i, officer.signer, false);
                r.sites[i].transfer(Holder::Rebel);
                r.sites[i].rank = r.sites[i].rank.max(rules.rebel_rank);
                c.rebellions = c.rebellions.saturating_add(1);
                r.project();
                report(c, officer, Event::Secession, 0);
                return;
            }
            let motion = g.motion;
            g.enter(Supervised, &mut r.sequence, rules);
            c.town.trust = c.town.trust.saturating_add(rules.renewal_trust).min(100);
            if motion != 0 && (-3..=3).contains(&motion) {
                r.sites[i].statute = Some((motion, r.turn, 0));
                let officer = *g;
                report(c, officer, Event::Renewed, 0);
                report(
                    c,
                    officer,
                    if motion < 0 {
                        Event::Kitchen
                    } else {
                        Event::School
                    },
                    0,
                );
                return;
            }
            Event::Renewed
        }
        _ => return,
    };
    let officer = *g;
    report(c, officer, event, 0);
}

#[cfg(test)]
mod tests;
