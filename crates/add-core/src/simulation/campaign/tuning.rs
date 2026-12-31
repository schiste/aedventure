//! A phase change at Studio Echo, never a new campaign. Credit is settled once,
//! when the last traveller reaches shelter. No passive prestige for wall time.
use super::super::{STATION_MIX_CONSOLE, STATION_RESEARCH_BOOTH, STATION_WORKSHOP};
use super::town::people::{Key, Placement};
use super::{
    Action, Campaign, GameState, Orders, Scene, Simulation, career, engine, region, workshop,
};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
use workshop::Room;
mod exchange;
mod recovery;
pub type Exchange = (Key, Option<usize>);

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Rules {
    scale: u32,
    frontier: u32,
    depth: u32,
    journey: u32,
    master: u32,
    fragment: u32,
    refinement: u32,
    method: u32,
    stable_seconds: u32,
    stable_points: u32,
    shelter_stone: u32,
    shelter_beds: u8,
    rooms: u8,
    bresme_beds: u8,
    provisions_chorus: u32,
    shutdown: u32,
    restart: f64,
    affinities: Vec<(String, Mode, u8)>,
    focus: f64,
}
fn rules() -> &'static Rules {
    static DATA: OnceLock<Rules> = OnceLock::new();
    DATA.get_or_init(|| {
        let r: Rules = serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/tuning.json"
        ))
        .expect("tuning rules");
        assert!(
            r.affinities
                .iter()
                .all(|(item, _, bonus)| item.starts_with("item.") && (1..=25).contains(bonus))
                && r.scale > 0
                && r.stable_seconds > 0
                && r.restart > 0.
                && r.shelter_beds > 0
                && r.shutdown > 0
                && r.shelter_stone > 0
                && r.provisions_chorus > 0
                && (0.0..=1.).contains(&r.focus)
        );
        r
    })
}
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Mode {
    #[default]
    Natural,
    Reach,
    Reprise,
}
#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Tuning {
    gain: f64,
    elapsed: f64,
    attendance: f64,
    heartbeat_left: f64,
    stable: f64,
    peak: u8,
    depth: u32,
    spent: u32,
    carried: u32,
    fragments: u32,
    refinement: u16,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    fair_traditions: Vec<bool>,
    last_fair_ticket: Option<u8>,
    shells: Vec<Room>,
    mastery: u64,
    trips: u32,
    finds: u32,
    best_peak: u8,
    best_depth: u32,
    best_methods: u8,
    best_fairs: u32,
    rooms: u8,
    places: u8,
    send_first: bool,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    placements: Vec<Placement>,
    standing: i8,
    last_exchange: i8,
    returns: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    exchange: Option<Exchange>,
    #[serde(skip_serializing_if = "Option::is_none")]
    lesson: Option<exchange::Lesson>,
    mode: Mode,
    selected: Mode,
    #[serde(skip_serializing_if = "Option::is_none")]
    recovery: Option<recovery::Recovery>,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Master,
    Refine,
    Restore(Room),
    Shelter,
    Provisions,
    KeepLocal,
    Place(Key, Option<bool>),
    Exchange(Option<Exchange>),
    SendFirst,
    Focus(Mode),
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub current: f64,
    pub next: f64,
    pub points: [u64; 7],
    pub earned: u64,
    pub mastery: u64,
    pub attendance: f64,
    pub elapsed: f64,
    pub wait: f64,
    pub peak: u8,
    pub depth: u32,
    pub carried: u32,
    pub fragments: u32,
    pub refinement: u16,
    pub fair_traditions: u32,
    pub investment: u32,
    pub master_price: u32,
    pub refine_price: u32,
    pub shell_price: u32,
    pub shells: Vec<Room>,
    pub open: bool,
    pub shells_after: u8,
    pub teams: usize,
    pub plan: recovery::Plan,
}
impl Tuning {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub(super) fn bank(&mut self, depth: u32) {
        self.depth = self.depth.max(depth);
        self.carried = self.carried.saturating_add(1)
    }
    pub(super) fn completed(&mut self) {
        self.trips = self.trips.saturating_add(1);
    }
    pub(in crate::simulation) fn gain(&self) -> f64 {
        self.gain.max(1.)
    }
    pub(in crate::simulation) fn field(&self) -> f64 {
        self.gain() * focus(self.mode)
    }
    pub(in crate::simulation) fn heartbeat(&mut self, action: Action) {
        if !matches!(action, Action::Tune | Action::Begin | Action::Crossing(_)) {
            self.heartbeat_left = 1800.;
        }
    }
    pub(super) fn clock(&mut self, seconds: f64, offline: bool) {
        self.elapsed = (self.elapsed + seconds).min(1e12);
        if offline {
            self.heartbeat_left = 0.;
        }
        self.attendance += self.heartbeat_left.min(seconds);
        self.heartbeat_left = (self.heartbeat_left - seconds).max(0.);
    }
    pub(super) fn powered(&mut self, s: &GameState, seconds: f64) {
        if s.roster.total_crew > 0
            && !s.power.brownout_active
            && s.power.bassline_generation_per_second > 0.
            && s.bubble.reach_from_base >= 3
        {
            self.stable += seconds;
        }
        self.peak = self.peak.max(s.bubble.reach_from_base);
    }
    pub(super) fn deliver(&mut self) {
        self.finds = self.finds.saturating_add(self.carried);
        self.fragments = self
            .fragments
            .saturating_add(std::mem::take(&mut self.carried));
    }
    pub(super) fn cooldown(&self, cycle: u32) -> f64 {
        if cycle <= 1 {
            0.
        } else {
            (180. - self.elapsed).max(0.)
        }
    }
    pub(super) fn host_teacher(&mut self) {
        self.standing = self.standing.saturating_add(1).min(3);
    }
    pub(super) fn invitation_food(&self) -> u32 {
        (6 - i32::from(self.standing)).clamp(3, 9) as u32
    }
    fn fairs(&self) -> u32 {
        self.fair_traditions.iter().filter(|v| **v).count() as u32
    }
    fn points(&self, methods: u8) -> [u64; 7] {
        let r = rules();
        // One-time records, repeatable real work and saturating idle credit.
        // Old fragment stocks and previous peaks cannot be redeemed twice.
        [
            u64::from(self.peak.saturating_sub(self.best_peak)) * u64::from(r.frontier),
            u64::from(self.depth.saturating_sub(self.best_depth)) * u64::from(r.depth),
            u64::from(self.trips) * u64::from(r.journey),
            u64::from(self.spent) * u64::from(r.master),
            u64::from(self.finds) * u64::from(r.fragment)
                + u64::from(self.refinement) * u64::from(r.refinement) * u64::from(self.spent),
            (u64::from(methods.saturating_sub(self.best_methods))
                + u64::from(self.fairs().saturating_sub(self.best_fairs)))
                * u64::from(r.method),
            (f64::from(r.stable_points) * (self.stable / f64::from(r.stable_seconds)).ln_1p())
                .floor() as u64,
        ]
    }
    fn banked(&self) -> u64 {
        // Preserve the effective level of a pre-change save once.
        if self.mastery == 0 && self.gain() > 1. {
            ((self.gain().powi(2) - 1.) * f64::from(rules().scale)).round() as u64
        } else {
            self.mastery
        }
    }
    fn after(&self, earned: u64) -> f64 {
        (1. + self.banked().saturating_add(earned) as f64 / f64::from(rules().scale))
            .sqrt()
            .max(self.gain())
    }
    fn remains(&self, s: &GameState) -> Vec<Room> {
        let mut rooms = self.shells.clone();
        for (room, built) in [
            (Room::Bench, s.base.workshop_built),
            (Room::Console, s.base.mix_console_built),
            (Room::Booth, s.base.research_booth_built),
        ] {
            if built && !rooms.contains(&room) {
                rooms.push(room)
            }
        }
        rooms
    }
    pub(super) fn review(&mut self, ticket: u8, uphold: bool) -> bool {
        if self.last_fair_ticket.is_some_and(|last| last >= ticket) {
            return false;
        }
        self.last_fair_ticket = Some(ticket);
        self.fair_traditions.push(uphold);
        true
    }
    pub(super) fn holds(&self, room: Room) -> bool {
        self.shells.contains(&room)
    }
    fn cost(&self, cycle: u32, base: f64) -> u32 {
        let n = f64::from(cycle.saturating_sub(1));
        (base * (1. + 0.04 * (self.gain().sqrt() - 1.) + 0.0015 * n.powf(1.2)))
            .ceil()
            .min(30.) as u32
    }
}
fn focus(mode: Mode) -> f64 {
    if mode == Mode::Reach {
        1. + rules().focus
    } else {
        1.
    }
}
impl Simulation {
    pub fn tuning_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if self.crossing_active() || c.opening.is_some() || s.roster.total_crew == 0 {
            return None;
        }
        let a = &c.tuning;
        let points = a.points(c.town.method_strength());
        let earned = points.iter().sum();
        let open = career::on_site(s, c)
            && s.active_construction.is_none()
            && !a.busy()
            && !c.recorder.busy()
            && !c.equipment.active();
        let teams = s.expeditions.active_jobs.len() + usize::from(c.town.departed_crew());
        let plan = self.tuning_plan(c, earned, open, teams)?;
        Some(Offer {
            current: a.gain(),
            next: a.after(earned),
            mastery: a.banked(),
            earned,
            points,
            attendance: a.attendance,
            elapsed: a.elapsed,
            peak: a.peak,
            depth: a.depth,
            wait: a.cooldown(c.cycle),
            carried: a.carried,
            fragments: a.fragments,
            refinement: a.refinement,
            fair_traditions: a.fairs(),
            investment: a.spent,
            master_price: a.cost(c.cycle, 3. + f64::from(a.spent)),
            refine_price: 2 + u32::from(a.refinement) / 2,
            shell_price: a.cost(c.cycle, 8.),
            shells: a.shells.clone(),
            shells_after: a.remains(s).len() as u8,
            open,
            teams,
            plan,
        })
    }
    pub(super) fn mastering_action(&mut self, cmd: Command) -> bool {
        let Some(o) = self.tuning_offer().filter(|o| o.open) else {
            return false;
        };
        let s = &mut self.state;
        let campaign = s.campaign.as_mut().unwrap();
        if let Command::Exchange(Some(request)) = cmd
            && !campaign.valid_exchange(request)
        {
            return false;
        }
        let a = &mut campaign.tuning;
        match cmd {
            Command::Shelter
                if o.plan.can_build && s.resources.stone >= f64::from(o.plan.shelter_cost) =>
            {
                s.resources.stone -= f64::from(o.plan.shelter_cost);
                a.rooms += 1;
            }
            Command::Provisions
                if o.plan.can_provision
                    && s.resources.chorus >= f64::from(o.plan.provisions_cost) =>
            {
                s.resources.chorus -= f64::from(o.plan.provisions_cost);
                a.places += 1;
            }
            Command::Exchange(next) if a.exchange != next => a.exchange = next,
            Command::Place(key, next) => {
                let Some(&(_, _, pinned)) = o.plan.manifest.iter().find(|row| row.0 == key) else {
                    return false;
                };
                if pinned == next {
                    return false;
                }
                if a.exchange.is_some_and(|(who, _)| who == key) {
                    a.exchange = None;
                }
                a.placements.retain(|(who, _)| {
                    *who != key && o.plan.manifest.iter().any(|row| row.0 == *who)
                });
                if let Some(away) = next {
                    a.placements.push((key, away));
                }
            }
            Command::SendFirst if !a.send_first => a.send_first = true,
            Command::KeepLocal if a.send_first => a.send_first = false,
            Command::Focus(mode)
                if mode != a.selected
                    && match mode {
                        Mode::Natural => true,
                        Mode::Reach => o.plan.reach,
                        Mode::Reprise => o.plan.reprise,
                    } =>
            {
                a.selected = mode
            }
            Command::Refine if a.fragments >= o.refine_price && a.refinement < u16::MAX => {
                a.fragments -= o.refine_price;
                a.refinement += 1;
            }
            Command::Master
                if s.resources.harmonics >= f64::from(o.master_price) && a.spent < u32::MAX =>
            {
                s.resources.harmonics -= f64::from(o.master_price);
                a.spent += 1;
            }
            Command::Restore(room)
                if a.holds(room) && s.resources.chorus >= f64::from(o.shell_price) =>
            {
                let (id, flag) = match room {
                    Room::Bench => (STATION_WORKSHOP, &mut s.base.workshop_built),
                    Room::Console => (STATION_MIX_CONSOLE, &mut s.base.mix_console_built),
                    Room::Booth => (STATION_RESEARCH_BOOTH, &mut s.base.research_booth_built),
                    _ => return false,
                };
                if *flag {
                    return false;
                }
                *flag = true;
                a.shells.retain(|r| *r != room);
                s.resources.chorus -= f64::from(o.shell_price);
                if let Some(st) = s.stations.get_mut(id) {
                    st.requested_enabled = true
                }
            }
            _ => return false,
        }
        true
    }
}
#[cfg(test)]
pub(super) fn test_recovery(s: &mut Simulation) {
    let c = s.state.campaign.as_mut().unwrap();
    c.scene = Scene::Home;
    c.tuning.rooms = rules().rooms;
    c.tuning.completed();
    s.state.roster.total_crew = s.state.roster.total_crew.max(2);
    s.state.roster.hero_assigned = true;
    s.campaign_sync();
    assert!(
        s.apply(crate::GameCommand::Campaign {
            action: Action::Tune
        })
        .accepted,
        "{:?}",
        s.tuning_offer()
    );
    s.apply(crate::GameCommand::Tick { seconds: 40. });
    assert!(!s.state.campaign.as_ref().unwrap().tuning.busy());
}
#[cfg(test)]
mod tests;
