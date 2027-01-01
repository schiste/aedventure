//! Compact tables shared by individual practice, paired work, culture, trade
//! and distant workshops. A saved bit identifies a single authored method.
//! No relative or profession is born with a bit. Learning needs an event.
#[path = "inheritance.rs"]
mod inheritance;
use super::Building;

// A shared cultural direction, independent from any one practitioner's
// aptitude. Repeated paid encounters move it one step at a time.
pub(in crate::simulation::campaign) fn custom_after(old: i8, contrast: bool) -> i8 {
    old.saturating_add(if contrast { 1 } else { -1 })
        .clamp(-3, 3)
}
pub(in crate::simulation::campaign) fn resonance(custom: i8, contrast: bool) -> u8 {
    u8::from(if contrast { custom >= 2 } else { custom <= -2 })
}

pub(super) const ARCHIVE: u8 = 1;
pub(super) const GATHERING: u8 = 2;
pub(super) const ENSEMBLE: u8 = 4;

#[derive(Clone, Copy)]
struct Recipe {
    channels: u8,
    requires: u32,
    mixed: bool,
    result: u32,
}

#[derive(Clone, Copy)]
pub(in crate::simulation::campaign) struct Traditions {
    pub(in crate::simulation::campaign) all: u32,
    pub(super) performance: u32,
    work: &'static [[u8; 7]],
    quarry: &'static [u8],
    recipes: &'static [Recipe],
    founders: &'static [[u8; 2]],
    variation: u8,
    pub(super) adults: u8,
    pub(super) ration: u8,
    pub(super) trust: u8,
    pub(super) reserve: u8,
    pub(super) idle: u8,
    pub(super) mixed: u8,
    pub(super) shared: u8,
    pub(super) takes: u8,
    pub(super) training: u32,
    pub(super) evidence: u32,
    pub(super) pupil: u32,
    pub(in crate::simulation::campaign) outbound: u32,
    pub(super) correspondence: u32,
    pub(super) exchange: u32,
}

pub(in crate::simulation::campaign) static BOOK: Traditions =
    include!(concat!(env!("OUT_DIR"), "/practices.rs"));

impl Traditions {
    pub(super) fn founder(&self, index: usize) -> [u8; 2] {
        self.founders[index % self.founders.len()]
    }

    // When only one parent is recorded, keep the line's first disposition.
    // Draw the other from that person and the community's founder pool.
    pub(super) fn successor(&self, previous: [u8; 2], slot: usize, generation: u32) -> [u8; 2] {
        let seed = generation
            .wrapping_mul(2654435761)
            .wrapping_add((slot as u32).wrapping_mul(2246822519));
        let other = self.founder((seed >> 16) as usize);
        let child = inheritance::inherit([previous, other], seed, 0, self.variation - 1);
        [previous[0], child[1]]
    }

    pub(super) fn family(
        &self,
        parents: [[[u8; 2]; 2]; 2],
        seed: u64,
    ) -> ([[u8; 2]; 2], [[u8; 2]; 2]) {
        let draw = (seed as u32 ^ (seed >> 32) as u32).wrapping_mul(2654435761);
        let [a, b] = inheritance::contributions(parents, draw);
        (
            self.siblings(a, b, seed),
            [
                inheritance::carried([a, b], draw),
                inheritance::carried([b, a], draw),
            ],
        )
    }

    pub(super) fn siblings(&self, a: [u8; 2], b: [u8; 2], seed: u64) -> [[u8; 2]; 2] {
        let seed = (seed as u32 ^ (seed >> 32) as u32).wrapping_mul(2654435761);
        let x = inheritance::inherit([a, b], seed, 0, self.variation - 1);
        let mut y = inheritance::inherit([b, a], seed, 0, self.variation - 1);
        // Keep the siblings distinct even when both parents are alike.
        let x = if a == b { a } else { x };
        if a == b {
            y = b;
        }
        if x == y {
            y[1] = y[1].wrapping_add(1) % self.variation;
        }
        [x, y]
    }

    // One novel practice per event in authored order. Archives can study a
    // complete set of sources. A conversation needs two contributing people.
    pub(super) fn discover(&self, channel: u8, mixed: bool, a: u32, b: u32) -> u32 {
        if a == 0 || b == 0 {
            return 0;
        }
        let available = if mixed { a | b } else { a & b };
        for r in self.recipes {
            if r.channels & channel != 0
                && (channel == ARCHIVE || mixed == r.mixed)
                && available & r.requires == r.requires
                && a & r.result == 0
            {
                return r.result;
            }
        }
        0
    }

