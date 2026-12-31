//! Local acoustic survey. Physical rings share one impedance budget. A ridge
//! can be expensive without blocking line of sight. A mountain does both.
use super::{Campaign, GameState, Scene};
use crate::game_data::tile_def;
use crate::state::{HexState, HexVisualState, cube_distance};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;

#[path = "road_weights.rs"]
mod road_weights;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Relay(usize),
    Walk { cell: usize, exposed: bool },
    Recall,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Field {
    pub relays: Vec<usize>,
    pub powered: Vec<usize>,
    pub layers: Vec<u8>,
    pub costs: [f64; 7],
    pub walk: Option<Walk>,
    /// Manual travel uses persistent positions, not an idle search timer.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub position: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub local: Option<usize>,
    pub finds: Vec<usize>,
    pub last: Option<Report>,
    pub endurance: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Walk {
    path: Vec<usize>,
    cursor: usize,
    progress: f64,
    returning: bool,
    exposed: bool,
    cargo: u32,
    forced: bool,
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    pub cell: usize,
    pub forced: bool,
    pub cargo: u32,
}

fn dist(a: &HexState, b: &HexState) -> u8 {
    cube_distance(a.q, a.r, b.q, b.r)
}
fn blocked(cell: &HexState) -> bool {
    tile_def(&cell.tile_id).is_none_or(|t| t.is_blocker)
}

// Round interpolated cube coordinates by repairing the largest rounding
// error. Nudge edge ties consistently, independent of direction of travel.
fn visible(a: &HexState, b: &HexState, walls: &[(i8, i8)]) -> bool {
    let n = dist(a, b);
    for i in 1..n {
        let t = f64::from(i) / f64::from(n);
        let x = f64::from(a.q) * (1. - t) + f64::from(b.q) * t + 1e-6;
        let y = f64::from(a.r) * (1. - t) + f64::from(b.r) * t + 1e-6;
        let z = -x - y;
        let (mut q, mut r) = (x.round(), y.round());
        let (dx, dy, dz) = ((q - x).abs(), (r - y).abs(), (z.round() - z).abs());
        if dx > dy && dx > dz {
            q = -r - z.round()
        } else if dy > dz {
            r = -q - z.round()
        }
        if walls.contains(&(q as i8, r as i8)) {
            return false;
        }
    }
    true
}

impl Field {
    pub(crate) fn location(&self, hexes: &[HexState]) -> Option<crate::state::HexCoordState> {
        if let Some(i) = self.position {
            let h = hexes.get(i)?;
            return Some(crate::state::HexCoordState::new(h.q, h.r));
        }
        let w = self.walk.as_ref()?;
        let h = hexes.get(*w.path.get(w.cursor)?)?;
        Some(crate::state::HexCoordState::new(h.q, h.r))
    }
    pub fn upkeep(&self) -> f64 {
        self.powered.len() as f64 * 0.012
    }

    pub fn cast(&mut self, hexes: &[HexState], ring: u8, chorus: f64, budget: f64) {
        let Some(base) = hexes.iter().position(|h| h.distance == 0) else {
            return;
        };
        let walls: Vec<_> = hexes
            .iter()
            .filter(|h| blocked(h))
            .map(|h| (h.q, h.r))
            .collect();
        let mut layers = vec![u8::MAX; hexes.len()];
        let illuminate = |layers: &mut [u8], source: usize| {
            let from = &hexes[source];
            for (i, h) in hexes.iter().enumerate() {
                let d = dist(from, h);
                if d < layers[i] && !blocked(h) && visible(from, h, &walls) {
                    // A relay's own cell still costs one unit of coverage.
                    layers[i] = if i == base { 0 } else { d.max(1) };
                }
            }
        };
        let costs = |layers: &[u8]| {
            let mut cost = [0.; 7];
            for (i, &k) in layers.iter().enumerate() {
                if k > 0 && k <= 6 {
                    cost[k as usize] += tile_def(&hexes[i].tile_id).unwrap().impedance
                }
            }
            cost
        };
        illuminate(&mut layers, base);
        self.powered.clear();
        // A chain needs a live connection all the way home. Keep the minimum
        // radius required by earlier links funded when adding a later relay.
        let mut minimum = 1;
        if chorus >= 1. && ring > 0 {
            for &i in &self.relays {
                let Some(&link) = layers.get(i) else { continue };
                if link > ring || link > 6 {
                    continue;
                }
                let mut candidate = layers.clone();
                illuminate(&mut candidate, i);
                let required = minimum.max(link);
                if costs(&candidate)[..=required as usize].iter().sum::<f64>() <= budget {
                    self.powered.push(i);
                    layers = candidate;
                    minimum = required;
                }
            }
        }
        self.costs = costs(&layers);
        self.layers = layers;
    }
}

// A single search tree per movement rule supplies both the route preview
// and the committed walk. Re-evaluate the same predicate at dispatch time.
pub(super) struct Routes {
    start: usize,
    previous: Vec<usize>,
}

// Rank equal-length, equally sheltered walks by the amount of road they
// follow. The six marked Bresme links count as complete tracks even where
// the present-day OSM survey no longer has a continuous way.
fn road(a: &HexState, b: &HexState) -> usize {
    let mut edge = [(a.q, a.r), (b.q, b.r)];
    edge.sort_unstable();
    if super::crossing::primary_road()
        .windows(2)
        .any(|p| p == edge)
    {
        return 100;
    }
    let [(q, r), (u, v)] = edge;
    if !(-6..=6).contains(&q) || !(-6..=6).contains(&r) {
        return 0;
    }
    let axis = if q == u {
        1
    } else if r == v {
        0
    } else {
        2
    };
    let key = ((q + 6) as usize * 13 + (r + 6) as usize) * 3 + axis;
    usize::from(road_weights::WEIGHTS[key])
}

impl Routes {
    pub(super) fn from_base(hexes: &[HexState], wild: bool) -> Option<Self> {
        let start = hexes.iter().position(|h| h.distance == 0)?;
        Self::from_cell(hexes, start, wild)
    }

    pub(super) fn from_cell(hexes: &[HexState], start: usize, wild: bool) -> Option<Self> {
        if blocked(hexes.get(start)?) {
            return None;
        }
        let mut previous = vec![usize::MAX; hexes.len()];
        let mut depth = vec![usize::MAX; hexes.len()];
        let mut quality = vec![(0usize, 0usize); hexes.len()];
        let mut open = VecDeque::from([start]);
        previous[start] = start;
        depth[start] = 0;
        while let Some(cell) = open.pop_front() {
            let steps = depth[cell] + 1;
            for (i, h) in hexes.iter().enumerate() {
                let sheltered = h.state == HexVisualState::Stabilized;
                if depth[i] < steps
                    || (!wild && !sheltered)
                    || dist(&hexes[cell], h) != 1
                    || blocked(h)
                {
                    continue;
                }
                // FIFO visits all parents at this depth before any child
                // departs. A better tie never requires a second enqueue.
                let (shelter, roads) = quality[cell];
                let candidate = (
                    shelter + usize::from(sheltered),
                    roads + road(&hexes[cell], h),
                );
                if depth[i] == usize::MAX {
                    open.push_back(i);
                }
                if steps < depth[i] || candidate > quality[i] {
                    depth[i] = steps;
                    quality[i] = candidate;
                    previous[i] = cell;
                }
            }
        }
        Some(Self { start, previous })
    }

    pub(super) fn path(&self, goal: usize) -> Option<Vec<usize>> {
        if goal == self.start || *self.previous.get(goal)? == usize::MAX {
            return None;
        }
        let mut path = vec![goal];
        let mut here = goal;
        while here != self.start {
            here = self.previous[here];
            path.push(here)
        }
        path.reverse();
        Some(path)
    }
}

fn cargo(hex: &HexState, exposed: bool) -> u32 {
    u32::from(hex.distance).div_ceil(2) + u32::from(exposed) * 2
}

/// Snapshot-only. No cached routes in saves. A lit endpoint can still be
/// isolated from the Studio, so prefer an entirely covered route if one exists.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    path: Vec<usize>,
    exposed: bool,
    seconds: u32,
    cargo: u32,
}

