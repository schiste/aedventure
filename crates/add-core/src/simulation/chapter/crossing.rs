//! Before the Studio starts there is no production clock. Movement is still
//! a real overworld turn: one adjacent hex, one game hour, one exposure step.
use super::{BlockerKind, GameState, Simulation};
use crate::state::{HexCoordState, HexVisualState, cube_distance};
use serde::{Deserialize, Deserializer, Serialize};
use std::collections::VecDeque;

const HOME: usize = 0;
const MILL: usize = 4;
const ORCHARD: usize = 5;
const STUDIO: usize = 6;
const TRAIL_LIMIT: usize = 64;

// The first eight IDs are permanent journal entries. Additional stops fill
// the gap between landmarks. These are coordinates, never a list of exits.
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

// The Lindquist sketch records the main road, ridge, mill and orchard
// branches. Neighbouring hexes across an unmarked verge are not an exit.
// Only the live crossing has the Scared of everything restriction.
const BYWAYS: &[(usize, usize)] = &[
    (0, 2),
    (1, 2),
    (2, 7),
    (2, 8),
    (7, 11),
    (11, 12),
    (12, 5),
    (5, 6),
    (3, 4),
    (4, 10),
    (4, 9),
    (9, 5),
    (11, 9),
];

fn marked(from: usize, to: usize) -> bool {
    let edge = |a, b| (a == from && b == to) || (a == to && b == from);
    adjacent(from, to)
        && (PRIMARY.windows(2).any(|p| edge(p[0], p[1])) || BYWAYS.iter().any(|&(a, b)| edge(a, b)))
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
    Direct,
    Enter,
    Go { from: usize, to: usize },
}

