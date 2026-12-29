//! Surveyed, fictional interiors in the wilderness. A survey discloses a sign
//! in a cell with the right physical setting. The site does not have to be
//! completed to cross the cell and never consumes surface discoveries.
use super::super::horizon::{
    self, Record,
    grid::{self, Cell},
};
use super::{Chapter, Depths, Fight, Find, GameState, Gear, Note, Run, Subject, Tile, maze};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Family {
    Burrow,
    Roots,
    Pipes,
    Quarry,
    Reed,
    Cove,
    Press,
    Ferry,
    Span,
    Relay,
}
use Family::*;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Skill {
    Tempo,
    Theory,
    Stamina,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Wilderness {
    pub(super) at: Cell,
    pub(super) family: Family,
    pub(super) surveyed: bool,
    searched: bool,
    pub(super) risk: u8,
    pub(super) spare: bool,
    item: String,
    has_key: bool,
    skill: Skill,
    rank: u16,
    unlocked: bool,
    returns: u16,
    cover: u8,
    road: bool,
    river: bool,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct WildRun {
    pub(super) site: Wilderness,
    quiet: bool,
    noise: u8,
    cover: u8,
    passes: u8,
}

#[derive(Clone, Default, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub(super) struct Log {
    tools: BTreeSet<Family>,
    // JS snapshots require string keys even for numeric cell IDs.
    returns: BTreeMap<String, u16>,
    last: Option<Family>,
    place: Option<Cell>,
}
impl Log {
    pub(super) fn empty(&self) -> bool {
        self.tools.is_empty() && self.returns.is_empty() && self.place.is_none()
    }
    pub(super) fn start(&mut self, site: Option<&Wilderness>) {
        self.last = None;
        self.place = site.map(|s| s.at);
    }
    pub(super) fn bank(&mut self, w: &WildRun, packed: bool) {
        let n = self.returns.entry(w.site.at.to_string()).or_default();
        *n = n.saturating_add(1);
        if packed && w.site.unlocked {
            self.last = Some(w.site.family);
            self.tools.insert(w.site.family);
        }
    }
}

// One maximum per cluster, with deterministic tie breaking. Minority land
// classes get an advantage without putting a chamber in every rare cell.
fn score(at: Cell) -> u32 {
    let [ground, road, river, _] = grid::data(at);
    if ground == 0 {
        return 0;
    }
    let offset = match ground {
        5..=7 => 1650,
        3 => 650,
        2 | 4 => 310,
        _ if road != 0 && river != 0 => 420,
        _ if road != 0 || river != 0 => 180,
        _ => 0,
    };
    maze::next(u32::from(at).wrapping_mul(0x9e3779b9) ^ 0x4c617069) % 10000 + offset
}
pub(super) fn family(s: &GameState, at: Cell) -> Option<Family> {
    let priority = score(at);
    if priority < 9320
        || grid::local(s, at).is_some()
        || horizon::reserved_for_story(at)
        || (0..6)
            .filter_map(|n| grid::adjacent(at, n))
            .any(|other| (score(other), other) > (priority, at))
    {
        return None;
    }
    let [ground, road, river, _] = grid::data(at);
    Some(match ground {
        1 if river != 0 && road != 0 => Span,
        1 if river != 0 => Ferry,
        1 if road != 0 => Relay,
        1 => Burrow,
        2 => Roots,
        3 => Pipes,
        4 => Quarry,
        5 => Reed,
        6 => Cove,
        7 => Press,
        _ => return None,
    })
}

pub(in crate::simulation::chapter) fn wilderness_offer(
    s: &GameState,
    c: &Chapter,
    at: Cell,
    record: &Record,
) -> Option<Wilderness> {
    if c.horizon.trail.last().copied() != Some(at)
        || c.horizon.busy()
        || c.horizon.diverted
        || c.equipment.active()
        || s.roster.total_crew == 0
        || c.crew_arrival > 0.
        || s.hero_survival.forced_return.is_some()
        || s.roster.hero_assigned
        || grid::id(s.hero_map) != Some(at)
        || record.cell != at
        || record.visits == 0
    {
        return None;
    }
    let family = family(s, at)?;
    let [_, road, river, pop] = grid::data(at);
    let skill = match family {
        Burrow | Ferry | Relay => Skill::Tempo,
        Roots | Quarry | Reed | Cove => Skill::Stamina,
        _ => Skill::Theory,
    };
    let lesson = match skill {
        Skill::Tempo => c.horizon.tempo,
        Skill::Stamina => c.horizon.stamina,
        Skill::Theory => c.horizon.theory,
    };
    let (item, rank) = match family {
        Burrow => ("item.seed_bag", 1),
        Roots => ("item.pigeon_ring", 2),
        Pipes => ("item.punch_pliers", 2),
        Quarry => ("item.plumb", 2),
        Reed => ("item.twin_bowl", 1),
        Cove => ("item.tide_table", 3),
        Press => ("item.champagne_cage", 1),
        Ferry => ("item.ferry_token", 2),
        Span => ("item.span_rule", 3),
        Relay => ("item.lap_watch", 1),
    };
    let has_key = c.inventory.contains(item);
    let searched = record.searched;
    let unlocked = searched && (has_key || lesson >= rank);
    let risk = match family {
        Span | Cove => 3,
        Burrow | Relay if pop < 3 => 1,
        _ if pop >= 3 || river.count_ones() >= 4 => 3,
        _ => 2,
    };
    let cover = u8::from(searched)
        + u8::from(c.depths.bonus(Gear::Muffler) > 0)
        + u8::from(c.depths.wild.tools.contains(&Roots));
    Some(Wilderness {
        at,
        family,
        surveyed: record.surveyed,
        searched,
        spare: c.depths.wild.tools.contains(&family),
        risk,
        item: item.into(),
        has_key,
        skill,
        rank,
        unlocked,
        returns: c
            .depths
            .wild
            .returns
            .get(&at.to_string())
            .copied()
            .unwrap_or_default(),
        cover,
        road: road != 0,
        river: river != 0,
    })
}

pub(super) fn available(s: &GameState, c: &Chapter) -> Option<Wilderness> {
    let &at = c.horizon.trail.last()?;
    let record = c
        .horizon
        .records
        .iter()
        .find(|r| r.cell == at && r.surveyed)?;
    wilderness_offer(s, c, at, record)
}
impl Wilderness {
    // Successful banking changes the current site only. Backing out and
    // opening the same door never rerolls the board or the initial track.
    pub(super) fn seed(&self) -> u32 {
        let masks = u32::from_le_bytes(grid::data(self.at));
        // Preserve all 16 address bits so similar neighboring mask patterns
        // cannot cancel a coordinate when composing the random stream.
        let variant = maze::next(masks) ^ u32::from(self.returns);
        maze::next(((variant << 16) | u32::from(self.at)).wrapping_mul(0x9e3779b9))
    }
    pub(super) fn subject(&self, seed: u32) -> Subject {
        match self.family {
            Burrow | Roots => Subject::Hare,
            Pipes | Press => Subject::Chitin,
            Quarry | Cove => Subject::Vulture,
            // Escaped piranhas belong to tributaries near Beauval.
            Ferry | Span | Reed if grid::distance(self.at, 25847) <= 10 && self.river => {
                Subject::Piranha
            }
            Relay if self.road && seed % 2 == 0 => Subject::Vulture,
            _ if seed % 3 == 0 => Subject::Hare,
            _ => Subject::Chitin,
        }
    }
}

impl Run {
    pub(super) fn begin_wild(&mut self, d: &Depths, site: Wilderness, quiet: bool) {
        let trained = |f| u32::from(d.wild.tools.contains(&f));
        self.riposte_bonus += trained(Pipes);
        self.guard_bonus += trained(Quarry);
        self.recovery_bonus += 2 * trained(Reed);
        self.light_bonus += trained(Cove);
        self.tonics += trained(Press) as u8;
        self.focus_bonus += trained(Ferry) as u8;
        self.burst_bonus += 2 * trained(Span);
        self.gate_bonus += trained(Relay);
        self.find = if site.unlocked {
            Find::Hidden
        } else {
            Find::Ordinary
        };
        if !quiet {
            self.haul = 1 + u32::from(site.risk);
        }
        self.wild = Some(WildRun {
            noise: if quiet { 0 } else { 2 },
            passes: if quiet { 2 + trained(Burrow) as u8 } else { 0 },
            cover: site.cover,
            site,
            quiet,
        });
        self.wild_floor();
        self.reveal();
    }
    pub(super) fn wild_floor(&mut self) {
        let Some(w) = &mut self.wild else { return };
        let family = w.site.family;
        let deep = self.depth > 1;
        if deep {
            w.noise = w.noise.saturating_sub(1);
            w.passes = if w.quiet { 1 } else { 0 };
            if family == Burrow {
                w.passes = 0;
            }
            if family == Reed {
                w.cover = 0;
            }
            if family == Span {
                w.noise = (w.noise + 1).min(4);
            }
            if family == Relay {
                w.passes = w.passes.saturating_add(1);
            }
        }
        let mut mark = self.find == Find::Hidden;
        for t in &mut self.board {
            *t = match (family, *t) {
                (_, Tile::Cache) if mark => {
                    mark = false;
                    Tile::Niche
                }
                (Roots | Reed, Tile::Trap) => Tile::Spores,
                (Press | Pipes, Tile::Trap) => Tile::Glass,
                (Cove | Quarry | Span, Tile::Trap) => Tile::Rubble,
                (Roots, Tile::Spring) if deep => Tile::Spores,
                (Ferry, Tile::Spring) if deep => Tile::Cache,
                (Quarry, Tile::Rat) if deep => Tile::Reverb,
                (Press | Reed | Ferry | Span, Tile::Bat) => Tile::Reverb,
                (Pipes, Tile::Bat) if deep => Tile::Ratroach,
                (Pipes | Relay | Cove, Tile::Rat) => Tile::Ratroach,
                _ => continue,
            }
        }
        self.seen.fill(false);
        self.trail.fill(false);
    }
    pub(super) fn wild_find(&mut self) {
        if let Some(w) = &mut self.wild {
            w.noise = 0;
            w.passes = w.passes.saturating_add(1);
            self.hp = (self.hp + 12).min(self.max_hp);
        }
    }
    pub(super) fn hush(&mut self) -> bool {
        if self.fight.is_some() {
            return false;
        }
        let Some(w) = &mut self.wild else {
            return false;
        };
        if w.cover == 0 || w.noise == 0 {
            return false;
        }
        w.cover -= 1;
        w.noise = w.noise.saturating_sub(3);
        self.note = Note::Hide;
        true
    }
}
impl WildRun {
    pub(super) fn enter(&mut self, tile: Tile, depth: u32) -> bool {
        if tile.enemy() && self.passes > 0 && self.noise < 4 {
            self.passes -= 1;
            return true;
        }
        if tile.hazard() {
            self.raise(if depth > 1 && self.site.family == Press {
                2
            } else {
                1
            })
        } else if tile.enemy() {
            self.raise(1)
        }
        false
    }
    pub(super) fn raise(&mut self, amount: u8) {
        self.noise = self.noise.saturating_add(amount).min(4);
    }
    pub(super) fn intent(&self, f: &mut Fight, depth: u32) {
        if f.kind == Tile::Gate {
            let pattern = match self.site.family {
                Burrow => [2, 11, 5],
                Roots => [6, 4, 9],
                Pipes => [7, 3, 8],
                Quarry => [10, 2, 6],
                Reed => [3, 8, 7],
                Cove => [3, 5, 11],
                Press => [6, 9, 3],
                Ferry => [4, 5, 9],
                Span => [9, 6, 5],
                Relay => [5, 8, 4],
            };
            f.incoming = pattern[(f.round % 3) as usize] + 2 * (depth - 1);
            // Forcing the chest has already alerted the warden. Quieting
            // the room prevents extra noise but cannot undo that choice.
            if !self.quiet {
                f.incoming += 2 * u32::from(self.site.risk);
            }
            if depth > 1 && self.site.family == Cove && f.round % 3 == 2 {
                f.incoming += 3;
            }
        }
        f.incoming += u32::from(self.noise / 2);
    }
}

#[cfg(test)]
#[path = "wild_play.rs"]
mod tests;
