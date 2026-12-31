//! All deadlines are relative to the beginning of the current production slice.
//! The caller settles ties in campaign_tick order. Never schedule a paused verb.
pub(in crate::simulation::campaign) fn from_minutes(minutes: f64) -> f64 {
    minutes * crate::exposure::GAME_HOUR_SECONDS / 60.
}
use super::{Campaign, Deserialize, Orders, policy};
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Clock {
    limit: f64,
    step: f64,
    patrol: f64,
    watch: [f64; 2],
    spring: f64,
    gather: [f64; 2],
    patrol_away: [f64; 2],
}
impl Clock {
    pub(super) fn validate(&self) {
        assert!(self.limit > 0. && self.step > 0. && self.patrol > 0. && self.spring >= 0.);
        for [cap, rate] in [self.watch, self.gather, self.patrol_away] {
            assert!(cap >= 0. && (0.0..=1.0).contains(&rate))
        }
    }
}
/// A return is one interval, even across a save/load or several deliveries.
/// Only resumed play closes the interval. Keep the last receipt for the UI.
/// Freezing the allowance prevents a reward earned during catch-up from
/// changing the terms of the same absence.
#[derive(Clone, Debug, Default, PartialEq, serde::Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Absence {
    pub id: u64,
    pub elapsed: f64,
    pub start: f64,
    pub open: bool,
    /// Order, regional policy and last journal entry at departure.
    /// Older receipts have no trustworthy event boundary.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mandate: Option<(Orders, super::super::region::Policy, u64)>,
    cap: f64,
    rate: f64,
}

impl Absence {
    pub(in crate::simulation::campaign) fn begin(c: &Campaign) -> Self {
        let p = &policy().clock;
        let [cap, rate] = match c.orders {
            Orders::Watch => [
                p.watch[0] + f64::from(c.chronicle.springs) * p.spring,
                p.watch[1],
            ],
            Orders::Gather => p.gather,
            Orders::Patrol => p.patrol_away,
        };
        Self {
            id: c.absence.id.saturating_add(1),
            start: c.world.elapsed,
            elapsed: 0.,
            open: true,
            mandate: Some((c.orders, c.region.policy, c.world.sequence)),
            cap,
            rate,
        }
    }

    // Clock time at the instant a production deadline is reached. The
    // post-cap tail still advances the calendar, but earns no work.
    pub(in crate::simulation::campaign) fn wall_for(&self, work: f64) -> f64 {
        if self.open && self.rate > 0. {
            work / self.rate
        } else {
            work
        }
    }

    pub(in crate::simulation::campaign) fn credit(&self) -> f64 {
        (self.elapsed.min(self.cap) * self.rate).min(policy().clock.limit)
    }
}

pub(in crate::simulation::campaign) fn budget(c: &mut Campaign, dt: f64, offline: bool) -> f64 {
    if !offline {
        c.absence.open = false;
        return dt.min(policy().clock.limit);
    }
    if !c.absence.open {
        c.absence = Absence::begin(c);
        c.last_patrols = 0;
    }
    let before = c.absence.credit();
    c.absence.elapsed += dt;
    (c.absence.credit() - before).max(0.)
}
pub(in crate::simulation::campaign) fn patrol() -> f64 {
    policy().clock.patrol
}
pub(in crate::simulation::campaign) fn next_step(
    c: &Campaign,
    left: f64,
    offline: bool,
    built: f64,
    recruit: Option<f64>,
    recovery: Option<f64>,
    combat: Option<f64>,
) -> f64 {
    let mut step = left.min(policy().clock.step);
    let mut due = |seconds: f64| step = step.min(seconds.max(1e-7));
    due(built);
    if c.crew_arrival > 0. {
        due(c.crew_arrival)
    }
    if let Some(t) = recruit {
        due(t.max(0.001))
    }
    if let Some(t) = recovery.filter(|&t| t > 0.) {
        due(t)
    }
    if c.decision.is_some() {
        due(c.town.until_shift());
        due(c.region.until_turn());
        if !c.census.empty()
            && (!offline || c.orders != Orders::Watch)
            && c.region.linked_relays() > 0
        {
            due(c.census.deadline())
        }
    }
    if c.orders == Orders::Patrol {
        due(patrol() - c.patrol_time.max(0.))
    }
    if !offline {
        if c.auto
            && c.scene == super::super::Scene::Fight
            && let Some(t) = combat
        {
            due(t)
        }
        if let Some(task) = &c.horizon.task {
            due(task.left)
        }
        if let Some(b) = &c.equipment.bout {
            due(b.deadline())
        }
    }
    step
}
