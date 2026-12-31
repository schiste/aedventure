//! Private shared campaigns. One transaction owns a traveller's saved
//! Campaign and the camp's membership, gifts and limited contest stake.
//! The caller supplies identity and wall time, never an edited player save.
use super::{Action, GameState, Simulation, crossing};
use crate::{GameCommand, export_save, import_save};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Duty {
    Pathfinder,
    Supplier,
    Envoy,
    Guard,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Order {
    Join,
    Leave,
    Serve(Duty),
    Dispatch(u32),
    Collect,
    Study(u32),
    Challenge(u32),
    Accept(u32, u32),
    Withdraw,
    Block(u32),
    Report(u32),
}

#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct Member {
    receipt: f64,
    joined: bool,
    duty: Option<Duty>,
    sent_at: u64,
    last_season: Option<u64>,
    paid_season: Option<u64>,
    // Opponent, expiry. Only the challenger's pledged memory is held.
    challenge: Option<(u32, u64)>,
    serial: u32,
    blocked: BTreeSet<u32>,
    rewards: u32,
    victories: u32,
    deliveries: u32,
    lessons: BTreeMap<u32, u32>,
}
#[derive(Default, Serialize, Deserialize)]
pub struct Guild {
    members: BTreeMap<u32, Member>,
    cargo: Vec<(u32, u32, u64, u32)>,
    reports: BTreeSet<(u32, u32)>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Bulletin {
    player: u32,
    joined: bool,
    season: u64,
    posts: Vec<(u32, Option<Duty>, Option<u32>)>,
    pending: u32,
    reward: u32,
    claimable: bool,
    challenge: Option<(u32, u64)>,
    victories: u32,
    deliveries: u32,
    blocked: Vec<u32>,
    dispatch_ready: bool,
    eligible: [bool; 4],
    lessons: Vec<(u32, u32)>,
    outgoing: u32,
    available: bool,
}
fn can_work(s: &GameState) -> bool {
    s.campaign.as_ref().is_some_and(|c| {
        !c.tuning.busy()
            && !c.crossing.as_ref().is_some_and(|x| x.active)
            && s.roster.total_crew > 0
    })
}
fn skills(s: &GameState) -> [bool; 4] {
    let c = s.campaign.as_ref().unwrap();
    [
        !c.field.finds.is_empty() || !c.diary.is_empty(),
        s.roster.total_crew > 0,
        c.decision.is_some(),
        c.journeys > 0,
    ]
}
const SEASON: u64 = 86400;
impl Guild {
    fn settle(&mut self, now: u64) {
        self.cargo.retain(|&(from, to, due, methods)| {
            if due > now {
                return true;
            }
            let dst = self.members.get_mut(&to).unwrap();
            if !dst.blocked.contains(&from) {
                let mut remaining = methods & super::town::traditions::BOOK.all;
                while remaining != 0 {
                    let bit = remaining & remaining.wrapping_neg();
                    dst.lessons.entry(bit).or_insert(from);
                    remaining ^= bit;
                }
            }
            dst.rewards = dst.rewards.saturating_add(1);
            dst.deliveries = dst.deliveries.saturating_add(1);
            false
        });
        for m in self.members.values_mut() {
            if m.challenge.is_some_and(|(_, until)| until <= now) {
                m.rewards = m.rewards.saturating_add(1);
                m.challenge = None;
            }
        }
    }
    fn linked(&self, me: u32, id: u32) -> bool {
        me != id
            && self
                .members
                .get(&me)
                .is_some_and(|a| a.joined && !a.blocked.contains(&id))
            && self
                .members
                .get(&id)
                .is_some_and(|b| b.joined && !b.blocked.contains(&me))
    }
    fn summary(&self, id: u32, now: u64, s: &GameState) -> Bulletin {
        let own = &self.members[&id];
        let town = &s.campaign.as_ref().unwrap().town;
        let season = now / SEASON;
        let mut mask = 0u8;
        let mut posts = Vec::new();
        for (&other, m) in &self.members {
            if other != id && !self.linked(id, other) {
                continue;
            }
            let duty = m.duty.filter(|_| m.joined && m.last_season == Some(season));
            if let Some(role) = duty {
                mask |= 1 << (role as u8)
            }
            posts.push((
                other,
                duty,
                m.challenge.filter(|(to, _)| *to == id).map(|_| m.serial),
            ));
        }
        let claimable =
            own.joined && own.last_season == Some(season) && own.paid_season != Some(season);
        Bulletin {
            player: id,
            lessons: own
                .lessons
                .iter()
                .map(|(bit, author)| (*bit, *author))
                .collect(),
            outgoing: (0..town.population()).fold(0, |acc, i| acc | town.methods_at(i)),
            joined: own.joined,
            season,
            posts,
            pending: self.cargo.iter().filter(|(_, to, _, _)| *to == id).count() as u32,
            reward: own.rewards + if claimable { mask.count_ones() } else { 0 },
            claimable,
            challenge: own.challenge,
            victories: own.victories,
            deliveries: own.deliveries,
            blocked: own.blocked.iter().copied().collect(),
            dispatch_ready: now >= own.sent_at.saturating_add(60),
            eligible: skills(s),
            available: can_work(s),
        }
    }
    fn apply(&mut self, id: u32, now: u64, s: &mut GameState, order: Order) -> bool {
        use Order::*;
        let b = self.summary(id, now, s);
        let c = s.campaign.as_mut().unwrap();
        let other = match order {
            Dispatch(o) | Challenge(o) | Accept(o, _) => Some(o),
            _ => None,
        };
        if other.is_some_and(|o| !self.linked(id, o)) {
            return false;
        }
        let m = self.members.get_mut(&id).unwrap();
        match order {
            Join if !m.joined => m.joined = true,
            Leave if m.joined && m.challenge.is_none() => m.joined = false,
            Block(o) if id != o && b.posts.iter().any(|e| e.0 == o) => {
                m.blocked.insert(o);
            }
            Report(o) if id != o && b.posts.iter().any(|e| e.0 == o) => {
                self.reports.insert((id, o));
            }
            Serve(duty)
                if m.joined
                    && b.available
                    && b.eligible[duty as usize]
                    && m.last_season != Some(b.season)
                    && c.town.supplies > 0 =>
            {
                c.town.supplies -= 1;
                m.last_season = Some(b.season);
                m.duty = Some(duty);
            }
            Dispatch(o) if b.available && c.memory > 0 && b.dispatch_ready => {
                c.memory -= 1;
                m.sent_at = now;
                self.cargo.push((id, o, now + 60, b.outgoing));
            }
            Study(bit) if b.available => {
                return m
                    .lessons
                    .get(&bit)
                    .is_some_and(|&author| c.town.guild_lesson(bit, author));
            }
            Collect if b.available && b.reward > 0 && c.memory.checked_add(b.reward).is_some() => {
                c.memory += b.reward;
                m.rewards = 0;
                if b.claimable {
                    m.paid_season = Some(b.season)
                }
            }
            Challenge(o)
                if b.available && c.memory > 0 && m.challenge.is_none() && m.serial < u32::MAX =>
            {
                c.memory -= 1;
                m.serial += 1;
                m.challenge = Some((o, now + 3600));
            }
            Withdraw if m.challenge.is_some() => {
                m.challenge = None;
                m.rewards += 1;
            }
            Accept(o, serial)
                if b.available
                    && c.memory > 0
                    && m.challenge.is_none()
                    && b.posts.iter().any(|e| e.0 == o && e.2 == Some(serial)) =>
            {
                // A friendly relay race. A tie refunds both, no combat, territory
                // or people can ever be pledged. Each player signs their own stake.
                let a = m.deliveries;
                c.memory -= 1;
                let other = self.members.get_mut(&o).unwrap();
                other.challenge = None;
                let b = other.deliveries;
                if b >= a {
                    other.rewards += if b == a { 1 } else { 2 };
                    other.victories += u32::from(b > a)
                }
                let me = self.members.get_mut(&id).unwrap();
                if a >= b {
                    me.rewards += if b == a { 1 } else { 2 };
                    me.victories += u32::from(a > b)
                }
            }
            _ => return false,
        }
        true
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Request {
    player: u32,
    now: u64,
    previous: u64,
    save: Option<String>,
    guild: Guild,
    command: Operation,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Operation {
    Resume,
    Tick,
    Play(Action),
    Manage(Action),
    Guild(Order),
    Hold,
    Dismiss,
}
#[derive(Serialize)]
pub struct ResultState {
    pub guild: Guild,
    pub bulletin: Bulletin,
    pub save: String,
    pub accepted: bool,
    pub absence: f64,
}

pub fn resolve(r: Request) -> Result<ResultState, String> {
    let mut guild = r.guild;
    let mut sim = if let Some(payload) = r.save {
        Simulation::from_state(import_save(&payload).map_err(|e| e.to_string())?)
    } else {
        let mut sim = Simulation::new();
        sim.apply(GameCommand::Campaign {
            action: Action::Crossing(crossing::Command::Prologue),
        });
        sim
    };
    let now = r.now / 1000;
    guild.members.entry(r.player).or_default();
    guild.settle(now);
    let elapsed = r.now.saturating_sub(r.previous) as f64 / 1000.;
    let member = guild.members.get_mut(&r.player).unwrap();
    if matches!(r.command, Operation::Dismiss) {
        if member.receipt > 0.
            && let Some(c) = sim.state.campaign.as_mut()
        {
            c.absence.open = false;
        }
        member.receipt = 0.;
    }
    let mut absence = member.receipt;
    if absence == 0.
        && !sim.crossing_active()
        && elapsed > 0.
        && !matches!(
            r.command,
            Operation::Hold | Operation::Dismiss | Operation::Guild(_) | Operation::Manage(_)
        )
    {
        if elapsed > 5. || matches!(r.command, Operation::Resume) {
            let march = sim
                .state()
                .campaign
                .as_ref()
                .is_some_and(|c| c.region.marching());
            sim.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: elapsed,
            });
            if march || elapsed > 15. {
                absence = elapsed;
                member.receipt = elapsed;
            }
        } else {
            sim.apply(GameCommand::Tick { seconds: elapsed });
        }
    }
    // The pending receipt fences every action except the explicit stand-down.
    let stand_down = matches!(
        r.command,
        Operation::Play(Action::Region(super::region::Command::Policy(
            super::region::Policy::Hold
        )))
    );
    if absence > 0. && !stand_down {
        let s = sim.into_state();
        let bulletin = guild.summary(r.player, now, &s);
        return Ok(ResultState {
            guild,
            bulletin,
            save: export_save(&s).map_err(|e| e.to_string())?,
            accepted: matches!(r.command, Operation::Resume | Operation::Tick),
            absence,
        });
    }
    if stand_down {
        absence = 0.;
    }
    let mut accepted = true;
    if let Operation::Manage(action) = r.command {
        use super::horizon::Command::{Frontier, Inquiry, Train};
        accepted = matches!(
            action,
            Action::Recorder(_)
                | Action::Career(_)
                | Action::Scar(_)
                | Action::Kit(_)
                | Action::Horizon(Train(_) | Inquiry(_) | Frontier(_))
        ) && sim.apply(GameCommand::Campaign { action }).accepted;
    }
    if let Operation::Play(action) = r.command {
        // Never replace an existing campaign through an opening command.
        accepted = !matches!(
            action,
            Action::Crossing(crossing::Command::Start | crossing::Command::Prologue)
        ) && sim.apply(GameCommand::Campaign { action }).accepted;
    }
    let mut s = sim.into_state();
    if let Operation::Guild(order) = r.command {
        accepted = guild.apply(r.player, now, &mut s, order)
    }
    let bulletin = guild.summary(r.player, now, &s);
    Ok(ResultState {
        guild,
        bulletin,
        save: export_save(&s).map_err(|e| e.to_string())?,
        accepted,
        absence,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    fn pair() -> (Guild, GameState) {
        let mut sim = Simulation::new();
        sim.apply(GameCommand::Campaign {
            action: Action::Begin,
        });
        let mut state = sim.into_state();
        state.roster.total_crew = 2;
        let c = state.campaign.as_mut().unwrap();
        c.crossing = None;
        c.memory = 6;
        c.town.supplies = 20;
        let mut g = Guild::default();
        for id in 1..=4 {
            g.members.entry(id).or_default().joined = true
        }
        (g, state)
    }
    #[test]
    fn bounded_escrow_and_recovery() {
        let (mut g, mut s) = pair();
        assert!(!g.apply(1, 100, &mut s, Order::Accept(2, 1)));
        assert!(g.apply(1, 100, &mut s, Order::Challenge(2)));
        assert!(!g.apply(1, 101, &mut s, Order::Challenge(2)));
        g.settle(3700);
        g.settle(4000);
        assert_eq!(g.members[&1].rewards, 1);
        assert!(!g.apply(2, 4000, &mut s, Order::Accept(1, 1)));
        assert!(g.apply(1, 4001, &mut s, Order::Collect));
        assert_eq!(s.campaign.as_ref().unwrap().memory, 6);
        assert!(g.apply(1, 4002, &mut s, Order::Dispatch(2)));
        assert!(!g.apply(1, 4003, &mut s, Order::Dispatch(2)));
        let mut g: Guild = serde_json::from_slice(&serde_json::to_vec(&g).unwrap()).unwrap();
        g.settle(4062);
        g.settle(4063);
        assert_eq!(g.members[&2].rewards, 1);
        assert!(g.apply(2, 4064, &mut s, Order::Block(1)));
        assert!(!g.apply(1, 4065, &mut s, Order::Dispatch(2)));
    }
    #[test]
    fn a_replaced_challenge_needs_a_fresh_signature() {
        let (mut g, mut s) = pair();
        assert!(g.apply(1, 100, &mut s, Order::Challenge(2)));
        assert!(g.apply(1, 100, &mut s, Order::Withdraw));
        assert!(g.apply(1, 100, &mut s, Order::Challenge(2)));
        assert!(!g.apply(2, 100, &mut s, Order::Accept(1, 1)));
        assert!(g.apply(2, 100, &mut s, Order::Accept(1, 2)));
        assert!(!g.apply(2, 100, &mut s, Order::Accept(1, 2)));
        assert_eq!(g.members[&1].rewards, 2);
        assert_eq!(g.members[&2].rewards, 1);
    }
    #[test]
    fn a_guild_lesson_keeps_its_sender_through_dispatch_and_study() {
        let (mut g, mut sender) = pair();
        let mut c = sender.campaign.take().unwrap();
        c.decision = Some(Action::Stay);
        super::super::town::tick(&mut sender, &mut c, 0., false);
        sender.campaign = Some(c);
        let mut receiver = sender.clone();
        assert!(
            sender
                .campaign
                .as_mut()
                .unwrap()
                .town
                .story_lesson(0, 256, 42)
        );
        assert!(g.apply(1, 100, &mut sender, Order::Dispatch(2)));
        let mut g: Guild = serde_json::from_slice(&serde_json::to_vec(&g).unwrap()).unwrap();
        g.settle(159);
        assert!(!g.apply(2, 159, &mut receiver, Order::Study(256)));
        g.settle(160);
        assert!(g.apply(2, 160, &mut receiver, Order::Study(256)));
        let restored = import_save(&export_save(&receiver).unwrap()).unwrap();
        let t = &restored.campaign.as_ref().unwrap().town;
        assert_eq!(t.methods_at(0), 256);
        let book = serde_json::to_value(t).unwrap();
        assert_eq!(book["residents"][0]["practice"]["sources"][8]["guild"], 1);
    }

    #[test]
    fn incoming_practice_retains_first_sender() {
        let (mut g, mut s) = pair();
        g.cargo.push((1, 2, 200, 3 | 16 | 128));
        g.cargo.push((3, 2, 300, 1));
        g.settle(199);
        assert!(g.members[&2].lessons.is_empty());
        g.settle(300);
        assert_eq!(g.members[&2].lessons[&1], 1);
        assert_eq!(g.members[&2].lessons[&2], 1);
        assert_eq!(g.members[&2].lessons[&16], 1);
        assert_eq!(g.members[&2].lessons[&128], 1);
        assert!(!g.apply(2, 301, &mut s, Order::Study(8)));
        assert_eq!(g.members[&2].deliveries, 2);
    }
    #[test]
    fn diversity_and_single_claim() {
        let (mut g, mut s) = pair();
        assert!(g.apply(1, 100, &mut s, Order::Serve(Duty::Supplier)));
        assert!(!g.apply(1, 101, &mut s, Order::Serve(Duty::Supplier)));
        assert!(g.apply(2, 101, &mut s, Order::Serve(Duty::Supplier)));
        assert!(!g.apply(3, 101, &mut s, Order::Serve(Duty::Guard)));
        s.campaign.as_mut().unwrap().journeys = 1;
        assert!(g.apply(3, 101, &mut s, Order::Serve(Duty::Guard)));
        assert_eq!(g.summary(1, 102, &s).reward, 2);
        assert!(g.apply(1, 102, &mut s, Order::Collect));
        assert!(!g.apply(1, 102, &mut s, Order::Collect));
        assert_eq!(g.summary(1, 86400, &s).reward, 0);
    }
}
