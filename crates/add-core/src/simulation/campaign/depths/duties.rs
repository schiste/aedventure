//! A passage from the inhabited cave to the playable lower storeys.
//! These one-time requests never spend or rewrite ordinary story cargo.
use super::{Campaign, Depths, GameState, Run, Scene, Subject};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Copy, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Stop {
    Threshold,
    Cistern,
    Gallery,
    Archive,
}

pub(super) type Replies = BTreeMap<Stop, u8>;

impl Stop {
    pub(super) fn here(s: &GameState, c: &Campaign) -> Option<Self> {
        if c.horizon.outside()
            || c.field.walk.is_some()
            || s.hero_map != crate::state::HexCoordState::survivor_cave()
        {
            return None;
        }
        if let Some(i) = c.field.position {
            let h = s.hexes.get(i)?;
            if (h.q, h.r) != (6, 0)
                || !matches!(c.scene, Scene::Home | Scene::Retreat | Scene::Departure)
            {
                return None;
            }
            return Some(Self::Threshold);
        }
        Some(match c.scene {
            Scene::Threshold => Self::Threshold,
            Scene::Cistern => Self::Cistern,
            Scene::Gallery => Self::Gallery,
            Scene::Archive => Self::Archive,
            _ => return None,
        })
    }
    pub(super) fn subject(self) -> Subject {
        match self {
            Self::Threshold => Subject::Hare,
            Self::Cistern => Subject::Chitin,
            Self::Gallery => Subject::Bouche,
            Self::Archive => Subject::Guardian,
        }
    }
}
impl Run {
    pub(super) fn studio_bound(&self) -> bool {
        !self.in_place && self.wild.is_none() && self.route.destination().is_none()
    }
    pub(super) fn help_from_bresme(&mut self, d: &Depths) {
        if self.wild.is_some() || self.route.destination().is_some() {
            return;
        }
        let met = |id| u32::from(d.replies.contains_key(&id));
        if met(Stop::Threshold) > 0 {
            self.light_bonus += 1;
            self.reveal();
        }
        self.guard_bonus += met(Stop::Cistern);
        self.tonics += met(Stop::Gallery) as u8;
        self.gate_bonus += met(Stop::Archive);
    }
}

#[cfg(test)]
mod tests {
    use super::super::super::{Action, Simulation, crossing, roam};
    use super::super::{Command, Route, TraceAction, retune};
    use super::*;
    use crate::{GameCommand, state::HexCoordState};

