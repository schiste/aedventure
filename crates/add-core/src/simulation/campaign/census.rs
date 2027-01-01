//! Distant contacts belong to other communities. Surveying a district
//! records existing people, it never creates workers at the Studio.
//! A district has 32 workshops with the same four kinds of apprenticeship.
//! A census number is permanent. Reconstruct its profile without a global scan.
use super::{
    Campaign, GameState, Orders,
    engine::{
        Modifiers, Source,
        individual::{Duty, Identity, Individual, Stage},
    },
    town::traditions::{BOOK, resonance},
};
use serde::{Deserialize, Serialize};

const PERIOD: f64 = 120.;
use super::composition::SURVEY_CAPACITY as MAX_PEOPLE;
const BATCH: u32 = 128;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Order {
    Survey(u32),
    Compare(u32, bool),
    Visit(u32),
    Send(u32),
    Quarry(u8),
    // Floor, cart target, workshop rule, permission to deliver while away.
    Plan(u8, u8, u8, bool),
    Pause,
    Repair,
    Collect,
}

#[derive(Clone, Default, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Census {
    count: u32,
    // Entries are [first person, survey period, first teacher, transmitted practice].
    waves: Vec<[u32; 4]>,
    // Visiting or teaching promotes a person to an exact persistent record.
    contacts: Vec<[u32; 4]>,
    // Direct teaching diverges from a wave. Sorted by page then practice.
    // Each bit names a person within 32 consecutive permanent census IDs.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    lessons: Vec<[u32; 3]>,
    // [page, method, teacher seat, pupils mask]. A seat points within
    // the pupil's four-person workshop. No recursive teacher lookup.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    apprentices: Vec<[u32; 4]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    plan: Option<(u8, u8, bool)>,
    // [period, worker + 1, pupil + 1 or zero, stone sent]
    #[serde(skip_serializing_if = "Option::is_none")]
    last_trip: Option<[u32; 4]>,
    // Projection only. Validate the authoritative profiles on each trip.
    next_pupil: u32,
    selected: u32,
    period: u32,
    partial: f64,
    pub(super) shift: u8,
    wear: u8,
    vein: u8,
    pub(super) stone: u16,
    produced: u64,
    tutored: u32,
    // Each column counts a distinct inherited aptitude in the district.
    skills: [u32; 4],
    delivered: u32,
    // Last answered letter, next eligible period, permanent response history.
    letters: u32,
    due: u32,
    accounts: u8,
    copy: bool,
}

impl Census {
    pub(super) fn empty(&self) -> bool {
        self.count == 0
    }
    pub(super) fn deadline(&self) -> f64 {
        (PERIOD - self.partial).max(0.00001)
    }
    fn aptitude(id: u32) -> u32 {
        // Each group contains one of every aptitude in a seeded rotation.
        id.wrapping_add((id / 4).wrapping_mul(2654435761).rotate_left(12)) & 3
    }
    fn survey(&mut self, n: u32, teacher: u32, practice: u32) {
        self.waves
            .push([self.count, self.period, teacher, practice]);
        // Advance full groups at once. The last partial group is exact too.
        let mut i = self.count;
        while i < n && i % 4 != 0 {
            self.skills[Self::aptitude(i) as usize] += 1;
            i += 1
        }
        let groups = (n - i) / 4;
        for v in &mut self.skills {
            *v += groups
        }
        for j in i + groups * 4..n {
            self.skills[Self::aptitude(j) as usize] += 1
        }
        self.count = n;
        if self.waves.len() == 1 {
            self.vein = 30
        }
    }
    fn profile(&self, id: u32) -> Option<[u32; 4]> {
        if id >= self.count {
            return None;
        }
        if let Some(record) = self.contacts.iter().find(|r| r[0] == id) {
            return Some(*record);
        }
        let page = id / 32;
        let first = self.lessons.partition_point(|r| r[0] < page);
        for &[at, method, mask] in &self.lessons[first..] {
            if at != page {
                break;
            }
            if mask & (1 << (id % 32)) != 0 {
                return Some([id, Self::aptitude(id), method, 0]);
            }
        }
        let first = self.apprentices.partition_point(|r| r[0] < page);
        for &[at, method, seat, mask] in &self.apprentices[first..] {
            if at != page {
                break;
            }
            if mask & (1 << (id % 32)) != 0 {
                return Some([id, Self::aptitude(id), method, (id & !3) + seat + 1]);
            }
        }
        let wave = self.waves.iter().rev().find(|w| w[0] <= id)?;
        Some([id, Self::aptitude(id), wave[3], wave[2]])
    }
    fn visit(&mut self, id: u32) -> bool {
        let Some(record) = self.profile(id) else {
            return false;
        };
        if !self.contacts.contains(&record) {
            // Unchanged profiles can always be reconstructed from their wave.
            // Retain every person whose teaching history has diverged.
            if self.contacts.len() >= 128 {
                for [person, _, method, teacher] in self.contacts.drain(..) {
                    if teacher != 0 || method == 0 {
                        continue;
                    }
                    let page = person / 32;
                    let bit = 1 << (person % 32);
                    match self
                        .lessons
                        .binary_search_by_key(&(page, method), |r| (r[0], r[1]))
                    {
                        Ok(i) => self.lessons[i][2] |= bit,
                        Err(i) => self.lessons.insert(i, [page, method, bit]),
                    }
                }
            }
            self.contacts.push(record)
        }
        self.selected = id;
        self.next_pupil = self.pupil().map_or(0, |p| p + 1);
        true
    }
    fn workshop(&self) -> std::ops::Range<u32> {
        let start = self.selected & !3;
        start..(start + 4).min(self.count)
    }

