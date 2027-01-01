//! Rehearsals use the household and Crystal registers. Only a
//! succession creates new aptitudes. A method, its teacher and a belief about
//! why it works travel independently. All time-based work is on paid shifts.
mod editions;
#[cfg(test)]
mod lineage;
use super::super::engine::individual::{Duty, Identity, Individual, Stage};
pub(in crate::simulation::campaign) mod resettlement;
use super::people::{Key, Placement};
use super::traditions::{ARCHIVE, BOOK, ENSEMBLE, GATHERING};
use super::{Building, GameState, HOUSEHOLDS, Town, rules};
use serde::{Deserialize, Serialize};

#[cfg(test)]
const TURNS: u32 = 1;
#[cfg(test)]
const BRASS: u32 = 2;
#[cfg(test)]
const REST: u32 = 4;
#[cfg(test)]
const RETURN: u32 = 8;

/// A written archive can retain the two ingredients even after the
/// performers have left. A branch with a reading room can recombine them.
pub(in crate::simulation::campaign) fn reading_room(known: u32) -> u32 {
    known | BOOK.discover(ARCHIVE, false, known, known)
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Order {
    Trial {
        player: u8,
        generation: u32,
        red: bool,
        brass: bool,
    },
    Teach {
        teacher: u8,
        year: u32,
        pupil: u8,
        generation: u32,
        method: u32,
    },
    Note(Theory),
    Echo(Key, Key),
    Ensemble(Key, Key),
    Foster(Key, Key),
    KeepTeacher(Key),
}

#[derive(Debug, Default, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Theory {
    #[default]
    Unsure,
    Hat,
    Clasp,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Source {
    Rehearsal,
    Teacher(u8, u32),
    Party(u8, u32),
    Ensemble(Key, u32, u32),
    Bresme,
    Branch,
    Letter(u32, u32),
    Story(u32),
    Guild(u32),
}

// Keep history proportional to the published catalog. The four-slot music
// register and the eight-slot occupation register predate append-only growth.
const SLOTS: usize = BOOK.all.count_ones() as usize;
fn sources<'de, D: serde::Deserializer<'de>>(data: D) -> Result<[Option<Source>; SLOTS], D::Error> {
    let old = Vec::<Option<Source>>::deserialize(data)?;
    if old.len() > SLOTS || (old.len() != 4 && old.len() < 8) {
        return Err(serde::de::Error::custom("invalid practice sources"));
    }
    let mut current = [None; SLOTS];
    current[..old.len()].copy_from_slice(&old);
    Ok(current)
}

#[derive(Debug, Default, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub(in crate::simulation::campaign) struct Practice {
    // Two small inherited dispositions. An individual's learning is separate.
    aptitudes: [u8; 2],
    #[serde(skip_serializing_if = "Option::is_none")]
    carried: Option<[u8; 2]>,
    pub(super) available: bool,
    methods: u32,
    // Two bit planes store up to three improvements per known method.
    versions: [u32; 2],
    #[serde(deserialize_with = "sources")]
    sources: [Option<Source>; SLOTS],
    recordings: [u8; 4],
    claim: Theory,
    // Who first proposed this explanation, independent of how often it travels.
    origin: Key,
    heard: Option<Key>,
    proficiency: u8,
    teaching: u8,
    kin: Option<[Key; 2]>,
}

#[derive(Debug, Default, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub(super) struct Notebook {
    family: Option<Family>,
    visit: Option<Visit>,
    session: Option<Session>,
    attempts: u32,
    custom: i8,

    note: Theory,
    free: u8,
    cursor: u8,
    grotto: u32,
    rumour: bool,
    correction: Option<(u8, u32)>,
    // Seat summary only. The retired roster determines whether a teacher is here.
    elders: [u32; HOUSEHOLDS],
}

// Two siblings live with kin in Bresme until each takes a separate
// apprenticeship. Reserve their future household keys at birth.
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Family {
    carers: [Key; 2],
    traits: [[u8; 2]; 2],
    #[serde(default)]
    carried: [[u8; 2]; 2],
    growth: u8,
    // At apprenticeship, each carer may demonstrate one distinctive
    // practice. Keep the actual edition taught, even if they later move.
    #[serde(default)]
    study: [[u32; 2]; 2],
    promoted: [bool; 2],
}
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Visit {
    teacher: Key,
    pupil: Key,
    source: Key,
    claim: Theory,
    mentor: Option<Key>,
    joined: bool,
    stayed: bool,
}
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Session {
    pair: [Key; 2],
    parents: [u32; 2],
    reliable: u8,
    // Observed approach at rehearsal. Later changes of partner or culture
    // must not change the report of this take.
    #[serde(default)]
    approach: i8,
    successes: u8,
    variant: u32,
}

impl Notebook {
    // Unlock a single introduction through the teacher who remained at
    // Bresme. The draw belongs to the visit and consumes no global roll.
    pub(super) fn referral_seed(&self) -> Option<u32> {
        let v = self.visit.filter(|v| v.stayed)?;
        Some(
            (u32::from(v.teacher.0) << 16 ^ v.teacher.1 ^ u32::from(v.pupil.0))
                .wrapping_mul(2654435761)
                .rotate_left(11),
        )
    }

    pub(super) fn arrival(&self, i: usize, generation: u32) -> Practice {
        let mut p = Practice::founder(i);
        // Earlier chair records carry a lineage number but no disposition
        // history. A new recruit uses the founder of that line as a parent.
        if generation > 1 {
            p.aptitudes = BOOK.successor(p.aptitudes, i, generation);
        }
        p.lesson(self.grotto, Source::Bresme);
        if let Some(author) = self.correction {
            p.claim = Theory::Clasp;
            p.origin = author;
        }
        p
    }
}

impl Practice {
    fn dispositions(&self) -> [[u8; 2]; 2] {
        [self.aptitudes, self.carried.unwrap_or(self.aptitudes)]
    }

