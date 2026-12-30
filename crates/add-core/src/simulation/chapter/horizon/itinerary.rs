//! A maximum of six actual crossings. The route preview does not move,
//! survey or reserve anything. Every leg pays its own toll at the point
//! of departure, even when continued under an explicit offline order.
use super::super::Orders;
use super::{Cell, GameState, Horizon, Simulation, grid, id, shelter, xy};
use serde::{Deserialize, Serialize};

pub const LENGTH: usize = 6;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Preview {
        at: Cell,
        path: [Cell; LENGTH],
        length: u8,
    },
    Go {
        at: Cell,
        night: bool,
    },
    Arrive {
        from: Cell,
        to: Cell,
        second: bool,
    },
    Halt,
    Answer {
        at: Cell,
        help: bool,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Event {
    Spokes,
    Sack,
    Wind,
    Ferryman,
    Hide,
    Chorus,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Reason {
    Waymark,
    Cancelled,
    Protection,
    Encounter,
    Gate,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Receipt {
    start: Cell,
    end: Cell,
    count: u8,
    away: u8,
    reason: Reason,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Walk {
    pub start: Cell,
    pub path: Vec<Cell>,
    pub index: u8,
    roads: u8,
    pub active: bool,
    pub night: bool,
    away: u8,
    pub pause: Option<Event>,
    /// True exactly while the Hero is halfway across the next edge.
    pub second: bool,
    halt: bool,
    /// Forecast for the complete shown walk. Range is [0,1).
    load: f64,
    /// The authority quotes the time for the next partial or whole leg.
    pub seconds: f64,
    pending: Option<Event>,
}

fn legal(s: &GameState, a: Cell, b: Cell) -> bool {
    a != b
        && usize::from(b) < grid::COUNT
        && grid::distance(a, b) == 1
        && grid::local(s, b).is_none()
        && grid::walkable(s, b)
}
fn paved(a: Cell, b: Cell) -> bool {
    (0..6)
        .find(|&n| grid::adjacent(a, n) == Some(b))
        .is_some_and(|n| {
            grid::data(a)[1] & (1 << n) != 0 || grid::data(b)[1] & (1 << ((n + 3) % 6)) != 0
        })
}
fn event(seed: u64, h: &Horizon, from: Cell, to: Cell) -> Option<Event> {
    let dest = h.reading(to);
    if dest.searched || dest.traveller {
        return None;
    }
    let terrain = grid::data(to);
    let mut x = (seed as u32) ^ ((seed >> 32) as u32) ^ (u32::from(from) << 16) ^ u32::from(to);
    x ^= u32::from(dest.visits).wrapping_mul(0x9e3779b9);
    // The same edge gets a different, still replayable encounter mix as the
    // expedition grows. Discoveries make local help more likely; victories
    // and repeat legs make the road less predictable.
    x ^= h.discoveries.wrapping_mul(0x85ebca6b);
    x ^= h.beaten.rotate_left(11);
    x ^= h.legs.wrapping_mul(0xc2b2ae35);
    x ^= u32::from(h.notes).rotate_left(7);
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    // Regional terrain shapes how often something interrupts the walk;
    // accumulated field notes tilt the result toward useful encounters.
    let regional = match terrain[0] {
        2 => 3,     // woodland
        3 => 2,     // settlement fringe
        5..=7 => 4, // wet ground and exposed banks
        _ => 0,
    };
    let rate = (if terrain[2] != 0 { 14 } else { 6 }) + regional + u32::from(h.discoveries.min(4))
        - u32::from(h.beaten.min(3));
    if x % 100 >= rate {
        return None;
    }
    let history = h
        .discoveries
        .saturating_add(u32::from(h.notes / 3))
        .saturating_add(h.beaten);
    let roll = (x / 100).wrapping_add(history) % 10;
    // Once the first survey is in the ledger, local stories enter the pool.
    // Always retain a free pass. The save holds the chosen encounter itself.
    if h.discoveries > 0 && roll < 4 {
        if terrain[2] != 0 {
            return Some(Event::Ferryman);
        }
        if h.beaten > 0 && terrain[0] == 2 {
            return Some(Event::Hide);
        }
        if h.notes >= 2 && dest.visits > 0 {
            return Some(Event::Chorus);
        }
    }
    Some(match roll {
        0..=3 => Event::Spokes,
        4..=7 => Event::Sack,
        _ => Event::Wind,
    })
}

impl Walk {
    fn dest(&self) -> Option<Cell> {
        self.path.get(usize::from(self.index)).copied()
    }
    fn schedule(&mut self, seed: u64, h: &Horizon, from: Cell, hour: f64) {
        self.pending = self.dest().and_then(|to| event(seed, h, from, to));
        self.seconds = if self.pending.is_some() {
            hour / 2.
        } else {
            hour
        };
    }
    fn receipt(self, at: Cell, reason: Reason) -> Receipt {
        Receipt {
            start: self.start,
            end: at,
            count: self.index,
            away: self.away,
            reason,
        }
    }
}
pub(super) fn restore(s: &mut GameState) {
    let Some(c) = s.chapter.as_ref() else { return };
    let h = &c.horizon;
    let Some(walk) = &h.walk else { return };
    let mut from = walk.start;
    let ok = c.automation
        && c.inventory.contains("item.postal_roll")
        && h.destination.is_some()
        && usize::from(from) < grid::COUNT
        && h.outside()
        && !c.equipment.active()
        && !c.depths.active()
        && h.task.is_none()
        && h.encounter.is_none()
        && walk.path.len() <= LENGTH
        && walk.dest().is_some()
        && (walk.seconds > 0. && walk.seconds <= 60.)
        && (walk.pause.is_none() || walk.second)
        && h.trail.last().copied()
            == (if walk.index == 0 {
                Some(walk.start)
            } else {
                walk.path.get(usize::from(walk.index) - 1).copied()
            })
        && walk.path.iter().all(|&b| {
            let allowed = legal(s, from, b);
            from = b;
            allowed
        });
    if !ok {
        s.chapter.as_mut().unwrap().horizon.walk = None
    }
}

impl Simulation {
    fn journey_hour(&self) -> f64 {
        self.balance().travel.hex_crossing_game_minutes * crate::exposure::GAME_HOUR_SECONDS / 60.
    }

    fn preview_walk(&self, at: Cell, steps: &[Cell]) -> Option<Walk> {
        let s = &self.state;
        let c = s.chapter.as_ref()?;
        let h = &c.horizon;
        if h.busy()
            || !h.outside()
            || !c.automation
            || !c.inventory.contains("item.postal_roll")
            || h.destination.is_none()
            || h.trail.last() != Some(&at)
            || id(s.hero_map) != Some(at)
            || steps.is_empty()
            || steps.len() > LENGTH
        {
            return None;
        }
        let hour = self.journey_hour();
        let budget = self.hero_outside_time_seconds_0_to_1();
        let mut load = s.hero_survival.viral_load_ratio;
        let mut path = Vec::new();
        let mut roads = 0;
        let mut from = at;
        for &to in steps {
            if !legal(s, from, to) || path.contains(&to) || to == at {
                return None;
            }
            let next = load + hour * (1. - shelter(xy(from))) / budget;
            // Keep at least one full exposed step in reserve. The Hero
            // never spends the single proving reprieve under an order.
            if crate::exposure::is_spent(next + hour / budget) {
                break;
            }
            load = next;
            if paved(from, to) {
                roads += 1
            }
            from = to;
            path.push(to);
            if Some(to) == h.destination {
                break;
            }
        }
        if path.is_empty() {
            return None;
        }
        let mut walk = Walk {
            start: at,
            path,
            index: 0,
            roads,
            active: false,
            night: false,
            away: 0,
            halt: false,
            second: false,
            pause: None,
            load,
            seconds: 0.,
            pending: None,
        };
        walk.schedule(s.rng_seed, h, at, hour);
        Some(walk)
    }
    pub(super) fn itinerary_command(&mut self, cmd: Command) -> bool {
        let at = match id(self.state.hero_map) {
            Some(x) => x,
            None => return false,
        };
        if let Command::Preview {
            at: origin,
            path,
            length,
        } = cmd
        {
            if at != origin || length as usize > LENGTH {
                return false;
            }
            let Some(w) = self.preview_walk(at, &path[..usize::from(length)]) else {
                return false;
            };
            let h = &mut self.state.chapter.as_mut().unwrap().horizon;
            h.walk = Some(w);
            h.receipt = None;
            return true;
        }
        let c = self.state.chapter.as_mut().unwrap();
        let h = &mut c.horizon;
        let Some(w) = &mut h.walk else { return false };
        match cmd {
            Command::Go { at: origin, night }
                if origin == at
                    && !w.active
                    && w.start == at
                    && (!night || c.orders == Orders::Patrol) =>
            {
                w.active = true;
                w.night = night;
            }
            Command::Halt if !w.active => {
                h.walk = None;
            }
            Command::Halt if !w.halt => {
                w.halt = true;
                w.night = false;
            }
            Command::Answer { at: origin, help }
                if at == origin && w.second && w.pause.is_some() =>
            {
                if !w.active || w.dest().is_none() {
                    return false;
                }
                if help {
                    match w.pause.unwrap() {
                        Event::Spokes if h.packs > 0 => {
                            h.packs -= 1;
                            h.notes = h.notes.saturating_add(2);
                        }
                        Event::Ferryman if h.notes >= 2 => {
                            h.notes -= 2;
                            h.packs = h.packs.saturating_add(2);
                        }
                        Event::Hide if h.packs > 0 => {
                            h.packs -= 1;
                            h.notes = h.notes.saturating_add(3);
                        }
                        Event::Chorus => {
                            h.notes = h.notes.saturating_add(1);
                        }
                        Event::Sack => {
                            h.packs = h.packs.saturating_add(1);
                        }
                        _ => return false,
                    }
                }
                w.pause = None;
            }
            Command::Arrive { from, to, second }
                if at == from
                    && w.active
                    && w.pause.is_none()
                    && w.dest() == Some(to)
                    && w.second == second =>
            {
                return self.advance_walk(false);
            }
            _ => return false,
        }
        true
    }
    fn advance_walk(&mut self, away: bool) -> bool {
        let Some(from) = id(self.state.hero_map) else {
            return false;
        };
        let hour = self.journey_hour();
        let Some(c) = &self.state.chapter else {
            return false;
        };
        let h = &c.horizon;
        let Some(w) = &h.walk else { return false };
        let Some(to) = w.dest() else { return false };
        if !w.active
            || w.pause.is_some()
            || !c.automation
            || h.task.is_some()
            || h.encounter.is_some()
            || away && (c.orders != Orders::Patrol || !w.night)
        {
            return false;
        }
        let leg = hour * if w.second { 0.5 } else { 1. };
        let exposure = leg * (1. - shelter(xy(from))) + hour;
        let limit = crate::exposure::is_spent(
            self.state.hero_survival.viral_load_ratio
                + exposure / self.hero_outside_time_seconds_0_to_1(),
        );
        let lost = !legal(&self.state, from, to)
            || self.hero_locked_by_survival()
            || self.state.hero_survival.exposure.fatal;
        let h = &mut self.state.chapter.as_mut().unwrap().horizon;
        let mut w = h.walk.take().unwrap();
        if lost || limit {
            h.receipt = Some(w.receipt(
                from,
                if lost {
                    Reason::Gate
                } else {
                    Reason::Protection
                },
            ));
            return true;
        }
        let seconds = if w.pending.is_some() || w.second {
            hour / 2.
        } else {
            hour
        };
        self.progress_chapter_journey(seconds);
        self.state.clock_seconds += seconds;
        if w.pending.is_some() {
            w.pause = w.pending.take();
            w.second = true;
            w.seconds = hour / 2.;
            self.state.chapter.as_mut().unwrap().horizon.walk = Some(w);
            return true;
        }
        self.horizon_enter(to);
        let s = &mut self.state;
        let h = &mut s.chapter.as_mut().unwrap().horizon;
        w.index += 1;
        if away {
            w.away += 1
        }
        if w.second {
            h.at(to).traveller = true;
        }
        w.second = false;
        if h.encounter.is_some() {
            h.receipt = Some(w.receipt(to, Reason::Encounter))
        } else if w.halt {
            h.receipt = Some(w.receipt(to, Reason::Cancelled))
        } else if w.dest().is_none() {
            h.receipt = Some(w.receipt(to, Reason::Waymark))
        } else {
            w.schedule(s.rng_seed, h, to, hour);
            h.walk = Some(w);
        }
        true
    }
    pub(in crate::simulation::chapter) fn away_walk(&mut self, dt: f64) {
        // No acceleration from opening many tiny saves. A one-second
        // real absence credits at most one standard 3 km crossing.
        for _ in 0..(dt.floor() as usize).min(LENGTH) {
            if !self.advance_walk(true) {
                break;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn terrain_and_field_history_shape_replayable_encounters() {
        let fresh = Horizon::default();
        let mut returning = fresh.clone();
        returning.discoveries = 4;
        returning.notes = 9;
        returning.beaten = 2;
        returning.legs = 5;
        let mut changed = false;
        for seed in 0..1024 {
            let first = event(seed, &fresh, 1, 2);
            assert_eq!(first, event(seed, &fresh, 1, 2));
            if first != event(seed, &returning, 1, 2) {
                changed = true;
                break;
            }
        }
        assert!(changed, "field history should affect seeded event outcomes");
    }
}