    fn individual([id, aptitude, methods, _]: [u32; 4]) -> Individual {
        // Preserve the four fixed specialties as distinct two-axis profiles.
        // Experience comes from practice, never from being a metalworker.
        let kind = aptitude as u8;
        Individual {
            id: Identity::Contact(id),
            traits: [(kind & 1) * 2, kind & 2],
            methods,
            skill: u8::from(methods != 0),
            stage: Stage::Adult,
            unavailable: false,
        }
    }

    fn pupil(&self) -> Option<u32> {
        let teacher = Self::individual(self.profile(self.selected)?);
        self.workshop().find(|&id| {
            self.profile(id).is_some_and(|p| {
                p[2] == 0
                    && teacher
                        .lesson(Self::individual(p), teacher.methods, 0)
                        .is_some()
            })
        })
    }

    // Only a workshop apprenticeship has a teacher in these same four
    // seats. Studio lessons have teacher zero. Survey teachers belong to
    // earlier districts. Replay successful pairs, never the whole census.
    fn custom(&self, id: u32, method: u32) -> i8 {
        let first = id & !3;
        let mut custom = 0;
        for pupil in first..first + 4 {
            if let Some(row) = self.profile(pupil)
                && row[2] == method
                && row[3] > first
                && row[3] <= first + 4
                && let Some(teacher) = self.profile(row[3] - 1)
                && let Some(lesson) =
                    Self::individual(teacher).lesson(Self::individual(row), method, custom)
            {
                custom = lesson.custom;
            }
        }
        custom
    }

    fn teach(&mut self, pupil: u32, method: u32) {
        let key = [pupil / 32, method, self.selected % 4, 0];
        let bit = 1 << (pupil % 32);
        match self
            .apprentices
            .binary_search_by(|row| row[..3].cmp(&key[..3]))
        {
            Ok(i) => self.apprentices[i][3] |= bit,
            Err(i) => self.apprentices.insert(i, [key[0], key[1], key[2], bit]),
        }
        if let Some(record) = self.contacts.iter_mut().find(|r| r[0] == pupil) {
            record[2] = method;
            record[3] = self.selected + 1;
        }
    }

    fn yield_now(&self, worker: [u32; 4]) -> u8 {
        let [id, aptitude, method, _] = worker;
        if !Self::individual(worker).can(Duty::Work) {
            return 0;
        }
        let mut gain = Modifiers::new(1);
        gain.set(Source::Specialist, i16::from(aptitude == 1));
        gain.set(Source::Terrain, i16::from(self.vein > 16));
        let mut technique = BOOK.quarry(method);
        if self.vein <= 16 && method != 0 {
            technique += i16::from(resonance(self.custom(id, method), true));
        }
        gain.set(Source::Report, technique);
        if self.accounts == 63 {
            gain.set(Source::Regional, 1);
        }
        gain.resolve(1, 4).result as u8
    }

