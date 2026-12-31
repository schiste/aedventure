//! Compact, lossless campaign saves. Only the clone made by export_save
//! ever carries this ledger. Live snapshots retain the readable Record shape.
//! Sight and action history are distinct: a neighbour can be visible without
//! ever having been visited. Preserve visit order and every depleted store.
use super::{GameState, Record, grid};
use serde::de::Error;
use serde::{Deserialize, Serialize};
use std::mem;

const THRESHOLD: usize = 512;
const WORDS: usize = grid::COUNT.div_ceil(32);

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub(crate) struct Ledger {
    known: Vec<u32>,
    // Two unsigned words per visit, independent of host byte order.
    plots: Vec<[u32; 2]>,
    // Only records with a running harvest or numbered 500 m finds pay for it.
    harvest: Vec<(usize, u16, f64)>,
    local: Vec<(usize, Vec<usize>)>,
    #[serde(default)]
    history: Vec<(usize, u16, u8)>,
}

fn encode(r: &Record) -> [u32; 2] {
    let identity = u32::from(r.cell) | (u32::from(r.visits) << 16);
    let status = u32::from(r.traveller)
        | (u32::from(r.surveyed) << 1)
        | (u32::from(r.searched) << 2)
        | (u32::from(r.solved) << 3)
        | (u32::from(r.settled) << 4)
        | (u32::from(r.layer) << 5)
        | (u32::from(r.attempts) << 13)
        | (u32::from(r.stores) << 21);
    [identity, status]
}

fn decode([id, flags]: [u32; 2]) -> Result<Record, serde_json::Error> {
    let cell = id as u16;
    if usize::from(cell) >= grid::COUNT || flags >> 29 != 0 {
        return Err(serde_json::Error::custom("invalid travel record"));
    }
    Ok(Record {
        cell,
        visits: (id >> 16) as u16,
        traveller: flags & 1 != 0,
        surveyed: flags & 2 != 0,
        searched: flags & 4 != 0,
        solved: flags & 8 != 0,
        settled: flags & 16 != 0,
        layer: (flags >> 5) as u8,
        attempts: (flags >> 13) as u8,
        stores: (flags >> 21) as u8,
        ..Default::default()
    })
}

pub(crate) fn fold(state: &mut GameState) {
    let Some(c) = &mut state.campaign else { return };
    let h = &mut c.horizon;
    if h.records.len() < THRESHOLD
        || h.records.len() > grid::COUNT
        || h.records.iter().any(|r| usize::from(r.cell) >= grid::COUNT)
    {
        return;
    }
    let mut known = vec![0u32; WORDS];
    for &at in &state.discovered_cells {
        // A future map extension should retain all positions in plain JSON
        // until its own address format is supported.
        let Some(i) = grid::id(at).map(usize::from) else {
            return;
        };
        known[i / 32] |= 1 << (i % 32);
    }
    let mut log = Ledger {
        known,
        plots: Vec::with_capacity(h.records.len()),
        harvest: vec![],
        local: vec![],
        history: vec![],
    };
    for (index, r) in mem::take(&mut h.records).into_iter().enumerate() {
        log.plots.push(encode(&r));
        if r.taken != 0 || r.last != 0. {
            log.harvest.push((index, r.taken, r.last))
        }
        if !r.finds.is_empty() {
            log.local.push((index, r.finds))
        }
        if r.grade != 0 || r.disturbances != 0 {
            log.history.push((index, r.disturbances, r.grade));
        }
    }
    state.discovered_cells.clear();
    h.ledger = Some(log)
}

