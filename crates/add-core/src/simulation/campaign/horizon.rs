//! The land beyond the first survey. The original disk still evaluates its
//! own Bubble, field jobs, 500 m sections and settlement roads. Outside it
//! retain only actual visits and actions. One hero, one axial position.
pub(super) mod archive;
pub(super) mod frontier;
pub(super) mod grid;
mod investigations;
pub mod itinerary;
pub(crate) mod ledger;
mod neighbourhood;
use super::engine::tasks;
use super::engine::{Entity, Outcome, rules};
use super::{Campaign, GameState, Scene, Simulation, opening, road, vision};
use crate::exposure;
use crate::state::HexCoordState;
use grid::{Cell, id, xy};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

type Site = (Cell, String, u8, u8);
fn sites() -> &'static [Site] {
    static ALL: OnceLock<Vec<Site>> = OnceLock::new();
    ALL.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/horizon-sites.json"
        ))
        .expect("checked expedition destinations")
    })
}
pub(super) fn reserved_for_story(at: Cell) -> bool {
    at == frontier::APPROACH || site(at).is_some()
}
fn site(cell: Cell) -> Option<&'static Site> {
    sites().iter().find(|p| p.0 == cell)
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Itinerary(itinerary::Command),
    Step {
        from: Cell,
        to: Cell,
        limit: bool,
    },
    Start {
        at: Cell,
        work: Work,
    },
    Answer {
        at: Cell,
        choice: u8,
    },
    Resolve {
        at: Cell,
        face: bool,
    },
    Train(Lesson),
    Inquiry(investigations::Command),
    Frontier(frontier::Command),
    Mark {
        at: Cell,
        destination: Option<Cell>,
    },
    Soundcheck(super::recorder::tour::Take),
    Local {
        at: Cell,
        from: usize,
        to: usize,
        limit: bool,
    },
    Search {
        at: Cell,
        section: usize,
    },
    Abandon {
        at: Cell,
    },
    Rescue {
        at: Cell,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Work {
    Investigate,
    Explore,
    Rest,
    Harvest,
    Trace,
    Lift,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Lesson {
    Sustain,
    Tempo,
    Theory,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Task {
    at: Cell,
    work: Work,
    total: f64,
    pub(super) left: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    reserved: Option<u16>,
}
impl tasks::Timed for Task {
    const EPS: f64 = 1e-8;
    fn remaining(&mut self) -> &mut f64 {
        &mut self.left
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Record {
    pub cell: Cell,
    pub visits: u16,
    /// Persistent local pressure from player encounters.
    pub disturbances: u16,
    #[serde(skip_serializing_if = "is_first_layer")]
    pub layer: u8,
    pub traveller: bool,
    pub surveyed: bool,
    pub searched: bool,
    pub solved: bool,
    pub settled: bool,
    pub attempts: u8,
    pub taken: u16,
    /// Quality of the most recent extraction at this cell (1–3).
    pub grade: u8,
    pub last: f64,
    pub stores: u8,
    pub finds: Vec<usize>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Horizon {
    /// Index in field.position remains the inner lip of this trail. The
    /// authoritative hero_map is always the last actual coordinate.
    pub trail: Vec<Cell>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub archive: Vec<archive::Clipping>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub walk: Option<itinerary::Walk>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub receipt: Option<itinerary::Receipt>,
    pub destination: Option<Cell>,
    pub records: Vec<Record>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub(crate) ledger: Option<ledger::Ledger>,
    /// Only actual addresses reached by an accepted 500 m walk. Sparse
    /// and independent of the large world ledger and paid search finds.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub addresses: Vec<usize>,
    pub section: Option<usize>,
    pub task: Option<Task>,
    pub encounter: Option<u8>,
    pub diverted: bool,
    pub packs: u16,
    pub notes: u16,
    pub tempo: u16,
    pub theory: u16,
    pub stamina: u16,
    pub beaten: u32,
    pub discoveries: u32,
    pub legs: u32,
    #[serde(skip_serializing_if = "investigations::Dossier::empty")]
    pub dossier: investigations::Dossier,
    #[serde(skip_serializing_if = "frontier::Book::empty")]
    pub frontier: frontier::Book,
}
impl Horizon {
    pub fn empty(&self) -> bool {
        self == &Self::default()
    }
    pub fn outside(&self) -> bool {
        !self.trail.is_empty()
    }
    pub fn busy(&self) -> bool {
        self.task.is_some() || self.encounter.is_some() || self.walk.is_some()
    }
    pub fn retune(mut self) -> Self {
        self.frontier.retune();
        self.walk = None;
        self.receipt = None;
        self.section = None;
        self.trail.clear();
        self.destination = None;
        self.task = None;
        self.encounter = None;
        self.diverted = false;
        self.packs = 0;
        for r in &mut self.records {
            r.last = 0.;
        }
        self
    }
    pub(super) fn at(&mut self, cell: Cell) -> &mut Record {
        if let Some(i) = self.records.iter().position(|v| v.cell == cell) {
            return &mut self.records[i];
        }
        self.records.push(Record {
            cell,
            ..Record::default()
        });
        self.records.last_mut().unwrap()
    }
    fn reading(&self, cell: Cell) -> Record {
        self.records
            .iter()
            .find(|v| v.cell == cell)
            .cloned()
            .unwrap_or(Record {
                cell,
                ..Record::default()
            })
    }
}

// Refreshing a save never mints discoveries. The origin and every breadcrumb
// must make a real dry path. A malformed trail falls back to its inner lip.
pub(in crate::simulation) fn restore(s: &mut GameState) {
    let Some(c) = &s.campaign else { return };
    let anchor = c
        .field
        .position
        .and_then(|i| s.hexes.get(i))
        .and_then(|h| id(HexCoordState::new(h.q, h.r)));
    let mut previous = anchor;
    let valid = !road::at_caves(c)
        && c.field.walk.is_none()
        && !c.crossing.as_ref().is_some_and(|x| x.active)
        && !opening::dormant(s)
        && c.horizon.trail.iter().all(|&cell| {
            let ok = previous.is_some_and(|p| grid::distance(p, cell) == 1)
                && grid::local(s, cell).is_none()
                && grid::walkable(s, cell);
            previous = Some(cell);
            ok
        });
    let c = s.campaign.as_mut().unwrap();
    let h = &mut c.horizon;
    if !valid {
        h.trail.clear();
        h.section = None;
        h.task = None;
        h.encounter = None;
    }
    if let Some(&to) = h.trail.last() {
        s.hero_map = xy(to);
        s.roster.hero_assigned = false;
    } else {
        h.encounter = None;
    }
    if h.task.as_ref().is_some_and(|t| {
        Some(t.at) != id(s.hero_map)
            || !t.total.is_finite()
            || !(0.0..=60.0).contains(&t.total)
            || !(0.0..=t.total).contains(&t.left)
            || t.reserved
                .is_some_and(|cost| cost > h.packs || cost > 1 || cost != 0 && t.work != Work::Rest)
    }) {
        h.task = None;
    }
    if h.destination.is_some_and(|dest| site(dest).is_none()) {
        h.destination = None;
    }
    c.equipment
        .repair_trail(h.trail.last().copied().filter(|_| h.encounter.is_some()));
    archive::repair(c);
    itinerary::restore(s);
    super::depths::restore(s);
    super::recorder::restore(s);
}
pub(in crate::simulation) fn valid_coordinate(coord: HexCoordState) -> bool {
    id(coord).is_some()
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Step {
    pub to: Cell,
    pub limit: bool,
    pub allowed: bool,
    pub road: bool,
    pub river: bool,
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub flooded: bool,
    pub seconds: f64,
    pub load: f64,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Job {
    work: Work,
    seconds: f64,
    cost: u16,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub at: Cell,
    pub outside: bool,
    pub steps: Vec<Step>,
    pub work: Vec<Job>,
    pub record: Record,
    pub stock: u8,
    pub harvest_grade: u8,
    pub forecast: super::engine::Forecast,
    pub harvest_cap: u8,
    pub puzzle: Option<u8>,
    pub hazard: u8,
    pub rescue: Option<f64>,
    pub level_cost: u16,
    pub can_march: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub find: Option<archive::Find>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reading: Option<investigations::Offer>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wilderness: Option<super::depths::Wilderness>,
    pub district: Option<neighbourhood::DistrictMap>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub frontier: Option<frontier::Offer>,
}

// The physical tile determines its stock. A closed cupboard cannot be
// re-opened for a fresh reward by navigating away or changing the clock.
fn collection(c: &Campaign) -> [u16; 6] {
    let mut value = [0; 6];
    for (_, item, kind, _) in sites() {
        if c.inventory.contains(item) {
            value[usize::from(*kind)] += 1;
        }
    }
    value
}
fn cap(at: Cell) -> u8 {
    match grid::data(at)[0] {
        2 | 3 => 4,
        6 | 7 => 3,
        _ => 2,
    }
}
fn stock(record: &Record, now: f64, saved: u16) -> u8 {
    if record.taken == 0 {
        return cap(record.cell);
    }
    let added = ((now - record.last).max(0.) / (360. - 30. * f64::from(saved))).floor() as u8;
    record.stores.saturating_add(added).min(cap(record.cell))
}
pub(in crate::simulation) fn shelter(at: HexCoordState) -> f64 {
    match id(at).map(grid::data).map(|d| d[0]) {
        Some(2) => 0.12,
        Some(3) => 0.18,
        Some(4) => 0.08,
        _ => 0.,
    }
}
fn is_first_layer(layer: &u8) -> bool {
    *layer == 0
}
fn hazard(at: Cell) -> u8 {
    site(at).map(|p| p.3).unwrap_or_default()
}
fn answer(n: u8) -> u8 {
    [1, 2, 0, 2, 1, 0][usize::from(n)]
}

impl Simulation {
    pub fn horizon_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        let h = &c.horizon;
        if c.tenant.busy()
            || c.recorder.busy()
            || self.crossing_active()
            || opening::dormant(s)
            || s.active_construction.is_some()
            || s.active_world_action.is_some()
            || s.hero_survival.return_journey_seconds > 0.
            || c.field.walk.is_some()
            || c.discovery.run.is_some()
            || c.depths.active()
            || s.hero_survival.exposure.fatal
            || self.hero_locked_by_survival()
            || !matches!(
                c.scene,
                Scene::Arrival
                    | Scene::Reply
                    | Scene::Departure
                    | Scene::Home
                    | Scene::Retreat
                    | Scene::Council
            )
        {
            return None;
        }
        let at = id(s.hero_map)?;
        let outside = h.outside();
        let mut steps = Vec::new();
        let mut work = Vec::new();
        let hour = self.crossing_units();
        let mut rescue = None;
        let current = h.reading(at);
        let kit = collection(c);
        let stock = stock(
            &current,
            c.world.elapsed,
            kit[3] + u16::from(archive::active(c, at, 6)) * 3,
        );
        let mut find = None;
        let mut puzzle = None;
        let level_cost = 3u16
            .saturating_add(h.tempo)
            .saturating_add(h.stamina)
            .saturating_add(h.theory);
        if !h.busy() && c.field.position.is_some() {
            for n in 0..6 {
                let Some(to) = grid::adjacent(at, n) else {
                    continue;
                };
                if !outside && grid::local(s, to).is_some() {
                    continue;
                }
                if !grid::walkable(s, to) {
                    continue;
                }
                let dest = grid::data(to);
                let from = grid::data(at);
                let mut protection = s.hero_survival.exposure.clone();
                let mut load = s.hero_survival.viral_load_ratio;
                if self.hero_beyond_the_field() {
                    load += hour * (1. - self.hero_shelter_ratio())
                        / self.hero_outside_time_seconds_0_to_1();
                } else {
                    load = (load - hour * self.covered_recovery_per_unit(s.hero_map)).max(0.);
                }
                let limit = exposure::is_spent(load);
                if limit {
                    exposure::exhaust(&mut protection);
                    load = 0.;
                }
                let road = from[1] & (1 << n) != 0 || dest[1] & (1 << ((n + 3) % 6)) != 0;
                let river = from[2] & (1 << n) != 0 || dest[2] & (1 << ((n + 3) % 6)) != 0;
                let flooded = frontier::flooded(c, at, to);
                steps.push(Step {
                    to,
                    limit,
                    allowed: !protection.fatal && !flooded,
                    flooded,
                    road,
                    river,
                    seconds: hour,
                    load,
                });
            }
            if outside && !steps.iter().any(|e| e.allowed) {
                rescue = Some(2. * hour * (h.trail.len() as f64));
            }
            if !h.diverted {
                // The scar speeds survey work. Each road crossing still costs an hour.
                let fast = (1.
                    + 0.08 * f64::from(h.tempo)
                    + 0.05 * f64::from(kit[1]) * (1. + 0.015 * f64::from(h.theory)))
                    / c.scars.scouting()
                    * if archive::active(c, at, 2) { 1.25 } else { 1. };
                if !current.surveyed {
                    work.push(Job {
                        work: Work::Investigate,
                        seconds: 5. / fast,
                        cost: 0,
                    });
                } else if !current.searched {
                    work.push(Job {
                        work: Work::Explore,
                        seconds: 10. / fast,
                        cost: 0,
                    });
                } else {
                    if !current.solved {
                        puzzle = site(at).map(|s| s.2);
                    }
                    if stock > 0 {
                        work.push(Job {
                            work: Work::Harvest,
                            seconds: c.world.harvest_time(
                                at,
                                kit[4],
                                archive::active(c, at, 1),
                                rich(at),
                            ) / fast,
                            cost: 0,
                        });
                    }
                    find = archive::project(c, at, &current, fast, &mut work);
                }
            }
            if current.surveyed && s.hero_survival.viral_load_ratio > 0. {
                // A resonant hand pump, installed in a cellar or culvert. A
                // missed ration here cannot strand the hero — he can scavenge.
                work.push(Job {
                    work: Work::Rest,
                    seconds: 12. / (1. + 0.12 * f64::from(h.stamina) + 0.1 * f64::from(kit[5])),
                    cost: u16::from(!archive::active(c, at, 0)),
                });
            }
        }
        let district = if !h.busy() && current.surveyed && !h.diverted {
            self.district(h, &current, hour)
        } else {
            None
        };
        let reading = investigations::offer(c, s.hero_map == HexCoordState::base());
        let wilderness = super::depths::wilderness_offer(s, c, at, &current);
        let can_march = outside
            && c.automation
            && h.destination.is_some()
            && !h.busy()
            && steps.first().is_some_and(|step| {
                !step.limit
                    && !exposure::is_spent(
                        step.load + hour / self.hero_outside_time_seconds_0_to_1(),
                    )
            });
        let after = work
            .iter()
            .find(|job| job.work == Work::Harvest)
            .map_or(0., |job| job.seconds);
        Some(Offer {
            at,
            outside,
            can_march,
            find,
            steps,
            work,
            reading,
            wilderness,
            district,
            frontier: frontier::offer(s, c, at),
            record: current,
            stock,
            forecast: c.world.forecast(at, 0.),
            harvest_cap: super::engine::harvest_cap(),
            harvest_grade: if stock > 0 {
                c.world
                    .harvest(at, kit[4], archive::active(c, at, 1), rich(at), after)
                    .0
                    .result as u8
            } else {
                0
            },
            puzzle,
            hazard: hazard(at),
            rescue,
            level_cost,
        })
    }
}

impl Simulation {
    pub(super) fn horizon_action(&mut self, command: Command) -> bool {
        let Some(offer) = self.horizon_offer() else {
            return false;
        };
        if let Command::Itinerary(cmd) = command {
            if !self.itinerary_command(cmd) {
                return false;
            }
            self.refresh_hero_survival_state();
            self.campaign_sync();
            return true;
        }
        let now = offer.at;
        let s = &mut self.state;
        let c = s.campaign.as_mut().unwrap();
        let kit = collection(c);
        let h = &mut c.horizon;
        match command {
            Command::Itinerary(_) => unreachable!(),
            Command::Step { from, to, limit } => {
                let Some(step) = offer
                    .steps
                    .iter()
                    .find(|e| e.to == to && e.allowed && e.limit == limit)
                else {
                    return false;
                };
                if from != now {
                    return false;
                }
                self.progress_campaign_journey(step.seconds);
                self.horizon_enter(to);
            }
            Command::Rescue { at } => {
                let Some(seconds) = offer.rescue else {
                    return false;
                };
                if at != now {
                    return false;
                }
                let Some(edge) = c.field.position.and_then(|i| s.hexes.get(i)) else {
                    return false;
                };
                let Some(target) = id(HexCoordState::new(edge.q, edge.r)) else {
                    return false;
                };
                s.travel_time(seconds);
                s.hero_survival.viral_load_ratio = 0.999;
                s.hero_survival.echo_scars = s.hero_survival.echo_scars.saturating_add(1);
                self.horizon_enter(target);
            }
            Command::Start { at, work } => {
                let Some(job) = offer.work.iter().find(|w| w.work == work) else {
                    return false;
                };
                if !tasks::schedule(
                    &mut h.task,
                    at == now && h.packs >= job.cost,
                    job.seconds,
                    || Task {
                        at,
                        work,
                        total: job.seconds,
                        left: job.seconds,
                        reserved: Some(job.cost),
                    },
                ) {
                    return false;
                }
            }
            Command::Abandon { at } => {
                if !tasks::cancel(&mut h.task, at == now) {
                    return false;
                }
            }
            Command::Resolve { at, face } => {
                let Some(kind) = h.encounter else {
                    return false;
                };
                if at != now {
                    return false;
                }
                // The player can refuse the hazard. It costs no time or
                // resources, but the site is inaccessible on this visit.
                if face {
                    let cost = if kind == 2 { 2 } else { 1 };
                    if h.packs < cost {
                        return false;
                    }
                    h.packs -= cost;
                    h.notes = h.notes.saturating_add(1);
                    h.beaten = h.beaten.saturating_add(1);
                    c.town.supplies = c
                        .town
                        .supplies
                        .saturating_add(u32::from(cost) + 1 + u32::from(kit[2]));
                } else {
                    h.diverted = true
                }
                h.encounter = None;
            }
            Command::Answer { at, choice } => {
                let Some(n) = offer.puzzle else { return false };
                if at != now || choice > 2 {
                    return false;
                }
                let r = h.at(at);
                if answer(n) == choice {
                    r.solved = true;
                    let special = site(at).unwrap();
                    c.inventory.insert(special.1.clone());
                    let value = u32::from(special.3) + 1;
                    c.memory = c.memory.saturating_add(value);
                    h.notes = h.notes.saturating_add(2);
                    h.packs = h.packs.saturating_add(value as u16);
                } else {
                    r.attempts = r.attempts.saturating_add(1);
                }
            }
            Command::Local {
                at,
                from,
                to,
                limit,
            } => {
                let Some(map) = offer.district else {
                    return false;
                };
                let Some(Some(route)) = map.paths.get(to) else {
                    return false;
                };
                if at != now
                    || from != map.here
                    || from == to
                    || !route.allowed
                    || limit != route.limit
                {
                    return false;
                }
                // Keep the 46 local slots scoped to their outer world cell.
                // Intermediate footsteps count, selecting an endpoint does not.
                for &slot in &route.path {
                    let address = usize::from(at) * 64 + slot;
                    if map.sites.contains(&slot) && !h.addresses.contains(&address) {
                        h.addresses.push(address);
                    }
                }
                h.section = Some(to);
                let seconds = route.seconds / (route.path.len() - 1) as f64;
                for _ in route.path.iter().skip(1) {
                    self.progress_campaign_journey(seconds);
                }
            }
            Command::Search { at, section } => {
                let Some(map) = offer.district else {
                    return false;
                };
                if at != now
                    || section != map.here
                    || !map.sites.contains(&section)
                    || offer.record.finds.contains(&section)
                {
                    return false;
                }
                h.at(at).finds.push(section);
                if at == frontier::APPROACH && section == frontier::SECTION {
                    c.equipment.trapped = true;
                }
                h.notes = h.notes.saturating_add(1);
                h.packs = h.packs.saturating_add(1);
                c.town.supplies = c.town.supplies.saturating_add(2);
                // Completing the entire local register adds a memory.
                if h.at(at).finds.len() == map.sites.len() {
                    c.memory = c.memory.saturating_add(1);
                }
                frontier::visit(c, at, s.clock_seconds);
            }
            Command::Soundcheck(take) => {
                if !super::recorder::tour::capture(s, now, take) {
                    return false;
                }
            }
            Command::Mark { at, destination } => {
                if h.busy() || at != now || !c.inventory.contains("item.postal_roll") {
                    return false;
                }
                if let Some(goal) = destination
                    && (goal == at
                        || (site(goal).is_none()
                            && !super::recorder::tour::listed(&c.inventory, goal))
                        || grid::data(goal)[0] == 0)
                {
                    return false;
                }
                h.destination = destination;
            }
            Command::Frontier(cmd) => {
                if !frontier::act(c, now, offer.frontier, cmd) {
                    return false;
                }
            }
            Command::Inquiry(inquiry) => {
                if !investigations::act(c, offer.reading, inquiry) {
                    return false;
                }
            }
            Command::Train(skill) => {
                if h.busy() || h.notes < offer.level_cost {
                    return false;
                }
                let stat = match skill {
                    Lesson::Sustain => &mut h.stamina,
                    Lesson::Theory => &mut h.theory,
                    Lesson::Tempo => &mut h.tempo,
                };
                if *stat == u16::MAX {
                    return false;
                }
                *stat += 1;
                if skill == Lesson::Sustain {
                    s.hero_survival.sustain = s.hero_survival.sustain.saturating_add(1);
                }
                h.notes -= offer.level_cost;
            }
        }
        self.refresh_hero_survival_state();
        self.campaign_sync();
        true
    }

    fn horizon_enter(&mut self, to: Cell) {
        let s = &mut self.state;
        let inner = grid::local(s, to);
        let c = s.campaign.as_mut().unwrap();
        let h = &mut c.horizon;
        c.field.local = None;
        h.receipt = None;
        h.section = None;
        if h.destination == Some(to) {
            h.destination = None;
        }
        h.legs = h.legs.saturating_add(1);
        h.diverted = false;
        c.equipment.won = None;
        c.equipment.defeat = None;
        c.equipment.retreat = None;
        if let Some(i) = inner {
            h.trail.clear();
            c.field.position = Some(i);
            vision::visit(&mut c.diary, c.crossing.as_ref(), &s.hexes, i);
        } else {
            // Close loops as the hero walks. An emergency stretcher must
            // retrace a real, passable path to the lip of the old survey.
            if let Some(k) = h.trail.iter().position(|v| *v == to) {
                h.trail.truncate(k + 1);
            } else {
                h.trail.push(to);
            }
            let r = h.at(to);
            r.visits = r.visits.saturating_add(1);
            let danger = hazard(to);
            let terrain = grid::data(to)[0];
            let roll = (u32::from(to) * 137
                + u32::from(r.visits) * 19
                + u32::from(s.hero_survival.echo_scars) * 11)
                % 101;
            // Split the old integer bucket so a 5% modifier on a 5/101
            // encounter does not round up to a full additional percentage point.
            let fraction =
                f64::from((u32::from(to) * 47 + u32::from(r.visits) * 127) % 1000) / 1000.;
            let chance = if terrain == 2 { 13. } else { 5. };
            if !r.searched
                && !r.settled
                && (danger > 0 || f64::from(roll) + fraction < chance * c.scars.encounters())
            {
                h.encounter = Some(if danger == 2 {
                    2
                } else if terrain == 2 || terrain == 1 {
                    3
                } else {
                    1
                });
            }
        }
        frontier::visit(c, to, s.clock_seconds);
        s.roster.hero_assigned = false;
        s.hero_map = xy(to);
    }
}

// These are active verbs. Bulk catch-up cannot complete one or secretly
// spend the pack on the closed side of a save boundary.
pub(super) fn tick(s: &mut GameState, c: &mut Campaign, dt: f64, offline: bool) {
    if !tasks::Permission::Active.allowed(offline, c.orders) || c.horizon.task.is_none() {
        return;
    }
    let kit = collection(c);
    let at = c.horizon.task.as_ref().unwrap().at;
    let bonus = |kind| archive::active(c, at, kind);
    let [boat, rooster, deck, pick, buoy, cups] = [0, 1, 3, 4, 6, 7].map(bonus);
    let h = &mut c.horizon;
    if id(s.hero_map) != Some(at) {
        tasks::cancel(&mut h.task, true);
        return;
    }
    let Some(Task {
        work, at, reserved, ..
    }) = tasks::advance(&mut h.task, dt)
    else {
        return;
    };
    let now = c.world.elapsed;
    match work {
        Work::Investigate => {
            if h.reading(at).surveyed {
                return;
            }
            h.at(at).surveyed = true;
            c.world.survey(at);
            h.notes = h.notes.saturating_add(1);
            h.packs = h.packs.saturating_add(1);
        }
        Work::Trace | Work::Lift => archive::finish(c, at, work),
        Work::Explore => {
            if h.reading(at).searched {
                return;
            }
            h.at(at).searched = true;
            if pick {
                archive::scrap(s);
            }
            if deck {
                h.notes = h.notes.saturating_add(1);
            }
            h.packs = h.packs.saturating_add(1);
            h.notes = h.notes.saturating_add(1);
            h.discoveries = h.discoveries.saturating_add(1);
            c.equipment.search(at, h.discoveries, &c.scars.effects());
            if h.discoveries == 1 {
                c.inventory.insert("item.postal_roll".into());
            }
            c.town.supplies = c.town.supplies.saturating_add(1 + u32::from(kit[0]));
            // An old waybill describes the next places. It is not a
            // protection boundary and it never starts a journey.
        }
        Work::Harvest => {
            let r = h.at(at);
            let held = stock(r, now, kit[3] + 3 * u16::from(buoy));
            if held == 0 {
                return;
            }
            r.stores = held - 1;
            r.taken = r.taken.saturating_add(1);
            r.last = now;
            // Specialists improve the yield grade, while regional terrain
            // gives wet and wooded cells a distinct extraction profile.
            let (calc, cause) = c.world.harvest(at, kit[4], rooster, rich(at), 0.);
            let grade = calc.result as u8;
            c.world.record(
                Outcome::Harvest(calc),
                vec![Entity::Hero, Entity::Cell(at)],
                vec![Entity::Hero],
                cause,
            );
            r.grade = grade;
            let value = u16::from(grade);
            h.packs = h.packs.saturating_add(value);
            c.town.supplies = c.town.supplies.saturating_add(u32::from(value));
        }
        Work::Rest => {
            let Some(packs) = h.packs.checked_sub(reserved.unwrap_or(u16::from(!boat))) else {
                return;
            };
            h.packs = packs;
            let healed = rules().heal(&mut s.hero_survival.wounds.wound_units_taken, cups);
            c.world.record(
                Outcome::Rest(healed),
                vec![Entity::Hero, Entity::Cell(at)],
                vec![Entity::Hero],
                None,
            );
            s.hero_survival.viral_load_ratio = 0.;
        }
    }
}

fn rich(at: Cell) -> bool {
    super::engine::rich_terrain(grid::data(at)[0])
}
#[cfg(test)]
fn extraction_grade(at: Cell, specialist: u16, regional: bool) -> u8 {
    super::engine::World::default()
        .harvest(at, specialist, regional, rich(at), 0.)
        .0
        .result as u8
}

#[cfg(test)]
mod tests;