    fn commission(&mut self, floor: u8, target: u8, rule: u8, away: bool) -> bool {
        if self.shift != 0
            || self.count < 512
            || self.delivered == 0
            || !(1..=240).contains(&floor)
            || target > 60
            || u16::from(target) <= self.stone
            || rule > 2
            || (rule == 2
                && (self.profile(self.selected).is_none_or(|p| p[2] == 0)
                    || self.pupil().is_none()))
        {
            return false;
        }
        self.plan = Some((target, rule, away));
        self.shift = floor;
        self.last_trip = None;
        true
    }

    fn advance(&mut self, seconds: f64, town: &mut super::town::Town, offline: bool) {
        self.partial += seconds;
        let count = ((self.partial + 1e-8) / PERIOD) as u32;
        if count == 0 {
            return;
        }
        self.partial = (self.partial - PERIOD * f64::from(count)).max(0.);
        // All households work locally. Only an actual courier can spend a
        // supply. Bulk settle the tail once no more trips are possible.
        self.produced = self.produced.saturating_add(
            u64::from(count) * u64::from(self.count.saturating_add(self.skills[1])),
        );
        let end = self.period.saturating_add(count);
        let (target, rule, away) = self.plan.unwrap_or((60, 0, true));
        let target = u16::from(target.min(60));
        let protected = if rule == 1 { 16 } else { 0 };
        while self.period < end
            && self.shift > 0
            && (!offline || away)
            && self.wear < 10
            && self.stone < target
            && town.supplies > u32::from(self.shift)
        {
            let Some(mut worker) = self.profile(self.selected) else {
                break;
            };
            self.period += 1;
            if self.period % 4 == 0 {
                self.vein = (self.vein + 4).min(30)
            }
            if self.vein <= protected {
                continue;
            }
            let mut gross = self.yield_now(worker);
            if rule == 1 {
                // Prefer the nominated worker on a tie, then the lowest ID.
                for id in self.workshop() {
                    if let Some(other) = self.profile(id) {
                        let amount = self.yield_now(other);
                        if amount > gross {
                            worker = other;
                            gross = amount;
                        }
                    }
                }
            }
            if gross == 0 {
                break;
            }
            gross = gross.min(self.vein - protected);
            let mut pupil = 0;
            if rule == 2 {
                let Some(id) = self.pupil() else {
                    break;
                };
                if worker[2] == 0 {
                    break;
                }
                // A demonstration needs one sample and one saleable stone.
                if gross < 2 {
                    continue;
                }
                self.teach(id, worker[2]);
                self.next_pupil = self.pupil().map_or(0, |p| p + 1);
                pupil = id + 1;
            }
            let sample = u8::from(pupil != 0);
            let amount = (gross - sample).min((target - self.stone) as u8);
            self.stone += u16::from(amount);
            self.vein -= amount + sample;
            self.wear += 1;
            town.supplies -= 1;
            if self.plan.is_some() {
                self.last_trip = Some([self.period, worker[0] + 1, pupil, amount.into()]);
                if self.stone == target || (rule == 2 && self.pupil().is_none()) {
                    self.shift = 0;
                }
            }
        }
        let refills = end / 4 - self.period / 4;
        self.vein = (u32::from(self.vein) + refills.min(8) * 4).min(30) as u8;
        self.period = end;
    }
}

