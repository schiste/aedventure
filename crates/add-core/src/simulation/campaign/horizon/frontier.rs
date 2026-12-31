//! Two connected feeding grounds. Only a visit settles their calendar.
//! The queue belongs to the field book and can wait through other encounters.
use super::{Cell, Campaign, GameState, Record};
use crate::state::HexCoordState;
use serde::{Deserialize, Serialize};

// The same immutable profile drives survey entry, local births and dispersal,
// the neighbouring river corridor, and surface combat strength.
struct Habitat {
    initial: [u8; 2],
    capacity: u8,
    fed: u8,
}
#[derive(Clone, Copy, PartialEq, Eq)]
enum Response {
    Feed,
    Migrate,
    Note,
    Repair,
    Ignore,
}
struct Incident {
    cost: u16,
    help: Response,
    leave: Response,
}

include!(concat!(env!("OUT_DIR"), "/frontier_world.rs"));

fn ground(at: Cell) -> Option<usize> {
    [APPROACH, KEEPER].iter().position(|&cell| cell == at)
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Book {
    pub pages: u32,
    pub(crate) keeper_return: bool,
    pub disc: bool,
    pub guardian: Option<bool>,
    pub wear: [u8; 2],
    pub drill: u8,
    pub backups: u8,
    pub colony: Option<Colony>,
}
impl Book {
    pub(super) fn empty(&self) -> bool {
        self == &Self::default()
    }
    pub(super) fn retune(&mut self) {
        if let Some(colony) = &mut self.colony {
            colony.epoch = 0;
            colony.queued = 0;
            colony.visit = None;
            colony.seen = [None; 2];
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Colony {
    epoch: u32,
    animals: [u8; 2],
    fed: [bool; 2],
    births: u16,
    migrated: u16,
    #[serde(default)]
    seen: [Option<u32>; 2],
    #[serde(default)]
    bridge: bool,
    pub queued: u8,
    pub visit: Option<(Cell, u32)>,
}
impl Colony {
    fn new(epoch: u32, habitat: &Habitat) -> Self {
        Self {
            epoch,
            animals: habitat.initial,
            fed: [false; 2],
            births: 0,
            migrated: 0,
            seen: [None; 2],
            bridge: false,
            queued: 0,
            visit: None,
        }
    }
    fn settle(&mut self, epoch: u32, habitat: &Habitat) {
        let age = epoch.saturating_sub(self.epoch);
        if age == 0 {
            return;
        }
        // A feeding intervention lasts one period. Thereafter every colony
        // settles in at most its maximum population in periods. A malformed
        // old save with a higher count is also bounded by its largest value.
        let limit = habitat.fed.max(self.animals[0]).max(self.animals[1]);
        for _ in 0..age.min(u32::from(limit) + 1) {
            for i in 0..2 {
                let target = if self.fed[i] {
                    habitat.fed
                } else {
                    habitat.capacity
                };
                if self.animals[i] > 0 && self.animals[i] < target {
                    self.animals[i] += 1;
                    self.births = self.births.saturating_add(1);
                } else if self.animals[i] > target {
                    self.animals[i] -= 1;
                    if self.animals[1 - i] < habitat.capacity {
                        self.animals[1 - i] += 1;
                    }
                    self.migrated = self.migrated.saturating_add(1);
                }
            }
            self.fed = [false; 2];
        }
        self.epoch = epoch;
    }
}
pub(super) fn visit(c: &mut Campaign, at: Cell, seconds: f64) {
    let Some(i) = ground(at) else { return };
    if c.horizon.trail.last().copied() != Some(at) {
        return;
    }
    // A previous 500 m survey or a copied scout report opens the census.
    if c.horizon.frontier.colony.is_none()
        && !c
            .horizon
            .records
            .iter()
            .any(|r| r.cell == APPROACH && r.finds.contains(&SECTION))
        && c.horizon.frontier.pages & OPEN_PAGE == 0
    {
        return;
    }
    let epoch = (seconds / PERIOD) as u32;
    let colony = c
        .horizon
        .frontier
        .colony
        .get_or_insert_with(|| Colony::new(epoch, &HABITAT));
    colony.settle(epoch, &HABITAT);
    if colony.seen[i] != Some(epoch) {
        // Keep the remaining decisions on the sheet when moving to the
        // next feeding ground. New observations wait behind rescue work.
        if colony.queued == 0 {
            colony.queued = u8::MAX >> (8 - INCIDENTS.len());
            colony.visit = Some((at, epoch));
            colony.seen[i] = Some(epoch);
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Read {
        at: Cell,
        page: u8,
    },
    Incident {
        at: Cell,
        issue: u8,
        epoch: u32,
        help: bool,
    },
    Elect {
        crank: bool,
    },
    Drill {
        round: u8,
        backup: bool,
    },
    Recover {
        side: u8,
    },
}

// Each offer is the disjunction of its clauses. Within a clause every
// named fact and the optional geographical predicate must hold together.
struct Clause {
    facts: u32,
    at: Option<Cell>,
    local: bool,
}
struct Grant {
    notes: u8,
    supplies: u8,
    memory: u8,
    record: bool,
    gift: bool,
}
struct Rule {
    requires: u32,
    group: u32,
    when: &'static [Clause],
    grant: Grant,
    cost: u8,
}
impl Rule {
    fn eligible(&self, pages: u32, facts: u32, records: &[Record], at: Cell) -> bool {
        pages & self.group == 0
            && pages & self.requires == self.requires
            && self.when.iter().any(|q| {
                facts & q.facts == q.facts
                    && q.at
                        .is_none_or(|site| site == at && surveyed(records, at, q.local))
            })
            && (!self.grant.gift || facts & FACT_DISC != 0)
    }
}
const RULES: &[Rule] = include!(concat!(env!("OUT_DIR"), "/frontier_rules.rs"));

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub available: u32,
    pub affordable: u32,
    pub home: bool,
    pub issue: Option<u8>,
    pub epoch: u32,
    pub recover: bool,
    pub copy_cost: u32,
    pub recut_cost: u32,
}
fn surveyed(records: &[Record], at: Cell, local: bool) -> bool {
    records.iter().any(|r| {
        r.cell == at
            && if local {
                !r.finds.is_empty()
            } else {
                r.surveyed
            }
    })
}
pub(super) fn offer(s: &GameState, c: &Campaign, at: Cell) -> Option<Offer> {
    let h = &c.horizon;
    if s.roster.total_crew == 0
        || c.crew_arrival > 0.
        || h.busy()
        || h.diverted
        || c.equipment.active()
    {
        return None;
    }
    let b = &h.frontier;
    let home = s.hero_map == HexCoordState::base() && !h.outside();
    let cave = s.hero_map == HexCoordState::survivor_cave();
    let scout = s.expeditions.total_dungeon_leads > 0;
    let mut facts = 0;
    for (flag, value) in [
        (FACT_HOME, home),
        (FACT_CAVE, cave),
        (FACT_SCOUT, scout),
        (FACT_RETURNED, b.keeper_return),
        (FACT_THRESHOLD, c.depths.heard_threshold()),
        (FACT_ARCHIVE, c.depths.heard_archive()),
        (FACT_ALPHA, c.recorder.alpha >= ALPHA),
        (
            FACT_TOUR,
            super::super::recorder::tour::full(&c.recorder.rooms),
        ),
        (FACT_DISC, b.disc && c.inventory.contains(DISC)),
        (FACT_NEEDLE, c.depths.needle_returned()),
        (FACT_PREMIERE, c.recorder.premiere == Some(true)),
        (FACT_GUARDIAN, b.guardian.is_some()),
        (FACT_REHEARSED, b.drill == 5),
    ] {
        if value {
            facts |= flag;
        }
    }
    let mut available = 0;
    let mut affordable = 0;
    for (i, rule) in RULES.iter().enumerate() {
        let bit = 1 << i;
        if b.pages & bit == 0 && rule.eligible(b.pages, facts, &h.records, at) {
            available |= bit;
            if c.town.supplies >= u32::from(rule.cost) {
                affordable |= bit
            }
        }
    }
    let field = b
        .colony
        .as_ref()
        .filter(|v| v.visit.is_some_and(|(cell, _)| cell == at) && v.queued != 0);
    if available == 0 && b.empty() && field.is_none() {
        return None;
    }
    let copy_cost = u32::from(COPY - u8::from(b.pages & COPYDISCOUNT != 0));
    let recut_cost = u32::from(RECUT - u8::from(b.pages & RECUTDISCOUNT != 0));
    Some(Offer {
        available,
        affordable,
        home,
        issue: field.map(|v| v.queued.trailing_zeros() as u8),
        epoch: field.and_then(|v| v.visit).map_or(0, |v| v.1),
        recover: home && b.keeper_return && c.town.supplies >= recut_cost,
        copy_cost,
        recut_cost,
    })
}
pub(super) fn act(c: &mut Campaign, at: Cell, o: Option<Offer>, cmd: Command) -> bool {
    let Some(o) = o else { return false };
    let h = &mut c.horizon;
    let b = &mut h.frontier;
    match cmd {
        Command::Read { at: here, page } => {
            let Some(rule) = RULES.get(usize::from(page)) else {
                return false;
            };
            if here != at || o.affordable & (1 << page) == 0 {
                return false;
            }
            b.pages |= 1 << page;
            c.town.supplies -= u32::from(rule.cost);
            let grant = &rule.grant;
            h.notes = h.notes.saturating_add(grant.notes.into());
            c.town.supplies = c.town.supplies.saturating_add(grant.supplies.into());
            c.memory = c.memory.saturating_add(grant.memory.into());
            if grant.record {
                c.inventory.insert(DISC.into());
                b.disc = true;
                b.wear = [DURABILITY; 2];
            } else if grant.gift {
                c.inventory.remove(DISC);
                b.disc = false;
            }
        }
        Command::Incident {
            at: here,
            issue,
            epoch,
            help,
        } => {
            if here != at || o.issue != Some(issue) || o.epoch != epoch {
                return false;
            }
            let Some(i) = ground(at) else { return false };
            let colony = b.colony.as_mut().unwrap();
            let Some(incident) = INCIDENTS.get(usize::from(issue)) else {
                return false;
            };
            let response = if help { incident.help } else { incident.leave };
            let cost = if !help || (response == Response::Repair && colony.bridge) {
                0
            } else {
                incident.cost
            };
            if h.packs < cost {
                return false;
            }
            h.packs -= cost;
            colony.queued &= !(1 << issue);
            match response {
                Response::Feed => colony.fed[i] = true,
                Response::Migrate => colony.displace(i, &HABITAT),
                Response::Note => h.notes = h.notes.saturating_add(1),
                Response::Repair => colony.bridge = true,
                Response::Ignore => (),
            }
        }
        Command::Elect { crank } => {
            if !o.home || b.pages & ELECTION == 0 || b.guardian.is_some() {
                return false;
            }
            b.guardian = Some(crank);
        }
        Command::Drill { round, backup } => {
            let Some(crank) = b.guardian else {
                return false;
            };
            if !o.home
                || round != b.drill
                || round >= 5
                || (backup && c.town.supplies < o.copy_cost)
            {
                return false;
            }
            let i = usize::from(!crank);
            if backup {
                c.town.supplies -= o.copy_cost;
                b.backups |= 1 << i;
            } else {
                b.wear[i] = b.wear[i].saturating_sub(1);
            }
            b.drill += 1;
        }
        Command::Recover { side } => {
            let i = usize::from(side);
            if i > 1 || !o.home || b.wear[i] != 0 || b.guardian.is_none() {
                return false;
            }
            if b.backups & (1 << i) != 0 {
                b.backups &= !(1 << i)
            } else if o.recover {
                c.town.supplies -= o.recut_cost
            } else {
                return false;
            }
            b.wear[i] = DURABILITY;
        }
    }
    true
}
pub(in crate::simulation::campaign) fn colony_size(c: &Campaign, at: Cell) -> Option<u8> {
    let i = ground(at)?;
    Some(c.horizon.frontier.colony.as_ref()?.animals[i].clamp(1, MAX_COLONY))
}

pub(super) fn flooded(c: &Campaign, a: Cell, b: Cell) -> bool {
    use super::super::engine::Weather;
    ((a == APPROACH && b == KEEPER) || (a == KEEPER && b == APPROACH))
        && c.horizon
            .frontier
            .colony
            .as_ref()
            .is_some_and(|v| !v.bridge)
        && matches!(
            c.world.forecast(APPROACH, 0.).weather,
            Weather::Downpour | Weather::Storm
        )
}

pub(in crate::simulation::campaign) fn disturb(c: &mut Campaign, at: Cell) {
    let Some(i) = ground(at) else { return };
    let Some(colony) = c.horizon.frontier.colony.as_mut() else {
        return;
    };
    colony.displace(i, &HABITAT);
}
impl Colony {
    fn displace(&mut self, i: usize, habitat: &Habitat) {
        if self.animals[i] > 0 && self.animals[1 - i] < habitat.fed {
            self.animals[i] -= 1;
            self.animals[1 - i] += 1;
            self.migrated = self.migrated.saturating_add(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        GameCommand, export_save, import_save,
        simulation::campaign::{
            Action, Simulation, crossing, horizon,
            horizon::grid,
            recorder::tour::{Part, Take},
        },
    };

    fn base() -> Simulation {
        let mut sim = crossing::arrive(crossing::Command::Start);
        sim.state.roster.total_crew = 2;
        sim
    }
    fn campaign(sim: &Simulation) -> &Campaign {
        sim.state.campaign.as_ref().unwrap()
    }
    fn cmd(sim: &mut Simulation, cmd: Command) -> bool {
        sim.apply(GameCommand::Campaign {
            action: Action::Horizon(horizon::Command::Frontier(cmd)),
        })
        .accepted
    }
    fn reload(sim: &Simulation) -> Simulation {
        Simulation::from_state(import_save(&export_save(&sim.state).unwrap()).unwrap())
    }
    fn read(sim: &mut Simulation, page: u8) -> bool {
        let at = grid::id(sim.state.hero_map).unwrap();
        cmd(sim, Command::Read { at, page })
    }
    fn resolve(c: &mut Campaign, s: &GameState, at: Cell, issue: u8, help: bool) -> bool {
        let q = offer(s, c, at);
        let epoch = q.as_ref().map_or(0, |v| v.epoch);
        act(
            c,
            at,
            q,
            Command::Incident {
                at,
                issue,
                epoch,
                help,
            },
        )
    }
    #[test]
    fn frontier_reconnaissance_is_remote_and_the_bank_pays_once_in_either_order() {
        for bank_first in [true, false] {
            let mut s = base();
            let position = s.state.hero_map;
            let now = s.state.clock_seconds;
            let stock = campaign(&s).town.supplies;
            assert!(!read(&mut s, 0));
            assert!(!read(&mut s, 1));
            if bank_first {
                s.state
                    .campaign
                    .as_mut()
                    .unwrap()
                    .horizon
                    .frontier
                    .keeper_return = true;
            }
            s.state.expeditions.total_dungeon_leads = 1;
            assert!(read(&mut s, 0));
            let mut s = reload(&s);
            assert!(!read(&mut s, 0));
            if !bank_first {
                assert!(!read(&mut s, 1));
                s.state
                    .campaign
                    .as_mut()
                    .unwrap()
                    .horizon
                    .frontier
                    .keeper_return = true;
            }
            assert!(read(&mut s, 1));
            assert!(!read(&mut s, 1));
            assert_eq!(campaign(&s).town.supplies, stock + 3);
            assert_eq!(s.state.hero_map, position);
            assert_eq!(s.state.clock_seconds, now);
            assert!(campaign(&s).horizon.trail.is_empty());
        }
    }
    #[test]
    fn frontier_entry_queues_one_incident_and_settles_migration_once() {
        let sim = base();
        let mut c = campaign(&sim).clone();
        c.horizon.trail.push(APPROACH);
        c.horizon.at(APPROACH).finds.push(37);
        visit(&mut c, APPROACH, 0.);
        let original = c.horizon.clone();
        let mut abandon = c.clone();
        assert!(!resolve(&mut c, &sim.state, APPROACH, 2, true));
        assert!(!resolve(&mut c, &sim.state, APPROACH, 0, true));
        assert_eq!(c.horizon, original);
        c.horizon.packs = 2;
        assert!(resolve(&mut c, &sim.state, APPROACH, 0, true));
        assert!(resolve(&mut abandon, &sim.state, APPROACH, 0, false));
        let copy = serde_json::to_string(&c.horizon).unwrap();
        c.horizon = serde_json::from_str(&copy).unwrap();
        assert!(!resolve(&mut c, &sim.state, APPROACH, 0, true));
        for case in [&mut c, &mut abandon] {
            assert!(resolve(case, &sim.state, APPROACH, 1, true));
            assert!(resolve(case, &sim.state, APPROACH, 2, false));
            visit(case, APPROACH, 0.);
            assert_eq!(case.horizon.frontier.colony.as_ref().unwrap().queued, 0);
            visit(case, APPROACH, PERIOD);
            let projected = case.horizon.frontier.colony.clone();
            visit(case, APPROACH, PERIOD);
            assert_eq!(case.horizon.frontier.colony, projected);
        }
        let fed = c.horizon.frontier.colony.as_ref().unwrap();
        let empty = abandon.horizon.frontier.colony.as_ref().unwrap();
        assert_eq!(fed.births, 1);
        assert!(empty.migrated > 0);
        assert_ne!(fed.animals, empty.animals);
        let mut one = fed.clone();
        let mut many = one.clone();
        one.settle(4000, &HABITAT);
        for ix in 2..=4000 {
            many.settle(ix, &HABITAT)
        }
        assert_eq!(one, many);
    }
    #[test]
    fn frontier_flood_invalidates_a_quoted_crossing_until_the_bridge_is_repaired() {
        let mut s = base();
        let c = s.state.campaign.as_mut().unwrap();
        c.horizon.trail.push(APPROACH);
        c.horizon.at(APPROACH).finds.push(37);
        c.field.position = Some(0);
        s.state.roster.hero_assigned = false;
        s.state.hero_map = grid::xy(APPROACH);
        visit(c, APPROACH, 0.);
        let step = |sim: &Simulation| {
            sim.horizon_offer()
                .unwrap()
                .steps
                .into_iter()
                .find(|e| e.to == KEEPER)
                .unwrap()
        };
        for n in 0..2000 {
            s.state.campaign.as_mut().unwrap().world.elapsed = n as f64 * PERIOD;
            if !step(&s).flooded {
                break;
            }
        }
        let q = step(&s);
        assert!(q.allowed);
        for n in 0..2000 {
            s.state.campaign.as_mut().unwrap().world.elapsed = n as f64 * PERIOD;
            if step(&s).flooded {
                break;
            }
        }
        assert!(step(&s).flooded);
        assert!(
            !s.apply(GameCommand::Campaign {
                action: Action::Horizon(horizon::Command::Step {
                    from: APPROACH,
                    to: KEEPER,
                    limit: q.limit
                })
            })
            .accepted
        );
        assert_eq!(s.state.hero_map, grid::xy(APPROACH));
        let c = s.state.campaign.as_mut().unwrap();
        c.horizon.packs = 2;
        for (issue, help) in [(0, false), (1, false), (2, true)] {
            assert!(cmd(
                &mut s,
                Command::Incident {
                    at: APPROACH,
                    issue,
                    epoch: 0,
                    help
                }
            ));
        }
        assert!(step(&s).allowed);
        assert!(!step(&s).flooded);
    }
    #[test]
    fn frontier_publication_keeps_both_witnesses_and_funds_exactly_one_practice() {
        for page in [13, 14] {
            let mut s = base();
            let c = s.state.campaign.as_mut().unwrap();
            c.horizon.frontier.pages = (1 << 5) | (1 << 6);
            c.town.supplies = 4;
            assert!(read(&mut s, 7));
            assert!(read(&mut s, page));
            let mut s = reload(&s);
            assert!(!read(&mut s, 27 - page));
            let q = s.horizon_offer().unwrap().frontier.unwrap();
            assert_eq!(q.copy_cost, if page == 14 { 1 } else { 2 });
            assert_eq!(q.recut_cost, if page == 13 { 2 } else { 3 });
            assert_eq!(campaign(&s).horizon.frontier.pages & 96, 96);
        }
    }

    #[test]
    fn frontier_guardians_protect_different_originals_and_damaged_copies_have_two_recovery_paths() {
        for crank in [true, false] {
            let mut s = base();
            let c = s.state.campaign.as_mut().unwrap();
            c.recorder.rooms = vec![
                Take {
                    at: 10,
                    part: Part::Keys,
                },
                Take {
                    at: 11,
                    part: Part::Voice,
                },
                Take {
                    at: 12,
                    part: Part::Bass,
                },
            ];
            c.town.supplies = 1;
            assert!(!read(&mut s, 8));
            s.state.campaign.as_mut().unwrap().town.supplies = 6;
            assert!(read(&mut s, 8));
            assert!(campaign(&s).horizon.frontier.disc);
            assert!(campaign(&s).inventory.contains(DISC));
            assert!(read(&mut s, 9));
            assert!(!read(&mut s, 9));
            assert!(!campaign(&s).horizon.frontier.disc);
            assert!(!campaign(&s).inventory.contains(DISC));
            assert!(!cmd(&mut s, Command::Elect { crank }));
            // Ballot invitation is earned by the existing banked needle campaign.
            s.state.campaign.as_mut().unwrap().horizon.frontier.pages |= 1 << 10;
            assert!(cmd(&mut s, Command::Elect { crank }));
            assert!(!cmd(&mut s, Command::Elect { crank: !crank }));
            for round in 0..5 {
                let cmd0 = Command::Drill {
                    round,
                    backup: round == 0 && crank,
                };
                assert!(cmd(&mut s, cmd0));
                assert!(!cmd(&mut s, cmd0));
            }
            let mut s = reload(&s);
            let side = u8::from(!crank);
            assert_eq!(campaign(&s).horizon.frontier.wear[usize::from(crank)], 3);
            assert_eq!(campaign(&s).horizon.frontier.wear[side as usize], 0);
            if !crank {
                assert!(!cmd(&mut s, Command::Recover { side }));
                s.state
                    .campaign
                    .as_mut()
                    .unwrap()
                    .horizon
                    .frontier
                    .keeper_return = true;
            }
            assert!(cmd(&mut s, Command::Recover { side }));
            assert!(!cmd(&mut s, Command::Recover { side }));
            assert_eq!(campaign(&s).horizon.frontier.wear, [3, 3]);
            let h = campaign(&s).horizon.clone();
            assert_eq!(h.clone().retune().frontier, h.frontier);
        }
    }
    #[test]
    fn new_authored_timetable_offers_alternate_grants_and_one_irreversible_choice() {
        for page in [15, 16] {
            let mut s = base();
            s.state.expeditions.total_dungeon_leads = 1;
            assert!(!read(&mut s, page));
            assert!(read(&mut s, 0));
            s.state
                .campaign
                .as_mut()
                .unwrap()
                .horizon
                .frontier
                .keeper_return = true;
            assert!(read(&mut s, 1));
            let (stock, memory, notes) = (
                campaign(&s).town.supplies,
                campaign(&s).memory,
                campaign(&s).horizon.notes,
            );
            assert!(read(&mut s, page));
            let mut s = reload(&s);
            assert!(!read(&mut s, page));
            assert!(!read(&mut s, 31 - page));
            assert_eq!(campaign(&s).horizon.notes, notes + 1);
            assert_eq!(
                campaign(&s).town.supplies,
                stock + if page == 16 { 2 } else { 0 }
            );
            assert_eq!(campaign(&s).memory, memory + if page == 15 { 1 } else { 0 });
        }
    }

    #[test]
    fn alternate_habitats_settle_to_their_own_capacity_in_one_or_many_visits() {
        for capacity in 1..=8 {
            let alternate = Habitat {
                initial: [0, 14],
                capacity,
                fed: 16,
            };
            let mut one = Colony::new(0, &alternate);
            one.displace(1, &alternate);
            one.fed = [false, true];
            let mut stepped = one.clone();
            one.settle(500, &alternate);
            for epoch in 1..=500 {
                stepped.settle(epoch, &alternate);
            }
            assert_eq!(one, stepped);
            assert_eq!(one.animals, [capacity; 2]);
        }
    }
}
