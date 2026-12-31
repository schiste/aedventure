//! Pure rule evaluation. Collect inputs at the instant a price applies.
//! No condition can mutate a save, grant a discovery or issue another order.
use super::{
    Calculation, Deserialize, Forecast, Source,
    climate::{Season, Weather},
    policy,
};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
enum Condition {
    All(Vec<Self>),
    Any(Vec<Self>),
    Not(Box<Self>),
    Weather(Weather),
    Season(Season),
    Daylight,
    Specialist,
    Regional,
    Rich,
    Reported,
}
pub(super) struct Facts {
    pub forecast: Forecast,
    pub specialist: bool,
    pub regional: bool,
    pub rich: bool,
    pub reported: bool,
}
impl Condition {
    fn matches(&self, f: &Facts) -> bool {
        match self {
            Self::All(list) => list.iter().all(|c| c.matches(f)),
            Self::Any(list) => list.iter().any(|c| c.matches(f)),
            Self::Not(c) => !c.matches(f),
            Self::Weather(w) => f.forecast.weather == *w,
            Self::Season(s) => f.forecast.season == *s,
            Self::Daylight => f.forecast.daylight,
            Self::Specialist => f.specialist,
            Self::Regional => f.regional,
            Self::Rich => f.rich,
            Self::Reported => f.reported,
        }
    }
}
#[derive(Clone, Copy, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Stat {
    Grade,
    HarvestTime,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Rule {
    stat: Stat,
    when: Condition,
    source: Source,
    effect: super::modifiers::Effect,
    #[serde(default)]
    stack: super::modifiers::Stack,
}
impl Facts {
    pub(super) fn evaluate(&self, stat: Stat, base: i16, limits: (i16, i16)) -> Calculation {
        let mut calc = super::Modifiers::new(base);
        for rule in &policy().effects {
            if rule.stat == stat && rule.when.matches(self) {
                calc.apply(rule.source, rule.effect, rule.stack);
            }
        }
        calc.resolve(limits.0, limits.1)
    }
}
