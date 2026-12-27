//! Before the Studio starts there is no production clock. Movement is still
//! a real overworld turn: one adjacent hex, one game hour, one exposure step.
use super::{BlockerKind, GameState, Simulation};
use crate::state::{HexCoordState, HexVisualState, cube_distance};
use serde::{Deserialize, Deserializer, Serialize};

const HOME: usize = 0;
const STUDIO: usize = 6;

// These stable IDs are shared with the paper map and the journal. Only
// PRIMARY is a permitted journey while the Hero is afraid.
const STOPS: [(i8, i8); 13] = [
    (crate::state::SURVIVOR_CAVE_Q, crate::state::SURVIVOR_CAVE_R), // Bresme
    (5, 0),                                                         // ford
    (5, 1),                                                         // ridge
    (3, 1),                                                         // marker
    (2, 1),                                                         // mill
    (1, 3),                                                         // orchard
    (crate::state::BASE_Q, crate::state::BASE_R),                   // Studio
    (4, 2),                                                         // tower
    (4, 1),                                                         // hollow
    (2, 2),                                                         // track
    (1, 2),                                                         // gate
    (3, 2),                                                         // threshing floor
    (2, 3),                                                         // orchard wall
];
// As in moving_the_hero_costs_the_walk. IDs run from Studio to Bresme.
const PRIMARY: [usize; 7] = [STUDIO, 10, 9, 3, 8, 1, HOME];
const N: usize = STOPS.len();

pub(super) fn primary_road() -> [(i8, i8); 7] {
    PRIMARY.map(|i| STOPS[i])
}

fn stops() -> [(i8, i8); N] {
    STOPS
}

