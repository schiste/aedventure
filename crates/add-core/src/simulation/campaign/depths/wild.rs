//! Surveyed, fictional interiors in the wilderness. A survey discloses a sign
//! in a cell with the right physical setting. The site does not have to be
//! completed to cross the cell and never consumes surface discoveries.
use super::super::horizon::{
    self, Record,
    grid::{self, Cell},
};
use super::{Campaign, Depths, Fight, Find, GameState, Gear, Note, Run, Subject, Tile, maze};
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

// Key requirements, wardens and floor changes belong to content. Geography
// selects a profile once. Entering, restoring and advancing a floor consult
// the same profile and consume the same random stream as the previous map.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Deep {
    Sealed,
    Normal,
    Exposed,
    Surge,
    Loud,
    Alert,
    Shortcut,
}
#[derive(Clone, Copy)]
enum Population {
    Hare,
    Chitin,
    Vulture,
    River,
    Road,
}
struct Profile {
    item: &'static str,
    skill: Skill,
    rank: u16,
    risk: u8,
    subject: Population,
    pattern: [u32; 3],
    deep: Deep,
    transform: &'static [(Tile, Tile, bool)],
}
impl Profile {
    fn tile(&self, original: Tile, deep: bool) -> Tile {
        self.transform
            .iter()
            .find(|&&(from, _, lower)| from == original && (!lower || deep))
            .map_or(original, |&(_, to, _)| to)
    }
}
include!(concat!(env!("OUT_DIR"), "/wild_rules.rs"));

// One maximum per cluster, with deterministic tie breaking. Minority land
// classes get an advantage without putting a chamber in every rare cell.
fn score(at: Cell) -> u32 {
    let [ground, road, river, _] = grid::data(at);
    if ground == 0 {
        return 0;
    }
    let mut offset = BONUS[ground as usize];
    if offset == 0 {
        offset = if road != 0 && river != 0 {
            BOTH
        } else if road != 0 || river != 0 {
            ROADORRIVER
        } else {
            0
        };
    }
    maze::next(u32::from(at).wrapping_mul(0x9e3779b9) ^ 0x4c617069) % 10000 + offset
}
pub(super) fn family(s: &GameState, at: Cell) -> Option<Family> {
    let priority = score(at);
    if priority < THRESHOLD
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
        1 if river != 0 && road != 0 => BOTHFAMILY,
        1 if river != 0 => RIVER,
        1 if road != 0 => ROAD,
        _ => *TERRAIN.get(ground.checked_sub(1)? as usize)?,
    })
}

pub(in crate::simulation::campaign) fn wilderness_offer(
    s: &GameState,
    c: &Campaign,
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
    let rules = family.rules();
    let skill = rules.skill;
    let lesson = match skill {
        Skill::Tempo => c.horizon.tempo,
        Skill::Stamina => c.horizon.stamina,
        Skill::Theory => c.horizon.theory,
    };
    let (item, rank) = (rules.item, rules.rank);
    let has_key = c.inventory.contains(item);
    let searched = record.searched;
    let unlocked = searched && (has_key || lesson >= rank);
    let risk = match rules.risk {
        1 if pop < 3 => 1,
        _ if pop >= 3 || river.count_ones() >= 4 => 3,
        base => base,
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

pub(super) fn available(s: &GameState, c: &Campaign) -> Option<Wilderness> {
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
        use horizon::frontier::{KEEPER, RIVER_RADIUS};
        match self.family.rules().subject {
            Population::Hare => Subject::Hare,
            Population::Chitin => Subject::Chitin,
            Population::Vulture => Subject::Vulture,
            Population::River if self.river && grid::distance(self.at, KEEPER) <= RIVER_RADIUS => {
                Subject::Piranha
            }
            Population::Road if self.road && seed % 2 == 0 => Subject::Vulture,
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
        let profile = w.site.family.rules();
        let deep = self.depth > 1;
        if deep {
            w.noise = w.noise.saturating_sub(1);
            w.passes = if w.quiet { 1 } else { 0 };
            match profile.deep {
                Deep::Sealed => w.passes = 0,
                Deep::Exposed => w.cover = 0,
                Deep::Alert => w.noise = (w.noise + 1).min(4),
                Deep::Shortcut => w.passes = w.passes.saturating_add(1),
                _ => (),
            }
        }
        let mut mark = self.find == Find::Hidden;
        for t in &mut self.board {
            if mark && *t == Tile::Cache {
                mark = false;
                *t = Tile::Niche;
            } else {
                *t = profile.tile(*t, deep);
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
            self.raise(
                if depth > 1 && self.site.family.rules().deep == Deep::Loud {
                    2
                } else {
                    1
                },
            )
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
            let pattern = self.site.family.rules().pattern;
            f.incoming = pattern[(f.round % 3) as usize] + 2 * (depth - 1);
            // Forcing the chest has already alerted the warden. Quieting
            // the room prevents extra noise but cannot undo that choice.
            if !self.quiet {
                f.incoming += 2 * u32::from(self.site.risk);
            }
            if depth > 1 && self.site.family.rules().deep == Deep::Surge && f.round % 3 == 2 {
                f.incoming += 3;
            }
        }
        f.incoming += u32::from(self.noise / 2);
    }
}

#[cfg(test)]
#[path = "wild_play.rs"]
mod tests;
