//! Operation Aiguille. Sewing needles can teach steady hands. A real spare
//! has to leave Salle Piaf before the Guardian will sign for it.
use super::super::{career, opening};
use super::{Campaign, GameState, Route};
use serde::{Deserialize, Serialize};

const EVIDENCE: [&str; 3] = ["item.manifest", "item.needle_book", "item.needle_gauge"];

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Choice {
    Claim,
    Check,
    Teach,
    Promise,
    Cancel,
}

#[derive(Debug, Copy, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Case {
    #[default]
    Unread,
    Mistake,
    Checked,
    Promised,
    Lesson,
    Delivered,
}

impl Case {
    pub(super) fn hidden(&self) -> bool {
        *self == Self::Unread
    }

    pub(super) fn protection(self, route: Route) -> u32 {
        u32::from(route == Route::Piaf && self == Self::Lesson)
    }

    pub(super) fn memory(self, route: Route) -> u32 {
        u32::from(route == Route::Piaf && self == Self::Delivered)
    }

    // Only the existing, paid Piaf return calls this. Keep the two rewards
    // mutually exclusive without taking any previously equipped relic away.
    pub(super) fn sign(&mut self) {
        if *self == Self::Promised {
            *self = Self::Delivered;
        }
    }
}

fn has_evidence(c: &Campaign) -> bool {
    Route::Piaf.open(&c.depths) && EVIDENCE.iter().all(|id| c.inventory.contains(*id))
}

pub(super) fn restore(s: &mut GameState) {
    if let Some(c) = &mut s.campaign
        && !c.depths.aiguille.hidden()
        && !has_evidence(c)
    {
        c.depths.aiguille = Case::Unread;
    }
}

pub(super) fn answer(s: &GameState, c: &mut Campaign, choice: Choice) -> bool {
    use Case::*;
    use Choice::*;
    if !has_evidence(c)
        || !career::on_site(s, c)
        || !opening::idle(s)
        || !s.objectives.recruitment_enabled
        || c.equipment.active()
        || c.horizon.busy()
    {
        return false;
    }
    c.depths.aiguille = match (c.depths.aiguille, choice) {
        (Unread, Claim) => Mistake,
        (Unread | Mistake, Check) | (Promised, Cancel) => Checked,
        (Checked, Teach) => Lesson,
        (Checked, Promise) => Promised,
        _ => return false,
    };
    true
}

#[cfg(test)]
mod tests {
    use super::super::{Command::*, Find, Route::*, Run, Scene, apply, retune, tick};
    use super::*;
    use crate::state::HexCoordState;
    use Choice::*;

