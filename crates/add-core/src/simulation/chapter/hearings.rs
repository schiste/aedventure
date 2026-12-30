//! The Studio hears only testimony the Hero can substantiate. No automatic answers.
use super::{Chapter, GameState, career};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Choice {
    pub case: u8,
    pub second: bool,
    pub cycle: u32,
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Receipt {
    pub choice: Choice,
    pub event: u64,
    pub shift: u32,
}
#[derive(Default, Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Register {
    pub receipts: Vec<Receipt>,
    pub available: Vec<Offer>,
    pub ready: bool,
}
impl Register {
    pub fn hidden(&self) -> bool {
        self.receipts.is_empty() && self.available.is_empty()
    }
    fn entry(&self, n: u8) -> Option<&Receipt> {
        self.receipts.iter().find(|r| r.choice.case == n)
    }
    pub fn mandate(&self) -> bool {
        self.entry(4).is_some_and(|r| !r.choice.second)
    }
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Offer {
    pub case: u8,
    pub cost: u32,
}
#[derive(Deserialize)]
struct Rule {
    id: String,
    parent: Option<u8>,
    acts: [String; 2],
    supplies: u32,
}
fn rules() -> &'static [Rule] {
    static ALL: OnceLock<Vec<Rule>> = OnceLock::new();
    ALL.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/hearings.json"
        ))
        .expect("Studio hearing rules")
    })
}
fn evidence(c: &Chapter, n: u8) -> bool {
    let h = &c.hearings;
    if h.entry(n).is_some() {
        return false;
    }
    let Some(rule) = rules().get(usize::from(n)) else {
        return false;
    };
    if let Some(parent) = rule.parent {
        let Some(r) = h.entry(parent) else {
            return false;
        };
        if r.choice.cycle == c.cycle && r.shift >= c.town.shifts {
            return false;
        }
    }
    match rule.id.as_str() {
        "bresme" => true,
        "successor" => h.entry(0).is_some_and(|r| r.choice.cycle < c.cycle),
        "twoVoices" => c.recorder.records.len() >= 2,
        "founders" => c.horizon.dossier.signed(),
        "mandate" => true,
        "water" => c.depths.has_ticket(),
        "cassette" => true,
        "charter" => true,
        "rehearsal" => c.depths.needle_returned() && super::recorder::tour::full(&c.recorder.rooms),
        "guardian" => true,
        "mask" => c.recorder.premiere.is_some(),
        "album" => true,
        "keepers" => {
            c.depths.wildlife_report()
                && (c.inventory.contains("item.keeper_key") || c.inventory.contains("item.fossil"))
        }
        "customs" => !c.fair.receipts.is_empty(),
        "delegates" => c.allies > 0 || c.region.turn >= 3,
        "network" => h.entry(4).is_some(),
        "courier" => h.entry(7).is_some(),
        "reckoning" => h.entry(3).is_some() && h.entry(9).is_some(),
        _ => false,
    }
}
fn price(c: &Chapter, rule: &Rule) -> u32 {
    // A previous delegation that received supplies lends us its cart.
    let lent = rule
        .parent
        .and_then(|id| c.hearings.entry(id))
        .is_some_and(|r| !r.choice.second);
    rule.supplies.saturating_sub(u32::from(lent))
}
fn ready(s: &GameState, c: &Chapter) -> bool {
    c.decision.is_some() && c.town.population() > 0 && !c.recorder.busy() && career::on_site(s, c)
}
pub(super) fn sync(s: &GameState, c: &mut Chapter) {
    if c.decision.is_none() {
        c.hearings.available.clear();
        c.hearings.ready = false;
        return;
    }
    c.hearings.ready = ready(s, c);
    let mut list = std::mem::take(&mut c.hearings.available);
    list.clear();
    for (i, rule) in rules().iter().enumerate() {
        let case = i as u8;
        if evidence(c, case) {
            list.push(Offer {
                case,
                cost: price(c, rule),
            });
        }
    }
    c.hearings.available = list;
}
pub(super) fn answer(s: &mut GameState, c: &mut Chapter, choice: Choice) -> bool {
    let n = choice.case;
    if choice.cycle != c.cycle || !ready(s, c) || !evidence(c, n) {
        return false;
    }
    let rule = &rules()[usize::from(n)];
    let cost = if choice.second { 0 } else { price(c, rule) };
    let Some(stock) = c.town.supplies.checked_sub(cost) else {
        return false;
    };
    let Some(act) = crate::game_data::narrative_act_def(&rule.acts[usize::from(choice.second)])
    else {
        return false;
    };
    let log = &mut s.narrative.log;
    let mut event = crate::narrative::event_for(act, Some("entity.sleepless"), s.clock_seconds);
    event.witnesses = vec!["entity.sleepless.sounding_five".into()];
    if let Some(parent) = rule.parent.and_then(|id| c.hearings.entry(id)) {
        event.causes.push(parent.event);
    }
    let id = log.append(event);
    use super::engine::{Entity, Outcome};
    let cause = rule
        .parent
        .and_then(|key| c.hearings.entry(key))
        .and_then(|receipt| {
            c.world
                .events
                .iter()
                .find(|e| e.outcome == Outcome::Hearing(receipt.event))
        })
        .map(|e| e.id);
    c.world.record(
        Outcome::Hearing(id),
        vec![Entity::Hero, Entity::Council],
        vec![Entity::Hero, Entity::Council],
        cause,
    );
    crate::narrative::sift_append(&mut s.narrative.arcs, log);
    c.town.supplies = stock;
    if choice.second {
        c.town.notes = c.town.notes.saturating_add(1).min(super::town::BIN);
    } else {
        c.town.trust = c.town.trust.saturating_add(2).min(100);
    }
    c.hearings.receipts.push(Receipt {
        choice,
        event: id,
        shift: c.town.shifts,
    });
    true
}

