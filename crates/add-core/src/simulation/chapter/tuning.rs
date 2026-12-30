//! A tuning is a deliberate, previewable end to a cycle.
//! Frontier, rhythm and duration compare two performances. Physical
//! fragments and polishing survive the silence. Workers and shifts do not.
use super::super::{STATION_MIX_CONSOLE, STATION_RESEARCH_BOOTH, STATION_WORKSHOP};
use super::{Action, GameState, Simulation, career, workshop};
use serde::{Deserialize, Serialize};
use workshop::Room;

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Tuning {
    /// A zero default on old saves and during the road means unity.
    gain: f64,
    elapsed: f64,
    active: [f64; 6],
    recent: Option<(u8, f64)>,
    stable: f64,
    running: f64,
    peak: u8,
    depth: u32,
    spent: u32,
    carried: u32,
    fragments: u32,
    refinement: u16,
    /// Fair choices become remembered household traditions across cycles.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    fair_traditions: Vec<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    last_fair_ticket: Option<u8>,
    shells: Vec<Room>,
    previous: Option<Notes>,
}
#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Notes {
    frontier: f64,
    depth: f64,
    time: f64,
    active: f64,
}

impl Tuning {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub(super) fn bank(&mut self, depth: u32) {
        self.depth = self.depth.max(depth);
        self.carried = self.carried.saturating_add(1)
    }
    pub(in crate::simulation) fn gain(&self) -> f64 {
        self.gain.clamp(1., 64.)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Master,
    Refine,
    Restore(Room),
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub current: f64,
    pub next: f64,
    /// Frontier, depth, time, meaningful activity, mastering, fragments, stability.
    pub weights: [f64; 7],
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
}

fn hour_factor(minutes: f64) -> f64 {
    let penalty = if minutes < 15. {
        0.25
    } else if minutes < 30. {
        0.5
    } else if minutes < 45. {
        0.75
    } else {
        1.
    };
    penalty * minutes.ln_1p() / 61f64.ln()
}
fn frontier(peak: u8) -> f64 {
    let golden_ratio = (1. + 5_f64.sqrt()) / 2.;
    let mut zone = 0u32;
    while u32::from(peak)
        > if zone == 0 {
            0
        } else {
            (1.4 * golden_ratio.powi(zone as i32 - 1)).round() as u32
        }
    {
        zone += 1
    }
    let score = 1. + 0.26 * f64::from(zone).ln_1p();
    let reach = 1. + 0.28 * f64::from(zone / 5).ln_1p();
    (score * reach).sqrt()
}

impl Tuning {
    pub(in crate::simulation) fn heartbeat(&mut self, action: Action) {
        use Action::*;
        let kind = match action {
            Tune | Begin | Crossing(_) => return,
            Travel | Repeat | Return | Cross | Descend | Field(_) | Foot(_) => 0,
            Strike | Echo | Auto | Manual | Tenant(_) | Kit(_) => 1,
            Depths(super::depths::Command::Trace(_)) | Record { .. } => 2,
            Depths(_) => 1,
            Horizon(super::horizon::Command::Train(_)) | Career(_) => 3,
            Horizon(super::horizon::Command::Answer { .. })
            | Horizon(super::horizon::Command::Inquiry(_)) => 2,
            Horizon(super::horizon::Command::Resolve { .. }) => 1,
            Horizon(_) => 0,
            Workshop(_) | Mastering(_) => 5,
            _ => 4,
        };
        self.recent = Some((kind, 1800.));
    }
    pub(super) fn clock(&mut self, seconds: f64, offline: bool) {
        // Only real chapter ticks count. Charging six hours' exposure on a
        // road crossing never fabricates six hours at the keyboard.
        self.elapsed = (self.elapsed + seconds).min(1e12);
        if offline {
            self.recent = None;
            return;
        }
        if let Some((kind, remaining)) = self.recent {
            let time = seconds.min(remaining);
            if let Some(elapsed) = self.active.get_mut(usize::from(kind)) {
                *elapsed += time
            }
            self.recent = (remaining > time).then_some((kind, remaining - time));
        }
    }
    pub(super) fn powered(&mut self, s: &GameState, seconds: f64) {
        if s.roster.total_crew > 0 {
            self.running += seconds;
            if !s.power.brownout_active {
                self.stable += seconds
            }
        }
        self.peak = self.peak.max(s.bubble.reach_from_base)
    }
    pub(super) fn deliver(&mut self) {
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
    fn notes(&self) -> Notes {
        Notes {
            frontier: frontier(self.peak),
            depth: 1. + 0.13 * f64::from(self.depth).ln_1p(),
            time: hour_factor(self.elapsed / 60.),
            active: 1. + 0.06 * (self.active.iter().sum::<f64>() / 60.).ln_1p(),
        }
    }
    fn factors(&self) -> [f64; 7] {
        let now = self.notes();
        let prior = self.previous.clone().unwrap_or(Notes {
            frontier: 1.,
            depth: 1.,
            time: 1.,
            active: 1.,
        });
        [
            (now.frontier / prior.frontier.max(1.)).sqrt(),
            (now.depth * prior.depth).sqrt(),
            (now.time * prior.time).sqrt(),
            (now.active * prior.active).sqrt(),
            1. + 0.18 * f64::from(self.spent).ln_1p(),
            (1. + 0.06 * f64::from(self.fragments).ln_1p())
                * (1. + 0.09 * f64::from(self.refinement).ln_1p())
                * (1.
                    + 0.02
                        * (self
                            .fair_traditions
                            .iter()
                            .filter(|&&upheld| upheld)
                            .count() as f64)
                            .ln_1p()),
            1. + 0.04 * self.stable / self.running.max(1.),
        ]
    }
    fn next(&self) -> f64 {
        (self.gain() * self.factors().into_iter().product::<f64>()).clamp(1., 64.)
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
    pub(super) fn reset(&self, s: &GameState) -> Self {
        Self {
            gain: self.next(),
            fragments: self.fragments,
            refinement: self.refinement,
            fair_traditions: self.fair_traditions.clone(),
            last_fair_ticket: self.last_fair_ticket,
            carried: self.carried,
            previous: Some(self.notes()),
            shells: self.remains(s),
            ..Default::default()
        }
    }
    pub(super) fn holds(&self, room: Room) -> bool {
        self.shells.contains(&room)
    }
    fn cost(&self, cycle: u32, base: f64) -> u32 {
        // Only higher-tier mastering and reattunement scale. A starter
        // building, restoration, and recruitment always stay affordable.
        let n = f64::from(cycle.saturating_sub(1));
        (base * (1. + 0.04 * (self.gain().sqrt() - 1.) + 0.0015 * n.powf(1.2)))
            .ceil()
            .min(30.) as u32
    }
}

impl Simulation {
    pub fn tuning_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.chapter.as_ref()?;
        if self.crossing_active() || c.opening.is_some() || c.cycle == 1 && s.roster.total_crew == 0
        {
            return None;
        }
        let a = &c.tuning;
        let open = career::on_site(s, c) && s.active_construction.is_none();
        Some(Offer {
            current: a.gain(),
            next: a.next(),
            weights: a.factors(),
            attendance: a.active.iter().sum(),
            elapsed: a.elapsed,
            peak: a.peak,
            depth: a.depth,
            wait: a.cooldown(c.cycle),
            carried: a.carried,
            fragments: a.fragments,
            refinement: a.refinement,
            fair_traditions: a.fair_traditions.iter().filter(|&&upheld| upheld).count() as u32,
            investment: a.spent,
            master_price: a.cost(c.cycle, 3. + f64::from(a.spent)),
            refine_price: 2 + u32::from(a.refinement) / 2,
            shell_price: a.cost(c.cycle, 8.),
            open,
            shells: a.shells.clone(),
            shells_after: a.remains(s).len() as u8,
            teams: s.expeditions.active_jobs.len(),
        })
    }
    pub(super) fn mastering_action(&mut self, cmd: Command) -> bool {
        let Some(o) = self.tuning_offer().filter(|o| o.open) else {
            return false;
        };
        let s = &mut self.state;
        let a = &mut s.chapter.as_mut().unwrap().tuning;
        match cmd {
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
mod tests {
    use super::super::{Scene, crossing};
    use super::*;
    use crate::{GameCommand, export_save, import_save};
    fn act(s: &mut Simulation, action: Action) -> bool {
        s.apply(GameCommand::Chapter { action }).accepted
    }
    fn ready() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(act(&mut s, Action::Play));
        assert!(act(&mut s, Action::Restore));
        s.apply(GameCommand::Tick { seconds: 500. });
        assert!(act(&mut s, Action::Recruit));
        s.apply(GameCommand::Tick { seconds: 300. });
        for a in [Action::Travel, Action::Cross, Action::Listen, Action::Share] {
            assert!(act(&mut s, a));
        }
        s
    }
    fn reload(s: &Simulation) -> Simulation {
        Simulation::from_state(import_save(&export_save(&s.state).unwrap()).unwrap())
    }
    #[test]
    fn bounded_on_both_ends_and_active_clock_cannot_be_farmed_with_a_step() {
        let mut s = ready();
        let initial = s.tuning_offer().unwrap();
        assert_eq!(initial.elapsed, 800.);
        assert_eq!(initial.attendance, 800.);
        assert_eq!(initial.next, 1.);
        assert_eq!(hour_factor(60.), 1.);
        assert!(hour_factor(14.99) < 0.25);
        s.apply(GameCommand::Tick { seconds: 1805. });
        assert_eq!(s.tuning_offer().unwrap().attendance, 2600.);
        let before = s.state.clock_seconds;
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        let q = s.tuning_offer().unwrap();
        assert_eq!(q.attendance, 2600.);
        assert_eq!(q.elapsed, 9805.);
        assert!(s.state.clock_seconds - before < 60.);
        assert!(q.next > 1.);
        assert_eq!(q.weights, reload(&s).tuning_offer().unwrap().weights);
        let mut a = Tuning {
            elapsed: 1e10,
            gain: 62.,
            ..Tuning::default()
        };
        assert_eq!(a.next(), 64.);
        a.elapsed = 1.;
        assert!(a.next() < a.gain());
        a.elapsed = 0.;
        assert_eq!(a.next(), 1.);
    }
    #[test]
    fn silence_keeps_fragment_legacy_and_requires_a_paid_restart() {
        let mut s = ready();
        s.state.base.workshop_built = true;
        s.state.processing.workshop_tooling_level = 4;
        s.state.resources.harmonics = 3.;
        let a = &mut s.state.chapter.as_mut().unwrap().tuning;
        a.bank(2);
        a.bank(1);
        assert!(!act(&mut s, Action::Mastering(Command::Refine)));
        s.chapter_sync();
        assert!(act(&mut s, Action::Mastering(Command::Refine)));
        assert!(!act(&mut s, Action::Mastering(Command::Refine)));
        assert!(act(&mut s, Action::Mastering(Command::Master)));
        assert!(!act(&mut s, Action::Mastering(Command::Master)));
        assert_eq!(s.state.resources.harmonics, 0.);
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 3600.,
        });
        let q = s.tuning_offer().unwrap();
        assert!(q.next > 1.);
        assert_eq!(q.depth, 2);
        assert!(act(&mut s, Action::Tune));
        let mut s = reload(&s);
        let next = s.tuning_offer().unwrap();
        assert!((next.current - q.next).abs() < 1e-8);
        assert_eq!(next.refinement, 1);
        assert_eq!(next.investment, 0);
        assert_eq!(next.depth, 0);
        assert_eq!(next.wait, 180.);
        assert_eq!(next.shells, vec![Room::Bench]);
        assert_eq!(s.state.processing.workshop_tooling_level, 0);
        assert!(!s.state.base.workshop_built);
        s.state.chapter.as_mut().unwrap().scene = Scene::Home;
        let repair = Action::Mastering(Command::Restore(Room::Bench));
        assert!(!act(&mut s, repair));
        assert!(!act(&mut s, Action::Tune));
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 180.,
        });
        assert_eq!(s.tuning_offer().unwrap().wait, 0.);
        s.state.base.studio_restored = true;
        s.state.roster.total_crew = 2;
        s.state.resources.stone = 900.;
        s.chapter_sync();
        assert!(!act(
            &mut s,
            Action::Workshop(workshop::Command::Make(workshop::Plan::BuildBench))
        ));
        s.state.resources.chorus = f64::from(next.shell_price);
        assert!(act(&mut s, repair));
        assert!(s.state.base.workshop_built);
        assert_eq!(s.state.resources.chorus, 0.);
        assert!(!act(&mut s, repair));
        assert_eq!(s.tuning_offer().unwrap().shells.len(), 0);
    }

    #[test]
    fn a_reviewed_fair_choice_changes_the_next_gain_once() {
        let mut tuning = Tuning {
            elapsed: 3600.,
            spent: 5,
            ..Default::default()
        };
        let baseline = tuning.next();
        assert!(tuning.review(0, true));
        let quote = tuning.next();
        assert!(quote > baseline);
        let mut next = tuning.reset(&GameState::new());
        assert_eq!(next.gain, quote);
        assert!(!next.review(0, true));
        assert_eq!(next.fair_traditions, vec![true]);
    }
}