    pub(super) fn work(&self, mut methods: u32, job: Building) -> u32 {
        let mut benefit = 0;
        methods &= self.all;
        while methods != 0 {
            benefit += u32::from(self.work[methods.trailing_zeros() as usize][job as usize]);
            methods &= methods - 1;
        }
        benefit
    }

    pub(in crate::simulation::campaign) fn quarry(&self, practice: u32) -> i16 {
        if practice & self.all == 0 || !practice.is_power_of_two() {
            return 0;
        }
        i16::from(self.quarry[practice.trailing_zeros() as usize])
    }
}

#[cfg(test)]
#[allow(dead_code)]
#[path = "practices_build.rs"]
mod compiler;

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    #[test]
    fn authoring_rejects_bad_slots_references_and_skill_inputs() {
        let data: Value = serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/practices.json"
        ))
        .unwrap();
        let base = compiler::table(&data);
        for (path, value) in [
            ("/methods/1/bit", json!(1)),
            ("/methods/4/id", json!("method.turns")),
            ("/methods/0/title", json!(["hello"])),
            ("/combinations/0/result", json!("method.missing")),
            ("/combinations/0/channels", json!(["missing"])),
            (
                "/combinations/0/requires",
                json!(["method.rest", "method.turns"]),
            ),
            ("/inheritance/variation", json!(1)),
            ("/inheritance/rationEvery", json!(0)),
            ("/culture/idleShifts", json!(0)),
        ] {
            let mut bad = data.clone();
            *bad.pointer_mut(path).unwrap() = value;
            assert!(
                std::panic::catch_unwind(|| compiler::table(&bad)).is_err(),
                "{path}"
            );
        }
        let mut changed = data;
        changed["methods"][4]["title"] = json!(["Reed mat", "Natte de roseaux"]);
        assert_eq!(compiler::table(&changed), base);
        changed["methods"][4]["work"] = json!({"yard":2});
        changed["combinations"][2]["channels"] = json!(["gathering"]);
        assert_ne!(compiler::table(&changed), base);
    }
    #[test]
    fn authored_recipes_and_quarry_lessons_can_use_the_last_address() {
        let mut data: Value = serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/practices.json"
        ))
        .unwrap();
        let rows = data["methods"].as_array_mut().unwrap();
        for n in rows.len()..32 {
            rows.push(json!({
                "id":format!("method.test{n}"), "bit":1u32 << n,
                "title":["Draft", "Essai"], "work":{"garden":1}, "quarry":1
            }));
        }
        data["methods"][31]["quarry"] = json!(1);
        let last = data["methods"][31]["id"].clone();
        data["lessons"]["outbound"] = last.clone();
        data["combinations"][0]["requires"][0] = last;
        let table = compiler::table(&data);
        assert!(table.contains("all:4294967295"));
        assert!(table.contains("outbound:2147483648"));
        assert!(table.contains("requires:2147483650"));
        data["methods"].as_array_mut().unwrap().push(json!({
            "id":"method.one_too_many", "bit":4294967296u64,
            "title":["Draft", "Essai"], "work":{"garden":1}
        }));
        assert!(std::panic::catch_unwind(|| compiler::table(&data)).is_err());
    }

    #[test]
    fn variants_consume_authored_inputs_and_shared_aptitudes() {
        assert_eq!(BOOK.discover(GATHERING, false, 16, 32), 0);
        assert_eq!(BOOK.discover(GATHERING, true, 16, 32), 64);
        assert_eq!(BOOK.discover(ENSEMBLE, true, 16, 32), 64);
        assert_eq!(BOOK.discover(ENSEMBLE, false, 16 | 64, 16 | 64), 128);
        assert_eq!(BOOK.discover(ENSEMBLE, false, 16 | 64, 16), 0);
        assert_eq!(BOOK.discover(GATHERING, true, 16 | 32, 0), 0);
        assert_eq!(BOOK.quarry(1), 1);
        for unknown in [0, 2, 3, 16, 128, !BOOK.all] {
            assert_eq!(BOOK.quarry(unknown), 0)
        }
        let custom = Traditions {
            variation: 2,
            founders: &[[1, 1]],
            ..BOOK
        };
        assert_eq!(custom.founder(100), [1, 1]);
        assert_eq!(custom.siblings([1, 1], [1, 1], 0), [[1, 1], [1, 0]]);
    }
}
