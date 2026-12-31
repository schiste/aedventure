//! Second readings of the same ground. Survey and excavation levels
//! persist across tunings. The book indexes only the first three distinct
//! finds of a family. Extra copies are still useful for notes.
use super::super::equipment::Slot;
use super::{Cell, Campaign, GameState, Job, Lesson, Record, Work, grid, site};
use serde::{Deserialize, Serialize};

pub const ITEMS: [&str; 8] = [
    "item.paper_boat",
    "item.rooster_clock",
    "item.woods_compass",
    "item.red_deck",
    "item.georges_pick",
    "item.stray_boots",
    "item.bell_buoy",
    "item.wedding_cups",
];
const CASE: &str = "item.missing_property";
const KEYS: [(Slot, Lesson); 8] = [
    (Slot::Head, Lesson::Theory),
    (Slot::Ring, Lesson::Tempo),
    (Slot::Shoulders, Lesson::Sustain),
    (Slot::Head, Lesson::Tempo),
    (Slot::Arms, Lesson::Sustain),
    (Slot::Legs, Lesson::Sustain),
    (Slot::Belt, Lesson::Theory),
    (Slot::Necklace, Lesson::Theory),
];
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Clipping {
    pub at: Cell,
    pub series: u8,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Find {
    pub series: u8,
    pub total: u8,
    pub number: Option<u8>,
    pub slot: Slot,
    pub lesson: Lesson,
    pub locked: bool,
    pub stage: u8,
}

// Floodplain farmland yields the river series. Keeps rare marshes,
// coastline and vineyard evidence in the right kind of ground.
pub fn family(at: Cell) -> u8 {
    let [kind, _, river, _] = grid::data(at);
    if kind == 1 && river != 0 {
        0
    } else {
        kind.min(7)
    }
}
pub fn active(c: &Campaign, at: Cell, kind: u8) -> bool {
    family(at) == kind && c.inventory.contains(ITEMS[usize::from(kind)])
}
fn page(c: &Campaign, at: Cell, r: &Record) -> Option<Find> {
    let h = &c.horizon;
    if !r.searched
        || !r.surveyed
        || !h.outside()
        || h.diverted
        || h.encounter.is_some()
        || h.walk.is_some()
        || (!r.solved && site(at).is_some())
    {
        return None;
    }
    let series = family(at);
    let (slot, lesson) = KEYS[usize::from(series)];
    let pages = || h.archive.iter().filter(|v| v.series == series);
    let total = pages().count().min(3) as u8;
    let number = pages().position(|v| v.at == at).map(|p| p as u8);
    let skill = match lesson {
        Lesson::Tempo => h.tempo,
        Lesson::Theory => h.theory,
        Lesson::Sustain => h.stamina,
    };
    let locked = total == 2 && number.is_none() && skill < 1 && c.equipment.usable(slot) == 0;
    Some(Find {
        series,
        total,
        number,
        slot,
        lesson,
        locked,
        stage: r.layer.min(2),
    })
}
pub(super) fn project(
    c: &Campaign,
    at: Cell,
    r: &Record,
    fast: f64,
    work: &mut Vec<Job>,
) -> Option<Find> {
    let p = page(c, at, r)?;
    if !c.horizon.busy() {
        if p.stage == 0 {
            work.push(Job {
                work: Work::Trace,
                seconds: 6. / fast,
                cost: 0,
            });
        } else if p.stage == 1 && !p.locked {
            work.push(Job {
                work: Work::Lift,
                seconds: 10. / fast,
                cost: 0,
            });
        }
    }
    Some(p)
}
pub(super) fn finish(c: &mut Campaign, at: Cell, work: Work) {
    let r = c.horizon.reading(at);
    let Some(p) = page(c, at, &r) else { return };
    let h = &mut c.horizon;
    match work {
        Work::Trace if p.stage == 0 => {
            h.at(at).layer = 1;
            h.notes = h.notes.saturating_add(1);
        }
        Work::Lift if p.stage == 1 && !p.locked => {
            h.at(at).layer = 2;
            h.notes = h.notes.saturating_add(2);
            if p.total < 3 && p.number.is_none() {
                h.archive.push(Clipping {
                    at,
                    series: p.series,
                });
                c.inventory.insert(CASE.into());
                if p.total == 2 {
                    c.inventory.insert(ITEMS[usize::from(p.series)].into());
                }
            }
        }
        _ => {}
    }
}
pub(super) fn repair(c: &mut Campaign) {
    let h = &mut c.horizon;
    let mut count = [0; 8];
    let mut used = std::collections::BTreeSet::new();
    h.archive.retain(|v| {
        if usize::from(v.at) >= grid::COUNT
            || grid::data(v.at)[0] == 0
            || family(v.at) != v.series
            || !h
                .records
                .iter()
                .any(|r| r.cell == v.at && r.searched && r.layer == 2)
            || !used.insert(v.at)
        {
            return false;
        }
        let n = &mut count[usize::from(v.series)];
        *n += 1;
        *n <= 3
    });
}
pub(super) fn scrap(s: &mut GameState) {
    let n = s.inventory.entry("item.scrap_metal".into()).or_default();
    *n = n.saturating_add(1);
}