#[cfg(test)]
mod tests {
    use super::super::{Action, Simulation, town};
    use super::*;
    use crate::{GameCommand, export_save, import_save};

    fn base() -> Simulation {
        let mut s = GameState::new();
        s.hero_map = crate::state::HexCoordState::base();
        s.roster.hero_assigned = true;
        s.roster.total_crew = 2;
        let mut c = Chapter {
            decision: Some(Action::Stay),
            cycle: 1,
            ..Default::default()
        };
        town::tick(&mut s, &mut c, 0., false);
        c.town.supplies = 2;
        s.chapter = Some(c);
        Simulation::from_state(s)
    }
    fn choose(sim: &mut Simulation, case: u8, second: bool, cycle: u32) -> bool {
        sim.apply(GameCommand::Chapter {
            action: Action::Hearing(Choice {
                case,
                second,
                cycle,
            }),
        })
        .accepted
    }
    #[test]
    fn only_a_present_hero_can_commit_once_with_evidence_and_stock() {
        let mut sim = base();
        assert!(!choose(&mut sim, 255, false, 1));
        assert!(!choose(&mut sim, 5, true, 1));
        assert!(!choose(&mut sim, 0, true, 2));
        sim.state.roster.hero_assigned = false;
        assert!(!choose(&mut sim, 0, true, 1));
        sim.state.roster.hero_assigned = true;
        sim.state.chapter.as_mut().unwrap().town.supplies = 1;
        assert!(!choose(&mut sim, 0, false, 1));
        assert!(sim.state.narrative.log.events.is_empty());
        sim.state.chapter.as_mut().unwrap().town.supplies = 2;
        assert!(choose(&mut sim, 0, false, 1));
        assert_eq!(sim.state.chapter.as_ref().unwrap().town.supplies, 0);
        let mut loaded =
            Simulation::from_state(import_save(&export_save(&sim.state).unwrap()).unwrap());
        assert!(!choose(&mut loaded, 0, true, 1));
        assert!(!choose(&mut loaded, 1, true, 1));
        assert_eq!(loaded.state.narrative.log.events.len(), 1);
        let old = loaded.state.chapter.take();
        loaded.chapter_start(old, None, None);
        assert_eq!(loaded.state.narrative.log.events.len(), 1);
        assert!(!choose(&mut loaded, 1, true, 2));
        let mut c = loaded.state.chapter.take().unwrap();
        c.decision = Some(Action::Stay);
        loaded.state.roster.total_crew = 2;
        town::tick(&mut loaded.state, &mut c, 0., false);
        assert!(evidence(&c, 1));
        assert_eq!(price(&c, &rules()[1]), 0);
        loaded.state.chapter = Some(c);
        assert!(choose(&mut loaded, 1, false, 2));
        assert_eq!(loaded.state.narrative.log.events[1].causes, vec![0]);
    }

    #[test]
    fn offers_require_prior_testimony_and_wait_for_a_shift() {
        let mut sim = base();
        let c = sim.state.chapter.as_mut().unwrap();
        assert!(!evidence(c, 4));
        c.hearings.receipts.push(Receipt {
            choice: Choice {
                case: 3,
                second: true,
                cycle: 1,
            },
            event: 0,
            shift: c.town.shifts,
        });
        assert!(!evidence(c, 4));
        c.town.shifts += 1;
        assert!(evidence(c, 4));
        assert_eq!(price(c, &rules()[4]), 2);
        assert!(!c.hearings.mandate());
        assert!(choose(&mut sim, 4, false, 1));
        assert!(sim.state.chapter.unwrap().hearings.mandate());
    }

    #[test]
    fn all_authored_acts_resolve_and_links_point_backwards() {
        let mut seen = std::collections::BTreeSet::new();
        for (i, rule) in rules().iter().enumerate() {
            assert!(seen.insert(&rule.id));
            assert!(rule.parent.is_none_or(|p| usize::from(p) < i));
            for act in &rule.acts {
                assert!(crate::game_data::narrative_act_def(act).is_some(), "{act}");
            }
        }
    }
}