    pub(super) fn individual(&self, (seat, generation): Key, stage: Stage) -> Individual {
        Individual {
            id: Identity::Studio(seat, generation),
            traits: self.aptitudes,
            methods: self.methods,
            skill: self.proficiency.max(self.teaching),
            stage,
            unavailable: generation == 0,
        }
    }

    pub(super) fn repertoire(self) -> i16 {
        let music = self.methods & BOOK.performance;
        music.count_ones() as i16
            + i16::from(self.proficiency / 3)
            + i16::from(music & (self.versions[0] | self.versions[1]) != 0)
            + i16::from(music & self.versions[1] != 0)
    }

    fn founder(row: usize) -> Self {
        Self {
            aptitudes: BOOK.founder(row),
            claim: Theory::Hat,
            origin: (0, 1),
            ..Self::default()
        }
    }

    fn learn(&mut self, bit: u32, from: Source) -> bool {
        if bit & BOOK.all == 0 || !bit.is_power_of_two() || self.methods & bit != 0 {
            return false;
        }
        self.sources[bit.trailing_zeros() as usize] = Some(from);
        self.methods |= bit;
        true
    }

    fn lesson(&mut self, available: u32, from: Source) -> bool {
        let missing = available & BOOK.all & !self.methods;
        self.learn(missing & missing.wrapping_neg(), from)
    }

    // Only physical inputs affect the assay. A common origin for several
    // reports must not outweigh a controlled pair from one performer.
    fn trial(&mut self, who: (u8, u32), red: bool, brass: bool) -> bool {
        let i = usize::from(red) * 2 + usize::from(brass);
        if self.recordings[i] != 0 {
            return false;
        }
        self.recordings[i] = 8 + self.aptitudes[0] + self.aptitudes[1] + 4 * u8::from(brass);
        if self.recordings[i ^ 1] != 0 {
            self.learn(BOOK.evidence, Source::Rehearsal);
            self.heard = None;
            self.claim = Theory::Clasp;
            self.origin = who;
        } else if self.recordings[i ^ 2] != 0 && self.claim == Theory::Hat {
            self.heard = None;
            self.claim = Theory::Unsure;
            self.origin = who;
        }
        true
    }

    pub(super) fn bonus(self, job: Building) -> u32 {
        let [lo, hi] = self.versions;
        // A better edition helps only the corresponding occupation.
        let extra = if BOOK.work(self.methods & hi, job) > 0 {
            2 + u32::from(BOOK.work(self.methods & lo & hi, job) > 0)
        } else {
            u32::from(BOOK.work(self.methods & lo, job) > 0)
        };
        BOOK.work(self.methods, job) + extra
    }
}

impl Town {
    fn teach_resident(&mut self, target: u8, method: u32, source: Source) -> bool {
        self.residents.iter_mut().enumerate().any(|(i, p)| {
            (target == u8::MAX || i == target as usize)
                && !p.escort
                && p.practice.learn(method, source)
        })
    }

    pub(in crate::simulation::campaign) fn story_lesson(
        &mut self,
        target: u8,
        method: u32,
        source: u32,
    ) -> bool {
        self.teach_resident(target, method, Source::Story(source))
    }

    pub(in crate::simulation::campaign) fn guild_lesson(&mut self, bit: u32, author: u32) -> bool {
        self.teach_resident(u8::MAX, bit, Source::Guild(author))
    }

    pub(in crate::simulation::campaign) fn correspondence(
        &mut self,
        author: u32,
        issue: u32,
    ) -> bool {
        self.teach_resident(u8::MAX, BOOK.correspondence, Source::Letter(author, issue))
    }