fn missing_version() -> usize {
    usize::MAX
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Crossing {
    pub active: bool,
    #[serde(default, rename = "page", skip_serializing)]
    legacy_page: Option<u8>,
    #[serde(skip_deserializing)]
    pub scared_of_everything: bool,
    pub at: usize,
    pub direct: bool,
    pub visited: Vec<usize>,
    pub trail: Vec<usize>,
    /// Prefix from earlier versions. Keep its visits without asserting it
    /// was a physically walked route or charging for it a second time.
    #[serde(default = "missing_version")]
    pub legacy_count: usize,
    #[serde(skip_deserializing, default = "stops")]
    pub stops: [(i8, i8); N],
    #[serde(skip_deserializing)]
    pub paths: [Vec<usize>; N],
}

impl Crossing {
    fn new() -> Self {
        Self {
            active: true,
            legacy_page: None,
            scared_of_everything: true,
            at: HOME,
            direct: false,
            visited: vec![HOME],
            trail: vec![HOME],
            legacy_count: 0,
            stops: STOPS,
            paths: Default::default(),
        }
    }

    pub(crate) fn position(&self) -> HexCoordState {
        let (q, r) = STOPS[self.at];
        HexCoordState::new(q, r)
    }

    fn step(&mut self, to: usize) {
        self.at = to;
        if !self.visited.contains(&to) {
            self.visited.push(to);
        }
        if self.trail.len() == TRAIL_LIMIT {
            self.trail.remove(0);
            self.legacy_count = self.legacy_count.saturating_sub(1);
        }
        self.trail.push(to);
    }
}

fn adjacent(from: usize, to: usize) -> bool {
    let ((q, r), (a, b)) = (STOPS[from], STOPS[to]);
    cube_distance(q, r, a, b) == 1
}

// Only the imported prefix is validated against the retired v4/v5 journal.
// It can never authorize new movement.
fn legacy_edge(from: usize, to: usize) -> bool {
    const OLD: [&[usize]; 8] = [
        &[1, 2],
        &[0, 2, 3],
        &[0, 1, 3, 7],
        &[1, 2, 4, 5],
        &[3, 5, 6],
        &[3, 4, 6, 7],
        &[4, 5],
        &[2, 5],
    ];
    OLD.get(from).is_some_and(|p| p.contains(&to))
}

pub(super) fn load<'de, D: Deserializer<'de>>(input: D) -> Result<Option<Crossing>, D::Error> {
    let mut saved = Option::<Crossing>::deserialize(input)?;
    if let Some(c) = &mut saved {
        if c.legacy_count == missing_version() {
            c.legacy_count = c.trail.len();
        }
        let valid = c
            .legacy_page
            .is_none_or(|p| p < 2 && c.active && c.at == HOME && c.trail == [HOME])
            && c.visited.first() == Some(&HOME)
            && c.visited.len() <= N
            && c.visited
                .iter()
                .enumerate()
                .all(|(i, site)| *site < N && !c.visited[..i].contains(site))
            && c.trail.len() <= TRAIL_LIMIT
            && c.legacy_count <= c.trail.len()
            && c.trail.last() == Some(&c.at)
            && c.trail.iter().all(|site| c.visited.contains(site))
            && c.trail.windows(2).enumerate().all(|(i, pair)| {
                if i + 1 < c.legacy_count {
                    legacy_edge(pair[0], pair[1])
                } else {
                    adjacent(pair[0], pair[1])
                }
            })
            && if c.active {
                !c.direct
            } else {
                c.at == STUDIO || (c.direct && c.legacy_count == c.trail.len())
            };
        if !valid {
            return Err(serde::de::Error::custom("Invalid first crossing history"));
        }
    }
    Ok(saved)
}

impl Simulation {
    pub(crate) fn crossing_active(&self) -> bool {
        self.state
            .chapter
            .as_ref()
            .and_then(|c| c.crossing.as_ref())
            .is_some_and(|c| c.active)
    }

    fn crossing_seconds(&self) -> f64 {
        self.balance().travel.hex_crossing_game_minutes * crate::exposure::GAME_HOUR_SECONDS / 60.
    }

    // Versions with the two illustrated pages saved a stationary Hero at
    // Bresme. Preserve the full Studio opening but never replay those pages.
    // Other older saves may be sitting on the last Enter confirmation.
    pub(crate) fn resume_crossing(&mut self) {
        let Some(chapter) = self.state.chapter.as_mut() else {
            return;
        };
        let Some(c) = chapter.crossing.as_mut() else {
            return;
        };
        if c.legacy_page.take().is_some() {
            chapter.opening.get_or_insert_with(Default::default);
        }
        if c.active && c.at == STUDIO {
            self.finish_crossing(false);
        } else {
            self.restore_crossing();
        }
    }

    /// Build routes backwards from shelter. The same distances govern the
    /// automatic march and the last safe turn back after an optional detour.
    fn restore_crossing(&mut self) {
        if !self.crossing_active() {
            return;
        }
        let trip = self
            .state
            .chapter
            .as_mut()
            .unwrap()
            .crossing
            .as_mut()
            .unwrap();
        trip.scared_of_everything = trip.at != STUDIO;
        let afraid = trip.scared_of_everything;
        let allowed = |from, to| {
            if afraid {
                marked(from, to)
            } else {
                adjacent(from, to)
            }
        };
        let open = STOPS.map(|(q, r)| {
            self.state.hexes.iter().any(|h| {
                h.q == q && h.r == r && h.state != HexVisualState::Blocked && self.hex_is_open(h)
            })
        });
        let mut distance = [usize::MAX; N];
        if open[STUDIO] {
            distance[STUDIO] = 0;
            let mut queue = VecDeque::from([STUDIO]);
            while let Some(from) = queue.pop_front() {
                for to in 0..N {
                    if open[to] && distance[to] == usize::MAX && allowed(from, to) {
                        distance[to] = distance[from] + 1;
                        queue.push_back(to);
                    }
                }
            }
        }
        let survival = &self.state.hero_survival;
        // Don't let an introductory side trip strand a first-time player.
        // Price the remaining way home as open ground, including the last step.
        let hours_left = (1. - survival.viral_load_ratio) * self.hero_outside_time_seconds_0_to_1()
            / self.crossing_seconds();
        let c = self
            .state
            .chapter
            .as_mut()
            .unwrap()
            .crossing
            .as_mut()
            .unwrap();
        c.paths = std::array::from_fn(|from| {
            let mut exits: Vec<_> = (0..N)
                .filter(|&to| {
                    from != STUDIO
                        && open[from]
                        && distance[to] != usize::MAX
                        && allowed(from, to)
                        && (survival.exposure.proving_restore_available
                            || (distance[to] + 1) as f64 + 1e-8 < hours_left)
                })
                .collect();
            // Break ties towards the canonical Studio-to-Bresme road.
            exits.sort_by_key(|&to| (distance[to], !PRIMARY.contains(&to), to));
            exits
        });
        let (q, r) = STOPS[c.at];
        self.state.hero_map = HexCoordState::new(q, r);
        self.reveal_hero_vision_at(q, r);
    }

    fn road_step(&mut self, from: usize, to: usize) -> bool {
        let c = self
            .state
            .chapter
            .as_ref()
            .unwrap()
            .crossing
            .as_ref()
            .unwrap();
        if from != c.at || !c.paths[from].contains(&to) {
            return false;
        }
        let seconds = self.crossing_seconds();
        self.progress_hero_survival(seconds, false);
        self.state.clock_seconds += seconds;
        self.state
            .chapter
            .as_mut()
            .unwrap()
            .crossing
            .as_mut()
            .unwrap()
            .step(to);
        self.restore_crossing();
        true
    }

    pub(super) fn crossing_action(&mut self, command: Command) {
        if matches!(command, Command::Start | Command::Prologue) && self.state.chapter.is_none() {
            self.chapter_start(None, Some(Crossing::new()));
            if command == Command::Prologue {
                self.state.chapter.as_mut().unwrap().opening = Some(Default::default());
            }
            return;
        }
        if !self.crossing_active() {
            self.reject(BlockerKind::MissingRequirement);
            return;
        }
        self.restore_crossing();
        let road = |s: &Self| {
            s.state
                .chapter
                .as_ref()
                .unwrap()
                .crossing
                .as_ref()
                .unwrap()
                .at
        };
        match command {
            Command::Go { from, to } => {
                if !self.road_step(from, to) {
                    self.reject(BlockerKind::Inaccessible);
                    return;
                }
                if to != STUDIO {
                    return;
                }
            }
            Command::Direct => {
                // Commit only a complete walk. It spends every game hour
                // and retains any finds already picked up en route.
                let mut walk = self.clone();
                while road(&walk) != STUDIO {
                    let from = road(&walk);
                    let Some(to) = walk
                        .state
                        .chapter
                        .as_ref()
                        .unwrap()
                        .crossing
                        .as_ref()
                        .unwrap()
                        .paths[from]
                        .first()
                        .copied()
                    else {
                        self.reject(BlockerKind::Inaccessible);
                        return;
                    };
                    if !walk.road_step(from, to) {
                        self.reject(BlockerKind::Inaccessible);
                        return;
                    }
                }
                *self = walk;
            }
            Command::Enter if road(self) == STUDIO => (),
            _ => {
                self.reject(BlockerKind::MissingRequirement);
                return;
            }
        }
        self.finish_crossing(command == Command::Direct);
    }

    fn finish_crossing(&mut self, direct: bool) {
        let c = self
            .state
            .chapter
            .as_mut()
            .unwrap()
            .crossing
            .as_mut()
            .unwrap();
        c.active = false;
        c.scared_of_everything = false;
        c.direct = direct;
        c.paths = Default::default();
        let resources = &mut self.state.resources;
        if c.visited.contains(&MILL) {
            resources.chorus = (resources.chorus + 2.).min(resources.chorus_cap);
        }
        if c.visited.contains(&ORCHARD) {
            resources.bassline = (resources.bassline + 3.).min(resources.bassline_cap);
        }
        self.chapter_sync();
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Action, GameCommand, Scene, field};
    use super::*;
    use Command::*;
    fn send(sim: &mut Simulation, cmd: Command) -> bool {
        sim.apply(GameCommand::Chapter {
            action: Action::Crossing(cmd),
        })
        .accepted
    }
    fn road(sim: &Simulation) -> &Crossing {
        sim.state()
            .chapter
            .as_ref()
            .unwrap()
            .crossing
            .as_ref()
            .unwrap()
    }
    fn resume(sim: &Simulation) -> Simulation {
        let slot = crate::export_save(sim.state()).unwrap();
        Simulation::from_state(crate::import_save(&slot).unwrap())
    }
    fn walk(sites: &[usize]) -> Simulation {
        let mut sim = Simulation::new();
        assert!(send(&mut sim, Start));
        assert_eq!(sim.state.hero_map, HexCoordState::survivor_cave());
        for &to in sites {
            let from = road(&sim).at;
            assert!(send(&mut sim, Go { from, to }), "step {from} -> {to}");
            let (q, r) = STOPS[to];
            assert_eq!(sim.state.hero_map, HexCoordState::new(q, r));
        }
        sim
    }
    #[test]
    fn fear_blocks_unmarked_adjacent_shortcuts_until_arrival() {
        let mut s = Simulation::new();
        assert!(send(&mut s, Prologue));
        let mut s = resume(&s);
        assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
        assert_eq!(s.state.clock_seconds, 0.);
        assert!(road(&s).scared_of_everything);
        assert!(send(&mut s, Go { from: 0, to: 1 }));
        assert!(send(&mut s, Go { from: 1, to: 8 }));
        let cost = s.state.clock_seconds;
        assert!(adjacent(8, 11));
        assert!(!send(&mut s, Go { from: 8, to: 11 }));
        assert_eq!(cost, s.state.clock_seconds);
        assert!(send(&mut s, Direct));
        assert!(!road(&s).scared_of_everything);
        assert_eq!(s.state.clock_seconds, 360.);
    }
    #[test]
    fn auto_takes_the_original_six_hex_walk_including_exposure() {
        let mut auto = walk(&[]);
        let cells = corridor(auto.state());
        let positions: Vec<_> = cells
            .iter()
            .map(|&id| {
                let h = &auto.state.hexes[id];
                (h.q, h.r)
            })
            .collect();
        assert_eq!(
            positions,
            [(0, 3), (1, 2), (2, 2), (3, 1), (4, 1), (5, 0), (6, 0)]
        );
        assert!(send(&mut auto, Direct));
        let manual = walk(&[1, 8, 3, 9, 10, 6]);
        assert_eq!(road(&auto).trail, [0, 1, 8, 3, 9, 10, 6]);
        assert_eq!(road(&auto).trail, road(&manual).trail);
        assert_eq!(auto.state.hero_map, HexCoordState::base());
        assert_eq!(
            auto.state.clock_seconds,
            6. * crate::exposure::GAME_HOUR_SECONDS
        );
        assert_eq!(auto.state.clock_seconds, manual.state.clock_seconds);
        assert!(auto.state.hero_survival.viral_load_ratio > 0.);
        assert_eq!(auto.state.hero_survival, manual.state.hero_survival);
        assert_eq!(auto.state.resources.bassline, 4.);
        assert_eq!(auto.state.resources.chorus, 0.);
        assert!(!send(&mut auto, Direct));
        assert_eq!(road(&resume(&auto)), road(&auto));
    }
    #[test]
    fn physical_steps_only_even_when_old_journal_would_allow_a_jump() {
        let mut sim = walk(&[1]);
        for to in [3, 6, 999] {
            assert!(!send(&mut sim, Go { from: 1, to }));
        }
        assert!(!send(&mut sim, Go { from: 0, to: 2 }));
        assert_eq!(sim.state.clock_seconds, crate::exposure::GAME_HOUR_SECONDS);
        let id = corridor(sim.state())[4];
        sim.state.hexes[id].state = HexVisualState::Blocked;
        assert!(corridor(sim.state()).is_empty());
        assert!(!send(&mut sim, Go { from: 1, to: 8 }));
        assert!(send(&mut sim, Direct));
        assert!(!road(&sim).trail.contains(&8));
        assert!(road(&sim).trail.windows(2).all(|p| adjacent(p[0], p[1])));
        assert!(road(&sim).trail.len() > 7);
    }
    #[test]
    fn closed_until_arrival_and_finds_pay_once() {
        for (route, bass, chorus) in [
            (&[1, 8, 3, 4, 10, 6][..], 4., 2.),
            (&[2, 7, 11, 12, 5, 6], 7., 0.),
            (&[1, 8, 3, 4, 3, 4, 9, 5, 6], 7., 2.),
        ] {
            let mut s = resume(&walk(&route[..2]));
            let clock = s.state.clock_seconds;
            assert!(s.chapter_offers().unwrap().is_empty());
            assert!(s.command_availability().is_empty());
            assert!(field::plans(s.state()).is_none());
            for cmd in [
                GameCommand::Tick { seconds: 180. },
                GameCommand::RunOfflineCatchup {
                    elapsed_seconds: 86400.,
                },
                GameCommand::Chapter {
                    action: Action::Play,
                },
                GameCommand::ResetRun,
                GameCommand::CompletePreArrivalRoute,
            ] {
                assert!(!s.apply(cmd).accepted);
            }
            assert_eq!(s.state.clock_seconds, clock);
            for &to in &route[2..] {
                let from = road(&s).at;
                assert!(send(&mut s, Go { from, to }));
            }
            assert!(!road(&s).active);
            assert!(!road(&s).scared_of_everything);
            assert!(s.foot_routes().is_some());
            assert!(!send(&mut s, Enter));
            assert_eq!(s.state.chapter.as_ref().unwrap().scene, Scene::Arrival);
            let mut s = resume(&s);
            for denied in [Enter, Direct, Start, Go { from: 6, to: 5 }] {
                assert!(!send(&mut s, denied));
            }
            assert_eq!(
                (s.state.resources.bassline, s.state.resources.chorus),
                (bass, chorus)
            );
        }
    }
    #[test]
    fn first_exhaustion_proves_the_hero_but_never_strands_them() {
        let mut s = walk(&[1, 8, 1, 8, 1, 8, 1]);
        assert!(s.state.hero_survival.exposure.immunity_proven());
        for _ in 0..50 {
            let from = road(&s).at;
            let to = if from == 1 { 8 } else { 1 };
            if !send(&mut s, Go { from, to }) {
                break;
            }
        }
        assert!(road(&s).trail.len() < 50);
        assert!(send(&mut s, Direct));
        assert_eq!(s.state.hero_map, HexCoordState::base());
        assert!(!s.state.hero_survival.exposure.fatal);
    }
    #[test]
    fn legacy_journal_never_redraws_the_road_or_invents_visits() {
        let mut old: serde_json::Value =
            serde_json::from_str(&crate::export_save(walk(&[]).state()).unwrap()).unwrap();
        old["chapter"]["crossing"] = serde_json::json!({"active":true,"direct":false,"at":3,"visited":[0,1,3],"trail":[0,1,3],"paths":[[],[],[],[6]]});
        old["heroMap"] = serde_json::json!({"q":0,"r":3});
        let mut s = Simulation::from_state(crate::import_save(&old.to_string()).unwrap());
        assert_eq!(road(&s).legacy_count, 3);
        assert_eq!(s.state.hero_map, HexCoordState::new(3, 1));
        assert!(!send(&mut s, Go { from: 3, to: 6 }));
        assert!(send(&mut s, Go { from: 3, to: 4 }));
        assert_eq!(road(&resume(&s)).trail, [0, 1, 3, 4]);
        old["chapter"]["crossing"]["trail"] = serde_json::json!([0, 3]);
        assert!(crate::import_save(&old.to_string()).is_err());
    }
}