pub fn plans(s: &GameState) -> Option<Vec<Option<Plan>>> {
    if s.campaign
        .as_ref()?
        .crossing
        .as_ref()
        .is_some_and(|c| c.active)
    {
        return None;
    }
    let covered = Routes::from_base(&s.hexes, false)?;
    let open = Routes::from_base(&s.hexes, true)?;
    Some(
        s.hexes
            .iter()
            .enumerate()
            .map(|(i, hex)| {
                let (path, exposed) = match covered.path(i) {
                    Some(path) => (path, false),
                    None => (open.path(i)?, true),
                };
                Some(Plan {
                    seconds: (2. * PACE * (path.len() - 1) as f64) as u32,
                    cargo: cargo(hex, exposed),
                    path,
                    exposed,
                })
            })
            .collect(),
    )
}

pub fn apply(s: &mut GameState, c: &mut Campaign, command: Command) -> bool {
    let f = &mut c.field;
    match command {
        Command::Relay(i) => {
            if f.relays.contains(&i) {
                f.relays.retain(|&other| other != i);
            } else {
                if s.roster.total_crew == 0
                    || s.resources.chorus < 6.
                    || f.relays.len() > usize::from(c.chronicle.coils)
                    || s.hexes
                        .get(i)
                        .is_none_or(|h| h.distance == 0 || h.state != HexVisualState::Stabilized)
                {
                    return false;
                }
                s.resources.chorus -= 6.;
                f.relays.push(i);
            }
        }
        Command::Walk { cell, exposed } => {
            if f.walk.is_some()
                || f.position.is_some()
                || !s.roster.hero_assigned
                || !matches!(c.scene, Scene::Departure | Scene::Home | Scene::Retreat)
                || f.finds.contains(&cell)
            {
                return false;
            }
            let Some(path) = Routes::from_base(&s.hexes, exposed).and_then(|tree| tree.path(cell))
            else {
                return false;
            };
            if exposed
                && path
                    .iter()
                    .all(|&i| s.hexes[i].state == HexVisualState::Stabilized)
            {
                return false;
            }
            f.local = None;
            f.walk = Some(Walk {
                path,
                cursor: 0,
                progress: 0.,
                returning: false,
                exposed,
                cargo: 0,
                forced: false,
            });
            f.last = None;
            s.roster.hero_assigned = false;
        }
        Command::Recall => {
            let Some(w) = &mut f.walk else { return false };
            if w.returning {
                return false;
            }
            w.returning = true;
            w.progress = 0.;
            if w.cursor == 0 {
                f.walk = None;
                s.roster.hero_assigned = true;
            }
        }
    }
    true
}