pub(crate) fn unfold(state: &mut GameState) -> Result<(), serde_json::Error> {
    let Some(c) = &mut state.campaign else {
        return Ok(());
    };
    let h = &mut c.horizon;
    let Some(log) = h.ledger.take() else {
        return Ok(());
    };
    if log.known.len() != WORDS
        || log.plots.len() > grid::COUNT
        || !h.records.is_empty()
        || !state.discovered_cells.is_empty()
        || log.harvest.len() > log.plots.len()
        || log.local.len() > log.plots.len()
        || log.history.len() > log.plots.len()
    {
        return Err(serde_json::Error::custom("inconsistent travel ledger"));
    }
    let mut plots = log
        .plots
        .into_iter()
        .map(decode)
        .collect::<Result<Vec<_>, _>>()?;
    for (index, amount, at) in log.harvest {
        let r = plots
            .get_mut(index)
            .ok_or_else(|| serde_json::Error::custom("missing harvest location"))?;
        r.taken = amount;
        r.last = at;
    }
    for (index, finds) in log.local {
        let r = plots
            .get_mut(index)
            .ok_or_else(|| serde_json::Error::custom("missing survey location"))?;
        r.finds = finds
    }
    for (index, disturbances, grade) in log.history {
        let r = plots
            .get_mut(index)
            .ok_or_else(|| serde_json::Error::custom("missing field history location"))?;
        r.disturbances = disturbances;
        r.grade = grade;
    }
    h.records = plots;
    state.discovered_cells.extend(
        (0..grid::COUNT)
            .filter(|&i| log.known[i / 32] & (1 << (i % 32)) != 0)
            .map(|i| grid::xy(i as u16)),
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{export_save, import_save, simulation::campaign::crossing};
    fn sample(n: usize) -> GameState {
        let mut s = crossing::arrive(crossing::Command::Start).into_state();
        let h = &mut s.campaign.as_mut().unwrap().horizon;
        for i in 0..n {
            let cell = i as u16;
            s.discovered_cells.insert(grid::xy(cell));
            h.records.push(Record {
                cell,
                visits: if i == 3 { u16::MAX } else { 1 },
                attempts: (i % 4) as u8,
                layer: (i % 8) as u8,
                traveller: i % 2 == 0,
                surveyed: i & 2 != 0,
                searched: i & 4 != 0,
                solved: i & 8 != 0,
                settled: i & 16 != 0,
                stores: (i % 256) as u8,
                taken: if i % 9 == 0 { u16::MAX } else { 0 },
                last: if i % 9 == 0 { 12800.25 + i as f64 } else { 0. },
                finds: if i % 37 == 0 { vec![1, 22, 44] } else { vec![] },
                grade: (i % 4) as u8,
                disturbances: (i % 31) as u16,
            })
        }
        // Seeing a hex is different from walking on it.
        s.discovered_cells
            .insert(grid::xy((grid::COUNT - 1) as u16));
        h.records.reverse();
        s
    }
    #[test]
    fn large_world_and_boundary_sizes_replay_and_fit_the_import_limit() {
        for n in [THRESHOLD - 1, THRESHOLD, 26689] {
            let s = sample(n);
            let original = serde_json::to_string_pretty(&s).unwrap();
            let text = export_save(&s).unwrap();
            let bytes = serde_json::to_string(&text).unwrap().len();
            eprintln!(
                "{n} synthetic records: {} pretty JSON, {} in slot",
                original.len(),
                bytes
            );
            assert!(bytes < 1_000_000);
            assert_eq!(
                serde_json::from_str::<serde_json::Value>(&text)
                    .unwrap()
                    .pointer("/campaign/horizon/ledger")
                    .is_some(),
                n >= THRESHOLD
            );
            let restored = import_save(&text).unwrap();
            assert_eq!(restored.discovered_cells, s.discovered_cells);
            assert_eq!(
                restored.campaign.as_ref().unwrap().horizon,
                s.campaign.as_ref().unwrap().horizon
            );
            assert_eq!(export_save(&restored).unwrap(), text);
            assert_eq!(
                import_save(&original).unwrap().campaign.unwrap().horizon,
                restored.campaign.unwrap().horizon
            );
        }
    }

    #[test]
    fn reject_corrupted_addresses_and_conflicting_representations() {
        let mut s = sample(THRESHOLD);
        fold(&mut s);
        let mut bad = s.clone();
        bad.campaign
            .as_mut()
            .unwrap()
            .horizon
            .ledger
            .as_mut()
            .unwrap()
            .known
            .pop();
        assert!(unfold(&mut bad).is_err());
        let mut bad = s.clone();
        bad.campaign
            .as_mut()
            .unwrap()
            .horizon
            .ledger
            .as_mut()
            .unwrap()
            .plots[2][0] = u32::MAX;
        assert!(unfold(&mut bad).is_err());
        let mut bad = s.clone();
        bad.campaign
            .as_mut()
            .unwrap()
            .horizon
            .ledger
            .as_mut()
            .unwrap()
            .harvest[0]
            .0 = THRESHOLD;
        assert!(unfold(&mut bad).is_err());
        s.discovered_cells.insert(grid::xy(3));
        assert!(unfold(&mut s).is_err());
    }
    #[test]
    fn never_drop_an_unfamiliar_coordinate() {
        let mut s = sample(THRESHOLD);
        let mut far = grid::xy(5);
        far.q = i16::MAX;
        s.discovered_cells.insert(far);
        let text = export_save(&s).unwrap();
        assert!(
            !serde_json::from_str::<serde_json::Value>(&text)
                .unwrap()
                .pointer("/campaign/horizon/ledger")
                .is_some()
        );
        assert_eq!(
            import_save(&text).unwrap().discovered_cells,
            s.discovered_cells
        );
    }
}
