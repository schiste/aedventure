//! Player-directed travel. Movement is charged in campaign turns, including
//! every departure, without fast-forwarding income, timers or rival orders.
use super::{GameState, Scene, Simulation, discovery, field::Routes, region, shore};
use crate::game_data::tile_def;
use crate::state::{HexCoordState, HexVisualState};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Discover {
        parent: usize,
        section: usize,
        verb: discovery::Verb,
    },
    Move {
        from: usize,
        cell: usize,
        exposed: bool,
        limit: bool,
        rescue: bool,
    },
    Local {
        parent: usize,
        from: usize,
        section: usize,
        exposed: bool,
        limit: bool,
    },
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Journey {
    pub path: Vec<usize>,
    seconds: f64,
    pub(super) exposed: bool,
    /// Would the journey spend the Hero's remaining known protection?
    pub(super) limit: bool,
    allowed: bool,
    pub(super) rescue: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RoutesNow {
    discovery: discovery::Offer,
    pub(super) from: usize,
    pub(super) routes: Vec<Option<Journey>>,
    trailhead: usize,
    sections: Vec<Option<Journey>>,
}

fn submerged(s: &GameState, cell: usize) -> Option<u64> {
    let h = s.hexes.get(cell)?;
    let xy = (h.q, h.r);
    if let Some((_, mask)) = shore::WATERSIDE.iter().find(|(pos, _)| *pos == xy) {
        return Some(*mask);
    }
    (region::ANCHORS.contains(&Some(xy)) || h.tile_id == "tile.river_shallows").then_some(0)
}

fn step_cost(s: &GameState, i: usize) -> f64 {
    let h = &s.hexes[i];
    if h.state == HexVisualState::Stabilized {
        return 0.;
    }
    1. - tile_def(&h.tile_id).map_or(0., |t| t.shelter_ratio.clamp(0., 1.))
}

// Six across places the parent centre between two local centres. Use the
// nearest dry section on the west side as the conventional entry point.
pub(super) fn local_routes(mask: u64, start: Option<usize>) -> (usize, Vec<Option<Vec<usize>>>) {
    let parts = shore::SECTIONS;
    let wet = |i: usize| mask & (1u64 << i) != 0;
    let origin = start
        .filter(|&i| i < parts.len() && !wet(i))
        .unwrap_or_else(|| {
            (0..parts.len())
                .filter(|&i| !wet(i))
                .min_by_key(|&i| {
                    let (q, r) = parts[i];
                    (i32::from(q) * 2 + i32::from(r) - 1).pow(2) + 3 * i32::from(r).pow(2)
                })
                .unwrap_or(0)
        });
    let mut routes = vec![None; parts.len()];
    if wet(origin) {
        return (origin, routes);
    }
    let mut queue = VecDeque::from([origin]);
    routes[origin] = Some(vec![origin]);
    while let Some(i) = queue.pop_front() {
        let (q, r) = parts[i];
        for (next, &(u, v)) in parts.iter().enumerate() {
            if wet(next) || routes[next].is_some() || crate::state::cube_distance(q, r, u, v) != 1 {
                continue;
            }
            let mut path = routes[i].clone().unwrap();
            path.push(next);
            routes[next] = Some(path);
            queue.push_back(next);
        }
    }
    (origin, routes)
}

impl Simulation {
    pub fn foot_routes(&self) -> Option<RoutesNow> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if c.tenant.busy()
            || c.recorder.busy()
            || c.horizon.outside()
            || c.horizon.busy()
            || self.crossing_active()
            || s.active_construction.is_some()
            || s.active_world_action.is_some()
            || s.hero_survival.return_journey_seconds > 0.
            || c.field.walk.is_some()
            || c.depths.active()
            || self.hero_locked_by_survival()
            || s.hero_survival.exposure.fatal
            || (!s.roster.hero_assigned && c.field.position.is_none())
            || !matches!(
                c.scene,
                Scene::Arrival
                    | Scene::Reply
                    | Scene::Departure
                    | Scene::Retreat
                    | Scene::Home
                    | Scene::Council
            )
        {
            return None;
        }
        let base = s.hexes.iter().position(|h| h.distance == 0)?;
        let from = c.field.position.unwrap_or(base);
        let covered = Routes::from_cell(&s.hexes, from, false)?;
        let open = Routes::from_cell(&s.hexes, from, true)?;
        let home = Routes::from_base(&s.hexes, true)?;
        let safe_home = Routes::from_base(&s.hexes, false)?;
        let back = |i| safe_home.path(i).or_else(|| home.path(i));
        let hour = self.crossing_units();
        let endurance = |health: &crate::exposure::ExposureState| self.hero_endurance_with(health);
        // Forecast the same order as progress_hero_survival: a departure
        // inside the Bubble can recover protection before the first wild
        // step. In particular a Hero just off the crossing is still tired.
        let forecast = |legs: &[usize], dt: f64, at: usize| {
            let mut health = s.hero_survival.exposure.clone();
            let mut spent = s.hero_survival.viral_load_ratio;
            let mut beyond = false;
            let mut charge = |i: usize, seconds: f64| {
                if s.hexes[i].state == HexVisualState::Stabilized {
                    let h = &s.hexes[i];
                    let rate = self.covered_recovery_per_unit(HexCoordState::new(h.q, h.r));
                    spent = (spent - seconds * rate).max(0.);
                } else {
                    spent += crate::exposure::cost(step_cost(s, i) * seconds, endurance(&health));
                    if crate::exposure::is_spent(spent) {
                        beyond = true;
                        crate::exposure::exhaust(&mut health);
                        spent = 0.;
                    }
                }
            };
            for &i in legs {
                charge(i, dt);
            }
            if let Some(path) = back(at) {
                for &i in path.iter().skip(1).rev() {
                    charge(i, hour);
                }
            }
            (beyond, health.fatal)
        };
        let routes = (0..s.hexes.len())
            .map(|i| {
                // Reverse the same path used to reserve the trip home, including
                // ties where several different shortest paths exist.
                let path = if i == base {
                    let mut p = back(from)?;
                    p.reverse();
                    p
                } else {
                    covered.path(i).or_else(|| open.path(i))?
                };
                let legs = path.len() - 1;
                let (limit, unsafe_trip) = forecast(&path[..legs], hour, i);
                let rescue = i == base && unsafe_trip;
                let exposed = path
                    .iter()
                    .any(|&j| s.hexes[j].state != HexVisualState::Stabilized);
                Some(Journey {
                    path,
                    seconds: legs as f64 * hour * if rescue { 2. } else { 1. },
                    exposed,
                    limit,
                    allowed: rescue || !unsafe_trip,
                    rescue,
                })
            })
            .collect();
        let (trailhead, paths) = submerged(s, from)
            .map(|mask| local_routes(mask, c.field.local))
            .unwrap_or_default();
        let sections: Vec<Option<Journey>> = paths
            .into_iter()
            .map(|p| {
                let path = p?;
                let legs = path.len() - 1;
                let seconds = legs as f64 * hour / 6.;
                let (limit, unsafe_trip) = forecast(&vec![from; legs], hour / 6., from);
                Some(Journey {
                    exposed: step_cost(s, from) > 0.,
                    limit,
                    allowed: !unsafe_trip,
                    rescue: false,
                    path,
                    seconds,
                })
            })
            .collect();
        let discovery = discovery::offer(
            s,
            from,
            if sections.is_empty() {
                discovery::WORLD
            } else {
                trailhead
            },
        );
        Some(RoutesNow {
            discovery,
            from,
            routes,
            trailhead,
            sections,
        })
    }

    pub(super) fn foot_command(&mut self, command: Command) -> bool {
        let Some(now) = self.foot_routes() else {
            return false;
        };
        if let Command::Discover {
            parent,
            section,
            verb,
        } = command
        {
            if now.from != parent
                || !discovery::act(&mut self.state, parent, section, verb, &now.discovery)
            {
                return false;
            }
            self.refresh_hero_survival_state();
            self.campaign_sync();
            return true;
        }
        if self
            .state
            .campaign
            .as_ref()
            .unwrap()
            .discovery
            .run
            .is_some()
        {
            return false;
        }
        let (trip, local) = match command {
            Command::Discover { .. } => unreachable!(),
            Command::Move {
                from,
                cell,
                exposed,
                limit,
                rescue,
            } => {
                let Some(Some(route)) = now.routes.get(cell) else {
                    return false;
                };
                if from != now.from
                    || limit != route.limit
                    || exposed != route.exposed
                    || rescue != route.rescue
                {
                    return false;
                }
                (route, false)
            }
            Command::Local {
                parent,
                from,
                section,
                exposed,
                limit,
            } => {
                let Some(Some(route)) = now.sections.get(section) else {
                    return false;
                };
                if parent != now.from
                    || from != now.trailhead
                    || section == from
                    || limit != route.limit
                    || exposed != route.exposed
                {
                    return false;
                }
                (route, true)
            }
        };
        if !trip.allowed {
            return false;
        }
        let step = trip.seconds / (trip.path.len() - 1) as f64;
        for &i in trip.path.iter().skip(1) {
            if !trip.rescue {
                self.progress_campaign_journey(step);
            } else {
                self.state.travel_time(step);
            }
            if !local {
                let (q, r) = (self.state.hexes[i].q, self.state.hexes[i].r);
                self.state.hero_map = HexCoordState::new(q, r);
                let c = self.state.campaign.as_mut().unwrap();
                if !trip.rescue {
                    super::vision::visit(&mut c.diary, c.crossing.as_ref(), &self.state.hexes, i);
                    self.reveal_hero_vision_at(q, r);
                }
            }
        }
        let dest = *trip.path.last().unwrap();
        let c = self.state.campaign.as_mut().unwrap();
        if local {
            for &section in &trip.path {
                c.discovery.walk(now.from, section);
            }
        } else if !trip.rescue {
            // A 3 km crossing visits only the trailhead, never all 46 cells.
            for &parent in trip.path.iter().skip(1) {
                let h = &self.state.hexes[parent];
                if discovery::world_only(h.q, h.r) {
                    c.discovery.walk(parent, discovery::WORLD);
                } else if parent == dest && c.discovery.charts >= 3 {
                    c.discovery
                        .lead(parent, h.q, h.r, discovery::Source::Tracking);
                }
            }
        }
        let f = &mut c.field;
        if local {
            f.local = Some(dest);
        } else {
            f.local = None;
            let home = self.state.hexes[dest].distance == 0;
            f.position = (!home).then_some(dest);
            self.state.roster.hero_assigned = home;
            if !home && !trip.rescue && trip.path.len() > 1 {
                super::recorder::arrival(&mut self.state, dest);
            }
            if trip.rescue {
                let survival = &mut self.state.hero_survival;
                survival.viral_load_ratio = 0.999;
                survival.echo_scars = survival.echo_scars.saturating_add(1);
            }
        }
        self.refresh_hero_survival_state();
        self.campaign_sync();
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        GameCommand,
        simulation::campaign::{Action, crossing},
    };
    fn apply(s: &mut Simulation, a: Action) -> bool {
        s.apply(GameCommand::Campaign { action: a }).accepted
    }
    fn arrive() -> Simulation {
        crossing::arrive(crossing::Command::Start)
    }
    fn id(s: &Simulation, q: i8, r: i8) -> usize {
        s.state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (q, r))
            .unwrap()
    }
    fn request(s: &Simulation, cell: usize) -> Action {
        let now = s.foot_routes().unwrap();
        let route = now.routes[cell].as_ref().unwrap();
        Action::Foot(Command::Move {
            from: now.from,
            cell,
            exposed: route.exposed,
            limit: route.limit,
            rescue: route.rescue,
        })
    }
    fn go(s: &mut Simulation, q: i8, r: i8) {
        let command = request(s, id(s, q, r));
        assert!(apply(s, command), "{command:?}");
        assert_eq!(s.state.hero_map, HexCoordState::new(q, r));
        assert!(s.state.discovered_cells.contains(&s.state.hero_map));
    }
    #[test]
    fn ten_days_of_rest_or_covered_walking_clear_a_full_load() {
        let mut s = arrive();
        assert!(!s.hero_beyond_the_field());
        assert_eq!(s.hero_recovery_time_seconds_1_to_0(), 240.);
        assert_eq!(s.hero_recovery_rate_multiplier(), 1.);
        let load = |s: &Simulation| s.state.hero_survival.viral_load_ratio;
        s.state.hero_survival.viral_load_ratio = 0.8;
        let mut waiting = Simulation::from_state(s.state.clone());
        waiting.progress_hero_survival(1., false);
        go(&mut s, 1, 3);
        assert!((load(&s) - load(&waiting)).abs() < 1e-10);
        assert!((load(&s) - (0.8 - 1. / 240.)).abs() < 1e-10);
        let mut small = Simulation::from_state(waiting.state.clone());
        for _ in 0..6 {
            small.progress_campaign_journey(10.);
        }
        waiting.progress_hero_survival(1., true);
        assert!((load(&small) - load(&waiting)).abs() < 1e-10);
        waiting.state.hero_survival.viral_load_ratio = 1.;
        waiting.progress_hero_survival(239., true);
        assert!((load(&waiting) - 1. / 240.).abs() < 1e-10);
        waiting.progress_hero_survival(1., false);
        assert!(load(&waiting) < 1e-10);
    }

    #[test]
    fn a_quiet_studio_can_be_left_and_returned_to_without_waking_it() {
        use crate::simulation::campaign::opening::Command::Investigate;
        let mut s = crossing::arrive(crossing::Command::Prologue);
        go(&mut s, 0, 2);
        assert!(!apply(&mut s, Action::Opening(Investigate)));
        assert!(!apply(&mut s, Action::Play));
        let mut s = Simulation::from_state(s.into_state());
        assert!(s.apply(GameCommand::Tick { seconds: 600. }).accepted);
        assert_eq!(s.state.hero_map, HexCoordState::new(0, 2));
        assert_eq!(s.state.bubble.field_budget, 0.);
        go(&mut s, 0, 3);
        assert_eq!(s.state.resources.bassline, 0.);
        assert!(!apply(&mut s, Action::Play));
        assert!(apply(&mut s, Action::Opening(Investigate)));
    }

    #[test]
    fn diary_follows_physical_legs_once_instead_of_sight_or_index_order() {
        let mut s = arrive();
        let lane = id(&s, 1, 3);
        let end = id(&s, 1, 4);
        let field = id(&s, 0, 4);
        // The lane is visible at arrival and has an unused stop ID on the
        // old paper map. Neither makes it an opening visit.
        assert!(s.state.discovered_cells.contains(&HexCoordState::new(1, 3)));
        let planned = request(&s, end);
        assert!(s.state.campaign.as_ref().unwrap().diary.is_empty());
        assert!(apply(&mut s, planned));
        assert!(!apply(&mut s, planned));
        assert_eq!(s.state.campaign.as_ref().unwrap().diary, [lane, end]);
        let mut s = Simulation::from_state(
            crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap(),
        );
        go(&mut s, 0, 3);
        go(&mut s, 0, 4);
        go(&mut s, 0, 3);
        go(&mut s, 1, 3);
        assert!(field < lane);
        assert_eq!(s.state.campaign.as_ref().unwrap().diary, [lane, end, field]);
    }

    #[test]
    fn maps_choose_the_better_road_without_purchasing_an_extra_turn() {
        let mut s = arrive();
        let home = id(&s, 0, 3);
        let lane = id(&s, 1, 3);
        let field = id(&s, 0, 4);
        let end = id(&s, 1, 4);
        // The earlier lexicographic branch has appreciably less surveyed road.
        assert!(field < lane);
        let routes = s.foot_routes().unwrap();
        let path = routes.routes[end].as_ref().unwrap();
        assert_eq!(path.path, [home, lane, end]);
        assert_eq!(path.seconds, 120.);
        assert!(path.exposed);
        assert_eq!(routes.routes[field].as_ref().unwrap().path, [home, field]);
        // A newly protected route still wins over an exposed road.
        s.state.hexes[field].state = HexVisualState::Stabilized;
        s.state.hexes[end].state = HexVisualState::Stabilized;
        let routes = s.foot_routes().unwrap();
        let protected = routes.routes[end].as_ref().unwrap();
        assert_eq!(protected.path, [home, field, end]);
        assert!(!protected.exposed);
        assert_eq!(protected.seconds, 120.);
    }

    #[test]
    fn manual_and_scout_routes_use_the_six_actual_bresme_legs() {
        let s = arrive();
        let target = id(&s, 6, 0);
        let road = crossing::corridor(&s.state);
        let paths = s.foot_routes().unwrap();
        let path = paths.routes[target].as_ref().unwrap();
        assert_eq!(path.seconds, 360.);
        assert_eq!(path.path, road);
        let scout = Routes::from_base(&s.state.hexes, true).unwrap();
        assert_eq!(scout.path(target).unwrap(), road);
        for pair in road.windows(2) {
            let a = &s.state.hexes[pair[0]];
            let b = &s.state.hexes[pair[1]];
            assert_eq!(crate::state::cube_distance(a.q, a.r, b.q, b.r), 1);
        }
    }

    #[test]
    fn a_quoted_walk_cannot_interrupt_a_hero_job_or_a_return() {
        let mut s = arrive();
        let move_out = request(&s, id(&s, 0, 2));
        s.state.hero_survival.return_journey_seconds = 1.;
        assert!(!apply(&mut s, move_out));
        s.state.hero_survival.return_journey_seconds = 0.;
        s.state.active_world_action = Some(crate::state::WorldAction {
            action_id: "opening".into(),
            total_seconds: 6.,
            remaining_seconds: 3.,
            hero_assigned_before: true,
            hero_role_id_before: String::new(),
        });
        assert!(!apply(&mut s, move_out));
        assert_eq!(s.state.hero_map, HexCoordState::base());
    }

    #[test]
    fn step_on_arrival_pays_time_without_harvesting_and_survives_reload() {
        let mut s = arrive();
        let start = s.state.clock_seconds;
        let bass = s.state.resources.bassline;
        let order = request(&s, id(&s, 0, 2));
        go(&mut s, 0, 2);
        assert!(!apply(&mut s, order));
        assert!(!apply(&mut s, Action::Play));
        assert!(!apply(&mut s, Action::Travel));
        assert!(!s.state.roster.hero_assigned);
        let mut s = Simulation::from_state(
            crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap(),
        );
        assert_eq!(s.state.hero_map, HexCoordState::new(0, 2));
        let load = s.state.hero_survival.viral_load_ratio;
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 1000.,
        });
        assert_eq!(load, s.state.hero_survival.viral_load_ratio);
        assert_eq!(s.state.hero_map, HexCoordState::new(0, 2));
        assert_eq!(s.state.clock_seconds, start + 105.);
        let after = s.state.resources.bassline;
        assert!(after >= bass);
        go(&mut s, 1, 2);
        go(&mut s, 0, 3);
        assert_eq!(s.state.clock_seconds, start + 225.);
        assert_eq!(s.state.resources.bassline, after);
        assert!(s.state.roster.hero_assigned);
        assert_eq!(s.state.roster.total_crew, 0);
    }
    #[test]
    fn survey_respects_local_water_clipping_and_world_walls() {
        let mut s = arrive();
        let now = s.foot_routes().unwrap();
        let start = s.state.clock_seconds;
        let h = s.state.hero_map;
        assert_eq!(now.sections.len(), 46);
        assert_eq!(now.trailhead, 22);
        let order = Action::Foot(Command::Local {
            parent: now.from,
            from: 22,
            section: 21,
            exposed: false,
            limit: false,
        });
        assert!(apply(&mut s, order));
        assert!(!apply(&mut s, order));
        assert_eq!(s.state.hero_map, h);
        assert_eq!(s.state.clock_seconds, start + 10.);
        assert!(s.state.campaign.as_ref().unwrap().diary.is_empty());
        assert_eq!(s.foot_routes().unwrap().trailhead, 21);
        assert!(now.routes[id(&s, -3, 4)].is_none());
        let target = id(&s, 0, 6);
        let (_, paths) = local_routes(submerged(&s.state, target).unwrap(), None);
        assert!(paths[26].is_none());
        assert!(paths.iter().flatten().all(|path| !path.contains(&26)));
        go(&mut s, 0, 2);
        assert!(s.state.campaign.as_ref().unwrap().field.local.is_none());
        assert!(s.foot_routes().unwrap().sections.is_empty());
    }
    #[test]
    fn distant_travel_charges_every_leg_and_never_opens_bresme_early() {
        let mut s = arrive();
        let start = s.state.clock_seconds;
        let target = id(&s, 6, 0);
        let now = s.foot_routes().unwrap();
        let route = now.routes[target].as_ref().unwrap();
        assert!(route.exposed && route.limit);
        assert_eq!(route.path.len(), 7);
        let false_claim = Command::Move {
            from: now.from,
            cell: target,
            exposed: false,
            limit: false,
            rescue: false,
        };
        assert!(!apply(&mut s, Action::Foot(false_claim)));
        go(&mut s, 6, 0);
        assert!(!apply(&mut s, Action::Travel));
        assert!(!apply(&mut s, Action::Recruit));
        assert_eq!(s.state.clock_seconds, start + 360.);
        assert!(!s.state.hero_survival.exposure.proving_restore_available);
        let mut s = Simulation::from_state(s.into_state());
        assert_eq!(s.state.hero_map, HexCoordState::survivor_cave());
        go(&mut s, 0, 3);
        assert_eq!(s.state.clock_seconds, start + 720.);
        assert!(s.state.campaign.as_ref().unwrap().diary.is_empty());
        assert!(!s.state.hero_survival.exposure.fatal);
    }
    #[test]
    fn lost_cover_needs_explicit_rescue_and_never_strands_the_hero() {
        let mut s = arrive();
        go(&mut s, 0, 2);
        let base = id(&s, 0, 3);
        let old = request(&s, base);
        let health = &mut s.state.hero_survival;
        health.exposure.proving_restore_available = false;
        health.viral_load_ratio = 0.999;
        let scars = health.echo_scars;
        assert!(!apply(&mut s, old));
        assert!(
            s.foot_routes().unwrap().routes[base]
                .as_ref()
                .unwrap()
                .rescue
        );
        let expected = s.state.campaign.as_ref().unwrap().world.elapsed
            + s.foot_routes().unwrap().routes[base]
                .as_ref()
                .unwrap()
                .seconds;
        go(&mut s, 0, 3);
        assert_eq!(s.state.campaign.as_ref().unwrap().world.elapsed, expected);
        assert_eq!(s.state.hero_survival.echo_scars, scars + 1);
        assert_eq!(s.state.hero_survival.viral_load_ratio, 0.999);
    }
}
