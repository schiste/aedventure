use super::{Deserialize, Serialize};
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Source {
    Specialist,
    Regional,
    Terrain,
    Report,
    Healer,
    Distance,
    Ruins,
    Duet,
    Guard,
    Instinct,
    Resilience,
    Season,
    Weather,
    Daylight,
}
#[derive(Clone, Copy, Deserialize, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(super) enum Effect {
    Add(i16),
    Percent(i16),
    Override(i16),
}
#[derive(Clone, Copy, Default, Deserialize, Debug)]
#[serde(rename_all = "camelCase")]
pub(super) enum Stack {
    #[default]
    Replace,
    Strongest,
    Diminishing,
}

/// Independent sources add. Reapplying one source replaces it. Clamp once,
/// after both bonuses and penalties, and retain the inputs for inspection.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Calculation {
    pub base: i16,
    pub terms: Vec<(Source, i64)>,
    pub result: i16,
}
/// Only a resolved calculation can enter a save or a historical event.
#[derive(Clone)]
pub(in crate::simulation::campaign) struct Modifiers {
    base: i16,
    pending: Vec<(Source, Effect)>,
}
impl Modifiers {
    pub(in crate::simulation::campaign) fn new(base: i16) -> Self {
        Self {
            base,
            pending: vec![],
        }
    }
    pub(in crate::simulation::campaign) fn set(&mut self, source: Source, value: i16) {
        self.apply(source, Effect::Add(value), Stack::Replace)
    }
    pub(super) fn apply(&mut self, source: Source, effect: Effect, stack: Stack) {
        use Effect::*;
        let mut effect = effect;
        if let Some((_, previous)) = self.pending.iter_mut().find(|(s, _)| *s == source) {
            let merge = |a: i16, b: i16| match stack {
                Stack::Strongest if a.unsigned_abs() >= b.unsigned_abs() => a,
                Stack::Diminishing => a.saturating_add(b / 2),
                _ => b,
            };
            effect = match (*previous, effect) {
                (Add(a), Add(b)) => Add(merge(a, b)),
                (Percent(a), Percent(b)) => Percent(merge(a, b)),
                _ => effect,
            };
            *previous = effect;
        } else {
            self.pending.push((source, effect));
        }
    }
    pub(in crate::simulation::campaign) fn resolve(self, min: i16, max: i16) -> Calculation {
        use Effect::*;
        let mut value = i64::from(self.base);
        let mut terms = Vec::with_capacity(self.pending.len());
        // Add, then compound percentages in declaration order, then override.
        for pass in 0..3 {
            for &(source, effect) in &self.pending {
                let next = match (pass, effect) {
                    (0, Add(n)) => value + i64::from(n),
                    (1, Percent(n)) => (value as f64 * (100. + f64::from(n)) / 100.).round() as i64,
                    (2, Override(n)) => i64::from(n),
                    _ => continue,
                }
                .clamp(i64::from(i32::MIN), i64::from(i32::MAX));
                let delta = next - value;
                if delta != 0 {
                    terms.push((source, delta));
                }
                value = next;
            }
        }
        Calculation {
            base: self.base,
            terms,
            result: value.clamp(min.into(), max.into()) as i16,
        }
    }
}
