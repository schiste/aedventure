//! A slot owns a single commitment. Domain structs keep their wire shape.
//! Taking a completed commitment transfers the right to settle exactly once.

use crate::state::{ConstructionJob, ExpeditionJob, RecruitTravel, WorldAction};

pub(crate) trait Timed {
    const EPS: f64 = 0.;
    fn remaining(&mut self) -> &mut f64;
    /// Units can be seconds, work paid for by a crew, or speed-adjusted time.
    fn progress(&mut self, units: f64) -> bool {
        if !units.is_finite() || units <= 0. {
            return false;
        }
        let left = self.remaining();
        *left = (*left - units).max(0.);
        *left <= Self::EPS
    }
}
impl Timed for WorldAction {
    fn remaining(&mut self) -> &mut f64 {
        &mut self.remaining_seconds
    }
}
impl Timed for RecruitTravel {
    fn remaining(&mut self) -> &mut f64 {
        &mut self.remaining_seconds
    }
}
impl Timed for ConstructionJob {
    fn remaining(&mut self) -> &mut f64 {
        &mut self.remaining_work_seconds
    }
}
impl Timed for ExpeditionJob {
    fn remaining(&mut self) -> &mut f64 {
        &mut self.remaining_seconds
    }
}
pub(crate) fn schedule<T: Timed>(
    slot: &mut Option<T>,
    eligible: bool,
    seconds: f64,
    commit: impl FnOnce() -> T,
) -> bool {
    if slot.is_some() || !eligible || !seconds.is_finite() || seconds <= 0. {
        return false;
    }
    let mut task = commit();
    *task.remaining() = seconds;
    *slot = Some(task);
    true
}
pub(crate) fn cancel<T: Timed>(slot: &mut Option<T>, allowed: bool) -> bool {
    allowed && slot.take().is_some()
}
pub(crate) fn advance<T: Timed>(slot: &mut Option<T>, seconds: f64) -> Option<T> {
    if !slot.as_mut()?.progress(seconds) {
        return None;
    }
    slot.take()
}
pub(crate) fn fraction(total: f64, left: f64) -> f64 {
    (1. - left / total.max(f64::EPSILON)).clamp(0., 1.)
}