pub(super) fn apply(s: &mut GameState, c: &mut Campaign, order: Order) -> bool {
    if c.decision.is_none() {
        return false;
    }
    let linked = c.region.linked_relays();
    let d = &mut c.census;
    if order == Order::Pause && d.shift != 0 {
        d.shift = 0;
        d.plan = None;
        return true;
    }
    if linked == 0 || !c.automation {
        return false;
    }
    match order {
        Order::Compare(letter, copy)
            if d.count >= 512
                && d.letters == letter
                && d.period >= d.due
                && d.delivered > 0
                && d.shift == 0
                && (if copy { c.memory > 0 } else { d.stone >= 3 }) =>
        {
            let topic = letter % 3;
            // Keep both interpretations. A technical survey pays in Stone and
            // restores the vein. Sharing costs a memory and improves the tool.
            if copy {
                c.memory -= 1;
                d.wear = 0;
                d.accounts |= 1 << (topic + 3);
                c.town.correspondence(d.selected, letter);
            } else {
                d.stone -= 3;
                d.vein = 30;
                d.accounts |= 1 << topic;
            }
            d.letters = d.letters.saturating_add(1);
            d.due = d.period.saturating_add(4);
            d.copy = copy;
            true
        }
        Order::Survey(start)
            if start == d.count
                && start < MAX_PEOPLE
                && c.memory >= 1
                && d.shift == 0
                && (start == 0 || d.period > d.waves.last().map_or(0, |w| w[1])) =>
        {
            let next = start.saturating_mul(2).max(BATCH).min(MAX_PEOPLE);
            let teacher = if start == 0 { 0 } else { d.selected + 1 };
            let practice = d.profile(d.selected).map_or(0, |p| p[2]);
            d.survey(next, teacher, practice);
            c.memory -= 1;
            d.visit(start)
        }
        Order::Visit(id) if d.shift == 0 => d.visit(id),
        Order::Send(id) if id == d.selected && c.memory > 0 && d.shift == 0 => {
            let Some(record) = d.contacts.iter_mut().find(|r| r[0] == id && r[2] == 0) else {
                return false;
            };
            record[2] = BOOK.outbound;
            record[3] = 0; // taught directly by Studio Echo
            d.next_pupil = d.pupil().map_or(0, |p| p + 1);
            d.tutored += 1;
            c.memory -= 1;
            true
        }
        Order::Plan(floor, target, rule, away) => d.commission(floor, target, rule, away),
        Order::Quarry(floor)
            if (d.shift == 0 || d.plan.is_none())
                && d.count > 0
                && (1..=240).contains(&floor)
                && d.shift != floor =>
        {
            d.plan = None;
            d.shift = floor;
            true
        }
        Order::Repair if d.wear > 0 && c.town.supplies >= 2 => {
            c.town.supplies -= 2;
            d.wear = 0;
            true
        }
        Order::Collect if d.stone > 0 => {
            let r = &mut s.resources;
            let load = d.stone.min((r.stone_cap - r.stone).floor() as u16);
            if load == 0 {
                return false;
            }
            d.stone -= load;
            d.delivered = d.delivered.saturating_add(load.into());
            r.stone += f64::from(load);
            true
        }
        _ => false,
    }
}

