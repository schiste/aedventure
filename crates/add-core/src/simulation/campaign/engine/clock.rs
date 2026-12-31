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
pub(in crate::simulation::campaign) fn budget(c: &Campaign, dt: f64, offline: bool) -> (f64, f64) {
    let p = &policy().clock;
    let seconds = if offline {
        let [cap, rate] = match c.orders {
            Orders::Watch => [
                p.watch[0] + f64::from(c.chronicle.springs) * p.spring,
                p.watch[1],
            ],
            Orders::Gather => p.gather,
            Orders::Patrol => p.patrol_away,
        };
        dt.min(cap) * rate
    } else {
        dt
    };
    // The calendar is independent of permission to work. Bound both by
    // the same catch-up horizon, even for an implausibly old save.
    (dt.min(p.limit), seconds.min(p.limit))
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