    pub(in crate::simulation::campaign) fn methods_at(&self, household: usize) -> u32 {
        self.residents
            .get(household)
            .map_or(0, |p| p.practice.methods & BOOK.all)
    }
    pub(in crate::simulation::campaign) fn share_method(
        &mut self,
        household: usize,
        code: u32,
    ) -> bool {
        self.residents
            .get_mut(household)
            .is_some_and(|p| !p.escort && p.practice.lesson(code, Source::Branch))
    }
    // Evacuate households from the last arrival first. The remaining places
    // are taken by named musicians. Never count either register twice.
    fn practices(&self) -> impl Iterator<Item = Practice> + '_ {
        self.residents
            .iter()
            .rev()
            .map(|p| p.practice)
            .chain(self.band.members.iter().rev().map(|m| m.rehearsal))
    }
    pub(in crate::simulation::campaign) fn method_strength(&self) -> u8 {
        (self.practices().fold(0, |known, p| known | p.methods) & BOOK.all).count_ones() as u8
    }
    pub(in crate::simulation::campaign) fn cultural_exchange(&mut self, evacuees: usize) -> i8 {
        let keys = self.register(self.band.members.len() as u8);
        let route: Vec<_> = keys
            .into_iter()
            .take(evacuees)
            .map(|key| (key, true))
            .collect();
        self.visit(&route)
    }
    pub(in crate::simulation::campaign) fn visit(&mut self, route: &[Placement]) -> i8 {
        let old = self.notebook;
        let mut next = old;
        let i = self.population();
        for &(teacher, away) in route {
            if !away {
                continue;
            }
            let Some(practice) = self.known(teacher) else {
                continue;
            };
            if next.visit.is_none() && i < HOUSEHOLDS && practice.methods & BOOK.training != 0 {
                let mentor = match practice.sources[BOOK.training.trailing_zeros() as usize] {
                    Some(Source::Teacher(id, generation)) => Some((id, generation)),
                    _ => None,
                };
                next.visit = Some(Visit {
                    teacher,
                    mentor,
                    pupil: (i as u8, self.lineages[i].max(1)),
                    source: practice.origin,
                    claim: practice.claim,
                    joined: false,
                    stayed: false,
                });
            }
            next.grotto |= practice.methods & BOOK.all;
            match practice.claim {
                Theory::Hat => next.rumour = true,
                Theory::Clasp => next.correction = Some(practice.origin),
                Theory::Unsure => (),
            }
        }
        self.notebook = next;
        let shared = (self.notebook.grotto & !old.grotto).count_ones() as i8;
        let misled = |n: Notebook| i8::from(n.rumour && n.correction.is_none());
        shared + misled(old) - misled(self.notebook)
    }
    pub(super) fn enrol(&mut self, i: usize) {
        let mut p = self.notebook.arrival(i, self.residents[i].generation);
        if let Some(v) = &mut self.notebook.visit
            && v.pupil == (i as u8, self.residents[i].generation)
            && !v.stayed
            && !v.joined
        {
            v.joined = true;
            p.methods = 0;
            p.sources = [None; SLOTS];
            p.learn(BOOK.training, Source::Teacher(v.teacher.0, v.teacher.1));
            p.learn(BOOK.pupil, Source::Bresme);
            p.claim = v.claim;
            p.origin = v.source;
            p.heard = Some(v.teacher);
        }
        self.residents[i].practice = p;
    }

    // A guest trades a real technique. Claims and the pupil's exclusive
    // variation remain separate from the Grotto's answering practice.
    pub(in crate::simulation::campaign) fn can_exchange(&self, key: Key) -> bool {
        matches!(
            self.person(key, super::people::Duty::Passage),
            Some(super::Entity::Worker(..))
        ) && self
            .known(key)
            .is_some_and(|p| p.methods & (BOOK.training | BOOK.exchange) == BOOK.training)
    }

    pub(in crate::simulation::campaign) fn receive_lesson(&mut self, key: Key) -> bool {
        if self.notebook.grotto & BOOK.exchange == 0 || !self.can_exchange(key) {
            return false;
        }
        self.practitioner(key.0, key.1)
            .is_some_and(|p| p.learn(BOOK.exchange, Source::Bresme))
    }

    pub(in crate::simulation::campaign) fn teach_at_bresme(&mut self, key: Key) -> bool {
        if !self.can_exchange(key) {
            return false;
        }
        self.notebook.grotto |= BOOK.exchange;
        true
    }

    fn known(&self, (id, year): Key) -> Option<Practice> {
        if let Some(member) = id.checked_sub(HOUSEHOLDS as u8) {
            let p = self.band.person(member)?;
            return (year == p.generation).then_some(p.rehearsal);
        }
        let p = self.residents.get(id as usize)?;
        (year == p.generation).then_some(p.practice)
    }

    // Fixed addresses survive new arrivals, dispatches and sorting. Generation
    // prevents a pending command from accidentally targeting a successor.
    fn practitioner(&mut self, id: u8, year: u32) -> Option<&mut Practice> {
        self.person((id, year), super::people::Duty::Learn)?;
        if let Some(member) = id.checked_sub(HOUSEHOLDS as u8) {
            let p = self.band.person_mut(member)?;
            return Some(&mut p.rehearsal);
        }
        let p = self.residents.get_mut(id as usize)?;
        Some(&mut p.practice)
    }
    // A name in the archive is evidence, never authority to give a lesson.
    // The full record must still be here, with that exact generation.
    fn tutor(&self, key: Key) -> Option<(&Practice, Stage)> {
        if self.person(key, super::people::Duty::Teach).is_some() {
            let p = if let Some(id) = key.0.checked_sub(HOUSEHOLDS as u8) {
                &self.band.person(id)?.rehearsal
            } else {
                &self.residents[key.0 as usize].practice
            };
            return Some((p, Stage::Adult));
        }
        let (_, retired) = self.retired.iter().find(|r| r.0 == key)?;
        Some((retired, Stage::Elder))
    }

    fn teach_copy(&mut self, from: Key, to: Key, method: u32) -> Option<()> {
        if self.notes == 0 {
            return None;
        }
        let (teacher, stage) = self.tutor(from)?;
        let revision = teacher.version(method);
        let lesson = teacher.individual(from, stage).lesson(
            self.known(to)?.individual(to, Stage::Adult),
            method,
            self.custom(),
        )?;
        let pupil = self.practitioner(to.0, to.1)?;
        if !pupil.study(method, revision, Source::Teacher(from.0, from.1)) {
            return None;
        }
        // A successful lesson changes the local school. Prior experience
        // and a compatible custom make the next performance more reliable.
        pupil.proficiency = pupil.proficiency.saturating_add(lesson.bonus).min(6);
        self.notebook.custom = lesson.custom;
        let mentor = match stage {
            Stage::Elder => self
                .retired
                .iter_mut()
                .find(|r| r.0 == from)
                .map(|r| &mut r.1),
            _ => self.practitioner(from.0, from.1),
        };
        if let Some(p) = mentor {
            p.teaching = p.teaching.saturating_add(1);
        }
        self.notes -= 1;
        Some(())
    }

    pub(super) fn successor(&mut self, i: usize) {
        let p = &mut self.residents[i];
        let old = p.practice;
        self.notebook.elders[i] = old.methods;
        self.retired.push(((i as u8, p.generation - 1), old));
        if let Some(f) = &mut self.notebook.family
            && let Some(n) = f
                .carers
                .iter()
                .position(|&id| id == (i as u8, p.generation - 1))
        {
            f.promoted[n] = true;
            p.practice = Practice {
                aptitudes: f.traits[n],
                carried: Some(f.carried[n]),
                kin: Some(f.carers),
                proficiency: 1,
                ..Practice::default()
            };
            let [bit, version] = f.study[n];
            let (id, year) = f.carers[n];
            p.practice.study(bit, version, Source::Teacher(id, year));
            return;
        }
        p.practice = Practice {
            aptitudes: BOOK.successor(old.aptitudes, i, p.generation),
            // Beliefs and skills need a meeting, even within a family.
            ..Practice::default()
        };
    }
    pub(super) fn eligible_heir(&self, i: usize) -> bool {
        self.notebook.family.is_none_or(|f| {
            f.growth >= BOOK.adults || !f.carers.contains(&(i as u8, self.residents[i].generation))
        })
    }

    pub(super) fn care_shift(&mut self) {
        let Some(f) = &mut self.notebook.family else {
            return;
        };
        if f.growth >= BOOK.adults
            || self.food <= self.residents.len() as u32
            || f.carers.iter().any(|&(i, g)| {
                self.residents
                    .get(i as usize)
                    .is_none_or(|p| p.escort || p.hunger > 0 || p.generation != g)
            })
        {
            return;
        }
        f.growth += 1;
        if f.growth.is_multiple_of(BOOK.ration) {
            self.food -= 1;
        }
        // A single paid meeting at the transition out of childhood. Learn
        // a distinctive trade, never knowledge present at birth or future
        // discoveries made by a carer after the demonstration.
        if f.growth == BOOK.adults.div_ceil(2) {
            for (n, (slot, year)) in f.carers.into_iter().enumerate() {
                let other = self.residents[f.carers[1 - n].0 as usize].practice.methods;
                let teacher = &mut self.residents[slot as usize].practice;
                let distinctive = teacher.methods & !other & BOOK.all;
                let bit = distinctive & distinctive.wrapping_neg();
                let child = Individual {
                    id: Identity::Studio(slot, year.saturating_add(1)),
                    traits: f.traits[n],
                    stage: Stage::Youth,
                    methods: 0,
                    skill: 0,
                    unavailable: false,
                };
                if let Some(exchange) = teacher.individual((slot, year), Stage::Adult).lesson(
                    child,
                    bit,
                    self.notebook.custom,
                ) {
                    f.study[n] = [bit, teacher.version(bit)];
                    teacher.teaching = teacher.teaching.saturating_add(1);
                    self.notebook.custom = exchange.custom;
                }
            }
        }
    }

    fn meeting(&mut self, one: Key, two: Key) -> Option<(Practice, Practice)> {
        if one == two {
            return None;
        }
        Some((
            *self.practitioner(one.0, one.1)?,
            *self.practitioner(two.0, two.1)?,
        ))
    }

    pub(super) fn rehearse(&mut self, s: &GameState, order: Order) -> bool {
        if let Order::Note(note) = order {
            if self.notebook.note == note {
                return false;
            }
            self.notebook.note = note;
            return true;
        }
        if s.bubble.reach_from_base < 1 {
            return false;
        }
        match order {
            Order::KeepTeacher(key) => {
                let Some(v) = &mut self.notebook.visit else {
                    return false;
                };
                if v.pupil != key
                    || v.stayed
                    || v.joined
                    || key.1 == u32::MAX
                    || key.0 as usize >= HOUSEHOLDS
                {
                    return false;
                }
                v.stayed = true;
                self.lineages[key.0 as usize] = key.1 + 1;
                // The cave keeps the arrangement. It can teach the older turn
                // to visitors, but never silently exports the variation.
                true
            }
            Order::Foster(one, two) => {
                if self.food < 4
                    || self
                        .notebook
                        .family
                        .is_some_and(|f| f.promoted != [true, true])
                    || [one, two]
                        .iter()
                        .any(|&(id, g)| id as usize >= HOUSEHOLDS || g == u32::MAX)
                {
                    return false;
                }
                let Some((a, b)) = self.meeting(one, two) else {
                    return false;
                };
                // Selecting the same pair in reverse must not reroll the children.
                let (one, two, a, b) = if one.0 < two.0 {
                    (one, two, a, b)
                } else {
                    (two, one, b, a)
                };
                let seed = s.rng_seed
                    ^ u64::from(one.1)
                    ^ u64::from(two.1).rotate_left(17)
                    ^ (u64::from(one.0) << 8)
                    ^ u64::from(two.0);
                let (traits, carried) = BOOK.family([a.dispositions(), b.dispositions()], seed);
                self.notebook.family = Some(Family {
                    carers: [one, two],
                    traits,
                    carried,
                    growth: 0,
                    study: [[0; 2]; 2],
                    promoted: [false; 2],
                });
                self.food -= 4;
                true
            }
            Order::Echo(from, to) => {
                let Some((a, b)) = self.meeting(from, to) else {
                    return false;
                };
                if a.claim == Theory::Unsure
                    || b.heard == Some(from)
                    || b.recordings.iter().any(|&v| v != 0)
                    || a.origin == to
                {
                    return false;
                }
                let p = self.practitioner(to.0, to.1).unwrap();
                p.claim = a.claim;
                p.origin = a.origin;
                p.heard = Some(from);
                true
            }
            Order::Ensemble(one, two) => {
                if self.notes == 0 {
                    return false;
                }
                let Some((a, b)) = self.meeting(one, two) else {
                    return false;
                };
                let common = a.methods & b.methods;
                let left = a.individual(one, Stage::Adult);
                let right = b.individual(two, Stage::Adult);
                if !left.can(Duty::Perform) || !right.can(Duty::Perform) {
                    return false;
                }
                let contrast = left.exchange(right, self.custom()).contrast;
                // Even with the same repertoire, two contrasting performers
                // can interpret a combination differently.
                let mixed = a.methods != b.methods || (contrast && common.count_ones() > 1);
                let support = super::traditions::resonance(self.custom(), mixed);
                let reliable = if common == 0 {
                    0
                } else {
                    (if mixed { BOOK.mixed } else { BOOK.shared })
                        + a.proficiency.saturating_add(b.proficiency).min(1)
                        + support
                        + u8::from(a.aptitudes == b.aptitudes && !mixed)
                };
                let reliable = reliable.min(6);
                self.notes -= 1;
                let n = self.notebook.attempts;
                self.notebook.attempts = n.saturating_add(1);
                let roll = (s.rng_seed
                    ^ u64::from(n).wrapping_mul(2654435761)
                    ^ u64::from(one.0) << 12
                    ^ u64::from(two.0))
                    % 6;
                let success = roll < u64::from(reliable);
                let pair = [one, two];
                let parents = [a.methods, b.methods];
                let successes = self
                    .notebook
                    .session
                    .filter(|r| r.pair == pair && r.parents == parents)
                    .map_or(0, |r| r.successes)
                    .saturating_add(u8::from(success));
                let mut variant = 0;
                if success {
                    let p = self.practitioner(one.0, one.1).unwrap();
                    p.proficiency = p.proficiency.saturating_add(1).min(6);
                    if successes >= BOOK.takes && (mixed || roll == 0) {
                        let bit = BOOK.discover(ENSEMBLE, mixed, a.methods, b.methods);
                        if p.learn(bit, Source::Ensemble(two, a.methods, b.methods)) {
                            variant = bit;
                        }
                    }
                }
                if success && successes > 0 && successes.is_multiple_of(BOOK.takes) {
                    self.revise(pair, parents, mixed, variant);
                }
                self.notebook.session = Some(Session {
                    pair,
                    parents,
                    reliable,
                    approach: if common == 0 {
                        0
                    } else if mixed {
                        if a.methods == b.methods { 2 } else { 1 }
                    } else if a.aptitudes == b.aptitudes {
                        -2
                    } else {
                        -1
                    },
                    successes,
                    variant,
                });
                true
            }
            Order::Trial {
                player,
                generation,
                red,
                brass,
            } => self
                .practitioner(player, generation)
                .is_some_and(|p| p.trial((player, generation), red, brass)),
            Order::Teach {
                teacher,
                year,
                pupil,
                generation,
                method,
            } => self
                .teach_copy((teacher, year), (pupil, generation), method)
                .is_some(),
            Order::Note(_) => unreachable!(),
        }
    }

    pub(super) fn train_player(&mut self, i: usize) {
        self.residents[i]
            .practice
            .learn(BOOK.training, Source::Rehearsal);
    }

    // One exchange per feast. Contrast yields a new rhythmic vocabulary,
    // while two specialists can optimise an arrangement both already know.
    pub(super) fn gathering(&mut self) {
        let n = self.population();
        for offset in 0..n {
            let i = (self.notebook.cursor as usize + offset) % n;
            if self.residents[i].escort {
                continue;
            }
            let a = self.residents[i].practice;
            for step in 1..n {
                let j = (i + step) % n;
                let b = self.residents[j];
                if b.escort {
                    continue;
                }
                let p = &mut self.residents[i].practice;
                let partner = Source::Party(j as u8, b.generation);
                let mut changed = false;
                if a.claim != Theory::Clasp && b.practice.claim == Theory::Clasp {
                    p.claim = b.practice.claim;
                    p.origin = b.practice.origin;
                    changed = true;
                }
                let mixed = a.aptitudes[0] != b.practice.aptitudes[0];
                let bit = BOOK.discover(GATHERING, mixed, a.methods, b.practice.methods);
                changed |= p.learn(bit, partner);
                if !changed {
                    let missing = b.practice.methods & !a.methods & BOOK.all;
                    let first = missing & missing.wrapping_neg();
                    changed = p.study(first, b.practice.version(first), partner);
                }
                if changed {
                    if p.methods != a.methods {
                        self.notebook.custom =
                            super::traditions::custom_after(self.notebook.custom, mixed);
                    }
                    self.notebook.cursor = ((i + 1) % n) as u8;
                    return;
                }
            }
        }
    }

    // No per-frame or per-relationship simulation. An idle, rested household
    // contributes one opportunity on a shift only after provisions are secure.
    pub(super) fn spare_time(&mut self, s: &GameState, worked: [bool; HOUSEHOLDS]) {
        let n = self.population();
        if self.trust < BOOK.trust
            || self.food < u32::from(BOOK.reserve) * n as u32
            || s.power.brownout_active
            || s.bubble.reach_from_base < 1
            || self.residents.iter().any(|p| p.hunger > 0)
        {
            return;
        }
        for step in 0..n {
            let i = (self.notebook.cursor as usize + step) % n;
            let p = &mut self.residents[i];
            if p.escort || worked[i] || p.fatigue >= rules().fatigue_limit {
                continue;
            }
            self.notebook.free = self.notebook.free.saturating_add(1);
            if self.notebook.free < BOOK.idle {
                continue;
            }
            self.notebook.free = 0;
            self.notebook.cursor = ((i + 1) % n) as u8;
            let me = (i as u8, p.generation);
            if p.practice.learn(BOOK.training, Source::Rehearsal) {
                break;
            }
            // A belief changes what gets tested first. Independent practice
            // can still refute a popular explanation.
            if p.practice.recordings.contains(&0) {
                let sequence = if p.practice.claim == Theory::Hat {
                    [2, 0, 1, 3]
                } else {
                    [1, 0, 3, 2]
                };
                if let Some(k) = sequence
                    .into_iter()
                    .find(|&k| p.practice.recordings[k] == 0)
                {
                    p.practice.trial(me, k >= 2, k % 2 == 1);
                }
            } else {
                self.gathering();
            }
            break;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Action, Campaign, Command::*, Orders, SHIFT, Tech, apply, tick};
    use super::*;

    fn village() -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        s.resources.chorus = 60.;
        s.resources.bassline = 90.;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Default::default()
        };
        tick(&mut s, &mut c, 0., false);
        (s, c)
    }

    fn trial(player: u8, red: bool, brass: bool) -> super::super::Command {
        Rehearse(Order::Trial {
            player,
            red,
            brass,
            generation: 1,
        })
    }

    #[test]
    fn a_redundant_hat_comparison_cannot_erase_the_clasp_result() {
        let mut p = Practice::founder(0);
        assert!(p.trial((0, 1), false, false));
        assert!(p.trial((0, 1), false, true));
        assert!(p.trial((0, 1), true, false));
        assert_eq!(p.claim, Theory::Clasp);
        assert_eq!(p.methods, BRASS);
    }

    #[test]
    fn one_story_two_witnesses_and_a_controlled_trial() {
        let (mut s, mut c) = village();
        assert_eq!(c.town.residents[1].practice.origin, (0, 1));
        assert!(apply(&mut s, &mut c, Rehearse(Order::Note(Theory::Hat))));
        assert!(apply(&mut s, &mut c, trial(1, true, true)));
        assert!(apply(&mut s, &mut c, trial(1, false, true)));
        let p = c.town.residents[1].practice;
        assert_eq!(p.recordings[1], p.recordings[3]);
        assert_eq!(p.claim, Theory::Unsure);
        assert_eq!(c.town.methods_at(1), 0);
        let before = c.town.clone();
        assert!(!apply(&mut s, &mut c, trial(1, false, true)));
        assert!(!apply(&mut s, &mut c, trial(22, false, true)));
        assert_eq!(before, c.town);
        assert!(apply(&mut s, &mut c, trial(1, false, false)));
        let p = c.town.residents[1].practice;
        assert_eq!(p.recordings[1] - p.recordings[0], 4);
        assert_eq!(p.claim, Theory::Clasp);
        assert_eq!(p.origin, (1, 1));
        assert_eq!(c.town.notebook.note, Theory::Hat);
        assert_eq!(p.bonus(Building::School), 1);
        assert_eq!(c.town.method_strength(), 1);
        let save = serde_json::to_string(&c.town).unwrap();
        assert_eq!(serde_json::from_str::<Town>(&save).unwrap(), c.town);
    }

    #[test]
    fn retirees_can_teach_a_successor_without_passing_down_their_skills_at_birth() {
        let (mut s, mut c) = village();
        c.town.notes = 20;
        c.town.tech.push(Tech::Apprenticeship);
        c.town.residents[0].skill = 60;
        assert!(apply(&mut s, &mut c, Train(0)));
        let old = c.town.residents[0].practice;
        assert!(apply(&mut s, &mut c, Succeed(0)));
        let next = c.town.residents[0].practice;
        assert!(old.aptitudes.contains(&next.aptitudes[0]));
        assert_eq!(next.methods, 0);
        assert_eq!(c.town.method_strength(), 0);
        assert!(!apply(&mut s, &mut c, trial(0, true, false)));
        let lesson = |method| {
            Rehearse(Order::Teach {
                teacher: 0,
                year: 1,
                pupil: 0,
                generation: 2,
                method,
            })
        };
        let notes = c.town.notes;
        assert!(!apply(&mut s, &mut c, lesson(3)));
        assert!(apply(&mut s, &mut c, lesson(1)));
        assert!(!apply(&mut s, &mut c, lesson(1)));
        assert_eq!(c.town.notes, notes - 1);
        assert_eq!(
            c.town.residents[0].practice.sources[0],
            Some(Source::Teacher(0, 1))
        );
        assert_eq!(c.town.method_strength(), 1);
    }

    #[test]
    fn bresme_hears_a_claim_only_once_and_new_arrivals_bring_lessons_back() {
        let (mut s, mut c) = village();
        assert_eq!(c.town.cultural_exchange(0), 0);
        assert_eq!(c.town.cultural_exchange(1), -1);
        assert_eq!(c.town.cultural_exchange(1), 0);
        assert!(apply(&mut s, &mut c, trial(1, false, true)));
        assert!(apply(&mut s, &mut c, trial(1, false, false)));
        assert_eq!(c.town.cultural_exchange(1), 2);
        assert_eq!(c.town.cultural_exchange(2), 0);
        assert!(apply(&mut s, &mut c, Invite));
        let p = c.town.residents[2].practice;
        assert_eq!(p.sources[1], Some(Source::Bresme));
        assert_eq!(p.claim, Theory::Clasp);
        assert_eq!(p.origin, (1, 1));
        assert_eq!(p.recordings, [0; 4]);
    }

    #[test]
    fn stable_free_time_runs_on_settled_shifts_but_never_on_watch() {
        let (mut s, mut c) = village();
        c.town.residents[1].post = None;
        c.town.trust = 45;
        tick(&mut s, &mut c, 8. * SHIFT, false);
        assert_eq!(c.town.method_strength(), 0);
        c.town.trust = 80;
        c.orders = Orders::Watch;
        tick(&mut s, &mut c, 8. * SHIFT, true);
        assert_eq!(c.town.method_strength(), 0);
        c.orders = Orders::Gather;
        let mut other = c.clone();
        let mut other_s = s.clone();
        tick(&mut s, &mut c, 48. * SHIFT, true);
        for _ in 0..96 {
            tick(&mut other_s, &mut other, SHIFT / 2., true);
        }
        assert_eq!(c.town.notebook, other.town.notebook);
        assert_eq!(c.town.residents, other.town.residents);
        assert_eq!(c.town.methods_at(1), TURNS | BRASS);
    }

    #[test]
    fn related_practices_can_refine_or_recombine_at_a_meeting() {
        let (mut s, mut c) = village();
        assert!(c.town.share_method(0, TURNS));
        assert!(c.town.share_method(1, BRASS));
        assert!(apply(&mut s, &mut c, Festival));
        assert_eq!(c.town.methods_at(0), TURNS | REST);
        assert_eq!(
            c.town.residents[0].practice.sources[2],
            Some(Source::Party(1, 1))
        );
        c.town.residents[1].practice.aptitudes = c.town.residents[0].practice.aptitudes;
        assert!(c.town.share_method(1, TURNS));
        assert!(c.town.share_method(0, BRASS));
        assert!(apply(&mut s, &mut c, Festival));
        assert_eq!(c.town.methods_at(1), TURNS | BRASS | RETURN);
        assert_eq!(c.town.method_strength(), 4);
        assert_eq!(reading_room(TURNS | BRASS), TURNS | BRASS | REST);
    }
}

