//! Field recordings are opt-in. The drum line still runs while the
//! recorder is waiting but nothing can move the hero or spend supplies.
use super::{GameState, Simulation, career};
use crate::state::{HexCoordState, HexVisualState};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

pub(super) mod tour;

const DEVICE: &str = "item.field_recorder";
const N: usize = 12;
const COOLDOWN: f64 = 60.;
const SESSION: f64 = 20.;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Listen(bool),
    Compare {
        leaf: u8,
        answer: u8,
    },
    Premiere(bool),
    Playback(bool),
    Keep {
        at: usize,
        episode: u8,
        linger: bool,
    },
    Wind,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
enum Loot {
    Parts,
    Supply,
    Pack,
}

#[derive(Debug, Deserialize)]
struct Rule {
    terrain: String,
    covered: bool,
    weight: u32,
    loot: Loot,
}

fn table() -> &'static [Rule; N] {
    static DATA: OnceLock<[Rule; N]> = OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/recorder.json"
        ))
        .expect("twelve authored field recordings")
    })
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Clip {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub venue: Option<u16>,
    pub episode: u8,
    pub at: usize,
    pub linger: bool,
    pub covered: bool,
}
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Recorder {
    pub listening: bool,
    pub pending: Option<Clip>,
    pub records: Vec<Clip>,
    pub wait: f64,
    pub counts: Vec<u16>,
    pub quiet: u8,
    pub windings: u16,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub premiere: Option<bool>,
    pub playback: bool,
    pub alpha: u8,
    pub correction: bool,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub rooms: Vec<tour::Take>,
    pub safe: bool,
    pub ready: bool,
}

impl Recorder {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub fn busy(&self) -> bool {
        self.pending.is_some()
    }
    pub(super) fn retune(mut self) -> Self {
        self.pending = None;
        self.listening = false;
        self.quiet = 0;
        self.safe = false;
        self.ready = false;
        self
    }
    fn can_compare(&self) -> bool {
        self.records.len() >= 3
            && self.records.iter().any(|r| r.covered)
            && self.records.iter().any(|r| !r.covered)
    }
    // A fully protected Studio disk must not gate any of the six outside
    // discoveries. A surveyed music venue yields one uncollected account
    // directly to the listening book, without stopping an ordered walk.
    fn stage_copy(&mut self, venue: u16) -> bool {
        let start = usize::from(venue) % N;
        let Some(k) = (0..N)
            .map(|i| (start + i) % N)
            .find(|k| !table()[*k].covered && !self.has(*k))
        else {
            return false;
        };
        self.records.push(Clip {
            at: 0,
            venue: Some(venue),
            episode: k as u8,
            covered: false,
            linger: false,
        });
        if self.records.len() == N {
            self.listening = false
        }
        true
    }
    fn has(&self, k: usize) -> bool {
        self.records.iter().any(|r| usize::from(r.episode) == k)
    }
    fn roll(&mut self, seed: u64, at: usize, terrain: &str, covered: bool, rate: f64) {
        if !self.listening || self.pending.is_some() || self.records.len() >= N {
            return;
        }
        self.counts.resize(127, 0);
        let Some(count) = self.counts.get_mut(at) else {
            return;
        };
        *count = count.saturating_add(1);
        // Only the destination of a voluntary world move is eligible.
        // Revisits change the seed, save/load, offline time and previews do not.
        let mut roll = (seed as u32)
            ^ ((seed >> 32) as u32)
            ^ (at as u32).wrapping_mul(0x9e3779b9)
            ^ u32::from(*count);
        roll ^= roll >> 16;
        roll = roll.wrapping_mul(0x7feb352d);
        roll ^= roll >> 15;
        let threshold = if covered { 24. } else { 42. };
        if !self.records.is_empty()
            && self.quiet < 2
            && f64::from(roll % 1000) >= 10. * threshold * rate
        {
            self.quiet += 1;
            return;
        }
        let weights: [u32; N] = std::array::from_fn(|i| {
            let p = &table()[i];
            if p.covered != covered || self.has(i) {
                0
            } else {
                p.weight
                    * if terrain.strip_prefix("tile.") == Some(&p.terrain) {
                        4
                    } else {
                        1
                    }
            }
        });
        let total = weights.iter().sum::<u32>();
        if total == 0 {
            return;
        }
        let mut ticket = roll / 1000 % total;
        for (i, w) in weights.iter().enumerate() {
            if ticket < *w {
                self.pending = Some(Clip {
                    venue: None,
                    at,
                    episode: i as u8,
                    covered,
                    linger: false,
                });
                self.quiet = 0;
                break;
            }
            ticket -= w;
        }
    }
}