    fn act(s: &mut Simulation, action: Action) -> bool {
        s.apply(GameCommand::Campaign { action }).accepted
    }
    fn d(s: &mut Simulation, cmd: Command) -> bool {
        act(s, Action::Depths(cmd))
    }
    fn crew() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(act(&mut s, Action::Play));
        assert!(act(&mut s, Action::Restore));
        tick(&mut s, 500.);
        assert!(act(&mut s, Action::Recruit));
        tick(&mut s, 300.);
        s
    }
    fn tick(s: &mut Simulation, seconds: f64) {
        s.apply(GameCommand::Tick { seconds });
    }
    fn now(s: &Simulation) -> &Campaign {
        s.state.campaign.as_ref().unwrap()
    }
    fn save(s: &Simulation) -> Simulation {
        Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
    }
    fn cave(s: &Simulation) -> usize {
        s.state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (6, 0))
            .unwrap()
    }
    fn walk(s: &mut Simulation, cell: usize) {
        let offer = s.foot_routes().unwrap();
        let q = offer.routes[cell].as_ref().unwrap();
        assert!(act(
            s,
            Action::Foot(roam::Command::Move {
                from: offer.from,
                cell,
                exposed: q.exposed,
                limit: q.limit,
                rescue: q.rescue
            })
        ));
    }
    fn mark(s: &Simulation) -> (Scene, Option<usize>, usize, Vec<Scene>, u32, bool) {
        let c = now(s);
        (
            c.scene,
            c.field.position,
            c.room,
            c.route.clone(),
            c.cargo,
            c.deep,
        )
    }

    #[test]
    fn manual_arrival_keeps_the_exact_saved_hex_without_duplicate_travel() {
        let mut s = crew();
        let start = s.state.clock_seconds;
        let cell = cave(&s);
        walk(&mut s, cell);
        let walked = s.state.clock_seconds - start;
        assert_eq!(walked, 360.);
        let spot = mark(&s);
        assert_eq!(spot.1, Some(cell));
        let before = s.state.hero_survival.viral_load_ratio;
        assert!(d(&mut s, Command::Enter(Route::Drift)));
        let mut s = save(&s);
        assert_eq!(mark(&s), spot);
        assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
        assert_eq!(s.state.hero_survival.viral_load_ratio, before);
        assert!(d(&mut s, Command::Withdraw));
        assert_eq!(mark(&s), spot);
        assert!(!s.state.roster.hero_assigned);
        assert_eq!(s.state.clock_seconds - start, walked);
        assert!(d(&mut s, Command::Help(Stop::Threshold)));
        assert!(d(&mut s, Command::Trace(TraceAction::Watch)));
        assert!(d(&mut s, Command::Trace(TraceAction::Close)));
        assert!(d(&mut s, Command::Auto));
        tick(&mut s, 120.);
        let mut s = save(&s);
        assert!(d(&mut s, Command::Bank));
        assert!(!d(&mut s, Command::Bank));
        assert_eq!(s.state.clock_seconds - start, walked + 120.);
        assert_eq!(mark(&s), spot);
        assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
        assert_eq!(s.foot_routes().unwrap().from, cell);
        assert!(!s.state.roster.hero_assigned);
        assert!(d(&mut s, Command::Enter(Route::Drift)));
        let mut run = now(&s).depths.run.as_ref().unwrap().clone();
        assert_eq!(run.light_bonus, 1);
        let visible = run.seen.clone();
        run.reveal();
        assert_eq!(visible, run.seen);
        assert!(d(&mut s, Command::Withdraw));
        assert!(act(&mut s, Action::Travel));
        assert_eq!(now(&s).scene, Scene::Threshold);
        assert_eq!(s.state.clock_seconds - start, walked + 120.);
        assert!(act(&mut s, Action::Return));
        assert_eq!(s.state.clock_seconds - start, walked + 120. + 360.);
    }

    #[test]
    fn story_branches_give_back_the_same_hero_and_unchanged_cargo() {
        let mut s = crew();
        let start = s.state.clock_seconds;
        assert!(!d(&mut s, Command::Help(Stop::Threshold)));
        assert!(act(&mut s, Action::Travel));
        for (stop, next) in [
            (Stop::Threshold, Action::Cross),
            (Stop::Cistern, Action::Listen),
            (Stop::Archive, Action::Keep),
        ] {
            let spot = mark(&s);
            assert_eq!(Stop::here(&s.state, now(&s)), Some(stop));
            assert!(!d(&mut s, Command::Help(Stop::Gallery)));
            assert!(d(&mut s, Command::Help(stop)));
            assert!(!act(&mut s, next));
            assert!(!act(&mut s, Action::Return));
            assert!(d(&mut s, Command::Trace(TraceAction::Watch)));
            assert!(d(&mut s, Command::Withdraw));
            assert!(!now(&s).depths.replies.contains_key(&stop));
            assert!(d(&mut s, Command::Help(stop)));
            assert!(d(&mut s, Command::Trace(TraceAction::Watch)));
            assert!(d(&mut s, Command::Trace(TraceAction::Close)));
            assert!(d(&mut s, Command::Auto));
            tick(&mut s, 120.);
            s = save(&s);
            assert!(d(&mut s, Command::Bank));
            assert!(!d(&mut s, Command::Help(stop)));
            assert_eq!(mark(&s), spot);
            assert_eq!(now(&s).depths.replies[&stop], 1);
            assert!(!s.state.roster.hero_assigned);
            assert!(act(&mut s, next));
        }
        assert_eq!(s.state.clock_seconds - start, 2. * 360. + 3. * 120.);
        assert_eq!(now(&s).scene, Scene::Home);
        assert_eq!(now(&s).kept, 1);
        assert_eq!(now(&s).depths.replies.len(), 3);
        assert_eq!(retune(&now(&s).depths).replies, now(&s).depths.replies);
        assert!(s.state.roster.hero_assigned);
    }

    #[test]
    fn relief_shift_keeps_its_place_and_the_classic_fight_stays_exclusive() {
        let mut s = crew();
        assert!(act(&mut s, Action::Travel));
        assert!(act(&mut s, Action::Descend));
        for _ in 0..4 {
            match now(&s).scene {
                Scene::Cistern => {
                    assert!(act(&mut s, Action::Listen));
                }
                Scene::Gallery => {
                    let spot = mark(&s);
                    assert!(d(&mut s, Command::Help(Stop::Gallery)));
                    assert!(d(&mut s, Command::Trace(TraceAction::Commit)));
                    assert!(d(&mut s, Command::Trace(TraceAction::Close)));
                    assert!(d(&mut s, Command::Auto));
                    tick(&mut s, 120.);
                    assert!(d(&mut s, Command::Bank));
                    assert_eq!(now(&s).depths.replies[&Stop::Gallery], 2);
                    assert_eq!(mark(&s), spot);
                    assert!(d(&mut s, Command::Enter(Route::Drift)));
                    assert_eq!(now(&s).depths.run.as_ref().unwrap().tonics, 2);
                    assert!(d(&mut s, Command::Withdraw));
                    assert!(act(&mut s, Action::Listen));
                }
                Scene::Fight => {
                    assert!(!d(&mut s, Command::Enter(Route::Drift)));
                    assert!(!d(&mut s, Command::Help(Stop::Gallery)));
                    assert!(act(&mut s, Action::Auto));
                    tick(&mut s, 120.);
                }
                Scene::Archive => break,
                other => panic!("Unexpected story state {other:?}"),
            }
        }
        assert_eq!(now(&s).scene, Scene::Archive);
        assert_eq!(now(&s).depths.replies[&Stop::Gallery], 2);
        assert!(act(&mut s, Action::Share));
    }

    #[test]
    fn skipping_a_request_or_losing_deep_keeps_the_story_and_no_reply() {
        let mut s = crew();
        assert!(act(&mut s, Action::Travel));
        let spot = mark(&s);
        assert!(d(&mut s, Command::Help(Stop::Threshold)));
        assert!(d(&mut s, Command::Trace(TraceAction::Close)));
        assert!(d(&mut s, Command::Auto));
        tick(&mut s, 120.);
        assert!(d(&mut s, Command::Bank));
        assert!(now(&s).depths.replies.is_empty());
        assert_eq!(mark(&s), spot);
        assert!(d(&mut s, Command::Help(Stop::Threshold)));
        assert!(d(&mut s, Command::Trace(TraceAction::Watch)));
        assert!(d(&mut s, Command::Trace(TraceAction::Close)));
        for _ in 0..30 {
            assert!(d(&mut s, Command::Auto));
            tick(&mut s, 120.);
            if !now(&s).depths.active() {
                break;
            }
            assert!(d(&mut s, Command::Deeper));
        }
        let mut s = save(&s);
        assert_eq!(now(&s).depths.result, super::super::Outcome::Scar);
        assert_eq!(now(&s).depths.last_duty, Some(Stop::Threshold));
        assert!(now(&s).depths.replies.is_empty());
        assert_eq!(mark(&s), spot);
        assert!(!s.state.roster.hero_assigned);
        assert!(act(&mut s, Action::Cross));
    }

    #[test]
    fn a_remote_visit_or_blocked_return_never_enters_a_local_request() {
        let mut s = crew();
        let cell = cave(&s);
        walk(&mut s, cell);
        s.state.hero_survival.exposure.proving_restore_available = false;
        s.state.hero_survival.viral_load_ratio = 0.999;
        assert!(!s.bresme_access().unwrap().travel_ready);
        assert!(!d(&mut s, Command::Help(Stop::Threshold)));
        assert!(!d(&mut s, Command::Enter(Route::Drift)));
    }
}