const PACE: f64 = crate::exposure::GAME_HOUR_SECONDS;
pub fn tick(s: &mut GameState, c: &mut Campaign, mut seconds: f64, offline: bool) {
    let f = &mut c.field;
    let Some(w) = &mut f.walk else { return };
    // Unprotected expeditions wait for the player, even under March orders.
    if offline && w.exposed {
        return;
    }
    let Some(&destination) = w.path.last() else {
        return;
    };
    let endurance = f.endurance.max(1.);
    while seconds > 0. {
        let pace = if w.forced { 2. * PACE } else { PACE };
        let dt = (pace - w.progress).max(0.).min(seconds);
        seconds -= dt;
        w.progress += dt;
        if w.progress < pace {
            break;
        }
        w.progress = 0.;
        let source = w.path[w.cursor];
        let cost = |i: usize| {
            let h = &s.hexes[i];
            if h.state == HexVisualState::Stabilized {
                return 0.;
            }
            let shelter = tile_def(&h.tile_id).map_or(0., |t| t.shelter_ratio);
            PACE * (1. - shelter.clamp(0., 1.)) / endurance
        };
        if !w.returning {
            let next = w.path[w.cursor + 1];
            let back = w.path[1..=w.cursor].iter().map(|&i| cost(i)).sum::<f64>();
            if (!w.exposed && s.hexes[next].state != HexVisualState::Stabilized)
                || s.hero_survival.viral_load_ratio + cost(source) + cost(next) + back >= 1.
            {
                w.returning = true;
                w.forced = true;
            }
        }
        if w.returning {
            w.cursor = w.cursor.saturating_sub(1)
        } else {
            w.cursor += 1
        }
        let current = w.path[w.cursor];
        let cell = &s.hexes[current];
        s.hero_map = crate::state::HexCoordState::new(cell.q, cell.r);
        if w.exposed {
            let load = s.hero_survival.viral_load_ratio + cost(source);
            if load >= 1. && !w.forced {
                w.forced = true;
                w.returning = true;
                w.cargo = 0;
                s.hero_survival.echo_scars = s.hero_survival.echo_scars.saturating_add(1);
            }
            s.hero_survival.viral_load_ratio = load.min(0.999);
        }
        super::vision::visit(&mut c.diary, c.crossing.as_ref(), &s.hexes, current);
        c.vision.see_from_hero(s, s.hero_map);
        if current == destination {
            w.cargo = cargo(&s.hexes[current], w.exposed);
            w.returning = true;
        }
        if w.cursor == 0 {
            if w.cargo > 0 {
                c.memory = c.memory.saturating_add(w.cargo);
                f.finds.push(destination);
                // The hint comes home with the cargo. A preview or an
                // interrupted trip cannot chart a local water source.
                let h = &s.hexes[destination];
                c.discovery
                    .lead(destination, h.q, h.r, super::discovery::Source::Scout);
            }
            f.last = Some(Report {
                cell: destination,
                forced: w.forced,
                cargo: w.cargo,
            });
            f.walk = None;
            s.roster.hero_assigned = true;
            break;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn previews_cover_the_whole_path_and_use_real_travel_time() {
        let mut s = GameState::new();
        s.campaign = Some(Campaign::default());
        let target = s.hexes.iter().position(|h| h.distance == 2).unwrap();
        for hex in &mut s.hexes {
            hex.tile_id = "tile.plains_open".into();
            hex.state = HexVisualState::Stabilized;
        }
        let before = plans(&s).unwrap();
        let direct = before[target].as_ref().unwrap();
        assert!(!direct.exposed);
        assert_eq!((direct.seconds, direct.cargo), (240, 1));
        for h in &mut s.hexes {
            if h.distance == 1 {
                h.state = HexVisualState::Inactive;
            }
        }
        let after = plans(&s).unwrap();
        let crossing = after[target].as_ref().unwrap();
        assert!(crossing.exposed);
        assert_eq!(crossing.cargo, 3);
        assert_eq!(crossing.path, direct.path);
        let mut c = s.campaign.take().unwrap();
        s.roster.hero_assigned = true;
        c.scene = Scene::Departure;
        assert!(!apply(
            &mut s,
            &mut c,
            Command::Walk {
                cell: target,
                exposed: false
            }
        ));
        assert!(apply(
            &mut s,
            &mut c,
            Command::Walk {
                cell: target,
                exposed: true
            }
        ));
        assert_eq!(c.field.walk.as_ref().unwrap().path, crossing.path);
        tick(&mut s, &mut c, 100., true);
        assert_eq!(c.field.walk.as_ref().unwrap().cursor, 0);
        c.field.endurance = 1000.;
        tick(&mut s, &mut c, f64::from(crossing.seconds), false);
        assert_eq!(c.field.last.unwrap().cargo, crossing.cargo);
    }

    #[test]
    fn mountains_cast_shadows_and_a_powered_relay_brings_light_around_a_corner() {
        let mut s = GameState::new();
        let loc = |q, r| s.hexes.iter().position(|v| v.q == q && v.r == r).unwrap();
        let wall = loc(1, crate::state::BASE_R);
        let behind = loc(2, crate::state::BASE_R);
        let corner = loc(1, crate::state::BASE_R + 1);
        for hex in &mut s.hexes {
            hex.tile_id = "tile.plains_open".into();
        }
        s.hexes[wall].tile_id = "tile.mountain_wall".into();
        let mut f = Field::default();
        f.cast(&s.hexes, 4, 50., 200.);
        assert_eq!(f.layers[behind], 255);
        f.relays.push(corner);
        f.cast(&s.hexes, 4, 50., 200.);
        assert_eq!(f.powered, vec![corner]);
        assert_eq!(f.layers[behind], 1);
        assert_eq!(f.layers[wall], 255);
        f.cast(&s.hexes, 1, 50., 0.);
        assert!(f.powered.is_empty());
        assert_eq!(f.layers[behind], 255);
    }
}