#[cfg(test)]
mod campaign {
    use super::super::{Action, Campaign, Command::*, Orders, SHIFT, Tech, apply, tick};
    use super::*;

    #[test]
    fn siblings_age_only_during_paid_care_and_keep_the_same_parents() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Campaign::default()
        };
        tick(&mut s, &mut c, 0., false);
        c.town.notes = 40;
        c.town.food = 40;
        c.town.tech.push(Tech::Apprenticeship);
        for i in 0..2 {
            c.town.residents[i].skill = 75;
            c.town.train_player(i);
        }
        let carers = [(0, 1), (1, 1)];
        let foster = Rehearse(Order::Foster(carers[0], carers[1]));
        assert!(apply(&mut s, &mut c, foster));
        assert!(!apply(&mut s, &mut c, foster));
        assert!(!apply(&mut s, &mut c, Succeed(0)));
        let f = c.town.notebook.family.unwrap();
        assert_ne!(f.traits[0], f.traits[1]);
        c.orders = Orders::Watch;
        tick(&mut s, &mut c, 16. * SHIFT, true);
        assert_eq!(c.town.notebook.family.unwrap(), f);
        c.orders = Orders::Gather;
        tick(&mut s, &mut c, 8. * SHIFT, true);
        c.town = serde_json::from_str(&serde_json::to_string(&c.town).unwrap()).unwrap();
        assert_eq!(c.town.notebook.family.unwrap().growth, 8);
        tick(&mut s, &mut c, 8. * SHIFT, true);
        let hero = s.hero_survival.clone();
        for i in 0..2 {
            assert!(apply(&mut s, &mut c, Succeed(i)));
            let p = c.town.residents[i as usize].practice;
            assert_eq!(p.kin, Some(carers));
            assert_eq!(p.aptitudes, f.traits[i as usize]);
            assert_eq!(p.claim, Theory::Unsure);
            assert_eq!(p.methods, 0);
        }
        assert!(apply(
            &mut s,
            &mut c,
            Rehearse(Order::Teach {
                teacher: 0,
                year: 1,
                pupil: 1,
                generation: 2,
                method: TURNS
            })
        ));
        assert_eq!(s.hero_survival, hero);
    }

    #[test]
    fn copied_testimony_and_two_parent_variation_survive_replay() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut town = Town::default();
        town.found(Action::Stay);
        town.welcome(None);
        town.notes = 60;
        for i in 0..2 {
            assert!(town.rehearse(&s, Order::Echo((i, 1), (i + 1, 1))));
        }
        let copy = town.residents[2].practice;
        assert_eq!(copy.origin, (0, 1));
        assert_eq!(copy.heard, Some((1, 1)));
        assert_eq!(copy.recordings, [0; 4]);
        let pair = Order::Ensemble((0, 1), (1, 1));
        assert!(town.rehearse(&s, pair));
        assert_eq!(town.notebook.session.unwrap().reliable, 0);
        town.train_player(0);
        town.train_player(1);
        assert!(town.rehearse(&s, pair));
        let experts = town.notebook.session.unwrap().reliable;
        assert!(town.share_method(1, BRASS));
        for _ in 0..40 {
            let mut restored: Town =
                serde_json::from_str(&serde_json::to_string(&town).unwrap()).unwrap();
            assert!(town.rehearse(&s, pair));
            assert!(restored.rehearse(&s, pair));
            assert_eq!(town, restored);
            let session = town.notebook.session.unwrap();
            assert!(session.reliable < experts);
            if session.variant == REST {
                break;
            }
        }
        assert_eq!(
            town.residents[0].practice.sources[2],
            Some(Source::Ensemble((1, 1), 1, 3))
        );
    }
}

