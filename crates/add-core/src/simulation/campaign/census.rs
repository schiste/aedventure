//! Distant contacts belong to other communities. Surveying a district
//! records existing people, it never creates workers at the Studio.
//! A district has 32 workshops with the same four kinds of apprenticeship.
//! A census number is permanent. Reconstruct its profile without a global scan.
use super::{
    Campaign, GameState, Orders,
    engine::{Modifiers, Source},
    town::traditions::BOOK,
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
        true
    }
    fn advance(&mut self, seconds: f64, town: &mut super::town::Town) {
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
        while self.period < end
            && self.shift > 0
            && self.wear < 10
            && self.stone < 60
            && town.supplies > u32::from(self.shift)
        {
            let Some([_, aptitude, practice, _]) = self.profile(self.selected) else {
                break;
            };
            self.period += 1;
            if self.period % 4 == 0 {
                self.vein = (self.vein + 4).min(30)
            }
            if self.vein == 0 {
                continue;
            }
            let mut yield_now = Modifiers::new(1);
            yield_now.set(Source::Specialist, i16::from(aptitude == 1));
            yield_now.set(Source::Terrain, i16::from(self.vein > 16));
            yield_now.set(Source::Report, BOOK.quarry(practice));
            if self.accounts == 63 {
                yield_now.set(Source::Regional, 1);
            }
            let amount = yield_now
                .resolve(1, 4)
                .result
                .min(self.vein.into())
                .min((60 - self.stone) as i16);
            self.stone += amount as u16;
            self.vein -= amount as u8;
            self.wear += 1;
            town.supplies -= 1;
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
            d.tutored += 1;
            c.memory -= 1;
            true
        }
        Order::Quarry(floor) if d.count > 0 && (1..=240).contains(&floor) && d.shift != floor => {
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
    if !c.census.empty() && (!offline || c.orders != Orders::Watch) && c.region.linked_relays() > 0
    {
        c.census.advance(step, &mut c.town)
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
            d.advance(24480., &mut town);
            assert_eq!(d.produced, expected * 204);
            split.advance(101., &mut town);
            split = serde_json::from_slice(&serde_json::to_vec(&split).unwrap()).unwrap();
            split.advance(24379., &mut town);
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
        d.advance(PERIOD, &mut town);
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
        d.advance(600., &mut town);
        assert_eq!((town.supplies, d.wear, d.stone), (8, 1, 3));
        town.supplies = 100;
        d.advance(6000., &mut town);
        assert_eq!((town.supplies, d.wear), (91, 10));
        d.stone = 60;
        d.wear = 0;
        d.advance(120., &mut town);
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
                d.advance(PERIOD * f64::from(count), &mut town);
                for _ in 0..count {
                    reference.advance(PERIOD, &mut other)
                }
                assert_eq!(d, reference);
                assert_eq!(town.supplies, other.supplies);
                d.wear = 0;
                reference.wear = 0;
            }
        }
    }
}
