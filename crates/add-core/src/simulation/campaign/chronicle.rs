//! Data-driven story graph. Both clients read the same authored book, but only
//! the simulation can open a reel or award a take. The tape box stays bounded
//! even over thousands of cycles.
use super::{Campaign, GameState};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Chronicle {
    pub springs: u8,
    pub coils: u8,
    pub takes: Vec<Take>,
    pub open: Vec<u8>,
    pub missing: Vec<Goal>,
    pub total: u32,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Take {
    reel: u8,
    side: u8,
    cycle: u32,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Goal {
    pub(super) reel: u8,
    pub(super) key: Metric,
    value: u32,
    target: u32,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Metric {
    After,
    Side,
    Crew,
    Vote,
    Share,
    Keep,
    Population,
    Memory,
    Holdings,
    Clears,
    Automation,
    Allies,
    Rebellions,
    Rings,
    Cycle,
}

#[derive(Deserialize)]
struct Reel {
    id: u8,
    needs: std::collections::BTreeMap<String, u32>,
    takes: [Reward; 2],
}
#[derive(Deserialize)]
struct Reward {
    kind: Gift,
    amount: u8,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Gift {
    Polish,
    Memory,
    Storage,
    Trust,
    Supplies,
    Coil,
    Reserve,
}

type IndexedReel = (Reel, Vec<(Metric, u32)>);

fn book() -> &'static [IndexedReel] {
    static DATA: OnceLock<Vec<IndexedReel>> = OnceLock::new();
    DATA.get_or_init(|| {
        let reels: Vec<Reel> = serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/recordings.json"
        ))
        .expect("invalid recording book");
        reels
            .into_iter()
            .map(|r| {
                let needs = r
                    .needs
                    .iter()
                    .map(|(key, n)| {
                        (
                            serde_json::from_value(serde_json::Value::String(key.clone()))
                                .expect("unknown reel condition"),
                            *n,
                        )
                    })
                    .collect();
                (r, needs)
            })
            .collect()
    })
}

pub fn sync(s: &GameState, c: &mut Campaign) {
    use Metric::*;
    let h = &mut c.chronicle;
    h.open.clear();
    h.missing.clear();
    let take = |index: u32| {
        h.takes
            .iter()
            .find(|t| t.cycle == c.cycle && u32::from(t.reel) == index)
    };
    for (r, needs) in book() {
        if take(r.id.into()).is_some() {
            continue;
        }
        let mut locked = false;
        for &(key, target) in needs {
            let value = match key {
                After if take(target).is_some() => continue,
                After => 0,
                Side => {
                    let Some(t) = take(r.needs["after"]) else {
                        continue;
                    };
                    if u32::from(t.side) == target {
                        continue;
                    }
                    t.side.into()
                }
                Crew => s.roster.total_crew.into(),
                Share => u32::from(c.last_choice == Some(super::Action::Share)),
                Keep => u32::from(c.last_choice == Some(super::Action::Keep)),
                Vote => u32::from(c.decision.is_some()),
                Population => c.town.population() as u32,
                Memory => c.memory,
                Holdings => c.region.holdings(),
                Clears => c.depths.clears,
                Automation => c.automation.into(),
                Allies => c.allies,
                Rebellions => c.rebellions,
                Rings => s.bubble.reach_from_base.into(),
                Cycle => c.cycle,
            };
            if key == Side || value < target {
                h.missing.push(Goal {
                    reel: r.id,
                    key,
                    value,
                    target,
                });
                locked = true;
            }
        }
        if !locked {
            h.open.push(r.id)
        }
    }
}

pub fn apply(s: &mut GameState, c: &mut Campaign, reel: u8, side: u8) -> bool {
    sync(s, c);
    if !c.chronicle.open.contains(&reel) {
        return false;
    }
    let Some(reward) = book()
        .iter()
        .find(|(r, _)| r.id == reel)
        .and_then(|(r, _)| r.takes.get(usize::from(side)))
    else {
        return false;
    };
    use Gift::*;
    let h = &mut c.chronicle;
    let n = reward.amount;
    match reward.kind {
        Memory => c.memory = c.memory.saturating_add(n.into()),
        Supplies => c.town.supplies = c.town.supplies.saturating_add(n.into()).min(999),
        Trust => c.town.trust = c.town.trust.saturating_add(n).min(100),
        Polish => {
            s.crystal_circle.field_polish_level = (s.crystal_circle.field_polish_level + n).min(10)
        }
        Storage => s.crystal_circle.storage_level = (s.crystal_circle.storage_level + n).min(4),
        Coil => h.coils = (h.coils + n).min(3),
        Reserve => h.springs = (h.springs + n).min(3),
    }
    h.takes.retain(|t| t.reel != reel);
    h.takes.push(Take {
        reel,
        side,
        cycle: c.cycle,
    });
    h.total = h.total.saturating_add(1);
    use super::engine::{Entity, Outcome};
    c.world.record(
        Outcome::Recording(reel, side, c.cycle),
        vec![Entity::Hero, Entity::Studio],
        vec![Entity::Hero],
        None,
    );
    true
}