#[cfg(test)]
mod occupational_exchange {
    use super::super::{Action, Campaign, Command, apply, tick};
    use super::*;

    #[test]
    fn a_river_lesson_survives_succession_without_becoming_a_genetic_trait() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Default::default()
        };
        tick(&mut s, &mut c, 0., false);
        c.town.notes = 20;
        c.town.tech.push(super::super::Tech::Apprenticeship);
        c.town.residents[0].skill = 75;
        let lesson = |generation| {
            Command::Rehearse(Order::Teach {
                teacher: 0,
                year: 1,
                pupil: 0,
                generation,
                method: 256,
            })
        };
        assert!(!apply(&mut s, &mut c, lesson(1)));
        c.town.residents[0].escort = true;
        assert!(!c.town.story_lesson(0, 256, 42));
        c.town.residents[0].escort = false;
        assert!(c.town.story_lesson(0, 256, 42));
        let elder = c.town.residents[0].practice;
        assert_eq!(elder.sources[8], Some(Source::Story(42)));
        assert_eq!(elder.repertoire(), 0);
        assert!(apply(&mut s, &mut c, Command::Succeed(0)));
        c.town = serde_json::from_slice(&serde_json::to_vec(&c.town).unwrap()).unwrap();
        assert_eq!(c.town.retired[0], ((0, 1), elder));
        assert_eq!(c.town.notebook.elders[0], 256);
        let heir = c.town.residents[0].practice;
        assert!(elder.aptitudes.contains(&heir.aptitudes[0]));
        assert_eq!(heir.methods, 0);
        let roof = c.town.report(&s, 5).output;
        let notes = c.town.notes;
        assert!(!apply(&mut s, &mut c, lesson(1)));
        assert!(apply(&mut s, &mut c, lesson(2)));
        assert!(!apply(&mut s, &mut c, lesson(2)));
        assert_eq!(c.town.notes, notes - 1);
        assert_eq!(
            c.town.residents[0].practice.sources[8],
            Some(Source::Teacher(0, 1))
        );
        assert_eq!(c.town.report(&s, 5).output, roof + 1);
        let food = c.town.food;
        assert!(c.town.craft(&mut s, 5));
        assert_eq!(c.town.food - food, roof + 1);
    }

    #[test]
    fn a_river_craft_returns_from_bresme_and_combines_with_a_garden_lesson() {
        let mut t = Town::default();
        t.found(Action::Stay);
        assert!(t.story_lesson(1, 256, 42));
        t.cultural_exchange(1);
        assert_eq!(t.notebook.grotto, 256);
        t = serde_json::from_slice(&serde_json::to_vec(&t).unwrap()).unwrap();
        t.welcome(None);
        assert_eq!(t.residents[2].practice.sources[8], Some(Source::Bresme));
        assert!(t.share_method(0, 16));
        t.gathering();
        assert_eq!(t.methods_at(0), 16 | 512);
        assert_eq!(
            t.residents[0].practice.sources[9],
            Some(Source::Party(1, 1))
        );
        assert_eq!(t.residents[0].practice.bonus(Building::Garden), 2);
        assert_eq!(t.method_strength(), 3);
    }

    #[test]
    fn ensemble_records_both_repertoires_and_the_new_practice_after_reload() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut t = Town::default();
        t.found(Action::Stay);
        t.notes = 40;
        for i in 0..2 {
            t.train_player(i);
        }
        assert!(t.share_method(0, 16));
        assert!(t.story_lesson(1, 256, 42));
        while t.notes > 0 && t.methods_at(0) & 512 == 0 {
            assert!(t.rehearse(&s, Order::Ensemble((0, 1), (1, 1))));
        }
        let restored: Town = serde_json::from_slice(&serde_json::to_vec(&t).unwrap()).unwrap();
        let result = restored.notebook.session.unwrap();
        assert_eq!(result.parents, [17, 257]);
        assert_eq!(result.variant, 512);
        assert_eq!(
            restored.residents[0].practice.sources[9],
            Some(Source::Ensemble((1, 1), 17, 257))
        );
    }

    #[test]
    fn older_histories_keep_the_first_teacher_and_accept_appended_practices() {
        for slots in 8..SLOTS {
            let mut p = Practice::founder(0);
            let teacher = Source::Teacher(1, 3);
            assert!(p.learn(1 << (slots - 1), teacher));
            let mut data = serde_json::to_value(p).unwrap();
            data["sources"].as_array_mut().unwrap().truncate(slots);
            let mut restored: Practice = serde_json::from_value(data).unwrap();
            assert_eq!(p, restored);
            assert!(restored.learn(1 << slots, Source::Branch));
            assert_eq!(restored.sources[slots - 1], Some(teacher));
            assert_eq!(restored.sources[slots], Some(Source::Branch));
        }
    }

    #[test]
    fn nursery_grows_from_two_professions_and_changes_the_paid_shift() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Default::default()
        };
        tick(&mut s, &mut c, 0., false);
        let roof = c.town.report(&s, 5).output;
        let recovery = c.town.report(&s, 6).output;
        // A field lesson and a letter are independent sources. The festival
        // needs genuinely different profiles, without any musical training.
        assert!(c.town.share_method(0, 16));
        c.town.residents[0].escort = true;
        assert!(c.town.correspondence(122, 7));
        c.town.residents[0].escort = false;
        assert_eq!(
            c.town.residents[1].practice.sources[5],
            Some(Source::Letter(122, 7))
        );
        assert_eq!(c.town.report(&s, 5).output, roof + 1);
        c.town.gathering();
        assert_eq!(c.town.methods_at(0), 16 | 64);
        assert_eq!(
            c.town.residents[0].practice.sources[6],
            Some(Source::Party(1, 1))
        );
        assert_eq!(c.town.residents[0].practice.repertoire(), 0);
        assert_eq!(c.town.report(&s, 5).output, roof + 2);
        let before = c.town.food;
        assert!(c.town.craft(&mut s, 5));
        assert_eq!(c.town.food - before, roof + 2);
        c.town.notes = 3;
        let lesson = Command::Rehearse(Order::Teach {
            teacher: 0,
            year: 1,
            pupil: 1,
            generation: 1,
            method: 64,
        });
        assert!(apply(&mut s, &mut c, lesson));
        assert!(!apply(&mut s, &mut c, lesson));
        assert_eq!(c.town.notes, 2);
        let replay: Town = serde_json::from_slice(&serde_json::to_vec(&c.town).unwrap()).unwrap();
        assert_eq!(replay, c.town);
        assert_eq!(
            replay.residents[1].practice.sources[6],
            Some(Source::Teacher(0, 1))
        );
        assert_eq!(replay.report(&s, 6).output, recovery + 1);
        assert_eq!(replay.residents[1].practice.bonus(Building::Forge), 1);
        // Archives expose at most one discovery per transaction.
        assert_eq!(reading_room(16 | 32), 16 | 32 | 64);
        assert_eq!(reading_room(16 | 32 | 64), 16 | 32 | 64 | 128);
        assert_eq!(reading_room(16 | 32 | 64 | 128), 16 | 32 | 64 | 128);
    }

    #[test]
    fn four_slot_source_history_remains_teachable_after_migration() {
        let mut historic = Practice::founder(0);
        historic.learn(1, Source::Teacher(1, 2));
        let mut data = serde_json::to_value(historic).unwrap();
        data["sources"].as_array_mut().unwrap().truncate(4);
        let mut restored: Practice = serde_json::from_value(data.clone()).unwrap();
        assert_eq!(restored, historic);
        assert!(restored.learn(128, Source::Branch));
        assert_eq!(restored.sources[7], Some(Source::Branch));
        assert_eq!(restored.bonus(Building::Depot), 2);
        assert_eq!(restored.sources[0], Some(Source::Teacher(1, 2)));
        data["sources"].as_array_mut().unwrap().remove(0);
        assert!(serde_json::from_value::<Practice>(data).is_err());
    }
}
