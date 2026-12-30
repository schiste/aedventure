//! A read-only answer to "how far to the first light?" for the Hero sheet.
//! Walks, discoveries, survival and the emergency return keep their own rules.
//! We charge each departure as roam and horizon do. Prefer the shortest clock
//! first, then the least exposure within that time. Impedance buys coverage
//! and never substitutes for walking time.
use super::{
    GameState, Simulation,
    horizon::{
        self,
        grid::{self, Cell},
    },
    road,
};
use crate::{
    exposure,
    game_data::tile_def,
    state::{HexCoordState, HexVisualState},
};
use serde::Serialize;
use std::{cell::RefCell, cmp::Reverse, collections::BinaryHeap};

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Advice {
    Sheltered,
    CutOff,
    Route {
        first: HexCoordState,
        steps: u16,
        seconds: f64,
        /// Fraction of current protection left, before any reprieve.
        spare: f64,
    },
}

// Integer microseconds keep path and tie comparisons exact for the authored
// travel and shelter rates. The travel clock is currently uniform, but the
// graph accepts a distinct price per departure and invalidates on either cost.
const SCALE: f64 = 1_000_000.;
#[derive(Clone, Copy, Debug, Eq, PartialEq, Ord, PartialOrd)]
struct Cost {
    time: u64,
    exposed: u64,
}
impl Cost {
    const ZERO: Self = Self {
        time: 0,
        exposed: 0,
    };
    fn leg(time: u64, shelter: f64) -> Self {
        Self {
            time,
            exposed: (time as f64 * (1. - shelter.clamp(0., 1.))).round() as u64,
        }
    }
    fn plus(self, other: Self) -> Self {
        Self {
            time: self.time.saturating_add(other.time),
            exposed: self.exposed.saturating_add(other.exposed),
        }
    }
}

#[derive(Debug, PartialEq, Eq)]
struct Local {
    at: Cell,
    leg: Option<Cost>,
    safe: bool,
}

// The outer geography is compiled into the worker. Compare the exact mutable
// inputs in the Studio disk, including cell positions. No save ID or turn
// counter is needed. A second game on the same thread can safely reuse it.
#[derive(Debug, PartialEq, Eq)]
struct Map {
    hour: u64,
    home: Vec<Local>,
}
impl Map {
    fn read(s: &GameState, seconds: f64) -> Self {
        let hour = ((seconds * SCALE).round() as u64).max(1);
        let home = s
            .hexes
            .iter()
            .filter_map(|h| {
                let at = grid::id(HexCoordState::new(h.q, h.r))?;
                let leg = tile_def(&h.tile_id)
                    .filter(|t| !t.is_blocker && h.state != HexVisualState::Blocked)
                    .map(|t| Cost::leg(hour, t.shelter_ratio));
                Some(Local {
                    at,
                    leg,
                    safe: leg.is_some() && h.state == HexVisualState::Stabilized,
                })
            })
            .collect();
        Self { hour, home }
    }
}

#[derive(Debug, Clone, Copy)]
struct Way {
    cost: Cost,
    first: Cell,
    steps: u16,
    settled: bool,
}
impl Way {
    const UNKNOWN: Self = Self {
        cost: Cost {
            time: u64::MAX,
            exposed: u64::MAX,
        },
        first: Cell::MAX,
        steps: 0,
        settled: false,
    };
}

struct Search {
    map: Map,
    index: Vec<Cell>,
    ways: Vec<Way>,
    queue: BinaryHeap<Reverse<(Cost, Cell)>>,
}

