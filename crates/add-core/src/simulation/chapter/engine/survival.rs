//! Shared operations on the existing hero, resident and expedition save fields.
//! Domains decide when rest is legal. Only protected time reaches recover().
use super::{Calculation, Deserialize, Source, policy};
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Rules {
    pub strain: u8,
    pub strain_cap: u8,
    pub per_step: i16,
    pub ruins: i16,
    pub duet_divisor: i16,
    pub guard: i16,
    pub instinct: i16,
    pub wound_seconds: f64,
    pub healer_wound_seconds: f64,
    pub exposure_cap: u8,
    recovery_cap: f64,
    seconds_per_point: i16,
    healer_adjustment: i16,
    rest_seconds: f64,
    pub fatigue_limit: u8,
    rest_per_shift: u8,
    hunger_limit: u8,
    pub meal_interval: u32,
    wound_rest: u16,
    cups_bonus: u16,
}
pub(crate) fn rules() -> &'static Rules {
    &policy().survival
}
impl Rules {
    pub(super) fn validate(&self) {
        assert!(
            self.meal_interval > 0
                && self.duet_divisor > 0
                && self.strain_cap > 0
                && self.wound_seconds > 0.
                && self.healer_wound_seconds > 0.
                && self.rest_seconds > 0.
                && self.recovery_cap >= 0.
                && self.seconds_per_point > 0
        );
    }
    pub fn recovery(&self, strain: u8, healer: bool) -> u16 {
        let mut rate = Calculation::new(self.seconds_per_point);
        if healer {
            rate.set(Source::Healer, self.healer_adjustment)
        }
        u16::from(strain).saturating_mul(rate.resolve(0, i16::MAX).result as u16)
    }
    pub fn burden(&self, exposure: &mut u8, recovery: &mut f64, strain: u8, delay: f64) {
        *exposure = exposure.saturating_add(strain).min(self.exposure_cap);
        *recovery = (*recovery + delay).min(self.recovery_cap);
    }
    pub fn recover(&self, exposure: &mut u8, recovery: &mut f64, rested: &mut f64, seconds: f64) {
        let rest = (seconds - *recovery).max(0.);
        *recovery = (*recovery - seconds).max(0.);
        *rested += rest;
        let decay = (*rested / self.rest_seconds).floor() as u8;
        *exposure = exposure.saturating_sub(decay);
        *rested = if *exposure == 0 {
            0.
        } else {
            *rested - f64::from(decay) * self.rest_seconds
        };
    }
    pub fn fatigue(&self, current: u8, worked: bool) -> u8 {
        if worked {
            current.saturating_add(1)
        } else {
            current.saturating_sub(self.rest_per_shift)
        }
    }
    pub fn hunger(&self, current: u8, fed: bool) -> u8 {
        if fed {
            0
        } else {
            current.saturating_add(1).min(self.hunger_limit)
        }
    }
    pub fn heal(&self, wounds: &mut u16, cups: bool) -> u16 {
        let amount = self
            .wound_rest
            .saturating_add(if cups { self.cups_bonus } else { 0 })
            .min(*wounds);
        *wounds -= amount;
        amount
    }
}
