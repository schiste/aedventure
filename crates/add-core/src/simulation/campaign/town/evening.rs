//! The evening gathering runs after a paid shift. Households keep their day
//! jobs. The old Fire Pit ceremony provides the pair's work rhythm.
use super::{Campaign, Clockwork, Cost, GameState, HOUSEHOLDS, Town};
use crate::state::HexCoordState;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::sync::OnceLock;

pub(super) const WHISTLE: &str = "item.bouche_whistle";
pub(super) const GAUGE: &str = "item.needle_gauge";
const BOX: &str = "item.johnny_box";

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Project {
    #[default]
    Drill,
    Stylus,
    Ballot,
}
use Project::*;

impl Project {
    fn item(self) -> &'static str {
        match self {
            Drill => WHISTLE,
            Stylus => GAUGE,
            Ballot => BOX,
        }
    }
    fn target(self) -> u16 {
        match self {
            Drill => 320,
            Stylus => 560,
            Ballot => 740,
        }
    }
    fn ring(self) -> u8 {
        if self == Ballot { 2 } else { 1 }
    }
    fn cost(self) -> Cost {
        match self {
            Drill => Cost {
                food: 2,
                scrap: 2,
                ..Cost::default()
            },
            Stylus => Cost {
                scrap: 3,
                gears: 1,
                ..Cost::default()
            },
            Ballot => Cost {
                notes: 3,
                food: 2,
                ..Cost::default()
            },
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Order {
    Plan { project: Project, duo: [u8; 2] },
    Start { project: Project, duo: [u8; 2] },
    Cue,
    Repeat(u8),
    Branch(bool),
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Creed {
    Piaf,
    Brassens,
    Trenet,
    Brel,
    Lectromusic,
}

impl Creed {
    // The five-by-five cooperation table from crew-system.md §4.2.
    pub(super) fn echo(self, other: Self) -> i16 {
        const TABLE: [[i16; 5]; 5] = [
            [15, 5, -5, 5, -15],
            [5, 15, 5, -5, -5],
            [-5, 5, 15, 5, 5],
            [5, -5, 5, 15, -5],
            [-15, -5, 5, -5, 15],
        ];
        TABLE[self as usize][other as usize]
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Politics {
    Neutral,
    Opener,
    Digger,
    Earthbound,
    Traditionalist,
    Democrat,
}

impl Politics {
    pub(super) fn friction(self, other: Self) -> i16 {
        use Politics::*;
        match (self, other) {
            (Opener, Earthbound)
            | (Earthbound, Opener)
            | (Democrat, Traditionalist)
            | (Traditionalist, Democrat) => -5,
            _ => 0,
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Trait {
    Selection,
    Steady,
    Pitch,
    Apology,
    Service,
    Johnny,
    Arts,
    Lectured,
    Essential,
    Owl,
    Debate,
}
impl Trait {
    // Values apply to these gatherings only. Hidden habits are inert until
    // observed, so the preview can account for every point in the next shift.
    fn effect(self, project: Project, partner: Kin) -> i16 {
        use Trait::*;
        match (self, project) {
            (Selection, Drill) => 20,
            (Steady, Stylus) => 15,
            (Pitch, Drill) => 15,
            (Apology, Ballot) => 25,
            (Service, Stylus) => -15,
            (Johnny, Ballot) => -20,
            (Arts, Drill) => -10,
            (Lectured, _) if partner == Kin::Martinet => -10,
            (Essential, Drill) => 50,
            (Essential, _) => -25,
            (Owl, Stylus) => 15,
            (Owl, Drill) => -10,
            (Debate, Ballot) => 25,
            (Debate, Stylus) => -15,
            _ => 0,
        }
    }
    fn trigger(self) -> Option<Project> {
        match self {
            Self::Owl => Some(Stylus),
            Self::Essential => Some(Drill),
            Self::Debate => Some(Ballot),
            _ => None,
        }
    }
}

// A compact identifier keeps long absences allocation-free per household.
#[derive(Debug, Copy, Clone, PartialEq, Eq, Deserialize, Serialize)]
enum Kin {
    Lindquist,
    Lefebvre,
    Vidal,
    Bouche,
    Rousseau,
    Martinet,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
struct Household {
    kin: Kin,
    creed: Creed,
    politics: Politics,
    traits: [Trait; 3],
}

fn families() -> &'static [Household; HOUSEHOLDS] {
    static DATA: OnceLock<[Household; HOUSEHOLDS]> = OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/town-voices.json"
        ))
        .expect("eight authored household affiliations")
    })
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Voice {
    kin: Kin,
    creed: Creed,
    politics: Politics,
    traits: [Option<Trait>; 3],
    trigger: Project,
}

// A branch carries the household and generation who signed the letter.
// The signer remains in the Studio, even when the petition travels.
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(in crate::simulation::campaign) struct Witness {
    pub(in crate::simulation::campaign) household: u8,
    generation: u32,
    kin: Kin,
    creed: Creed,
    politics: Politics,
}
impl Witness {
    pub(in crate::simulation::campaign) fn diplomatic_affinity(self, other: Self) -> bool {
        self.creed.echo(other.creed) >= 5 && self.politics.friction(other.politics) >= 0
    }
}
impl Town {
    pub(in crate::simulation::campaign) fn witness(&self, seed: usize) -> Witness {
        let i = seed % self.population().clamp(1, HOUSEHOLDS);
        let voice = &families()[i];
        Witness {
            household: i as u8,
            generation: self.residents.get(i).map_or(1, |p| p.generation),
            kin: voice.kin,
            creed: voice.creed,
            politics: voice.politics,
        }
    }
}
fn visible(t: &Town, i: usize) -> [Option<Trait>; 3] {
    let p = &t.residents[i];
    let traits = families()[i].traits;
    [
        Some(traits[0]),
        (p.shifts_worked >= 3).then_some(traits[1]),
        p.disclosed.then_some(traits[2]),
    ]
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Pace {
    creed: i16,
    family: i16,
    politics: i16,
    habits: [i16; 2],
    branch: i16,
    rate: u16,
}

fn pace(t: &Town) -> Pace {
    let [a, b] = t.evening.duo.map(usize::from);
    let list = families();
    let left = &list[a];
    let right = &list[b];
    let creed = left.creed.echo(right.creed);
    let family = if left.kin == right.kin { 5 } else { 0 };
    let politics = left.politics.friction(right.politics);
    let habits = [(a, b), (b, a)].map(|(i, j)| {
        visible(t, i)
            .into_iter()
            .flatten()
            .map(|tr| tr.effect(t.evening.project, list[j].kin))
            .sum::<i16>()
    });
    let branch = if t.evening.branch == Some(false) {
        25
    } else {
        0
    };
    let rate = (100 + creed + family + politics + habits[0] + habits[1] + branch).max(10) as u16;
    Pace {
        creed,
        family,
        politics,
        habits,
        branch,
        rate,
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Hold {
    Cover,
    Escort,
    Whistle,
    Gauge,
    Materials,
    Reserves,
    Full,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
struct Receipt {
    project: Project,
    duo: [u8; 2],
    generation: [u32; 2],
    first: bool,
    supplies: u32,
    gears: u32,
    notes: u32,
    memory: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub(super) struct Evening {
    project: Project,
    duo: [u8; 2],
    active: bool,
    work: u16,
    cued: bool,
    repeats: u8,
    completed: [u32; 3],
    branch: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    signer: Option<Witness>,
    latest: Option<Receipt>,

    // The rest are projections. All authoritative decisions recalculate.
    voices: Vec<Voice>,
    pace: Pace,
    cost: Cost,
    target: u16,
    ring: u8,
    cue: u16,
    can_cue: bool,
    can_repeat: bool,
    found: [bool; 3],
    hold: Option<Hold>,
}
impl Default for Evening {
    fn default() -> Self {
        Self {
            project: Drill,
            duo: [0, 1],
            active: false,
            work: 0,
            cued: false,
            repeats: 0,
            completed: [0; 3],
            branch: None,
            signer: None,
            latest: None,
            voices: Vec::new(),
            pace: Pace::default(),
            cost: Cost::default(),
            target: 0,
            ring: 0,
            cue: 0,
            can_cue: false,
            can_repeat: false,
            found: [false; 3],
            hold: None,
        }
    }
}

impl Evening {
    pub(super) fn close_season(&mut self) {
        self.branch = None;
        self.signer = None;
    }

    pub(super) fn hidden(&self) -> bool {
        self.voices.is_empty()
    }
    pub(super) fn committed(&self, slot: u8) -> bool {
        self.busy() && self.duo.contains(&slot)
    }
    fn busy(&self) -> bool {
        self.active || self.repeats > 0
    }
}

fn valid(t: &Town, [a, b]: [u8; 2]) -> bool {
    a != b && usize::from(a.max(b)) < t.population() && t.population() <= HOUSEHOLDS
}

fn has_clockwork(t: &Town, items: &BTreeSet<String>) -> bool {
    t.tech.contains(&Clockwork) && items.contains(GAUGE)
}

// The first keepsake is valuable even with full bins. Repeat jobs wait until
// their full reward fits, and cannot use the next meal or the last spare gear.
fn hold(s: &GameState, t: &Town, items: &BTreeSet<String>, memory: u32) -> Option<Hold> {
    let e = &t.evening;
    let project = e.project;
    if e.duo.iter().any(|&i| t.residents[i as usize].escort) {
        return Some(Hold::Escort);
    }
    if s.bubble.reach_from_base < project.ring() {
        return Some(Hold::Cover);
    }
    if e.active {
        return None;
    }
    match project {
        Stylus if !items.contains(WHISTLE) => return Some(Hold::Whistle),
        Ballot if !items.contains(GAUGE) => return Some(Hold::Gauge),
        _ => {}
    }
    let cost = project.cost();
    if !cost.affordable(s, t) {
        return Some(Hold::Materials);
    }
    if e.repeats > 0 && (t.food - cost.food < t.population() as u32 || t.gears - cost.gears < 1) {
        return Some(Hold::Reserves);
    }
    if items.contains(project.item())
        && match project {
            Drill => t.supplies > 997,
            Stylus => t.notes > super::BIN - 3 || t.gears - cost.gears > super::BIN - 2,
            Ballot => memory == u32::MAX,
        }
    {
        return Some(Hold::Full);
    }
    None
}

fn can_cue(s: &GameState, c: &Campaign, t: &Town) -> bool {
    t.evening.active
        && !t.evening.cued
        && s.bubble.reach_from_base >= t.evening.project.ring()
        && s.hero_map == HexCoordState::base()
        && s.roster.hero_assigned
        && !super::super::road::at_caves(c)
}

pub(super) fn update(s: &GameState, c: &mut Campaign) {
    let eligible = can_cue(s, c, &c.town);
    let t = &mut c.town;
    // Untrusted projections from a save never select a participant.
    if !valid(t, t.evening.duo) {
        t.evening = Evening::default();
        if !valid(t, t.evening.duo) {
            return;
        }
    }
    if !has_clockwork(t, &c.inventory) || t.evening.repeats > 3 {
        t.evening.repeats = 0;
    }
    t.evening.voices.clear();
    for (i, f) in families().iter().take(t.population()).enumerate() {
        let voice = Voice {
            kin: f.kin,
            creed: f.creed,
            politics: f.politics,
            traits: visible(t, i),
            trigger: f.traits[2].trigger().expect("behavioural trait"),
        };
        t.evening.voices.push(voice);
    }
    t.evening.pace = pace(t);
    t.evening.cost = t.evening.project.cost();
    t.evening.target = t.evening.project.target();
    t.evening.ring = t.evening.project.ring();
    t.evening.cue = cue(&c.inventory);
    t.evening.can_cue = eligible && t.evening.active;
    t.evening.can_repeat = has_clockwork(t, &c.inventory);
    t.evening.found = [WHISTLE, GAUGE, BOX].map(|id| c.inventory.contains(id));
    t.evening.hold = hold(s, t, &c.inventory, c.memory);
}

fn cue(items: &BTreeSet<String>) -> u16 {
    if items.contains(WHISTLE) { 58 } else { 25 }
}

pub(super) fn issue(s: &mut GameState, c: &mut Campaign, t: &mut Town, order: Order) -> bool {
    use Order::*;
    if !valid(t, t.evening.duo) {
        return false;
    }
    match order {
        Plan { project, duo } => {
            if t.evening.busy() || !valid(t, duo) {
                return false;
            }
            t.evening.project = project;
            t.evening.duo = duo;
        }
        Start { project, duo } => {
            if t.evening.busy()
                || project != t.evening.project
                || duo != t.evening.duo
                || hold(s, t, &c.inventory, c.memory).is_some()
            {
                return false;
            }
            project.cost().pay(s, t);
            t.evening.active = true;
            t.evening.work = 0;
            t.evening.cued = false;
        }
        Cue => {
            if !can_cue(s, c, t) {
                return false;
            }
            t.evening.cued = true;
        }
        Repeat(n) => {
            if n > 3 || (n > 0 && (!t.evening.active || !has_clockwork(t, &c.inventory))) {
                return false;
            }
            t.evening.repeats = n;
        }
        Branch(ally) => {
            if t.votes.len() != 3
                || !c.inventory.contains(BOX)
                || t.evening.branch.is_some()
                || s.bubble.reach_from_base < 1
                || (ally && t.supplies < 6)
            {
                return false;
            }
            if ally {
                t.supplies -= 6;
                c.allies = c.allies.saturating_add(1);
                t.trust = t.trust.saturating_add(10).min(100);
            } else {
                c.rebellions = c.rebellions.saturating_add(1);
                t.trust = t.trust.saturating_sub(15);
            }
            t.evening.branch = Some(ally);
            let signer = t.evening.signer.unwrap_or_else(|| t.witness(0));
            super::super::region::ballot(c, ally, signer);
        }
    }
    true
}

pub(super) fn advance(
    s: &mut GameState,
    t: &mut Town,
    items: &mut BTreeSet<String>,
    memory: &mut u32,
) {
    if !t.evening.busy() || !valid(t, t.evening.duo) || hold(s, t, items, *memory).is_some() {
        return;
    }
    let project = t.evening.project;
    if !t.evening.active {
        if !has_clockwork(t, items) || t.evening.repeats > 3 {
            return;
        }
        project.cost().pay(s, t);
        t.evening.active = true;
        t.evening.repeats -= 1;
    }
    let bonus = if t.evening.cued { cue(items) } else { 0 };
    t.evening.cued = false;
    t.evening.work = t.evening.work.saturating_add(pace(t).rate + bonus);
    let duo = t.evening.duo;
    for seat in duo.map(usize::from) {
        if families()[seat].traits[2].trigger() == Some(project) {
            t.residents[seat].disclosed = true;
        }
    }
    if t.evening.work < project.target() {
        return;
    }
    let mut result = Receipt {
        project,
        duo,
        generation: duo.map(|i| t.residents[i as usize].generation),
        first: items.insert(project.item().into()),
        ..Receipt::default()
    };
    match project {
        Drill => {
            result.supplies = 2.min(999u32.saturating_sub(t.supplies));
            t.supplies += result.supplies;
        }
        Stylus => {
            result.gears = 2.min(super::BIN.saturating_sub(t.gears));
            result.notes = 3.min(super::BIN.saturating_sub(t.notes));
            t.gears += result.gears;
            t.notes += result.notes;
        }
        Ballot => {
            result.memory = u32::from(*memory < u32::MAX);
            *memory += result.memory;
        }
    }
    t.evening.completed[project as usize] = t.evening.completed[project as usize].saturating_add(1);
    t.evening.active = false;
    t.evening.work = 0;
    if project == Ballot && t.evening.signer.is_none() {
        t.evening.signer = Some(t.witness(usize::from(duo[0])));
    }
    t.evening.latest = Some(result);
}

#[cfg(test)]
mod tests;
