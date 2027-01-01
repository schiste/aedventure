//! An opt-in community around Studio Echo. No variable-sized work queues:
//! up to twelve sites, eight households and one decision per petition.
use super::engine::{Entity, Outcome, rules};
use super::{Action, Campaign, GameState, Orders};
use serde::{Deserialize, Serialize};

mod crew;
mod dispatch;
mod evening;
pub mod learning;
pub(super) mod people;
pub(super) mod traditions;
pub(super) use evening::Witness;

const SITES: usize = 12;
const HOUSEHOLDS: usize = 8;
const SHIFT: f64 = 24.;
pub(super) const BIN: u32 = 240;
const FEAST_RECOVERY: f64 = 100.;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Building {
    Garden,
    Yard,
    Forge,
    Depot,
    School,
    Loft,
    Belfry,
}
use Building::*;
const PLANS: [Building; 7] = [Garden, Yard, Forge, Depot, School, Loft, Belfry];

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Tech {
    Irrigation,
    Clockwork,
    Apprenticeship,
    Reflectors,
}
use Tech::*;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Build {
        lot: u8,
        kind: Building,
    },
    Improve(u8),
    Remove(u8),
    Pause(u8),
    Pack,
    Move {
        source: u8,
        target: u8,
    },
    Assign {
        person: u8,
        generation: u32,
        lot: Option<u8>,
    },
    Invite,
    Train(u8),
    Succeed(u8),
    Help(u8),
    Study(Tech),
    Automate(u8),
    Festival,
    Record,
    Vote {
        question: u8,
        first: bool,
    },
    Evening(evening::Order),
    Dispatch(dispatch::Command),
    Crew(crew::Command),
    Rehearse(learning::Order),
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Status {
    #[default]
    Empty,
    Exposed,
    Paused,
    Housing,
    Vacant,
    Resting,
    Missing,
    Full,
    Running,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Cost {
    bass: u32,
    chorus: u32,
    food: u32,
    scrap: u32,
    gears: u32,
    notes: u32,
    supplies: u32,
}
impl Cost {
    fn affordable(self, s: &GameState, t: &Town) -> bool {
        s.resources.bassline >= f64::from(self.bass)
            && s.resources.chorus >= f64::from(self.chorus)
            && t.food >= self.food
            && t.scrap >= self.scrap
            && t.gears >= self.gears
            && t.notes >= self.notes
            && t.supplies >= self.supplies
    }
    fn pay(self, s: &mut GameState, t: &mut Town) {
        s.resources.bassline -= f64::from(self.bass);
        s.resources.lifetime_spent += f64::from(self.bass);
        s.resources.chorus -= f64::from(self.chorus);
        t.food -= self.food;
        t.scrap -= self.scrap;
        t.gears -= self.gears;
        t.notes -= self.notes;
        t.supplies -= self.supplies;
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Quote {
    command: Command,
    cost: Cost,
    affordable: bool,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Plan {
    kind: Building,
    cost: Cost,
    affordable: bool,
}

#[derive(Debug, Default, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct Site {
    kind: Option<Building>,
    level: u8,
    automated: bool,
    paused: bool,
    // Snapshot projections. Recalculated before validation, work and display.
    ring: u8,
    status: Status,
    linked: bool,
    output: u32,
}

#[derive(Debug, Default, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
struct Person {
    generation: u32,
    affinity: Option<Building>,
    post: Option<u8>,
    skill: u8,
    hunger: u8,
    fatigue: u8,
    shifts_worked: u8,
    disclosed: bool,
    escort: bool,
    exposure: u8,
    practice: learning::Practice,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Town {
    sites: [Site; SITES],
    residents: Vec<Person>,
    notebook: learning::Notebook,
    // Method, new revision, author id and generation, peer id and generation,
    // school (0 practice, 1 variation, 2+ external), parent methods.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    editions: Vec<[u32; 9]>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    retired: Vec<(people::Key, learning::Practice)>,
    pub supplies: u32,
    pub(super) food: u32,
    pub(super) scrap: u32,
    gears: u32,
    pub(super) notes: u32,
    pub trust: u8,
    pub(super) shifts: u32,
    progress: f64,
    cooldown: f64,
    tech: Vec<Tech>,
    votes: Vec<bool>,
    #[serde(skip_serializing_if = "evening::Evening::hidden")]
    evening: evening::Evening,
    #[serde(skip_serializing_if = "dispatch::Desk::hidden")]
    dispatch: dispatch::Desk,
    #[serde(skip_serializing_if = "crew::Band::hidden")]
    band: crew::Band,
    lineages: [u32; HOUSEHOLDS],
    #[serde(skip_serializing_if = "Vec::is_empty")]
    chair_lines: Vec<crew::archive::Line>,
    // Derived fields for the UI.
    quotes: Vec<Quote>,
    plans: Vec<Plan>,
    beds: usize,
    shift_seconds: f64,
    next_vote: u32,
}
fn ring(i: usize, tech: &[Tech]) -> u8 {
    if i % 4 == 0 || i % 4 == 3 {
        if tech.contains(&Reflectors) { 1 } else { 2 }
    } else {
        1
    }
}
fn neighbour(i: usize, j: usize) -> bool {
    i.abs_diff(j) == 4 || (i / 4 == j / 4 && i.abs_diff(j) == 1)
}
fn partner(kind: Building) -> Building {
    match kind {
        Garden => Loft,
        Yard => Forge,
        Forge => Yard,
        Depot => Forge,
        School => Belfry,
        Loft => Garden,
        Belfry => School,
    }
}
fn price(kind: Building) -> Cost {
    let (bass, chorus, scrap) = match kind {
        Garden | Yard => (8, 0, 3),
        Forge => (12, 2, 6),
        Depot => (14, 3, 6),
        School => (12, 4, 4),
        Loft => (10, 2, 4),
        Belfry => (16, 6, 6),
    };
    Cost {
        bass,
        chorus,
        scrap,
        ..Cost::default()
    }
}
fn inputs(kind: Building) -> Cost {
    match kind {
        Forge => Cost {
            scrap: 2,
            ..Cost::default()
        },
        Depot => Cost {
            food: 2,
            gears: 1,
            ..Cost::default()
        },
        _ => Cost::default(),
    }
}
impl Town {
    pub(super) fn close_season(&mut self) {
        self.band.close_season();
        self.evening.close_season();
    }
    pub(super) fn assignments(&self, world: &mut super::engine::World, cycle: u32) {
        use super::engine::Role;
        world.refresh_assignments();
        self.band.assignments(world, cycle, &self.chair_lines);
        for (i, p) in self.residents.iter().enumerate() {
            if let Some(site) = p.post {
                world.assign(
                    Entity::Resident(i as u8, p.generation),
                    Role::AssignedTo,
                    Entity::Workplace(cycle, site),
                );
            }
        }
    }
    pub(super) fn until_shift(&self) -> f64 {
        (SHIFT - self.progress)
            .clamp(0.001, SHIFT)
            .min(self.dispatch.boundary())
            .min(self.band.boundary())
    }
    pub(super) fn fair_generation(&self, host: usize) -> u32 {
        self.residents[host].generation
    }
    pub(super) fn council_skill(&self, household: usize) -> Option<u8> {
        self.residents.get(household).map(|p| p.skill)
    }
    pub fn population(&self) -> usize {
        self.residents.len()
    }
    fn welcome(&mut self, post: Option<u8>) {
        let i = self.population();
        self.residents.push(Person {
            generation: self.lineages[i].max(1),
            affinity: Some([Garden, Yard, Forge, Depot, School, Belfry, Garden, Forge][i]),
            post,
            skill: if self.tech.contains(&Apprenticeship) {
                20
            } else {
                0
            },
            ..Person::default()
        });
        self.enrol(i);
    }
    fn found(&mut self, decision: Action) {
        self.trust = match decision {
            Action::Stay => 70,
            Action::Charter => 60,
            _ => 45,
        };
        self.food = 14;
        self.scrap = 20;
        self.gears = 2;
        for (i, kind) in [(5, Garden), (6, Yard)] {
            self.sites[i] = Site {
                kind: Some(kind),
                level: 1,
                ..Site::default()
            };
            self.welcome(Some(i as u8))
        }
    }
    fn worker(&self, lot: u8) -> Option<usize> {
        self.residents.iter().position(|p| p.post == Some(lot))
    }
    fn stock(&self, s: &GameState, b: Building) -> (u32, u32) {
        match b {
            Garden => (self.food, BIN),
            Yard => (self.scrap, BIN),
            Forge => (self.gears, BIN),
            School => (self.notes, BIN),
            Depot => (self.supplies, 999),
            Belfry => (
                s.resources.harmonics as u32,
                s.resources.harmonics_cap as u32,
            ),
            Loft => (0, 0),
        }
    }
    // Both an active craft and an automatic shift check the same recipe
    // immediately before spending, including competition for the last gear.
    fn report(&self, s: &GameState, i: usize) -> Site {
        let mut site = self.sites[i];
        site.ring = ring(i, &self.tech);
        site.output = 0;
        site.linked = false;
        if s.bubble.reach_from_base < site.ring {
            site.status = Status::Exposed;
            return site;
        }
        let Some(kind) = site.kind else {
            site.status = Status::Empty;
            return site;
        };
        site.linked = self.sites.iter().enumerate().any(|(j, sibling)| {
            neighbour(i, j)
                && sibling.kind == Some(partner(kind))
                && s.bubble.reach_from_base >= ring(j, &self.tech)
        });
        if kind == Loft {
            site.output = 1 + u32::from(site.level) + u32::from(site.linked);
            site.status = Status::Housing;
            return site;
        }
        if site.paused {
            site.status = Status::Paused;
            return site;
        }
        let person = self.worker(i as u8).map(|p| self.residents[p]);
        let rested = person.filter(|p| p.fatigue < rules().fatigue_limit);
        let (stored, limit) = self.stock(s, kind);
        let initial = match kind {
            Garden | Yard => 3,
            Depot | Belfry => 2,
            _ => 1,
        };
        let mut amount = initial + u32::from(site.level.saturating_sub(1)) + u32::from(site.linked);
        if kind == Garden && self.tech.contains(&Irrigation) {
            amount += 2
        }
        if self.trust >= 80 {
            amount += 1
        }
        if self.votes.first() == Some(&false) && matches!(kind, Forge | Depot) {
            amount += 1
        }
        if self.votes.get(1) == Some(&true) && kind == School {
            amount += 1
        }
        if self.votes.get(2) == Some(&false) && kind == Belfry {
            amount += 3
        }
        if let Some(p) = rested {
            amount += p.practice.bonus(kind);
            amount += u32::from(p.affinity == Some(kind)) + u32::from(p.skill / 25);
            if p.hunger >= 2 {
                amount = (amount / 2).max(1)
            }
        } else if site.automated {
            amount = amount.div_ceil(2)
        }
        site.output = amount.min(limit.saturating_sub(stored));
        site.status = if !site.automated && rested.is_none() {
            if person.is_some() {
                Status::Resting
            } else {
                Status::Vacant
            }
        } else if stored >= limit {
            Status::Full
        } else if !inputs(kind).affordable(s, self) {
            Status::Missing
        } else {
            Status::Running
        };
        site
    }
    fn craft(&mut self, s: &mut GameState, i: usize) -> bool {
        let site = self.report(s, i);
        let Some(kind) = site.kind else { return false };
        if site.status != Status::Running {
            return false;
        }
        inputs(kind).pay(s, self);
        match kind {
            Garden => self.food += site.output,
            Yard => self.scrap += site.output,
            Forge => self.gears += site.output,
            School => self.notes += site.output,
            Depot => self.supplies += site.output,
            Belfry => {
                s.resources.harmonics =
                    (s.resources.harmonics + f64::from(site.output)).min(s.resources.harmonics_cap)
            }
            Loft => unreachable!(),
        }
        true
    }
    fn shift(&mut self, s: &mut GameState, safe: bool) -> [bool; HOUSEHOLDS] {
        // Farmers and scavengers move before processors regardless of layout.
        // Defensive offline orders permit only production with no inputs.
        let mut worked = [false; HOUSEHOLDS];
        for building in PLANS {
            if safe && matches!(building, Forge | Depot) {
                continue;
            }
            for i in 0..SITES {
                if self.sites[i].kind != Some(building) || !self.craft(s, i) {
                    continue;
                }
                if let Some(w) = self.worker(i as u8)
                    && self.residents[w].fatigue < rules().fatigue_limit
                {
                    worked[w] = true
                }
            }
        }
        if safe {
            for p in &mut self.residents {
                p.fatigue = rules().fatigue(p.fatigue, false);
            }
            return [false; HOUSEHOLDS];
        }
        self.shifts = self.shifts.saturating_add(1);
        if s.bubble.reach_from_base > 0 {
            for p in &mut self.residents {
                if !p.escort {
                    rules().recover(&mut p.exposure, &mut 0., &mut 0., SHIFT);
                }
            }
        }
        let meal = self.shifts.is_multiple_of(rules().meal_interval);
        let mut hungry = false;
        let n = self.population();
        for offset in 0..n {
            // Rotate the serving order when the pantry is short.
            let i = (offset + self.shifts as usize / rules().meal_interval as usize) % n;
            let p = &mut self.residents[i];
            if p.escort {
                continue;
            }
            if worked[i] {
                p.fatigue = rules().fatigue(p.fatigue, true);
                p.skill = p
                    .skill
                    .saturating_add(if self.votes.get(1) == Some(&false) {
                        2
                    } else {
                        1
                    })
                    .min(75);
            } else {
                p.fatigue = rules().fatigue(p.fatigue, false)
            }
            if meal {
                if self.food > 0 {
                    self.food -= 1;
                    p.hunger = rules().hunger(p.hunger, true)
                } else {
                    p.hunger = rules().hunger(p.hunger, false);
                    hungry = true
                }
            }
        }
        if meal {
            self.trust = if hungry {
                self.trust.saturating_sub(3)
            } else {
                self.trust.saturating_add(1).min(100)
            }
        }
        worked
    }
    fn quote(&mut self, s: &GameState, command: Command, cost: Cost) {
        self.quotes.push(Quote {
            command,
            cost,
            affordable: cost.affordable(s, self),
        });
    }
    fn refresh(&mut self, s: &GameState, invitation_food: u32) {
        use Command::*;
        for p in &mut self.residents {
            p.practice.available =
                s.bubble.reach_from_base >= 1 && !p.escort && p.fatigue < rules().fatigue_limit;
        }
        self.band.route(s);
        self.quotes.clear();
        self.plans.clear();
        self.shift_seconds = SHIFT;
        self.beds = 3;
        self.next_vote = [3, 12, 30]
            .get(self.votes.len())
            .copied()
            .unwrap_or_default();
        for i in 0..SITES {
            let site = self.report(s, i);
            self.sites[i] = site;
            if site.status == Status::Housing {
                self.beds += site.output as usize
            }
            let lot = i as u8;
            if let Some(kind) = site.kind {
                if !matches!(kind, Garden | Yard)
                    || self.sites.iter().filter(|x| x.kind == Some(kind)).count() > 1
                {
                    self.quote(s, Remove(lot), Cost::default());
                }
                if kind != Loft {
                    self.quote(s, Pause(lot), Cost::default())
                }
            }
            if site.status == Status::Exposed {
                continue;
            }
            if let Some(kind) = site.kind {
                if site.level < 3 {
                    let lv = u32::from(site.level);
                    self.quote(
                        s,
                        Improve(lot),
                        Cost {
                            bass: 12 * lv,
                            chorus: 3 * lv,
                            scrap: 4 * lv,
                            gears: 2 * lv,
                            ..Cost::default()
                        },
                    );
                }
                if kind != Loft && self.tech.contains(&Clockwork) && !site.automated {
                    self.quote(
                        s,
                        Automate(lot),
                        Cost {
                            gears: 5,
                            chorus: 5,
                            ..Cost::default()
                        },
                    );
                }
                if site.status == Status::Running
                    && self.cooldown <= 0.
                    && s.roster.hero_assigned
                    && s.hero_map == crate::state::HexCoordState::base()
                {
                    self.quote(s, Help(lot), Cost::default())
                }
            }
        }
        self.beds = self.beds.min(HOUSEHOLDS);
        if self.population() < self.beds {
            self.quote(
                s,
                Invite,
                Cost {
                    food: invitation_food,
                    chorus: 3,
                    ..Cost::default()
                },
            )
        }
        for kind in PLANS {
            let cost = price(kind);
            self.plans.push(Plan {
                kind,
                cost,
                affordable: cost.affordable(s, self),
            })
        }
        for i in 0..self.population() {
            if self.residents[i].escort {
                continue;
            }
            if self.residents[i].skill < 75 {
                self.quote(
                    s,
                    Train(i as u8),
                    Cost {
                        notes: 3,
                        ..Cost::default()
                    },
                )
            } else if self.eligible_heir(i)
                && !self.evening.committed(i as u8)
                && self.tech.contains(&Apprenticeship)
                && self.residents[i].generation < u32::MAX
            {
                self.quote(
                    s,
                    Succeed(i as u8),
                    Cost {
                        food: 4,
                        notes: 6,
                        ..Cost::default()
                    },
                )
            }
        }
        for (tech, notes, gears) in [
            (Irrigation, 5, 1),
            (Clockwork, 10, 3),
            (Apprenticeship, 14, 2),
            (Reflectors, 18, 4),
        ] {
            if !self.tech.contains(&tech) {
                self.quote(
                    s,
                    Study(tech),
                    Cost {
                        notes,
                        gears,
                        ..Cost::default()
                    },
                )
            }
        }
        self.quote(
            s,
            Festival,
            Cost {
                food: 6,
                chorus: 4,
                ..Cost::default()
            },
        );
        if self.supplies <= 997 {
            self.quote(
                s,
                Pack,
                Cost {
                    food: 4,
                    gears: 3,
                    ..Cost::default()
                },
            )
        }
        self.quote(
            s,
            Record,
            Cost {
                supplies: 8,
                notes: 4,
                ..Cost::default()
            },
        );
    }
}

pub fn apply(s: &mut GameState, c: &mut Campaign, command: Command) -> bool {
    use Command::*;
    let Some(decision) = c.decision else {
        return false;
    };
    // Reject invalid requests without touching saved fields, even if a stale
    // browser sends an earlier quote after a shift or a Bubble contraction.
    let mut t = c.town.clone();
    if t.population() > HOUSEHOLDS {
        return false;
    }
    if t.residents.is_empty() {
        t.found(decision)
    }
    t.refresh(s, c.tuning.invitation_food());
    match command {
        Build { lot, kind } => {
            let Some(site) = t.sites.get(lot as usize) else {
                return false;
            };
            let cost = price(kind);
            if site.status != Status::Empty || !cost.affordable(s, &t) {
                return false;
            }
            cost.pay(s, &mut t);
            t.sites[lot as usize] = Site {
                kind: Some(kind),
                level: 1,
                ..Site::default()
            };
        }
        Move { source, target } => {
            let a = source as usize;
            let b = target as usize;
            if a >= SITES
                || b >= SITES
                || a == b
                || t.sites[a].kind.is_none()
                || t.sites[b].status == Status::Exposed
            {
                return false;
            }
            t.sites.swap(a, b);
            for p in &mut t.residents {
                if p.post == Some(source) {
                    p.post = Some(target)
                } else if p.post == Some(target) {
                    p.post = Some(source)
                }
            }
        }
        Assign {
            person,
            generation,
            lot,
        } => {
            let Some(p) = t.residents.get(person as usize) else {
                return false;
            };
            let old = p.post;
            if old == lot
                || t.person((person, generation), people::Duty::Shift)
                    .is_none()
            {
                return false;
            }
            if let Some(i) = lot {
                if !matches!(t.sites.get(i as usize).and_then(|x|x.kind),Some(b) if b!=Loft) {
                    return false;
                }
                if let Some(previous) = t.worker(i) {
                    t.residents[previous].post = old
                }
            }
            t.residents[person as usize].post = lot;
        }
        Crew(_) => return false,
        Rehearse(order) => {
            if !t.rehearse(s, order) {
                return false;
            }
            if matches!(order, learning::Order::KeepTeacher(_)) {
                c.tuning.host_teacher();
            }
        }
        Dispatch(order) => {
            if !dispatch::issue(s, c, &mut t, order) {
                return false;
            }
        }
        Evening(order) => {
            if !evening::issue(s, c, &mut t, order) {
                return false;
            }
        }
        Vote { question, first } => {
            if t.next_vote == 0 || t.shifts < t.next_vote || question as usize != t.votes.len() {
                return false;
            }
            match (question, first) {
                (0, true) => {
                    t.trust = t.trust.saturating_add(15).min(100);
                    t.food = t.food.saturating_add(12).min(BIN)
                }
                (0, false) => t.trust = t.trust.saturating_sub(10),
                (1, true) => t.notes = t.notes.saturating_add(10).min(BIN),
                (1, false) => {
                    for p in &mut t.residents {
                        p.skill = p.skill.saturating_add(10).min(75)
                    }
                }
                (2, true) => {
                    c.allies = c.allies.saturating_add(1);
                    t.trust = t.trust.saturating_add(10).min(100)
                }
                (2, false) => {
                    c.rebellions = c.rebellions.saturating_add(1);
                    t.trust = t.trust.saturating_sub(15)
                }
                _ => return false,
            }
            if question == 2 {
                let i = t
                    .residents
                    .iter()
                    .enumerate()
                    .max_by_key(|(_, p)| (p.shifts_worked, p.skill))
                    .map_or(0, |(i, _)| i);
                super::region::bell(c, first, t.witness(i))
            }
            t.votes.push(first)
        }
        _ => {
            let Some(quote) = t
                .quotes
                .iter()
                .copied()
                .find(|q| q.command == command && q.affordable)
            else {
                return false;
            };
            quote.cost.pay(s, &mut t);
            match command {
                Improve(i) => t.sites[i as usize].level += 1,
                Pause(i) => {
                    let p = &mut t.sites[i as usize];
                    p.paused = !p.paused
                }
                Remove(i) => {
                    if let Some(w) = t.worker(i) {
                        t.residents[w].post = None
                    }
                    t.sites[i as usize] = Site::default();
                    t.scrap = t.scrap.saturating_add(2).min(BIN);
                }
                Automate(i) => t.sites[i as usize].automated = true,
                Invite => t.welcome(None),
                Study(tech) => t.tech.push(tech),
                Train(i) => {
                    let p = &mut t.residents[i as usize];
                    p.skill = (p.skill + 15).min(75);
                    t.train_player(i as usize)
                }
                Succeed(i) => {
                    let p = &mut t.residents[i as usize];
                    let parent = Entity::Resident(i, p.generation);
                    p.generation += 1;
                    c.world.retire(&parent);
                    c.world.relate(
                        Entity::Resident(i, p.generation),
                        super::engine::Role::Predecessor,
                        parent.clone(),
                    );
                    c.world.record(
                        Outcome::Succession,
                        vec![parent, Entity::Resident(i, p.generation), Entity::Studio],
                        vec![Entity::Studio],
                        None,
                    );
                    p.shifts_worked = 0;
                    p.disclosed = false;
                    p.skill = 25;
                    p.hunger = 0;
                    p.fatigue = 0;
                    p.exposure = 0;
                    t.successor(i as usize);
                    t.trust = t.trust.saturating_add(10).min(100);
                    c.memory = c.memory.saturating_add(2)
                }
                Help(i) => {
                    // Requires an idle Hero and no inputs beyond the normal
                    // recipe. The worker's next shift keeps its original time.
                    if !t.craft(s, i as usize) {
                        return false;
                    }
                    t.cooldown = 12.;
                }
                Festival => {
                    t.gathering();
                    if s.base.fire_pit_built && s.base.missing_bunks == 0 && s.resources.vibes < 0.
                    {
                        s.resources.vibes = (s.resources.vibes + FEAST_RECOVERY).min(0.);
                    }
                    t.trust = t.trust.saturating_add(12).min(100);
                    for p in &mut t.residents {
                        p.fatigue = 0;
                        p.hunger = 0
                    }
                }
                Record => c.memory = c.memory.saturating_add(1),
                Pack => t.supplies += 2,
                Build { .. }
                | Move { .. }
                | Assign { .. }
                | Vote { .. }
                | Evening(_)
                | Dispatch(_)
                | Rehearse(_)
                | Crew(_) => {
                    unreachable!()
                }
            }
        }
    }
    t.refresh(s, c.tuning.invitation_food());
    c.town = t;
    evening::update(s, c);
    dispatch::sync(s, c);
    true
}

pub fn tick(s: &mut GameState, c: &mut Campaign, seconds: f64, offline: bool) {
    let Some(decision) = c.decision else { return };
    let t = &mut c.town;
    if t.population() > HOUSEHOLDS || !seconds.is_finite() || seconds < 0. {
        return;
    }
    if t.residents.is_empty() {
        t.found(decision)
    }
    t.cooldown = (t.cooldown - seconds).max(0.);
    t.progress = t.progress.clamp(0., SHIFT) + seconds.min(28800.);
    while t.progress >= SHIFT {
        t.progress -= SHIFT;
        let safe = offline && c.orders == Orders::Watch;
        let worked = t.shift(s, safe);
        if !safe {
            evening::advance(s, t, &mut c.inventory, &mut c.memory);
            t.settle_shortage(s);
            t.band.rehearse(None);
            t.spare_time(s, worked);
            t.care_shift();
            // Discover a habit only after settling the rate that was shown
            // for this shift. Its first modifier belongs to the next one.
            for (p, did_work) in t.residents.iter_mut().zip(worked) {
                if did_work {
                    p.shifts_worked = p.shifts_worked.saturating_add(1).min(3);
                }
            }
        }
    }
    t.refresh(s, c.tuning.invitation_food());
    evening::update(s, c);
    if seconds == 0. {
        dispatch::sync(s, c);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use Command::*;
    fn town() -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        s.resources.bassline = 90.;
        s.resources.chorus = 60.;
        s.roster.hero_assigned = true;
        s.hero_map = crate::state::HexCoordState::base();
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Campaign::default()
        };
        tick(&mut s, &mut c, 0., false);
        (s, c)
    }
    fn issue(s: &mut GameState, c: &mut Campaign, cmd: Command) {
        assert!(apply(s, c, cmd), "rejected {cmd:?}")
    }
    #[test]
    fn foundation_and_invalid_commands_are_atomic() {
        let (mut s, mut c) = town();
        let mut dormant = Campaign::default();
        assert!(!apply(&mut s, &mut dormant, Invite));
        tick(&mut s, &mut dormant, 120., false);
        assert_eq!(dormant.town, Town::default());
        assert_eq!(c.town.population(), 2);
        let before = c.clone();
        let resources = s.resources.clone();
        for invalid in [
            Build {
                lot: 255,
                kind: Garden,
            },
            Build { lot: 5, kind: Loft },
            Assign {
                person: 2,
                generation: 1,
                lot: Some(1),
            },
            Move {
                source: 1,
                target: 3,
            },
            Improve(249),
            Remove(5),
            Pack,
            Study(Clockwork),
            Vote {
                question: 0,
                first: false,
            },
        ] {
            assert!(!apply(&mut s, &mut c, invalid));
        }
        assert_eq!(before, c);
        assert_eq!(resources, s.resources);
        // An earlier snapshot cannot buy a building after losing coverage.
        s.bubble.reach_from_base = 1;
        assert!(!apply(&mut s, &mut c, Build { lot: 0, kind: Yard }));
        assert_eq!(c, before);
        assert_eq!(s.resources, resources);
    }
    #[test]
    fn payment_adjacency_and_rest_follow_the_worker() {
        let (mut s, mut c) = town();
        issue(&mut s, &mut c, Build { lot: 4, kind: Loft });
        assert!(c.town.sites[5].linked);
        assert_eq!(c.town.beds, 6);
        assert_eq!(s.resources.bassline, 80.);
        assert_eq!(s.resources.chorus, 58.);
        issue(&mut s, &mut c, Help(5));
        assert_eq!(c.town.food, 19);
        assert!(!apply(&mut s, &mut c, Help(5)));
        tick(&mut s, &mut c, SHIFT * 5., false);
        assert_eq!(c.town.sites[5].status, Status::Resting);
        issue(
            &mut s,
            &mut c,
            Move {
                source: 5,
                target: 7,
            },
        );
        assert_eq!(c.town.residents[0].post, Some(7));
        assert!(!c.town.sites[7].linked);
        s.bubble.reach_from_base = 1;
        tick(&mut s, &mut c, SHIFT, false);
        assert_eq!(c.town.beds, 3);
        assert_eq!(c.town.sites[7].status, Status::Exposed);
        assert_eq!(c.town.residents[0].fatigue, 2);
        issue(
            &mut s,
            &mut c,
            Move {
                source: 7,
                target: 5,
            },
        );
        assert_eq!(c.town.sites[5].status, Status::Running);
        issue(
            &mut s,
            &mut c,
            Assign {
                person: 0,
                generation: 1,
                lot: Some(6),
            },
        );
        assert_eq!(c.town.residents[1].post, Some(5));
    }
    #[test]
    fn production_chains_and_safe_orders_share_recipes() {
        let (mut s, mut c) = town();
        for cmd in [
            Build {
                lot: 2,
                kind: Forge,
            },
            Build {
                lot: 1,
                kind: Depot,
            },
            Build { lot: 4, kind: Loft },
            Invite,
            Invite,
            Assign {
                person: 2,
                generation: 1,
                lot: Some(2),
            },
            Assign {
                person: 3,
                generation: 1,
                lot: Some(1),
            },
        ] {
            issue(&mut s, &mut c, cmd)
        }
        c.town.gears = 0;
        c.town.scrap = 0;
        c.town.food = 0;
        tick(&mut s, &mut c, SHIFT, true);
        assert_eq!(
            (c.town.scrap, c.town.food, c.town.gears, c.town.supplies),
            (5, 5, 0, 0)
        );
        c.orders = Orders::Gather;
        tick(&mut s, &mut c, SHIFT, true);
        assert_eq!(
            (c.town.scrap, c.town.food, c.town.gears, c.town.supplies),
            (8, 8, 2, 4)
        );
        issue(&mut s, &mut c, Pause(1));
        tick(&mut s, &mut c, SHIFT, false);
        assert_eq!(c.town.supplies, 4);
        issue(&mut s, &mut c, Pack);
        assert_eq!(c.town.supplies, 6);
        assert_eq!(c.town.gears, 2);
        let copy: Campaign = serde_json::from_str(&serde_json::to_string(&c).unwrap()).unwrap();
        assert_eq!(c, copy);
    }
    #[test]
    fn hunger_reverses_and_votes_only_resolve_once() {
        let (mut s, mut c) = town();
        c.town.food = 0;
        issue(&mut s, &mut c, Pause(5));
        tick(&mut s, &mut c, 6. * SHIFT, false);
        assert_eq!(c.town.residents[0].hunger, 2);
        let supper = Vote {
            question: 0,
            first: true,
        };
        issue(&mut s, &mut c, supper);
        assert!(!apply(&mut s, &mut c, supper));
        issue(&mut s, &mut c, Festival);
        assert_eq!(c.town.residents[0].hunger, 0);
        tick(&mut s, &mut c, 24. * SHIFT, false);
        issue(
            &mut s,
            &mut c,
            Vote {
                question: 1,
                first: false,
            },
        );
        issue(
            &mut s,
            &mut c,
            Vote {
                question: 2,
                first: false,
            },
        );
        assert_eq!(c.rebellions, 1);
        assert_eq!(c.town.next_vote, 0);
        assert_eq!(c.town.votes, vec![true, false, false]);
    }
    #[test]
    fn machines_and_generations() {
        let (mut s, mut c) = town();
        c.town.notes = 100;
        c.town.gears = 20;
        for cmd in [
            Study(Clockwork),
            Study(Apprenticeship),
            Automate(5),
            Assign {
                person: 0,
                generation: 1,
                lot: None,
            },
        ] {
            issue(&mut s, &mut c, cmd)
        }
        tick(&mut s, &mut c, SHIFT, false);
        assert_eq!(c.town.food, 16);
        assert_eq!(c.town.residents[0].skill, 0);
        for _ in 0..5 {
            issue(&mut s, &mut c, Train(0))
        }
        issue(&mut s, &mut c, Succeed(0));
        assert_eq!(c.town.residents[0].generation, 2);
        let before = c.town.clone();
        assert!(!apply(
            &mut s,
            &mut c,
            Assign {
                person: 0,
                generation: 1,
                lot: Some(5)
            }
        ));
        assert_eq!(c.town, before);
        assert_eq!(c.memory, 2);
        c.town.close_season();
        assert_eq!(c.town.population(), 2);
        tick(&mut s, &mut c, 0., false);
        assert_eq!(c.town.residents[0].generation, 2);
        assert_eq!(c.town.residents[0].skill, 25);
        assert_eq!(c.town.tech, vec![Clockwork, Apprenticeship]);
        assert!(c.town.sites[5].automated);
    }
}