impl Search {
    fn new(map: Map) -> Self {
        let mut index = vec![Cell::MAX; grid::COUNT];
        let mut ways = vec![Way::UNKNOWN; grid::COUNT];
        let mut queue = BinaryHeap::new();
        for (i, h) in map.home.iter().enumerate() {
            let slot = usize::from(h.at);
            index[slot] = i as Cell;
            if h.safe {
                ways[slot] = Way {
                    cost: Cost::ZERO,
                    first: h.at,
                    steps: 0,
                    settled: false,
                };
                queue.push(Reverse((Cost::ZERO, h.at)));
            }
        }
        Self {
            map,
            index,
            ways,
            queue,
        }
    }
    fn leg(&self, at: Cell) -> Option<Cost> {
        let local = self.index[usize::from(at)];
        if local != Cell::MAX {
            return self.map.home[usize::from(local)].leg;
        }
        // Outside the 127 authoritative home tiles the same immutable
        // land mask and departure shelter are used by horizon::Step.
        (grid::data(at)[0] != 0).then(|| Cost::leg(self.map.hour, horizon::shelter(grid::xy(at))))
    }
    // Reverse Dijkstra. Leave the wavefront ready for the next query. A
    // short walk near the rim should never require a scan of all France.
    fn find_cover(&mut self, from: Cell) -> Option<Way> {
        let wanted = usize::from(from);
        if self.ways.get(wanted)?.settled {
            return Some(self.ways[wanted]);
        }
        while let Some(Reverse((cost, here))) = self.queue.pop() {
            let current = &mut self.ways[usize::from(here)];
            if current.settled || current.cost != cost {
                continue;
            }
            current.settled = true;
            let steps = current.steps + 1;
            for face in 0..6 {
                let Some(to) = grid::adjacent(here, face) else {
                    continue;
                };
                let index = usize::from(to);
                if self.ways[index].settled {
                    continue;
                }
                let Some(departure) = self.leg(to) else {
                    continue;
                };
                let through = cost.plus(departure);
                if through < self.ways[index].cost {
                    self.ways[index] = Way {
                        cost: through,
                        first: here,
                        steps,
                        settled: false,
                    };
                    self.queue.push(Reverse((through, to)));
                }
            }
            if here == from {
                return Some(self.ways[wanted]);
            }
        }
        None
    }
}

thread_local! {
    static CACHE:RefCell<Option<Search>>=const{RefCell::new(None)};
}

fn shortest(map: Map, from: Cell) -> Option<Way> {
    CACHE.with(|store| {
        let mut search = store.borrow_mut();
        if search.as_ref().is_none_or(|s| s.map != map) {
            *search = Some(Search::new(map));
        }
        search.as_mut()?.find_cover(from)
    })
}

