//! Named Crystal workers. The engine's crew_by_role remains authoritative
//! for staffing counts, slot limits and power. This layer tracks who occupies
//! each role, including the workers temporarily on the road.
use super::evening::{Creed, Politics, Trait};
use super::{Campaign, GameState, Town};
use crate::game_data::{
    ROLE_CRYSTAL_BASSLINE, ROLE_CRYSTAL_CHORUS, ROLE_CRYSTAL_HARMONICS, ROLE_FIRE_PIT,
};
use crate::simulation::Simulation;
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

pub(super) mod archive;
mod duet;
mod intake;
mod orders;
mod stoppage;
#[cfg(test)]
mod tests;

const LIMIT: usize = 30;
const ROLES: [&str; 4] = [
    ROLE_CRYSTAL_BASSLINE,
    ROLE_CRYSTAL_CHORUS,
    ROLE_CRYSTAL_HARMONICS,
    ROLE_FIRE_PIT,
];
const SWITCH: f64 = 180.;
const GRACE: f64 = 10.;
const TRIAL: f64 = 72.;
const LESSON: f64 = 25.;
const WORTH: f64 = 10.;
const LIGHT: f64 = 200.;
const FLOOR: f64 = 600.;
const GEARS: u32 = 1;
const NOTES: u32 = 3;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Light,
    Meet(stoppage::Terms),
    Floor,
    Invite { over: bool },
    Referral(u8),
    Enroll(intake::Booking),
    CloseBook(u32),
    Respond(duet::Answer),
    Learn(u8),
    Focus { member: u8, track: Track },
    Seat { member: u8, post: Post },
    Pair { a: u8, b: u8 },
    Unpair(u8),
    Lead { member: u8, promise: Leadership },
    Review(u8),
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Track {
    #[default]
    Drummer,
    Vocalist,
    Synth,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Post {
    Crystal,
    Hearth,
    #[default]
    Reserve,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Leadership {
    Pragmatist,
    Protector,
    Judge,
    Manipulator,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Trade {
    Digger,
    Healer,
    Teacher,
    Engineer,
    Builder,
    Farmer,
    Midwife,
    Guard,
    Cartographer,
}
pub(super) struct Scout {
    pub(super) track: Track,
    pub(super) duty: Option<Track>,
    pub(super) craft: Option<Trade>,
    pub(super) duet: Option<(u8, u8)>,
    pub(super) exposure: u8,
    pub(super) resilience: u8,
    pub(super) trips: u16,
}
impl Trade {
    fn specialty(self) -> Track {
        match self {
            Self::Digger | Self::Builder | Self::Guard => Track::Drummer,
            Self::Healer | Self::Midwife | Self::Teacher => Track::Vocalist,
            Self::Engineer | Self::Farmer | Self::Cartographer => Track::Synth,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Identity {
    name: String,
    heirs: [String; 2],
    family: String,
    trade: Trade,
    creed: Creed,
    politics: Politics,
    traits: [Trait; 3],
}
fn cast() -> &'static [Identity; LIMIT] {
    static DATA: OnceLock<[Identity; LIMIT]> = OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/town-crew.json"
        ))
        .expect("thirty authored Studio workers")
    })
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Voice {
    name: String,
    family: String,
    trade: Trade,
    specialty: Track,
    creed: Creed,
    politics: Politics,
    traits: [Option<Trait>; 3],
}
impl Voice {
    fn new(id: u8, year: u32) -> Self {
        let d = &cast()[id as usize];
        Self {
            name: archive::name(id, year),
            family: d.family.clone(),
            trade: d.trade,
            specialty: d.trade.specialty(),
            creed: d.creed,
            politics: d.politics,
            traits: [Some(d.traits[0]), None, None],
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Person {
    pub(super) id: u8,
    track: Track,
    post: Post,
    partner: Option<u8>,
    trip: Option<u32>,
    levels: [u16; 3],
    xp: [f64; 3],
    earned: f64,
    lessons: u16,
    trips: u16,
    changed: bool,
    cooldown: f64,
    grace: f64,
    trial: Option<f64>,
    score: f64,
    reconciled: bool,
    voice: Voice,
    needed: f64,
    base: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    story: Option<duet::Inscription>,
    #[serde(default)]
    practice: u8,
    #[serde(default)]
    pub(super) rehearsal: super::learning::Practice,
    #[serde(default)]
    pub(super) generation: u32,
    #[serde(default)]
    repertoire: i16,
    bond: i16,
    trade: i16,
    traits: i16,
    factor: f64,
    /// Persistent field strain; dispatch exposure accumulates until recovered.
    #[serde(default)]
    pub(super) exposure: u8,
    /// Seconds of protected recovery remaining at the Crystal.
    #[serde(default)]
    pub(super) recovery: f64,
    #[serde(default)]
    rested: f64,
}
impl Person {
    fn new(id: u8, track: Track, post: Post, registry: &[archive::Line]) -> Self {
        Self {
            id,
            track,
            post,
            partner: None,
            trip: None,
            levels: [0; 3],
            xp: [0.; 3],
            earned: 0.,
            lessons: 0,
            trips: 0,
            changed: false,
            cooldown: 0.,
            grace: 0.,
            trial: None,
            score: 0.,
            reconciled: false,
            voice: Voice::new(id, archive::year(registry, id)),
            needed: 0.,
            base: 1.,
            story: None,
            practice: 0,
            rehearsal: super::learning::Practice::default(),
            generation: 0,
            repertoire: 0,
            bond: 0,
            trade: 0,
            traits: 0,
            factor: 1.,
            exposure: 0,
            recovery: 0.,
            rested: 0.,
        }
    }
    fn role(&self) -> Option<&'static str> {
        match self.post {
            Post::Crystal => Some(ROLES[self.track as usize]),
            Post::Hearth => Some(ROLE_FIRE_PIT),
            Post::Reserve => None,
        }
    }
    pub(super) fn on_job(&self, id: u32) -> bool {
        self.trip == Some(id)
    }
    pub(super) fn can_attend(&self) -> bool {
        self.free() && self.recovery <= 0.
    }
    fn free(&self) -> bool {
        self.trip.is_none()
    }
    fn side(&self) -> &'static Identity {
        &cast()[self.id as usize]
    }
    fn total(&self) -> u16 {
        self.levels.iter().copied().fold(0, u16::saturating_add)
    }
    fn gain(&mut self, sim: &Simulation, value: f64) {
        if value <= 0. || !value.is_finite() {
            return;
        }
        let n = self.track as usize;
        self.earned += value;
        self.xp[n] += value;
        if self.trial.is_some_and(|s| s > 0.) {
            self.score += value;
            if self.score >= WORTH {
                self.reconciled = true;
                self.trial = None;
            }
        }
        while self.total() < u16::MAX {
            let threshold = sim.xp_to_next_level(self.total());
            if !threshold.is_finite() || threshold <= 0. || self.xp[n] + 0.0001 < threshold {
                break;
            }
            self.xp[n] = (self.xp[n] - threshold).max(0.);
            self.levels[n] += 1;
        }
    }
    fn change_focus(&mut self, track: Track) {
        self.track = track;
        self.grace = if !self.changed { GRACE } else { 0. };
        self.changed = true;
        self.cooldown = SWITCH;
    }
    fn elapse(&mut self, seconds: f64) {
        self.cooldown = (self.cooldown - seconds).max(0.);
        self.grace = (self.grace - seconds).max(0.);
        if let Some(trial) = &mut self.trial {
            *trial = (*trial - seconds).max(0.);
        }
    }
    fn rest(&mut self, seconds: f64) {
        if self.trip.is_none() {
            super::rules().recover(
                &mut self.exposure,
                &mut self.recovery,
                &mut self.rested,
                seconds,
            );
        }
    }
    fn cooperation(&self, other: &Self) -> i16 {
        let a = self.side();
        let b = other.side();
        i16::from(a.family == b.family) * 5
            + a.creed.echo(b.creed)
            + a.politics.friction(b.politics)
    }
    fn modifier(&self, partner: Option<&Self>) -> i16 {
        // The three traits are drawing on the same Unplugged events as
        // the evening fire. Their effects here concern active class work.
        use Trait::*;
        self.voice
            .traits
            .iter()
            .flatten()
            .map(|t| match t {
                Selection if self.lessons > 0 && self.track == Track::Drummer => 20,
                Steady if self.lessons > 0 && self.track == Track::Synth => 15,
                Pitch if self.lessons > 0 && self.track == Track::Vocalist => 15,
                Apology if self.lessons > 0 && partner.is_some() => 15,
                Service if self.track == Track::Drummer => -10,
                Johnny
                    if partner.is_some_and(|p| p.side().politics == Politics::Traditionalist) =>
                {
                    -15
                }
                Arts if self.track == Track::Vocalist => -10,
                Lectured if partner.is_some_and(|p| p.side().family == "Martinet") => -10,
                Owl => match self.track {
                    Track::Synth => 15,
                    Track::Drummer => -10,
                    _ => 0,
                },
                Essential => {
                    if self.post == Post::Hearth {
                        25
                    } else {
                        -5
                    }
                }
                Debate => {
                    if partner.is_some() {
                        10
                    } else {
                        -5
                    }
                }
                _ => 0,
            })
            .sum()
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Gate {
    Full,
    Travel,
    Fire,
    Route,
    Capacity,
    Vibes,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub(super) struct Band {
    #[serde(skip_serializing_if = "Option::is_none")]
    minutes: Option<stoppage::Minutes>,
    pub(super) members: Vec<Person>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    scenes: Vec<duet::Scene>,
    heard: [u32; LIMIT],
    next: u8,
    ticket: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    guest: Option<(u8, u8)>,
    #[serde(skip_serializing_if = "Option::is_none")]
    referral: Option<(u8, String)>,
    #[serde(skip_serializing_if = "Option::is_none")]
    batch: Option<intake::Options>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    passengers: Vec<intake::Passenger>,
    #[serde(skip_serializing_if = "Option::is_none")]
    intake: Option<intake::Receipt>,
    lost: u8,
    floors: u8,
    manual: bool,
    promise: Option<Leadership>,
    departed: u8,
    gate: Option<Gate>,
    instant: u16,
    cost: f64,
    arrival: f64,
    over: bool,
    chairs: u8,
    hearth: u8,
    lesson: f64,
    trial: f64,
    worth: f64,
    switch: f64,
    grace: f64,
    light_cost: f64,
    floor_cost: f64,
    lesson_gears: u32,
    lesson_notes: u32,
    next_bunks: u16,
    pressure: f64,
    doubling: f64,
    hearth_levels: [u32; 3],
    harmony: u32,
    reunion: f64,
}

impl Band {
    pub(super) fn close_season(&mut self) {
        self.promise = None;
        for person in &mut self.members {
            person.trial = None;
        }
    }

    pub(super) fn assignments(
        &self,
        world: &mut crate::simulation::campaign::engine::World,
        cycle: u32,
        lines: &[archive::Line],
    ) {
        use crate::simulation::campaign::engine::{Entity, Role};
        let worker = |id| Entity::Worker(id, archive::year(lines, id));
        for p in &self.members {
            let person = worker(p.id);
            world.assign(
                person.clone(),
                Role::Family,
                Entity::Family(p.voice.family.clone()),
            );
            world.assign(person.clone(), Role::Employer, Entity::Studio);
            if let Some(id) = p.partner
                && self
                    .person(id)
                    .is_some_and(|other| other.partner == Some(p.id))
            {
                world.assign(person.clone(), Role::Partner, worker(id));
            }
            if let Some(job) = p.trip {
                world.assign(person, Role::AssignedTo, Entity::Expedition(cycle, job))
            }
        }
    }
    pub(super) fn party(&self, job: u32, lines: &[archive::Line]) -> Vec<super::Entity> {
        self.members
            .iter()
            .filter(|p| p.trip == Some(job))
            .map(|p| super::Entity::Worker(p.id, archive::year(lines, p.id)))
            .collect()
    }
    fn rooms(&self) -> u16 {
        if self.floors == 0 { 20 } else { 31 }
    }
    pub(super) fn boundary(&self) -> f64 {
        // A lesson or trip after the hearing cannot satisfy a lapsed trial.
        self.members
            .iter()
            .filter_map(|p| p.trial)
            .filter(|s| *s > 0.)
            .fold(f64::INFINITY, f64::min)
    }
    pub(super) fn route(&mut self, s: &GameState) {
        if self.members.is_empty() {
            return;
        }
        self.gate(s);
        self.gate = if usize::from(self.next) >= LIMIT {
            Some(Gate::Full)
        } else if self.ticket.is_some() {
            Some(Gate::Travel)
        } else if !s.base.fire_pit_built || !s.base.studio_restored {
            Some(Gate::Fire)
        } else if !s.objectives.recruitment_enabled {
            Some(Gate::Route)
        } else if s.resources.vibes_cap < self.cost {
            Some(Gate::Capacity)
        } else if s.resources.vibes < self.cost {
            Some(Gate::Vibes)
        } else {
            None
        };
    }
    pub(super) fn hidden(&self) -> bool {
        self.members.is_empty()
    }
    fn index(&self, id: u8) -> Option<usize> {
        self.members.iter().position(|p| p.id == id)
    }
    pub(super) fn person(&self, id: u8) -> Option<&Person> {
        self.members.iter().find(|p| p.id == id)
    }
    pub(super) fn person_mut(&mut self, id: u8) -> Option<&mut Person> {
        self.members.iter_mut().find(|p| p.id == id)
    }
    fn size(&self, post: Post) -> usize {
        self.members.iter().filter(|p| p.post == post).count()
    }
    fn seats(&self, post: Post) -> usize {
        match post {
            Post::Reserve => LIMIT,
            Post::Crystal => self.chairs as usize,
            Post::Hearth => self.hearth as usize,
        }
    }
    fn free(&self, id: u8) -> Option<usize> {
        self.index(id).filter(|&i| self.members[i].free())
    }
    fn unlink(&mut self, i: usize) {
        if let Some(partner) = self.members[i].partner.take() {
            self.forget_duet(self.members[i].id);
            if let Some(j) = self.index(partner) {
                self.members[j].partner = None
            }
        }
    }
    fn update(&mut self, sim: &Simulation) -> bool {
        let mut changed = false;
        self.hearth_levels = std::array::from_fn(|i| {
            self.members
                .iter()
                .filter(|p| p.free() && p.post == Post::Hearth)
                .map(|p| u32::from(p.levels[i]))
                .sum()
        });
        // Every complete ten-level set across all three learned bands adds
        // ten percent to the staffed part of the Fire Pit.
        self.harmony = self.hearth_levels.into_iter().min().unwrap_or(0) / 10 * 10;
        for i in 0..self.members.len() {
            let p = &mut self.members[i];
            let t = p.side().traits;
            p.voice.traits[1] = (p.earned >= 50.).then_some(t[1]);
            p.voice.traits[2] = (p.trips > 0).then_some(t[2]);
            let p = &self.members[i];
            let partner = p
                .partner
                .and_then(|id| self.person(id))
                .filter(|q| q.free() && q.post == p.post && q.post != Post::Reserve && p.free());
            let (bond, practice) = self.improved(p, partner);
            changed |= p.bond != bond || p.practice != practice;
            let traits = p.modifier(partner);
            let p = &mut self.members[i];
            p.needed = sim.xp_to_next_level(p.total());
            p.base = sim.class_level_multiplier(p.levels[p.track as usize]);
            p.bond = bond;
            p.practice = practice;
            p.trade = if p.lessons > 0 && p.track == p.side().trade.specialty() {
                10
            } else {
                0
            };
            p.traits = traits;
            let repertoire = p.rehearsal.repertoire();
            changed |= p.repertoire != repertoire;
            p.repertoire = repertoire;
            let factor =
                p.base * (1. + f64::from(p.trade + bond + traits + repertoire) / 100.).max(0.1);
            // A new level or trait reprices the whole mix, even if nobody
            // moved seats. Refresh cached power before the next slice.
            changed |= p.factor != factor;
            p.factor = factor;
        }
        changed
    }

    fn deployable(&self, p: &Person) -> bool {
        p.free()
            && p.recovery <= 0.
            && p.post != Post::Hearth
            && !(self.promise == Some(Leadership::Manipulator) && p.trial.is_some())
    }
    // Equivalent output at the return boundary. The actual debit happened
    // continuously through the ordinary crew weight while these seats were empty.
    pub(super) fn absent_bass(&self, job: u32) -> f64 {
        self.members
            .iter()
            .filter(|p| p.on_job(job) && p.role() == Some(ROLE_CRYSTAL_BASSLINE))
            .map(|p| p.factor)
            .sum()
    }
    pub(super) fn available_staff(&self) -> [u8; 4] {
        let mut counts = [0u8; 4];
        for p in self.members.iter().filter(|p| {
            p.free()
                && p.recovery <= 0.
                && !(self.promise == Some(Leadership::Manipulator) && p.trial.is_some())
        }) {
            let index = match p.post {
                Post::Reserve => 3,
                Post::Hearth => continue,
                Post::Crystal => p.track as usize,
            };
            counts[index] = counts[index].saturating_add(1);
        }
        counts
    }
    pub(super) fn candidates(&self) -> Vec<u8> {
        let mut ids = Vec::new();
        // Keep the reserve above musicians currently sustaining the Bubble.
        for post in [Post::Reserve, Post::Crystal] {
            ids.extend(
                self.members
                    .iter()
                    .filter(|p| p.post == post && self.deployable(p))
                    .map(|p| p.id),
            );
        }
        ids
    }
    pub(super) fn scout(&self, id: u8) -> Option<Scout> {
        let p = self.person(id).filter(|p| self.deployable(p))?;
        let duet = p
            .partner
            .and_then(|id| self.person(id))
            .filter(|partner| partner.partner == Some(id))
            .map(|partner| (partner.id, (10 + p.cooperation(partner)).clamp(0, 20) as u8));
        Some(Scout {
            track: p.track,
            duty: (p.post == Post::Crystal).then_some(p.track),
            craft: (p.lessons > 0).then_some(p.side().trade),
            duet,
            exposure: p.exposure,
            trips: p.trips,
            resilience: p
                .voice
                .traits
                .iter()
                .flatten()
                .map(|trait_| match trait_ {
                    Trait::Steady => 5u8,
                    Trait::Selection | Trait::Owl => 3,
                    _ => 0,
                })
                .fold(0u8, u8::saturating_add)
                .min(12),
        })
    }

    /// The people named on a trip occupy their seats but make no sound.
    /// A callback and the infirmary keep the same names until release.
    pub(super) fn fill(&self, free: u8, bass: u8, chorus: u8, harmonics: u8) -> [Option<u8>; 3] {
        let mut result = [None; 3];
        let mut index = 0;
        for (role, count) in [
            (None, free),
            (Some(ROLES[0]), bass),
            (Some(ROLES[1]), chorus),
            (Some(ROLES[2]), harmonics),
        ] {
            for p in self
                .members
                .iter()
                .filter(|p| self.deployable(p) && p.role() == role)
                .take(count as usize)
            {
                if index == 3 {
                    return result;
                }
                result[index] = Some(p.id);
                index += 1;
            }
        }
        result
    }
    pub(super) fn expanded(&self) -> bool {
        self.floors >= 2
    }
    pub(super) fn out(&mut self, people: impl IntoIterator<Item = Option<u8>>, job: u32) {
        for id in people.into_iter().flatten() {
            if let Some(i) = self.index(id) {
                self.members[i].trip = Some(job)
            }
        }
    }
    pub(super) fn recover_before_returns(&mut self, step: f64) {
        for p in &mut self.members {
            p.rest(step);
        }
    }
    pub(super) fn field_return(&mut self, job: u32, strain: u8, recovery: f64) {
        for p in self.members.iter_mut().filter(|p| p.trip == Some(job)) {
            super::rules().burden(&mut p.exposure, &mut p.recovery, strain, recovery);
            p.rested = 0.;
            p.trip = None;
        }
    }
    #[cfg(test)]
    pub(super) fn back(&mut self, job: u32) {
        for p in self.members.iter_mut().filter(|p| p.trip == Some(job)) {
            p.trip = None
        }
    }
    pub(super) fn credit(&mut self, sim: &Simulation, job: u32) {
        self.rehearse(Some(job));
        for p in self.members.iter_mut().filter(|p| p.trip == Some(job)) {
            p.trips = p.trips.saturating_add(1);
            p.gain(sim, sim.balance().progression.xp_per_expedition);
        }
    }
}

impl Town {
    pub(crate) fn manual_crew(&self) -> bool {
        self.band.manual
    }
    pub(crate) fn festival_multiplier(&self) -> f64 {
        if self.band.promise == Some(Leadership::Protector) {
            1.1
        } else {
            1.
        }
    }
    pub(crate) fn vibes_room(&self) -> f64 {
        match self.band.floors {
            0 => 100.,
            1 => 700.,
            _ => 1500.,
        }
    }
}

impl Simulation {
    /// At level zero with no partnership this is the existing headcount.
    /// Fall back to the real, normalised roster while the council is forming.
    pub(in crate::simulation) fn crew_weight(&self, role: &str) -> f64 {
        let count = self.crew_count(role);
        let Some(c) = self.state.campaign.as_ref() else {
            return f64::from(count);
        };
        let mut n = 0;
        let mut weight = 0.;
        for p in &c.town.band.members {
            if p.free() && p.role() == Some(role) {
                weight += p.factor;
                n += 1;
            }
        }
        if n != count {
            return f64::from(count);
        }
        if role == ROLE_FIRE_PIT {
            weight *= 1. + f64::from(c.town.band.harmony) / 100.
        }
        weight
    }
    /// Prices are constant only until the next level or revealed work
    /// trait. Stop the slice there, then publish the new weights. Overflow
    /// cannot grant XP, so an already full store has no such deadline.
    pub(in crate::simulation::campaign) fn training_boundary(&self, mut step: f64) -> f64 {
        let s = &self.state;
        let Some(c) = s.campaign.as_ref().filter(|c| c.decision.is_some()) else {
            return step;
        };
        let r = &s.resources;
        let room = [
            r.bassline_cap - r.bassline,
            r.chorus_cap - r.chorus,
            r.harmonics_cap - r.harmonics,
        ];
        let power = &s.power;
        let efficiency = self.crew_efficiency_multiplier();
        let rates = [
            self.bassline_output_per_worker() * efficiency * power.bassline_output_multiplier,
            self.chorus_output_per_worker() * efficiency * power.chorus_output_multiplier,
            self.harmonics_output_per_worker() * efficiency * power.harmonics_output_multiplier,
        ];
        let mut due = |i: usize, needed: f64, factor: f64| {
            let rate = rates[i] * factor;
            if rate > 0. && room[i] > 1e-8 && needed > 0. {
                step = step.min((needed / rate).max(1e-6));
            }
        };
        for p in &c.town.band.members {
            if p.free() && p.post == Post::Crystal {
                let i = p.track as usize;
                let mut needed = p.needed - p.xp[i];
                if p.earned < 50. {
                    needed = needed.min(50. - p.earned)
                }
                due(i, needed, p.factor * (1. + f64::from(p.practice) / 100.));
            }
        }
        let hero = &s.hero_progress;
        for (i, xp) in [hero.drummer_xp, hero.vocalist_xp, hero.synth_xp]
            .into_iter()
            .enumerate()
        {
            if self.hero_on_role(ROLES[i]) {
                due(
                    i,
                    self.xp_to_next_level(self.hero_total_level()) - xp,
                    self.hero_band_multiplier() * s.hero_survival.work_efficiency_multiplier,
                );
            }
        }
        step
    }

    pub(in crate::simulation) fn crew_xp(&mut self, shares: [f64; 3]) {
        if self
            .state
            .campaign
            .as_ref()
            .is_none_or(|c| c.town.band.members.is_empty())
        {
            return;
        }
        let weight = [
            self.crew_weight(ROLES[0]),
            self.crew_weight(ROLES[1]),
            self.crew_weight(ROLES[2]),
        ];
        let mut c = self.state.campaign.take().unwrap();
        for p in &mut c.town.band.members {
            let i = p.track as usize;
            if p.free() && p.post == Post::Crystal && weight[i] > 0. {
                p.gain(
                    self,
                    shares[i] * p.factor / weight[i] * (1. + f64::from(p.practice) / 100.),
                );
            }
        }
        self.state.campaign = Some(c);
    }

    pub(in crate::simulation::campaign) fn sync_crew(&mut self) {
        if !self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.decision.is_some())
        {
            return;
        }
        let mut c = self.state.campaign.take().unwrap();
        self.crew_tick(&mut c, 0., false);
        self.state.campaign = Some(c);
    }
    pub(in crate::simulation::campaign) fn crew_tick(
        &mut self,
        c: &mut Campaign,
        step: f64,
        offline: bool,
    ) -> bool {
        if c.decision.is_none() {
            return false;
        }
        let band = &mut c.town.band;
        let n = usize::from(self.state.roster.total_crew).min(LIMIT);
        let before = band.members.len();
        if band.members.is_empty() && n >= 2 {
            let lead = if c.overtone {
                Track::Synth
            } else {
                Track::Drummer
            };
            for (id, track) in [lead, Track::Vocalist, Track::Synth, Track::Vocalist]
                .into_iter()
                .enumerate()
                .take(n)
            {
                band.members.push(Person::new(
                    id as u8,
                    track,
                    Post::Crystal,
                    &c.town.chair_lines,
                ));
            }
            // The hayloft pair arrived even when they left to form a new faction.
            band.next = 4;
            let recruitment = &mut self.state.recruitment;
            recruitment.total_recruited_this_run = recruitment.total_recruited_this_run.max(4);
            recruitment.instant_recruits_used = recruitment.instant_recruits_used.max(4);
            self.state.recruitment.next_recruit_cost = self.next_recruit_cost();
        }
        if !band.manual && !band.members.is_empty() {
            let target = if c.overtone {
                Track::Synth
            } else {
                Track::Drummer
            };
            // The old two-person shortcut remains available through council.
            // Its first later use is also a class change, with the same grace.
            if band.members[0].track != target {
                band.members[0].change_focus(target);
                band.manual = true;
            }
        }
        for p in &mut band.members {
            p.elapse(step)
        }
        band.arrivals(n, &c.town.chair_lines);
        band.note_shortage(&self.state);
        band.gate(&self.state);
        if step > 0. {
            self.shift_intake(c, offline);
        }
        let band = &mut c.town.band;
        for p in &mut band.members {
            if p.generation == 0 {
                p.generation = archive::year(&c.town.chair_lines, p.id);
                p.rehearsal = c
                    .town
                    .notebook
                    .arrival(super::HOUSEHOLDS + usize::from(p.id), p.generation);
            }
            p.rehearsal.available = p.can_attend() && self.state.bubble.reach_from_base >= 1;
        }
        let changed = band.update(self);
        band.chairs = self.max_assignable().saturating_sub(1);
        band.hearth = self.fire_pit_capacity();
        band.instant = self.instant_recruits_available();
        band.cost = self.next_recruit_cost();
        band.lesson = LESSON;
        band.trial = TRIAL;
        band.worth = WORTH;
        band.switch = SWITCH;
        band.grace = GRACE;
        band.light_cost = LIGHT;
        band.floor_cost = FLOOR;
        band.lesson_gears = GEARS;
        band.lesson_notes = NOTES;
        band.next_bunks = band.rooms();
        band.arrival = if band.instant > 0 {
            self.balance().recruitment.instant_recruit_delay_seconds
        } else {
            self.balance().recruitment.recruit_travel_seconds
        };
        let missing = (n as u16 + 2).saturating_sub(self.state.base.bunks_capacity);
        band.over = missing > 0;
        band.pressure = self.bed_drain(n as u8 + 1, missing);
        band.doubling = self.balance().vibes.doubling_time_seconds;
        band.reunion = super::FEAST_RECOVERY;
        band.route(&self.state);
        band.referral = band.recommend(c.town.notebook.referral_seed()).map(|id| {
            let first = archive::name(id, archive::year(&c.town.chair_lines, id));
            (id, format!("{first} {}", cast()[id as usize].family))
        });
        band.publish(
            self,
            &c.town.chair_lines,
            c.automation && c.town.tech.contains(&super::Clockwork),
        );
        changed || before != band.members.len()
    }
}