pub(super) fn arrival(s: &mut GameState, at: usize) {
    let Some(c) = &mut s.chapter else { return };
    if !c.recorder.listening || s.roster.total_crew == 0 || !c.inventory.contains(DEVICE) {
        return;
    }
    let Some(hex) = s.hexes.get(at) else { return };
    if hex.distance == 0 || hex.tile_id == "tile.survivor_cave" {
        return;
    }
    c.recorder.roll(
        s.rng_seed,
        at,
        &hex.tile_id,
        hex.state == HexVisualState::Stabilized,
        c.scars.encounters(),
    )
}

pub(super) fn restore(s: &mut GameState) {
    let Some(c) = &mut s.chapter else { return };
    let d = &mut c.recorder;
    let mut heard = [false; N];
    tour::reconcile(&mut d.rooms);
    if !tour::full(&d.rooms) {
        d.premiere = None
    }
    if d.premiere.is_none() {
        d.playback = false
    }
    d.records.retain(|r| {
        let i = usize::from(r.episode);
        let bad_site = match r.venue {
            Some(id) => r.linger || r.covered || !d.rooms.iter().any(|v| v.at == id),
            None => r.at >= s.hexes.len(),
        };
        if i >= N || bad_site || heard[i] || r.covered != table()[i].covered {
            return false;
        }
        heard[i] = true;
        true
    });
    d.alpha = d.alpha.min(3);
    if !d.can_compare() {
        d.alpha = 0;
        d.correction = false;
    }
    if d.pending.as_ref().is_some_and(|p| {
        let i = usize::from(p.episode);
        p.venue.is_some()
            || !d.listening
            || !c.inventory.contains(DEVICE)
            || c.field.position != Some(p.at)
            || c.horizon.outside()
            || s.hexes
                .get(p.at)
                .is_none_or(|h| HexCoordState::new(h.q, h.r) != s.hero_map)
            || i >= N
            || heard[i]
            || p.covered != table()[i].covered
            || c.depths.active()
    }) {
        d.pending = None
    }
}

