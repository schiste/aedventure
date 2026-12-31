//! One soundcheck per actual venue, in any order. The take keeps the
//! chosen voice and the address through retuning. Sound is entirely optional.
use super::{DEVICE, GameState};
use crate::simulation::campaign::horizon::grid::Cell;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;
use std::sync::OnceLock;

fn rooms() -> &'static [Cell] {
    static IDS: OnceLock<Vec<Cell>> = OnceLock::new();
    IDS.get_or_init(|| {
        let rows: Vec<(Cell, serde::de::IgnoredAny, serde::de::IgnoredAny)> = serde_json::from_str(
            include_str!("../../../../../../packages/add-content/src/content/venue-register.json"),
        )
        .expect("venue register");
        rows.into_iter().map(|r| r.0).collect()
    })
}
pub(in crate::simulation::campaign) fn listed(inventory: &BTreeSet<String>, at: Cell) -> bool {
    inventory.contains(DEVICE) && rooms().binary_search(&at).is_ok()
}
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Part {
    Bass,
    Voice,
    Keys,
}
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub struct Take {
    pub at: Cell,
    pub part: Part,
}

pub(super) fn reconcile(records: &mut Vec<Take>) {
    let mut seen = BTreeSet::new();
    records.retain(|p| rooms().binary_search(&p.at).is_ok() && seen.insert(p.at))
}
pub(in crate::simulation::campaign) fn full(line: &[Take]) -> bool {
    [Part::Bass, Part::Voice, Part::Keys]
        .iter()
        .all(|voice| line.iter().any(|r| r.part == *voice))
}
pub(in crate::simulation::campaign) fn capture(s: &mut GameState, now: Cell, take: Take) -> bool {
    let Some(c) = &mut s.campaign else {
        return false;
    };
    let h = &mut c.horizon;
    let seats = &mut c.recorder.rooms;
    if take.at != now
        || !listed(&c.inventory, now)
        || !h.outside()
        || h.busy()
        || h.diverted
        || h.trail.last() != Some(&now)
        || !h.records.iter().any(|r| r.cell == now && r.surveyed)
        || seats.iter().any(|e| e.at == now)
    {
        return false;
    }
    let together = full(seats);
    seats.push(take);
    if !together && full(seats) {
        c.memory = c.memory.saturating_add(1)
    }
    if c.recorder.stage_copy(now) {
        h.notes = h.notes.saturating_add(1);
    }
    match take.part {
        Part::Bass => h.packs = h.packs.saturating_add(2),
        Part::Voice => h.notes = h.notes.saturating_add(2),
        Part::Keys => {
            let n = s.inventory.entry("item.scrap_metal".into()).or_default();
            *n = n.saturating_add(2)
        }
    }
    true
}
#[cfg(test)]
mod tests {
    use super::*;
    use crate::simulation::campaign::horizon::{Record, grid};
    #[test]
    fn every_venue_is_on_land_and_the_first_trio_pays_once() {
        let mut sim = super::super::tests::setup();
        let s = &mut sim.state;
        let before = s.campaign.as_ref().unwrap().memory;
        assert_eq!(rooms().len(), 83);
        assert!(rooms().windows(2).all(|p| p[0] < p[1]));
        for (i, &at) in rooms().iter().enumerate() {
            assert_ne!(grid::data(at)[0], 0);
            assert!(grid::local(s, at).is_none());
            let take = Take {
                at,
                part: [Part::Bass, Part::Voice, Part::Keys][i % 3],
            };
            assert!(!capture(s, at, take));
            s.campaign.as_mut().unwrap().horizon.trail.push(at);
            assert!(!capture(s, at, take));
            s.campaign.as_mut().unwrap().horizon.records.push(Record {
                cell: at,
                surveyed: true,
                ..Default::default()
            });
            assert!(!capture(s, at + 1, take));
            assert!(capture(s, at, take));
            assert!(!capture(s, at, take));
            assert_eq!(
                s.campaign.as_ref().unwrap().memory,
                before + u32::from(i >= 2)
            )
        }
        let c = s.campaign.as_ref().unwrap();
        assert_eq!(c.recorder.rooms.len(), 83);
        assert_eq!(c.horizon.packs, 56);
        assert_eq!(c.horizon.notes, 62);
        assert_eq!(c.recorder.records.len(), 6);
        assert!(
            c.recorder
                .records
                .iter()
                .all(|p| !p.covered && p.venue.is_some())
        );
        let d = c.recorder.clone().retune();
        assert_eq!(d.rooms, c.recorder.rooms);
        assert!(!d.listening);
    }
}