/// Primary road in the same index space as field routes and Bubble coverage.
/// A broken road must never pass for a shorter road.
pub(super) fn corridor(s: &GameState) -> Vec<usize> {
    let Some(base) = s.hexes.iter().find(|h| h.distance == 0) else {
        return vec![];
    };
    if (base.q, base.r) != STOPS[STUDIO] {
        return vec![];
    }
    PRIMARY
        .into_iter()
        .map(|id| {
            let (q, r) = STOPS[id];
            s.hexes.iter().position(|h| {
                h.q == q
                    && h.r == r
                    && h.state != HexVisualState::Blocked
                    && crate::game_data::tile_def(&h.tile_id).is_some_and(|t| !t.is_blocker)
            })
        })
        .collect::<Option<Vec<_>>>()
        .unwrap_or_default()
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Start,
    Prologue,
    Leave,
    Go { from: usize, to: usize },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Crossing {
    pub active: bool,
    pub inside: bool,
    #[serde(skip_deserializing)]
    pub scared_of_everything: bool,
    pub at: usize,
    pub visited: Vec<usize>,
    pub trail: Vec<usize>,
    #[serde(skip_deserializing, default = "stops")]
    pub stops: [(i8, i8); N],
    #[serde(skip_deserializing)]
    pub paths: [Vec<usize>; N],
}

impl Crossing {
    fn new() -> Self {
        Self {
            active: true,
            inside: true,
            scared_of_everything: true,
            at: HOME,
            visited: vec![HOME],
            trail: vec![HOME],
            stops: STOPS,
            paths: Default::default(),
        }
    }

    pub(crate) fn position(&self) -> HexCoordState {
        let (q, r) = STOPS[self.at];
        HexCoordState::new(q, r)
    }

    /// The Bubble corridor is stored from Studio to Bresme. The opening
    /// traverses it in reverse. No shortcut exists if a road cell is blocked.
    fn next(&self, s: &GameState) -> Option<usize> {
        if self.inside || !self.active || !self.scared_of_everything {
            return None;
        }
        let to = PRIMARY.iter().rev().nth(self.trail.len()).copied()?;
        let (q, r) = STOPS[self.at];
        let (a, b) = STOPS[to];
        (cube_distance(q, r, a, b) == 1 && corridor(s).len() == PRIMARY.len()).then_some(to)
    }
}

/// A save must represent a prefix of exactly the same six decisions.
/// Sight, eligible exits and fear are recomputed by the simulation.
pub(super) fn load<'de, D: Deserializer<'de>>(input: D) -> Result<Option<Crossing>, D::Error> {
    let saved = Option::<Crossing>::deserialize(input)?;
    if let Some(c) = &saved {
        let prefix = PRIMARY.iter().rev().take(c.trail.len());
        if c.trail.last() != Some(&c.at)
            || !prefix.eq(&c.trail)
            || c.visited != c.trail
            || c.active != (c.at != STUDIO)
            || (c.inside && c.at != HOME)
        {
            return Err(serde::de::Error::custom("Invalid first crossing history"));
        }
    }
    Ok(saved)
}

impl Simulation {
    fn crossing(&self) -> Option<&Crossing> {
        self.state.chapter.as_ref()?.crossing.as_ref()
    }

    pub(crate) fn crossing_active(&self) -> bool {
        self.crossing().is_some_and(|c| c.active)
    }

    pub(crate) fn resume_crossing(&mut self) {
        let Some(trip) = self
            .state
            .chapter
            .as_mut()
            .and_then(|c| c.crossing.as_mut())
        else {
            return;
        };
        trip.scared_of_everything = trip.active;
        trip.paths = Default::default();
        let Some(to) = self.crossing().and_then(|c| c.next(&self.state)) else {
            return;
        };
        let trip = self
            .state
            .chapter
            .as_mut()
            .unwrap()
            .crossing
            .as_mut()
            .unwrap();
        trip.paths[trip.at].push(to);
    }

    pub(super) fn crossing_action(&mut self, command: Command) {
        if matches!(command, Command::Start | Command::Prologue) && self.state.chapter.is_none() {
            // Install the opening before initial power, sight and Bubble projection.
            let opening = (command == Command::Prologue).then(Default::default);
            self.chapter_start(None, Some(Crossing::new()), opening);
            return;
        }
        let Some(trip) = self.crossing().filter(|c| c.active) else {
            self.reject(BlockerKind::MissingRequirement);
            return;
        };
        match command {
            Command::Leave if trip.inside => {
                // Both sides of the threshold occupy (6,0). There is no
                // extra hour, exposure, reward or second journal entry.
                self.state
                    .chapter
                    .as_mut()
                    .unwrap()
                    .crossing
                    .as_mut()
                    .unwrap()
                    .inside = false;
                self.resume_crossing();
            }
            Command::Go { from, to } if from == trip.at && trip.next(&self.state) == Some(to) => {
                let seconds = self.balance().travel.hex_crossing_game_minutes
                    * crate::exposure::GAME_HOUR_SECONDS
                    / 60.;
                self.progress_hero_survival(seconds, false);
                self.state.clock_seconds += seconds;
                let trip = self
                    .state
                    .chapter
                    .as_mut()
                    .unwrap()
                    .crossing
                    .as_mut()
                    .unwrap();
                trip.at = to;
                trip.trail.push(to);
                trip.visited.push(to);
                trip.active = to != STUDIO;
                self.state.hero_map = trip.position();
                self.resume_crossing();
                if to == STUDIO {
                    self.chapter_sync();
                } else {
                    super::vision::observe(&mut self.state);
                }
            }
            _ => self.reject(BlockerKind::Inaccessible),
        }
    }
}

#[cfg(test)]
pub(super) fn arrive(start: Command) -> Simulation {
    use super::{Action, GameCommand};
    use Command::*;
    let mut s = Simulation::new();
    let mut send = |command| {
        assert!(
            s.apply(GameCommand::Chapter {
                action: Action::Crossing(command)
            })
            .accepted,
            "{command:?}"
        )
    };
    send(start);
    send(Leave);
    for [from, to] in [[0, 1], [1, 8], [8, 3], [3, 9], [9, 10], [10, 6]] {
        send(Go { from, to });
    }
    s
}

#[cfg(test)]
mod tests {
    use super::super::{Action, GameCommand, Scene, field, opening};
    use super::*;
    use Command::*;

    fn send(s: &mut Simulation, command: Command) -> bool {
        s.apply(GameCommand::Chapter {
            action: Action::Crossing(command),
        })
        .accepted
    }
    fn trip(s: &Simulation) -> &Crossing {
        s.crossing().unwrap()
    }
    fn resume(s: &Simulation) -> Simulation {
        let saved = crate::export_save(&s.state).unwrap();
        Simulation::from_state(crate::import_save(&saved).unwrap())
    }
    fn opened(start: Command) -> Simulation {
        let mut s = Simulation::new();
        assert!(send(&mut s, start));
        s
    }
    fn denied(s: &mut Simulation, cmd: Command) {
        let snapshot = s.state.clone();
        assert!(!send(s, cmd), "{cmd:?}");
        assert_eq!(s.state, snapshot);
    }

    #[test]
    fn the_threshold_is_persistent_and_free_and_is_the_only_first_move() {
        for start in [Start, Prologue] {
            let mut s = resume(&opened(start));
            assert!(trip(&s).inside);
            assert!(trip(&s).active);
            assert!(trip(&s).scared_of_everything);
            assert!(trip(&s).paths.iter().all(Vec::is_empty));
            assert!(s.foot_routes().is_none());
            assert!(field::plans(&s.state).is_none());
            assert!(s.chapter_offers().unwrap().is_empty());
            denied(&mut s, Go { from: 0, to: 1 });
            denied(&mut s, start);
            let health = s.state.hero_survival.clone();
            for cmd in [
                GameCommand::Tick { seconds: 180. },
                GameCommand::RunOfflineCatchup {
                    elapsed_seconds: 7200.,
                },
                GameCommand::Chapter {
                    action: Action::Play,
                },
                GameCommand::Chapter {
                    action: Action::Opening(opening::Command::Investigate),
                },
                GameCommand::Chapter {
                    action: Action::Begin,
                },
                GameCommand::ResetRun,
            ] {
                assert!(!s.apply(cmd).accepted);
            }
            assert!(send(&mut s, Leave));
            let mut s = resume(&s);
            assert!(!trip(&s).inside);
            assert_eq!(trip(&s).paths[HOME], [1]);
            assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
            assert_eq!(s.state.clock_seconds, 0.);
            assert_eq!(s.state.hero_survival, health);
            assert_eq!(trip(&s).trail, [HOME]);
            denied(&mut s, Leave);
        }
        let mut s = Simulation::new();
        assert!(
            s.apply(GameCommand::Chapter {
                action: Action::Begin
            })
            .accepted
        );
        assert!(trip(&s).inside);
        for id in ["direct", "enter", "turnPage"] {
            assert!(serde_json::from_value::<Command>(serde_json::json!(id)).is_err());
        }
    }

    #[test]
    fn every_stop_only_accepts_the_next_leg_once() {
        let mut s = opened(Prologue);
        assert!(send(&mut s, Leave));
        let cells = corridor(&s.state);
        let route: Vec<_> = cells
            .iter()
            .map(|&i| (s.state.hexes[i].q, s.state.hexes[i].r))
            .collect();
        assert_eq!(
            route,
            [(0, 3), (1, 2), (2, 2), (3, 1), (4, 1), (5, 0), (6, 0)]
        );
        let mut from = 0;
        for (n, to) in [1, 8, 3, 9, 10, 6].into_iter().enumerate() {
            assert_eq!(trip(&s).paths[from], [to]);
            assert_eq!(trip(&s).paths.iter().flatten().count(), 1);
            assert!(trip(&s).scared_of_everything);
            assert!(!s.state.discovered_cells.contains(&HexCoordState::base()));
            for other in (0..N).chain([usize::MAX]) {
                if other != to {
                    denied(&mut s, Go { from, to: other });
                }
            }
            denied(
                &mut s,
                Go {
                    from: usize::MAX,
                    to,
                },
            );
            assert!(send(&mut s, Go { from, to }));
            s = resume(&s);
            denied(&mut s, Go { from, to });
            assert_eq!(s.state.clock_seconds, (n + 1) as f64 * 60.);
            from = to;
        }
        assert_eq!(trip(&s).trail, [0, 1, 8, 3, 9, 10, 6]);
        assert_eq!(trip(&s).visited, trip(&s).trail);
        assert!(!trip(&s).active && !trip(&s).scared_of_everything);
        assert_eq!(s.state.chapter.as_ref().unwrap().scene, Scene::Arrival);
        assert!(s.foot_routes().is_some());
        assert_eq!(s.state.hero_map, HexCoordState::base());
        assert!(s.state.hero_survival.viral_load_ratio > 0.);
        assert_eq!(s.state.resources.bassline, 0.);
        assert_eq!(s.state.resources.chorus, 0.);
    }

    #[test]
    fn cached_exits_and_invalid_histories_cannot_authorize_a_shortcut() {
        let mut s = opened(Start);
        assert!(send(&mut s, Leave));
        let mut slot: serde_json::Value =
            serde_json::from_str(&crate::export_save(&s.state).unwrap()).unwrap();
        slot["chapter"]["crossing"]["paths"][0] = serde_json::json!([2, 6]);
        slot["chapter"]["crossing"]["scaredOfEverything"] = serde_json::json!(false);
        let mut s = Simulation::from_state(crate::import_save(&slot.to_string()).unwrap());
        assert!(trip(&s).scared_of_everything);
        denied(&mut s, Go { from: 0, to: 2 });
        let ford = corridor(&s.state)[5];
        s.state.hexes[ford].state = HexVisualState::Blocked;
        denied(&mut s, Go { from: 0, to: 1 });
        slot["chapter"]["crossing"]["trail"] = serde_json::json!([0, 2]);
        slot["chapter"]["crossing"]["visited"] = serde_json::json!([0, 2]);
        slot["chapter"]["crossing"]["at"] = serde_json::json!(2);
        assert!(crate::import_save(&slot.to_string()).is_err());
    }
}