impl Simulation {
    fn recorder_room(&self) -> bool {
        !self.hero_beyond_the_field()
            || !crate::exposure::is_spent(
                self.state.hero_survival.viral_load_ratio
                    + (SESSION * (1. - self.hero_shelter_ratio())
                        + crate::exposure::GAME_HOUR_SECONDS)
                        / self.hero_outside_time_seconds_0_to_1(),
            )
    }
    pub(super) fn sync_recorder(&mut self) {
        let Some(c) = &self.state.chapter else { return };
        if !c.inventory.contains(DEVICE) {
            return;
        }
        let ready = career::on_site(&self.state, c);
        let safe = c.recorder.busy() && self.recorder_room();
        let d = &mut self.state.chapter.as_mut().unwrap().recorder;
        d.safe = safe;
        d.ready = ready;
    }
    pub(super) fn recorder_action(&mut self, cmd: Command) -> bool {
        let Some(c) = self.state.chapter.as_ref() else {
            return false;
        };
        let at_studio = career::on_site(&self.state, c);
        let safe = self.recorder_room();
        let s = &mut self.state;
        let c = s.chapter.as_mut().unwrap();
        let d = &mut c.recorder;
        match cmd {
            Command::Compare { leaf, answer }
                if at_studio
                    && !d.busy()
                    && d.can_compare()
                    && d.alpha == leaf
                    && leaf < 3
                    && answer < 2 =>
            {
                d.correction = answer != [0, 1, 1][usize::from(leaf)];
                if !d.correction {
                    d.alpha += 1;
                    if d.alpha == 3 {
                        c.horizon.notes = c.horizon.notes.saturating_add(3)
                    }
                }
            }
            Command::Listen(on)
                if !d.busy() && d.listening != on && at_studio && (!on || d.records.len() < N) =>
            {
                d.listening = on;
                c.inventory.insert(DEVICE.into());
            }
            Command::Premiere(share)
                if at_studio && !d.busy() && tour::full(&d.rooms) && d.premiere.is_none() =>
            {
                d.premiere = Some(share);
                d.playback = share;
                if share {
                    c.town.supplies = c.town.supplies.saturating_add(4)
                } else {
                    c.horizon.notes = c.horizon.notes.saturating_add(3)
                }
            }
            Command::Playback(on) if d.premiere.is_some() && !d.busy() && d.playback != on => {
                d.playback = on
            }
            Command::Wind
                if at_studio
                    && !d.busy()
                    && d.wait <= 0.
                    && d.records.len() >= 3
                    && s.resources.chorus < s.resources.chorus_cap =>
            {
                let amount = 2. + (d.records.len() / 3) as f64;
                s.resources.chorus = (s.resources.chorus + amount).min(s.resources.chorus_cap);
                d.windings = d.windings.saturating_add(1);
                d.wait = COOLDOWN;
            }
            Command::Keep {
                at,
                episode,
                linger,
            } => {
                let Some(p) = &d.pending else { return false };
                if c.field.position != Some(at)
                    || p.at != at
                    || p.episode != episode
                    || d.has(usize::from(episode))
                    || linger && !safe
                {
                    return false;
                }
                let mut clip = d.pending.take().unwrap();
                clip.linger = linger;
                d.records.push(clip);
                if d.records.len() == N {
                    d.listening = false;
                }
                c.horizon.notes = c.horizon.notes.saturating_add(1);
                if linger {
                    match table()[usize::from(episode)].loot {
                        Loot::Pack => c.horizon.packs = c.horizon.packs.saturating_add(1),
                        Loot::Supply => c.town.supplies = c.town.supplies.saturating_add(2),
                        Loot::Parts => {
                            let n = s.inventory.entry("item.scrap_metal".into()).or_default();
                            *n = n.saturating_add(1);
                        }
                    }
                    self.progress_chapter_journey(SESSION);
                    self.state.clock_seconds += SESSION;
                }
            }
            _ => return false,
        }
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{
        GameCommand,
        simulation::chapter::{Action, Scene, crossing, roam},
    };
    fn apply(s: &mut Simulation, a: Action) -> bool {
        s.apply(GameCommand::Chapter { action: a }).accepted
    }
    fn cmd(s: &mut Simulation, a: Command) -> bool {
        apply(s, Action::Recorder(a))
    }
    pub(super) fn setup() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(!cmd(&mut s, Command::Listen(true)));
        s.state.roster.total_crew = 2;
        s.state.roster.hero_assigned = true;
        s.state.base.studio_restored = true;
        s.state.chapter.as_mut().unwrap().scene = Scene::Departure;
        assert!(cmd(&mut s, Command::Listen(true)));
        s
    }
    fn d(s: &Simulation) -> &Recorder {
        &s.state.chapter.as_ref().unwrap().recorder
    }
    fn target(s: &Simulation, cell: usize) -> Action {
        let routes = s.foot_routes().unwrap();
        let t = routes.routes[cell].as_ref().unwrap();
        Action::Foot(roam::Command::Move {
            from: routes.from,
            cell,
            exposed: t.exposed,
            limit: t.limit,
            rescue: t.rescue,
        })
    }
    #[test]
    fn recorder_has_two_distinct_pools_and_one_shot_picks() {
        let mut r = Recorder {
            listening: true,
            ..Default::default()
        };
        for covered in [true, false] {
            for _ in 0..6 {
                let last = r.clone();
                for _ in 0..3 {
                    r.roll(32, 7, "tile.scrub_patch", covered, 1.)
                }
                let mut replay = last.clone();
                for _ in 0..3 {
                    replay.roll(32, 7, "tile.scrub_patch", covered, 1.)
                }
                assert_eq!(r, replay);
                let p = r.pending.take().unwrap();
                assert_eq!(p.covered, covered);
                assert!(!r.has(usize::from(p.episode)));
                r.records.push(p)
            }
            for _ in 0..4 {
                r.roll(32, 7, "tile.scrub_patch", covered, 1.)
            }
            assert!(r.pending.is_none());
        }
        assert_eq!(r.records.len(), 12)
    }
    #[test]
    fn recorder_survives_reload_refuses_stale_receipts_and_pays_only_once() {
        let mut s = setup();
        // Take an actual rest after the grotto. The first covered departure
        // now recovers only one hour, so leaving immediately is unsafe.
        assert!(s.apply(GameCommand::Tick { seconds: 60. }).accepted);
        let at = s
            .state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (1, 3))
            .unwrap();
        let travel = target(&s, at);
        assert!(apply(&mut s, travel));
        let p = d(&s).pending.clone().unwrap();
        assert!(d(&s).safe);
        assert!(!cmd(&mut s, Command::Listen(false)));
        assert!(!apply(&mut s, travel));
        let mut s = Simulation::from_state(s.into_state());
        assert_eq!(d(&s).pending, Some(p.clone()));
        assert!(!cmd(
            &mut s,
            Command::Keep {
                at,
                episode: p.episode + 1,
                linger: false
            }
        ));
        let start = s.state.clock_seconds;
        let keep = Command::Keep {
            at,
            episode: p.episode,
            linger: true,
        };
        assert!(cmd(&mut s, keep));
        assert!(!cmd(&mut s, keep));
        assert_eq!(s.state.clock_seconds, start + SESSION);
        assert_eq!(s.state.chapter.as_ref().unwrap().horizon.notes, 1);
        assert_eq!(d(&s).records.len(), 1);
        assert!(d(&s).records[0].linger)
    }
    #[test]
    fn recorder_respects_the_cap_and_recharge() {
        let mut s = setup();
        assert!(!cmd(&mut s, Command::Wind));
        s.state.chapter.as_mut().unwrap().recorder.records = (0..3)
            .map(|episode| Clip {
                venue: None,
                episode,
                at: 1,
                covered: true,
                linger: false,
            })
            .collect();
        s.state.resources.chorus_cap = 10.;
        s.state.resources.chorus = 9.;
        assert!(cmd(&mut s, Command::Wind));
        assert_eq!(s.state.resources.chorus, 10.);
        s.state.resources.chorus = 1.;
        assert!(!cmd(&mut s, Command::Wind));
        assert!(s.apply(GameCommand::Tick { seconds: 60. }).accepted);
        assert_eq!(d(&s).wait, 0.);
        s.state.resources.chorus = 1.;
        assert!(cmd(&mut s, Command::Wind));
        assert_eq!(s.state.resources.chorus, 4.);
    }

    #[test]
    fn recorder_does_not_spend_your_last_hour() {
        let mut s = setup();
        let at = s
            .state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (1, 3))
            .unwrap();
        let travel = target(&s, at);
        assert!(apply(&mut s, travel));
        let p = d(&s).pending.clone().unwrap();
        assert!(s.state.hero_survival.exposure.proving_restore_available);
        assert!(s.state.hero_survival.viral_load_ratio > 5. / 6.);
        assert!(!d(&s).safe);
        assert!(!cmd(
            &mut s,
            Command::Keep {
                at,
                episode: p.episode,
                linger: true
            }
        ));
        let start = s.state.clock_seconds;
        assert!(cmd(
            &mut s,
            Command::Keep {
                at,
                episode: p.episode,
                linger: false
            }
        ));
        assert_eq!(s.state.clock_seconds, start)
    }
}