pub(super) fn tick(c: &mut Campaign, step: f64, offline: bool) {
    if !c.automation || !c.region.commands_studio() {
        // A return to power cannot resurrect an order given under the
        // previous mandate. Ordinary interruptions to the road just pause.
        c.census.shift = 0;
        c.census.plan = None;
        return;
    }
    if !c.census.empty() && (!offline || c.orders != Orders::Watch) && c.region.linked_relays() > 0
    {
        c.census.advance(step, &mut c.town, offline)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact_remote_work_and_retained_teacher_after_interruption() {
        for n in [100, 1000, 10_000, 100_000, 500_000, MAX_PEOPLE] {
            let mut d = Census::default();
            d.survey(17, 0, 0);
            d.visit(8);
            d.contacts[0][2] = 1;
            d.survey(n, 9, 1);
            let expected = (0..n)
                .map(|id| 1 + u64::from(Census::aptitude(id) == 1))
                .sum::<u64>();
            let mut town = super::super::town::Town::default();
            let mut split = d.clone();
            d.advance(24480., &mut town, false);
            assert_eq!(d.produced, expected * 204);
            split.advance(101., &mut town, false);
            split = serde_json::from_slice(&serde_json::to_vec(&split).unwrap()).unwrap();
            split.advance(24379., &mut town, false);
            assert_eq!(d, split);
            assert!(d.visit(n - 1));
            assert_eq!(d.profile(n - 1).unwrap()[2..], [1, 9]);
            assert_eq!(d.profile(8).unwrap()[2], 1);
            assert!(!d.visit(n));
            assert!(serde_json::to_vec(&d).unwrap().len() < 1024);
        }
    }
    #[test]
    fn an_appended_quarry_practice_keeps_the_contact_and_bonus_on_new_waves() {
        let mut d = Census::default();
        d.survey(128, 0, 0);
        assert!(d.visit(9));
        d.contacts[0][2] = 256;
        d.survey(256, 10, d.profile(9).unwrap()[2]);
        let mut d: Census = serde_json::from_slice(&serde_json::to_vec(&d).unwrap()).unwrap();
        assert!(d.visit(128));
        let [_, aptitude, method, teacher] = d.profile(128).unwrap();
        assert_eq!((method, teacher), (256, 10));
        let mut town = super::super::town::Town::default();
        town.supplies = 9;
        d.shift = 8;
        d.advance(PERIOD, &mut town, false);
        assert_eq!(d.stone, 3 + u16::from(aptitude == 1));
        assert_eq!(town.supplies, 8);
    }

    #[test]
    fn quarry_stops_at_food_floor_full_cart_and_worn_tools() {
        let mut d = Census::default();
        d.survey(128, 0, 0);
        d.visit(1);
        d.shift = 8;
        let mut town = super::super::town::Town::default();
        town.supplies = 9;
        d.advance(600., &mut town, false);
        assert_eq!((town.supplies, d.wear, d.stone), (8, 1, 3));
        town.supplies = 100;
        d.advance(6000., &mut town, false);
        assert_eq!((town.supplies, d.wear), (91, 10));
        d.stone = 60;
        d.wear = 0;
        d.advance(120., &mut town, false);
        assert_eq!(town.supplies, 91);
    }
}

#[cfg(test)]
mod scale_tests {
    use super::*;
    #[test]
    fn direct_lessons_survive_cache_eviction_and_sparse_revisits() {
        let mut d = Census::default();
        d.survey(MAX_PEOPLE, 0, 0);
        // Out of order, with gaps and repeated visits to the same pages.
        for id in (0..32768).step_by(2).rev().chain((1..32768).step_by(4)) {
            assert!(d.visit(id));
            let row = d.contacts.iter_mut().find(|r| r[0] == id).unwrap();
            row[2] = BOOK.outbound;
            row[3] = 0;
            d.tutored += 1;
            assert!(d.contacts.len() <= 128);
        }
        let bytes = serde_json::to_vec(&d).unwrap();
        assert!(bytes.len() < 28000, "{} bytes", bytes.len());
        let mut d: Census = serde_json::from_slice(&bytes).unwrap();
        for id in 0..MAX_PEOPLE {
            let taught = id < 32768 && id % 4 != 3;
            assert_eq!(
                d.profile(id),
                Some([
                    id,
                    Census::aptitude(id),
                    if taught { BOOK.outbound } else { 0 },
                    0
                ])
            );
        }
        assert!(d.visit(0));
        assert_eq!(d.contacts.last().unwrap()[2], BOOK.outbound);
        assert!(d.visit(MAX_PEOPLE - 1));
        assert_eq!(d.selected, MAX_PEOPLE - 1);
        assert!(!d.visit(MAX_PEOPLE));
    }
    #[test]
    fn bulk_work_matches_single_shifts_including_depletion_and_repair() {
        for shift in [0, 1, 8, 240] {
            let mut d = Census::default();
            d.survey(MAX_PEOPLE, 0, 0);
            d.visit(1);
            d.shift = shift;
            d.vein = 0;
            d.period = 3;
            d.partial = 17.25;
            let mut town = super::super::town::Town::default();
            town.supplies = 17;
            let (mut reference, mut other) = (d.clone(), town.clone());
            for count in [1, 3, 7, 12, 100000] {
                d.advance(PERIOD * f64::from(count), &mut town, false);
                for _ in 0..count {
                    reference.advance(PERIOD, &mut other, false)
                }
                assert_eq!(d, reference);
                assert_eq!(town.supplies, other.supplies);
                d.wear = 0;
                reference.wear = 0;
            }
        }
    }
}

#[cfg(test)]
mod commissions {
    use super::super::town::Town;
    use super::*;

    fn workshop() -> (Census, Town) {
        let mut d = Census::default();
        d.survey(MAX_PEOPLE, 0, 0);
        d.visit(0);
        d.contacts[0][2] = BOOK.outbound;
        d.tutored = 1;
        d.delivered = 1;
        let mut town = Town::default();
        town.supplies = 24;
        (d, town)
    }

    fn reload(d: &Census) -> Census {
        serde_json::from_slice(&serde_json::to_vec(d).unwrap()).unwrap()
    }

    #[test]
    fn commission_is_a_later_choice_with_explicit_limits_and_away_rights() {
        let (mut d, mut town) = workshop();
        for (floor, target, style) in [(0, 9, 0), (241, 9, 0), (8, 0, 0), (8, 61, 0), (8, 9, 3)] {
            assert!(!d.commission(floor, target, style, true));
        }
        d.delivered = 0;
        assert!(!d.commission(8, 7, 0, false));
        d.delivered = 1;
        d.count = 128;
        assert!(!d.commission(8, 7, 0, false));
        d.count = MAX_PEOPLE;
        assert!(d.commission(8, 7, 0, false));
        assert!(!d.commission(8, 7, 0, true));
        d.advance(PERIOD * 4., &mut town, true);
        assert!(d.produced > 0);
        assert_eq!((town.supplies, d.stone, d.wear, d.period), (24, 0, 0, 4));
        d = reload(&d);
        d.advance(PERIOD * 8., &mut town, false);
        assert_eq!((d.stone, d.shift, d.wear, town.supplies), (7, 0, 3, 21));
        assert_eq!(d.last_trip, Some([7, 1, 0, 1]));
        assert!(!d.commission(8, 7, 0, true));
        // A later unload never reopens a completed order.
        d.stone = 0;
        d.advance(PERIOD, &mut town, true);
        assert_eq!(d.stone, 0);
    }

    #[test]
    fn preservation_picks_the_best_real_worker_and_waits_for_a_refill() {
        let (mut d, mut town) = workshop();
        d.visit(3);
        d.contacts[0][2] = 0;
        d.vein = 17;
        assert!(d.commission(22, 12, 1, true));
        d.advance(PERIOD * 3., &mut town, true);
        assert_eq!((d.vein, d.stone, d.wear, town.supplies), (16, 1, 1, 23));
        assert_eq!(d.last_trip, Some([1, 2, 0, 1]));
        assert_eq!(d.selected, 3);
        d.advance(PERIOD, &mut town, true);
        assert_eq!((d.vein, d.stone, d.wear, town.supplies), (17, 4, 2, 22));
        d.advance(PERIOD * 50., &mut town, true);
        assert_eq!((d.vein, d.wear, town.supplies), (30, 2, 22));
        town.supplies += 1;
        d.advance(PERIOD, &mut town, true);
        assert_eq!((d.vein, d.stone, d.wear, town.supplies), (27, 7, 3, 22));
    }

    #[test]
    fn an_apprentice_keeps_their_teacher_after_eviction_and_can_teach_the_next_pupil() {
        let (mut d, mut town) = workshop();
        d.visit(2);
        assert!(!d.commission(8, 10, 2, true));
        d.visit(1);
        d.visit(0);
        assert_eq!(d.next_pupil, 2);
        assert!(d.commission(8, 2, 2, true));
        d.advance(PERIOD, &mut town, true);
        assert_eq!(d.last_trip, Some([1, 1, 2, 2]));
        assert_eq!((d.vein, d.stone, d.shift, town.supplies), (27, 2, 0, 23));
        assert_eq!(d.profile(1).unwrap()[2..], [BOOK.outbound, 1]);
        for id in 4..512 {
            d.visit(id);
        }
        d = reload(&d);
        assert!(d.visit(1));
        assert_eq!(d.profile(1).unwrap()[2..], [BOOK.outbound, 1]);
        assert!(d.commission(8, 60, 2, true));
        d.advance(PERIOD * 60., &mut town, true);
        assert_eq!(
            (d.stone, d.shift, town.supplies, d.next_pupil),
            (8, 0, 21, 0)
        );
        assert_eq!(d.last_trip, Some([3, 2, 4, 3]));
        assert_eq!(d.custom(0, BOOK.outbound), 3);
        assert!(!d.commission(8, 60, 2, true));
        for id in 0..4 {
            let from = [0, 1, 2, 2][id as usize];
            assert_eq!(d.profile(id).unwrap()[2..], [BOOK.outbound, from]);
        }
        assert_eq!(d.profile(4).unwrap()[2..], [0, 0]);
        assert_eq!(d.tutored, 1);
    }

    #[test]
    fn only_paid_local_lessons_establish_a_custom_on_lean_ore() {
        let (mut d, mut town) = workshop();
        d.vein = 16;
        // A practitioner with a direct lesson can teach. An untrained
        // neighbour cannot. Merely viewing either profile has no effect.
        assert!(d.visit(1));
        assert!(!d.commission(8, 2, 2, true));
        assert!(d.visit(0));
        let teacher = d.profile(0).unwrap();
        assert_eq!(d.yield_now(teacher), 2);
        assert!(d.commission(8, 2, 2, false));
        let mut away = d.clone();
        away.advance(PERIOD * 2., &mut town, true);
        assert!(away.apprentices.is_empty());
        d.advance(PERIOD, &mut town, false);
        assert_eq!(d.last_trip, Some([1, 1, 2, 1]));
        assert_eq!(d.yield_now(teacher), 2);
        d.advance(PERIOD, &mut town, false);
        assert_eq!(d.last_trip, Some([2, 1, 3, 1]));
        assert_eq!((d.stone, d.vein, town.supplies), (2, 12, 22));
        assert_eq!(d.yield_now(teacher), 3);
        assert_eq!(d.yield_now(d.profile(1).unwrap()), 4);
        assert_eq!(d.yield_now(d.profile(3).unwrap()), 1);
        assert_eq!(d.custom(3, BOOK.outbound), 2);
        // Same workshop with another practice, and same practice on
        // the adjacent workshop (same sparse page), both stay ordinary.
        assert_eq!(d.yield_now([0, 0, 256, 0]), 2);
        for id in 4..512 {
            assert!(d.visit(id));
        }
        let mut d = reload(&d);
        assert!(d.visit(4));
        let aptitude = Census::aptitude(4);
        assert_eq!(
            d.yield_now([4, aptitude, BOOK.outbound, 0]),
            2 + u8::from(aptitude == 1)
        );
        assert!(d.visit(0));
        assert!(d.commission(8, 10, 0, true));
        d.advance(PERIOD, &mut town, true);
        assert_eq!(d.last_trip, Some([3, 1, 0, 3]));
        assert_eq!((d.stone, d.vein, town.supplies), (5, 9, 21));
        // No extra extraction from a rich vein.
        d.vein = 17;
        assert_eq!(d.yield_now(teacher), 3);
    }

    #[test]
    fn neither_direct_letters_nor_survey_introductions_count_as_local_instruction() {
        let (mut d, _) = workshop();
        for id in 1..4 {
            assert!(d.visit(id));
            d.contacts.last_mut().unwrap()[2] = BOOK.outbound;
        }
        assert_eq!(d.custom(0, BOOK.outbound), 0);
        let mut introduced = Census::default();
        introduced.survey(128, 0, 0);
        introduced.survey(MAX_PEOPLE, 1, BOOK.outbound);
        assert_eq!(introduced.custom(MAX_PEOPLE - 1, BOOK.outbound), 0);
        assert_eq!(introduced.custom(128, BOOK.outbound), 0);
    }

    #[test]
    fn half_a_million_workers_preserve_order_and_contacts_under_fragmentation() {
        for rule in 0..=2 {
            let (mut d, mut town) = workshop();
            d.partial = 54.125;
            d.vein = 0;
            assert!(d.commission(15, 35, rule, true));
            let (mut split, mut other) = (d.clone(), town.clone());
            d.advance(PERIOD * 100000., &mut town, true);
            for _ in 0..40 {
                split.advance(PERIOD * 0.25, &mut other, true);
                split = reload(&split);
            }
            for _ in 10..100000 {
                split.advance(PERIOD, &mut other, true);
            }
            assert_eq!(d, split);
            assert_eq!(town.supplies, other.supplies);
            assert!(town.supplies >= 15);
        }
    }
}
