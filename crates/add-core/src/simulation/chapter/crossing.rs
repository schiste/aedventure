//! The first crossing is turn-based. The Studio can only begin producing
//! when the player explicitly enters or elects to skip the remaining road.
use super::{BlockerKind, Simulation};
use serde::{Deserialize, Deserializer, Serialize};

const HOME: usize = 0;
const MILL: usize = 4;
const ORCHARD: usize = 5;
const STUDIO: usize = 6;
const TRAIL_LIMIT: usize = 64;

// Bresme, ford, ridge, marker, mill, orchard, Studio, tower. One graph is
// used both to authorize movement and to project the available exits.
const PATHS: [&[usize]; 8] = [
    &[1, 2],
    &[0, 2, 3],
    &[0, 1, 3, 7],
    &[1, 2, 4, 5],
    &[3, 5, 6],
    &[3, 4, 6, 7],
    &[4, 5],
    &[2, 5],
];

fn paths() -> [&'static [usize]; 8] {
    PATHS
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Start,
    Direct,
    Enter,
    Go { from: usize, to: usize },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Crossing {
    pub active: bool,
    pub at: usize,
    pub direct: bool,
    pub visited: Vec<usize>,
    pub trail: Vec<usize>,
    // Reloading a serialized snapshot must never open a non-existent route.
    #[serde(skip_deserializing, default = "paths")]
    pub paths: [&'static [usize]; 8],
}

impl Crossing {
    fn new() -> Self {
        Self {
            active: true,
            at: HOME,
            direct: false,
            visited: vec![HOME],
            trail: vec![HOME],
            paths: PATHS,
        }
    }

    fn step(&mut self, from: usize, to: usize) -> bool {
        if self.at != from || !adjacent(from, to) {
            return false;
        }
        self.at = to;
        if !self.visited.contains(&to) {
            self.visited.push(to);
        }
        if self.trail.len() == TRAIL_LIMIT {
            self.trail.remove(0);
        }
        self.trail.push(to);
        true
    }
}

fn adjacent(from: usize, to: usize) -> bool {
    PATHS.get(from).is_some_and(|sites| sites.contains(&to))
}

// Old saves without this optional field are already past the opening.
// Reject corrupt journals rather than inventing visits or granting supplies.
pub(super) fn load<'de, D: Deserializer<'de>>(input: D) -> Result<Option<Crossing>, D::Error> {
    let saved = Option::<Crossing>::deserialize(input)?;
    if let Some(c) = &saved {
        let valid = c.visited.first() == Some(&HOME)
            && c.visited.len() <= PATHS.len()
            && c.visited
                .iter()
                .enumerate()
                .all(|(i, site)| *site < PATHS.len() && !c.visited[..i].contains(site))
            && c.trail.len() <= TRAIL_LIMIT
            && c.trail.last() == Some(&c.at)
            && c.trail.iter().all(|site| c.visited.contains(site))
            && c.trail.windows(2).all(|pair| adjacent(pair[0], pair[1]))
            && if c.active {
                !c.direct
            } else {
                c.direct || c.at == STUDIO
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

    pub(super) fn crossing_action(&mut self, command: Command) {
        if command == Command::Start && self.state.chapter.is_none() {
            self.chapter_start(None);
            self.state.chapter.as_mut().unwrap().crossing = Some(Crossing::new());
            return;
        }
        let Some(c) = self
            .state
            .chapter
            .as_mut()
            .and_then(|c| c.crossing.as_mut())
            .filter(|c| c.active)
        else {
            self.reject(BlockerKind::MissingRequirement);
            return;
        };
        match command {
            Command::Go { from, to } => {
                if !c.step(from, to) {
                    self.reject(BlockerKind::Inaccessible);
                }
            }
            Command::Direct => {
                // A shortcut preserves the real trail and grants no finds.
                c.active = false;
                c.direct = true;
            }
            Command::Enter if c.at == STUDIO => {
                // Pay once, on arrival. Backtracking never farms supplies.
                c.active = false;
                let resources = &mut self.state.resources;
                if c.visited.contains(&MILL) {
                    resources.chorus = (resources.chorus + 2.).min(resources.chorus_cap);
                }
                if c.visited.contains(&ORCHARD) {
                    resources.bassline = (resources.bassline + 3.).min(resources.bassline_cap);
                }
                self.chapter_sync();
            }
            _ => self.reject(BlockerKind::MissingRequirement),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Action, GameCommand, Scene, field};
    use super::*;
    use Command::*;

    fn chapter(action: Action) -> GameCommand {
        GameCommand::Chapter { action }
    }

    fn send(sim: &mut Simulation, cmd: Command) -> bool {
        sim.apply(chapter(Action::Crossing(cmd))).accepted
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

    fn walk(sites: &[usize]) -> Simulation {
        let mut sim = Simulation::new();
        assert!(send(&mut sim, Start));
        for &to in sites {
            let from = road(&sim).at;
            assert!(send(&mut sim, Go { from, to }), "step {from} -> {to}");
        }
        sim
    }

    fn resume(sim: &Simulation) -> Simulation {
        let slot = crate::export_save(sim.state()).unwrap();
        Simulation::from_state(crate::import_save(&slot).unwrap())
    }

    #[test]
    fn exact_graph_and_wire_actions() {
        let edges = [
            (0, 1),
            (0, 2),
            (1, 2),
            (1, 3),
            (2, 3),
            (2, 7),
            (3, 4),
            (3, 5),
            (4, 5),
            (4, 6),
            (5, 6),
            (7, 5),
        ];
        let routes: [&[usize]; 8] = [
            &[],
            &[1],
            &[2],
            &[1, 3],
            &[1, 3, 4],
            &[2, 7, 5],
            &[1, 3, 4, 6],
            &[2, 7],
        ];
        for (from, prefix) in routes.iter().enumerate() {
            let at_node = walk(prefix);
            let graph = serde_json::to_value(road(&at_node)).unwrap();
            let paths = graph["paths"][from].as_array().unwrap();
            for to in 0..=8 {
                let allowed = edges.contains(&(from, to)) || edges.contains(&(to, from));
                assert_eq!(paths.contains(&serde_json::json!(to)), allowed);
                let mut sim = at_node.clone();
                let action = serde_json::from_value(
                    serde_json::json!({"crossing":{"go":{"from":from,"to":to}}}),
                )
                .unwrap();
                assert_eq!(sim.apply(chapter(action)).accepted, allowed);
                if allowed {
                    let arrived = road(&sim).clone();
                    assert_eq!(arrived.at, to);
                    assert!(
                        !send(&mut sim, Go { from, to }),
                        "stale input must not advance twice"
                    );
                    assert_eq!(road(&sim), &arrived);
                    assert!(send(&mut sim, Go { from: to, to: from }));
                    assert_eq!(road(&sim).at, from);
                } else {
                    assert_eq!(road(&sim), road(&at_node));
                }
            }
        }
        for (cmd, id) in [(Start, "start"), (Direct, "direct"), (Enter, "enter")] {
            assert_eq!(
                serde_json::to_value(Action::Crossing(cmd)).unwrap(),
                serde_json::json!({"crossing":id})
            );
        }
    }

    #[test]
    fn arrivals_pay_once_and_only_for_visited_sites() {
        let itineraries: [(&[usize], f64, f64); 4] = [
            (&[1, 3, 4, 6], 4., 2.),
            (&[2, 7, 5, 6], 7., 0.),
            (&[1, 2, 7, 5, 4, 5, 4, 6], 7., 2.),
            (&[2, 3, 4, 6, 5, 6], 7., 2.),
        ];
        for (route, bass, chorus) in itineraries {
            let mut sim = resume(&walk(route));
            assert_eq!(sim.state().resources.bassline, 4.);
            assert_eq!(sim.state().resources.chorus, 0.);
            assert!(send(&mut sim, Enter));
            assert!(!road(&sim).active && !road(&sim).direct);
            assert_eq!(sim.state().chapter.as_ref().unwrap().scene, Scene::Arrival);
            let mut sim = resume(&sim);
            for denied in [Enter, Direct, Start, Go { from: 6, to: 5 }] {
                assert!(!send(&mut sim, denied));
            }
            assert_eq!(sim.state().resources.bassline, bass);
            assert_eq!(sim.state().resources.chorus, chorus);
            assert!(sim.apply(GameCommand::Tick { seconds: 5. }).accepted);
            assert!(sim.state().resources.bassline > bass);
        }
    }

    #[test]
    fn no_other_command_or_clock_advance_before_arrival() {
        let mut sim = walk(&[2, 7]);
        let before = sim.state().clone();
        assert!(sim.chapter_offers().unwrap().is_empty());
        assert!(sim.command_availability().is_empty());
        assert_eq!(sim.can_tick(1.), Err(BlockerKind::MissingRequirement));
        assert!(field::plans(sim.state()).is_none());
        for command in [
            GameCommand::RunOfflineCatchup {
                elapsed_seconds: 86400.,
            },
            GameCommand::Tick { seconds: 180. },
            GameCommand::SpendBassline { amount: 2. },
            GameCommand::CompletePreArrivalRoute,
            GameCommand::ResetRun,
            chapter(Action::Begin),
            chapter(Action::Play),
            chapter(Action::Tune),
            chapter(Action::Field(field::Command::Recall)),
            chapter(Action::Crossing(Start)),
            chapter(Action::Crossing(Enter)),
            chapter(Action::Crossing(Go { from: 9999, to: 7 })),
        ] {
            assert!(!sim.apply(command).accepted);
            assert_eq!(sim.state(), &before);
        }
        let mut restored = resume(&sim);
        assert!(send(&mut restored, Go { from: 7, to: 5 }));
        assert_eq!(road(&restored).visited, [0, 2, 7, 5]);
    }

    #[test]
    fn direct_at_every_stop_matches_legacy_idle_start() {
        let mut legacy = Simulation::new();
        assert!(legacy.apply(chapter(Action::Begin)).accepted);
        // Initial discovery events belong to Begin or Start only. Compare
        // the persistent state after the crossing commands consume them.
        legacy.state_mut().events.clear();
        let mut sim = walk(&[]);
        for to in [0, 1, 2, 7, 5, 3, 4, 6] {
            if to != 0 {
                let from = road(&sim).at;
                assert!(send(&mut sim, Go { from, to }));
            }
            let mut skip = sim.clone();
            assert!(send(&mut skip, Direct));
            assert!(road(&skip).direct);
            assert_eq!(road(&skip).trail, road(&sim).trail);
            assert_eq!(road(&skip).visited, road(&sim).visited);
            assert!(!send(&mut skip, Enter));
            skip.state_mut().chapter.as_mut().unwrap().crossing = None;
            assert_eq!(skip.state(), legacy.state());
        }
    }

    #[test]
    fn trail_is_bounded_and_import_cannot_redraw_exits() {
        let mut sim = walk(&[1, 3, 4]);
        for _ in 0..200 {
            assert!(send(&mut sim, Go { from: 4, to: 5 }));
            assert!(send(&mut sim, Go { from: 5, to: 4 }));
        }
        let mut raw: serde_json::Value =
            serde_json::from_str(&crate::export_save(sim.state()).unwrap()).unwrap();
        let crossing = &mut raw["chapter"]["crossing"];
        assert_eq!(crossing["trail"].as_array().unwrap().len(), TRAIL_LIMIT);
        crossing["paths"][4] = serde_json::json!([0]);
        let mut loaded = Simulation::from_state(crate::import_save(&raw.to_string()).unwrap());
        assert_eq!(road(&loaded), road(&sim));
        assert_eq!(road(&loaded).visited, [0, 1, 3, 4, 5]);
        assert!(!send(&mut loaded, Go { from: 4, to: 0 }));
        assert!(send(&mut loaded, Go { from: 4, to: 6 }));
        assert!(send(&mut loaded, Enter));
        assert_eq!(loaded.state().resources.chorus, 2.);
        assert_eq!(loaded.state().resources.bassline, 7.);
    }

    #[test]
    fn old_chapter_saves_and_tuning_never_replay_crossing() {
        for crossed in [false, true] {
            let mut sim = if crossed {
                let mut s = walk(&[2, 7, 5, 4, 6]);
                assert!(send(&mut s, Enter));
                s
            } else {
                let mut s = Simulation::new();
                assert!(s.apply(chapter(Action::Begin)).accepted);
                let slot = crate::export_save(s.state()).unwrap();
                assert!(!slot.contains("\"crossing\""));
                s
            };
            let history = sim.state().chapter.as_ref().unwrap().crossing.clone();
            for command in [
                chapter(Action::Play),
                chapter(Action::Restore),
                GameCommand::Tick { seconds: 100. },
                chapter(Action::Recruit),
                GameCommand::Tick { seconds: 300. },
                chapter(Action::Travel),
                chapter(Action::Cross),
                chapter(Action::Listen),
                chapter(Action::Share),
            ] {
                assert!(sim.apply(command).accepted);
            }
            let mut restored = resume(&sim);
            let before = restored.state().clone();
            assert!(!send(&mut restored, Start));
            assert_eq!(restored.state(), &before);
            assert!(restored.apply(chapter(Action::Tune)).accepted);
            let c = restored.state().chapter.as_ref().unwrap();
            assert_eq!(c.crossing, history);
            assert_eq!(c.cycle, 2);
            assert_eq!(restored.state().resources.chorus, 0.);
            assert_eq!(
                restored.state().resources.bassline,
                4. + f64::from(c.memory)
            );
            assert!(!send(&mut restored, Enter));
            assert!(restored.apply(chapter(Action::Play)).accepted);
        }
    }
}
