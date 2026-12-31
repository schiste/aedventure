//! A visit is an address on the existing map. The worker both quotes and
//! checks the action, including changes to cover since the map was painted.
use super::{Campaign, GameState};
use crate::state::HexVisualState;
use serde::{Deserialize, Serialize};

// The first 46 slots are clipped local cells. A world-only stop uses 46.
// World indices are stable (also used for relays and the region).
pub const WORLD: usize = 46;
include!(concat!(env!("OUT_DIR"), "/discovery.rs"));

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Source {
    Walk,
    Wire,
    Lamp,
    Ear,
    Timber,
    Traveller,
    Register,
    Tracking,
    Crew,
    Scout,
}

pub(super) fn world_only(q: i8, r: i8) -> bool {
    SITES
        .iter()
        .any(|site| site.0 == q && site.1 == r && site.2 as usize == WORLD)
}
fn address(parent: usize, section: usize) -> usize {
    parent * 64 + section
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Verb {
    Chart,
    Strip,
    Coppice,
    Draw,
    Repair,
    Listen,
    Share,
    Trade,
    Rescue,
    Archive,
    Enter,
    Steps,
    Channel,
    Brace,
    Trace,
    Sing,
    Unwind,
    Return,
    Bank,
    Send,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Run {
    id: usize,
    room: u8,
    mirrored: bool,
    cache: bool,
}
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Journal {
    done: Vec<(usize, Verb)>,
    // Sorted by address. Finding a site never completes it or grants entry.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    located: Vec<(usize, Source)>,
    pub(super) run: Option<Run>,
    wire: u32,
    timber: u32,
    pub(super) charts: u32,
    ear: bool,
    lamp: bool,
    key: bool,
    mills: Vec<usize>,
    elapsed: f64,
    delivered: u32,
}
impl Journal {
    pub(super) fn walk(&mut self, parent: usize, section: usize) {
        self.record(address(parent, section), Source::Walk);
    }
    fn record(&mut self, id: usize, source: Source) {
        if let Err(at) = self.located.binary_search_by_key(&id, |row| row.0) {
            self.located.insert(at, (id, source));
        }
    }
    // A trace belongs to this part of the landscape. It cannot mark every
    // mill or vault in Touraine, or point to a site that was never authored.
    pub(super) fn lead(&mut self, parent: usize, q: i8, r: i8, source: Source) {
        let Some((_, kind)) = LEADS.iter().find(|r| r.0 == source) else {
            return;
        };
        if let Some(row) = SITES
            .iter()
            .find(|site| site.0 == q && site.1 == r && site.2 < WORLD as u8 && site.3 == *kind)
        {
            self.record(address(parent, row.2 as usize), source);
        }
    }

    pub fn empty(&self) -> bool {
        self == &Self::default()
    }
    // A tuning keeps learned skills. Objects, supplies and sites start a new cycle.
    pub fn retune(&self) -> Self {
        Self {
            located: self.located.clone(),
            ear: self.ear,
            charts: self.charts.min(3),
            ..Self::default()
        }
    }
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub section: usize,
    pub choices: Vec<(Verb, Option<&'static str>)>,
    pub mills: usize,
}
fn covered(s: &GameState, i: usize) -> bool {
    s.hexes
        .get(i)
        .is_some_and(|h| h.state == HexVisualState::Stabilized)
}
fn operating(s: &GameState, j: &Journal) -> usize {
    j.mills.iter().filter(|&&i| covered(s, i)).count()
}
pub fn tick(s: &GameState, c: &mut Campaign, dt: f64) {
    let j = &mut c.discovery;
    if j.mills.is_empty() {
        return;
    }
    let mills = operating(s, j);
    if mills == 0 {
        return;
    }
    // Credit only the same actual time as town production, including offline caps.
    j.elapsed += dt * mills as f64;
    let n = (j.elapsed / 90.).floor() as u32;
    j.elapsed %= 90.;
    let paid = n.min(999u32.saturating_sub(c.town.supplies));
    c.town.supplies += paid;
    j.delivered = j.delivered.saturating_add(paid);
}
pub fn offer(s: &GameState, parent: usize, section: usize) -> Offer {
    let c = s.campaign.as_ref().unwrap();
    let j = &c.discovery;
    let id = address(parent, section);
    let mut result = Offer {
        section,
        choices: vec![],
        mills: operating(s, j),
    };
    let mut add = |v, lock| result.choices.push((v, lock));
    let h = &s.hexes[parent];
    let light = (!covered(s, parent)).then_some("light");
    let wire = (j.wire == 0).then_some("wire");
    let timber = (j.timber == 0).then_some("timber");
    let ear = (!j.ear).then_some("ear");
    use Verb::*;
    if let Some(run) = &j.run {
        if run.id == id {
            match run.room {
                0 => {
                    add(Steps, None);
                    add(Channel, None);
                }
                1 => {
                    add(Brace, timber);
                    add(Trace, (j.charts < 3).then_some("skill"));
                    add(Unwind, None);
                }
                2 => {
                    add(Sing, ear.or(if j.lamp { None } else { light }));
                    add(Unwind, None);
                }
                3 => {
                    add(Bank, None);
                    add(Send, light);
                }
                _ => {}
            }
        }
        add(Return, None);
    } else if !j.done.iter().any(|(i, _)| *i == id) {
        let kind = SITES
            .iter()
            .find(|(q, r, k, _)| (*q, *r, *k as usize) == (h.q, h.r, section))
            .map(|row| row.3);
        match kind {
            Some("salvage") => add(Strip, None),
            Some("wood") => add(Coppice, None),
            Some("spring") => add(Draw, None),
            Some("mill") => add(Repair, light.or(wire)),
            Some("chapel") => add(Listen, light),
            Some("encounter") => {
                add(Share, timber);
                add(Trade, None);
            }
            Some("cottage") => add(Rescue, light.or(timber)),
            Some("manor") => add(Archive, (!j.key).then_some("key")),
            Some("vault") => add(Enter, ear.or(if j.lamp { None } else { light })),
            None => add(Chart, None),
            _ => {}
        }
    }
    result
}
// All commands are scoped to a confirmed position supplied by foot_routes.
// No caller-provided item names, loot counts, room jumps or rates.
pub fn act(s: &mut GameState, parent: usize, section: usize, verb: Verb, offered: &Offer) -> bool {
    if section != offered.section || !offered.choices.contains(&(verb, None)) {
        return false;
    }
    let id = address(parent, section);
    let c = s.campaign.as_mut().unwrap();
    let j = &mut c.discovery;
    let mut supplies = 0;
    use Verb::*;
    match verb {
        Chart => j.charts += 1,
        Strip => j.wire += 2,
        Coppice => j.timber += 3,
        Draw => {
            s.hero_survival.viral_load_ratio = (s.hero_survival.viral_load_ratio - 0.2).max(0.);
            supplies = 1;
        }
        Repair => {
            j.wire -= 1;
            j.lamp = true;
            j.mills.push(parent);
        }
        Listen => {
            j.ear = true;
            supplies = 1;
        }
        Share => {
            j.timber -= 1;
            j.key = true;
            c.town.trust = c.town.trust.saturating_add(5).min(100);
            supplies = 2;
        }
        Trade => {
            j.wire += 1;
            j.key = true;
        }
        Rescue => {
            j.timber -= 1;
            supplies = 4;
        }
        Archive => {
            c.memory = c.memory.saturating_add(1);
            j.charts = j.charts.max(3);
        }
        Enter => {
            j.run = Some(Run {
                id,
                room: 0,
                mirrored: (id as u32 ^ c.cycle).count_ones() % 2 != 0,
                cache: false,
            });
            return true;
        }
        Steps | Channel => {
            let run = j.run.as_mut().unwrap();
            run.room = if (verb == Steps) ^ run.mirrored { 1 } else { 2 };
            return true;
        }
        Unwind => {
            j.run.as_mut().unwrap().room = 0;
            return true;
        }
        Brace | Trace | Sing => {
            if verb == Brace {
                j.timber -= 1
            }
            let run = j.run.as_mut().unwrap();
            run.cache = run.room == 1;
            run.room = 3;
            return true;
        }
        Return => {
            j.run = None;
            return true;
        }
        Bank | Send => {
            let run = j.run.take().unwrap();
            if run.cache {
                supplies += 3
            }
            if verb == Bank {
                c.memory = c.memory.saturating_add(1);
            } else {
                supplies += 6;
                c.town.trust = c.town.trust.saturating_add(8).min(100);
            }
        }
    }
    c.town.supplies = c.town.supplies.saturating_add(supplies).min(999);
    j.record(id, Source::Walk);
    j.done.push((id, verb));
    // Only successful actions yield evidence. Consumables may later run out
    // without erasing where the Hero learned to look.
    let clue = match verb {
        Strip => Source::Wire,
        Repair => Source::Lamp,
        Listen => Source::Ear,
        Coppice => Source::Timber,
        Share | Trade => Source::Traveller,
        Archive => Source::Register,
        Chart if j.charts >= 3 => Source::Tracking,
        _ => return true,
    };
    let h = &s.hexes[parent];
    j.lead(parent, h.q, h.r, clue);
    true
}

#[cfg(test)]
mod tests;