impl Simulation {
    pub(super) fn escape_advice(&self) -> Option<Advice> {
        let s = &self.state;
        let c = s.chapter.as_ref()?;
        let hero = &s.hero_survival;
        // An authored return, a dungeon or a forced detour is not a free
        // surface walk. Avoid quoting the last coordinate as a way out.
        if hero.exposure.fatal
            || hero.forced_return.is_some()
            || hero.return_journey_seconds > 0.
            || s.active_world_action.is_some()
            || c.field.walk.is_some()
            || road::at_caves(c)
            || c.depths.active()
            || c.horizon.busy()
            || c.discovery.run.is_some()
            || c.recorder.busy()
            || c.tenant.busy()
        {
            return None;
        }
        let from = grid::id(s.hero_map)?;
        if grid::local(s, from).is_some_and(|i| {
            s.hexes[i].state == HexVisualState::Stabilized && grid::walkable(s, from)
        }) {
            return Some(Advice::Sheltered);
        }
        let seconds =
            self.balance().travel.hex_crossing_game_minutes * exposure::GAME_HOUR_SECONDS / 60.;
        let Some(way) = shortest(Map::read(s, seconds), from) else {
            return Some(Advice::CutOff);
        };
        // Endurance, scars and the current load affect affordability, not
        // geometry. Always read them live, even on a cached answer.
        let spent = hero.viral_load_ratio
            + way.cost.exposed as f64 / SCALE / self.hero_outside_time_seconds_0_to_1();
        let spare = if exposure::is_spent(spent) {
            (1. - spent).min(0.)
        } else {
            1. - spent
        };
        Some(Advice::Route {
            first: grid::xy(way.first),
            steps: way.steps,
            seconds: way.cost.time as f64 / SCALE,
            spare,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::super::crossing;
    use super::*;
    use crate::game_data::{TILE_MOUNTAIN_WALL, TILE_PLAINS_OPEN};
    use crate::state::HexState;
    use std::collections::VecDeque;

    fn at(q: i8, r: i8) -> Cell {
        grid::id(HexCoordState::new(q, r)).unwrap()
    }
    fn field() -> Simulation {
        let mut sim = crossing::arrive(crossing::Command::Start);
        for h in &mut sim.state.hexes {
            h.tile_id = TILE_PLAINS_OPEN.into();
            h.state = HexVisualState::Inactive;
        }
        sim.state.hero_map = HexCoordState::new(0, 0);
        sim
    }
    fn hex(s: &mut Simulation, q: i8, r: i8) -> &mut HexState {
        s.state
            .hexes
            .iter_mut()
            .find(|h| h.q == q && h.r == r)
            .unwrap()
    }
    fn cost(map: &mut Map, cell: Cell, seconds: f64, shelter: f64) {
        let home = map.home.iter_mut().find(|h| h.at == cell).unwrap();
        home.leg = Some(Cost::leg((seconds * SCALE) as u64, shelter))
    }
    #[test]
    fn coverage_blockers_and_clock_invalidate_the_same_worker_cache() {
        let mut s = field();
        hex(&mut s, 0, 3).state = HexVisualState::Stabilized;
        let quote = |s: &Simulation, t| shortest(Map::read(&s.state, t), at(0, 0)).unwrap();
        assert_eq!(quote(&s, 60.).steps, 3);
        // Light from a relay need not be centred on the Studio.
        hex(&mut s, 0, 2).state = HexVisualState::Stabilized;
        let via = quote(&s, 60.);
        assert_eq!((via.first, via.steps), (at(0, 1), 2));
        assert_eq!(via.cost.time, 120_000_000);
        let done = || {
            CACHE.with(|cache| {
                cache
                    .borrow()
                    .as_ref()
                    .unwrap()
                    .ways
                    .iter()
                    .filter(|w| w.settled)
                    .count()
            })
        };
        let before = done();
        assert!(
            before < 127,
            "nearby shelter must not flood the whole atlas"
        );
        assert_eq!(quote(&s, 60.).cost, via.cost);
        assert_eq!(before, done());
        hex(&mut s, 0, 1).tile_id = TILE_MOUNTAIN_WALL.into();
        let detour = quote(&s, 60.);
        assert_ne!(detour.first, via.first);
        assert_eq!(detour.steps, 3);
        assert_eq!(quote(&s, 30.).cost.time, 90_000_000);
        hex(&mut s, 0, 1).tile_id = TILE_PLAINS_OPEN.into();
        hex(&mut s, 0, 1).state = HexVisualState::Blocked;
        assert_eq!(quote(&s, 30.).steps, 3);
        hex(&mut s, 0, 1).state = HexVisualState::Inactive;
        assert_eq!(quote(&s, 30.).steps, 2);
    }

    #[test]
    fn choose_clock_before_shelter_and_charge_the_departure_hex() {
        let mut s = field();
        hex(&mut s, 1, 1).state = HexVisualState::Stabilized;
        let mut map = Map::read(&s.state, 60.);
        let from = at(0, 0);
        cost(&mut map, from, 60., 0.25);
        cost(&mut map, at(1, 0), 60., 0.8);
        cost(&mut map, at(0, 1), 60., 0.0);
        cost(&mut map, at(1, 1), 180., 0.0);
        let route = shortest(map, from).unwrap();
        assert_eq!(route.first, at(1, 0));
        assert_eq!(
            route.cost,
            Cost {
                time: 120_000_000,
                exposed: 57_000_000
            }
        );
        let mut map = Map::read(&s.state, 60.);
        cost(&mut map, from, 60., 0.25);
        cost(&mut map, at(1, 0), 61., 0.8);
        cost(&mut map, at(0, 1), 60., 0.0);
        let route = shortest(map, from).unwrap();
        assert_eq!(route.first, at(0, 1));
        assert_eq!(
            route.cost,
            Cost {
                time: 120_000_000,
                exposed: 105_000_000
            }
        );
        // With the Studio as sole destination, it is faster to walk four
        // normal steps than three with one long departure.
        hex(&mut s, 1, 1).state = HexVisualState::Inactive;
        hex(&mut s, 0, 3).state = HexVisualState::Stabilized;
        let mut map = Map::read(&s.state, 60.);
        cost(&mut map, at(0, 1), 180., 0.);
        let detour = shortest(map, from).unwrap();
        assert_eq!((detour.steps, detour.cost.time), (4, 240_000_000));
        assert_ne!(detour.first, at(0, 1));
    }

    #[test]
    fn read_only_quote_charges_real_shelter_and_updates_injury_budget() {
        let mut s = field();
        hex(&mut s, 0, 1).state = HexVisualState::Stabilized;
        s.state.hero_survival.viral_load_ratio = 0.25;
        let get = |s: &Simulation| s.career_offer().unwrap().escape.unwrap();
        let before = serde_json::to_string(&s.state).unwrap();
        let Advice::Route {
            first,
            seconds,
            steps,
            spare,
        } = get(&s)
        else {
            panic!("missing escape plan")
        };
        assert_eq!(first, HexCoordState::new(0, 1));
        assert_eq!((steps, seconds), (1, 60.));
        let load = 60. * (1. - s.hero_shelter_ratio()) / s.hero_outside_time_seconds_0_to_1();
        assert!((spare - (0.75 - load)).abs() < 1e-10);
        assert_eq!(before, serde_json::to_string(&s.state).unwrap());
        s.state.hero_survival.viral_load_ratio = 1. - load;
        assert!(matches!(get(&s),Advice::Route{spare,..} if spare<=0.));
        s.state.hero_survival.viral_load_ratio = 0.999;
        assert!(matches!(get(&s),Advice::Route{spare,..} if spare<0.));
        s.state.hero_map = first;
        assert_eq!(get(&s), Advice::Sheltered);
        s.state.hero_survival.return_journey_seconds = 1.;
        assert!(s.career_offer().unwrap().escape.is_none());
        let dormant = crossing::arrive(crossing::Command::Prologue);
        assert!(dormant.career_offer().is_none());
    }

    #[test]
    fn no_cover_and_sealed_coasts_cannot_invent_a_step() {
        let mut s = field();
        assert_eq!(s.escape_advice(), Some(Advice::CutOff));
        hex(&mut s, 0, 3).state = HexVisualState::Stabilized;
        for (q, r) in grid::DIRECTIONS {
            hex(&mut s, q as i8, r as i8).state = HexVisualState::Blocked;
        }
        assert_eq!(s.escape_advice(), Some(Advice::CutOff));
        hex(&mut s, 0, 1).state = HexVisualState::Inactive;
        assert!(matches!(
            s.escape_advice(),
            Some(Advice::Route { steps: 3, .. })
        ));
    }

    #[test]
    fn all_reachable_surface_distances_match_an_independent_breadth_first_walk() {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert_eq!(s.state.hexes.len(), 127);
        for h in &mut s.state.hexes {
            if h.state != HexVisualState::Blocked {
                h.state = if h.distance <= 1 {
                    HexVisualState::Stabilized
                } else {
                    HexVisualState::Inactive
                };
            }
        }
        let mut known = vec![u16::MAX; grid::COUNT];
        let mut open = VecDeque::new();
        for h in &s.state.hexes {
            if h.state == HexVisualState::Stabilized {
                let cell = at(h.q, h.r);
                known[cell as usize] = 0;
                open.push_back(cell);
            }
        }
        while let Some(here) = open.pop_front() {
            for n in 0..6 {
                let Some(to) = grid::adjacent(here, n) else {
                    continue;
                };
                if known[to as usize] != u16::MAX || !grid::walkable(&s.state, to) {
                    continue;
                }
                known[to as usize] = known[here as usize] + 1;
                open.push_back(to);
            }
        }
        let mut tree = Search::new(Map::read(&s.state, 60.));
        let mut outside = 0;
        for (id, &distance) in known.iter().enumerate() {
            let here = id as Cell;
            let way = tree.find_cover(here);
            if distance == u16::MAX {
                assert!(way.is_none(), "unreachable {id}");
                continue;
            }
            if grid::local(&s.state, here).is_none() {
                outside += 1;
            }
            let way = way.unwrap();
            assert_eq!(way.steps, distance);
            assert_eq!(way.cost.time, u64::from(distance) * 60_000_000);
            if distance > 0 {
                assert_eq!(grid::distance(way.first, here), 1);
                assert_eq!(known[way.first as usize], distance - 1);
                assert!(grid::walkable(&s.state, way.first));
            }
        }
        eprintln!(
            "Verified {} atlas cells with {} reachable outside the home disk",
            grid::COUNT,
            outside
        );
        assert!(outside >= 25_000);
    }
}