    fn ready() -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.objectives.recruitment_enabled = true;
        s.roster.total_crew = 2;
        s.roster.hero_assigned = true;
        s.hero_map = HexCoordState::base();
        let mut c = Campaign {
            scene: Scene::Home,
            ..Campaign::default()
        };
        c.depths.clears = 3;
        c.inventory.extend(EVIDENCE.map(String::from));
        (s, c)
    }

    fn seek(s: &mut GameState, c: &mut Campaign) {
        assert!(apply(s, c, Enter(Piaf)));
        assert!(apply(s, c, Seek));
        tick(s, c, 120., false);
        assert_eq!(c.depths.run.as_ref().unwrap().find, Find::Decide);
        assert!(!apply(s, c, Aiguille(Cancel)));
    }

    fn bank(s: &mut GameState, c: &mut Campaign) {
        assert!(apply(s, c, Auto));
        tick(s, c, 120., false);
        assert!(apply(s, c, Bank));
        assert!(!apply(s, c, Bank));
    }

    #[test]
    fn verify_only_at_home_with_all_three_objects_before_either_commitment() {
        let (mut s, mut c) = ready();
        for key in EVIDENCE {
            c.inventory.remove(key);
            assert!(!apply(&mut s, &mut c, Aiguille(Check)));
            c.inventory.insert(key.into());
        }
        c.depths.clears = 2;
        assert!(!apply(&mut s, &mut c, Aiguille(Check)));
        c.depths.clears = 3;
        s.hero_map = HexCoordState::survivor_cave();
        assert!(!apply(&mut s, &mut c, Aiguille(Check)));
        s.hero_map = HexCoordState::base();
        for choice in [Teach, Promise, Cancel] {
            assert!(!apply(&mut s, &mut c, Aiguille(choice)));
        }
        let stock = c.town.supplies;
        let bag = c.inventory.clone();
        assert!(apply(&mut s, &mut c, Aiguille(Claim)));
        assert_eq!(c.depths.aiguille, Case::Mistake);
        assert!(!apply(&mut s, &mut c, Aiguille(Claim)));
        assert!(apply(&mut s, &mut c, Aiguille(Check)));
        assert_eq!(c.depths.aiguille, Case::Checked);
        assert_eq!(c.town.supplies, stock);
        assert_eq!(c.inventory, bag);
        assert_eq!(c.depths.relics.needle, 0);
    }

    #[test]
    fn cancellation_and_lesson_protect_only_piaf_without_removing_its_normal_bounty() {
        let (mut s, mut c) = ready();
        let bag = c.inventory.clone();
        let stock = c.town.supplies;
        for choice in [Check, Promise, Cancel, Teach] {
            assert!(apply(&mut s, &mut c, Aiguille(choice)));
        }
        assert_eq!(c.depths.aiguille, Case::Lesson);
        assert!(!apply(&mut s, &mut c, Aiguille(Promise)));
        c.depths = retune(&c.depths);
        for route in [Drift, Cellar, Piaf, Beauval, Quay] {
            let r = Run::new(route, 336, &s, &c.depths);
            assert_eq!(r.guard_bonus, u32::from(route == Piaf));
            assert_eq!(r.gate_bonus, 0);
        }
        seek(&mut s, &mut c);
        assert!(apply(&mut s, &mut c, Use));
        bank(&mut s, &mut c);
        assert_eq!(c.town.supplies, stock + 7);
        assert_eq!(c.depths.aiguille, Case::Lesson);
        assert_eq!(c.inventory, bag);
    }

    #[test]
    fn promise_needs_a_real_voluntary_stylus_return_and_never_grants_both_outcomes() {
        let (mut s, mut c) = ready();
        c.town.supplies = 997;
        let bag = c.inventory.clone();
        for choice in [Check, Promise] {
            assert!(apply(&mut s, &mut c, Aiguille(choice)));
        }
        seek(&mut s, &mut c);
        assert!(apply(&mut s, &mut c, Use));
        assert!(apply(&mut s, &mut c, Withdraw));
        assert_eq!(c.depths.aiguille, Case::Promised);
        assert_eq!(c.town.supplies, 997);
        seek(&mut s, &mut c);
        assert!(apply(&mut s, &mut c, Pack));
        bank(&mut s, &mut c);
        assert_eq!(c.depths.relics.needle, 1);
        assert_eq!(c.depths.aiguille, Case::Promised);
        assert_eq!(c.town.supplies, 997);
        seek(&mut s, &mut c);
        assert!(apply(&mut s, &mut c, Use));
        c.depths = serde_json::from_str(&serde_json::to_string(&c.depths).unwrap()).unwrap();
        assert_eq!(c.depths.aiguille, Case::Promised);
        assert_eq!(c.depths.run.as_ref().unwrap().gate_bonus, 0);
        bank(&mut s, &mut c);
        assert_eq!(c.depths.last_supplies, 2);
        assert_eq!(c.town.supplies, 999);
        assert_eq!(c.depths.aiguille, Case::Delivered);
        assert_eq!(c.depths.relics.needle, 1);
        for choice in [Check, Teach, Cancel, Promise] {
            assert!(!apply(&mut s, &mut c, Aiguille(choice)));
        }
        c.depths = retune(&c.depths);
        for route in [Drift, Cellar, Piaf, Beauval, Quay] {
            let r = Run::new(route, 739, &s, &c.depths);
            assert_eq!(r.gate_bonus, u32::from(route == Piaf));
            assert_eq!(r.guard_bonus, 0);
        }
        assert_eq!(c.inventory, bag);
    }
}
