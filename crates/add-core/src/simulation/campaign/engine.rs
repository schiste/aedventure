//! Campaign-wide services. The domains own their entities. These handles point
//! back into their save data, never into a transient offer or display name.
use super::{Campaign, Orders};
mod climate;
mod effects;
mod history;
pub(super) mod individual;
mod knowledge;
mod modifiers;
mod payment;
mod relations;
pub(super) mod tasks;
pub use climate::{Forecast, Weather};
pub use history::{CouncilChoice, Event, Outcome};
use knowledge::Memory;
pub(super) use modifiers::Modifiers;
pub use modifiers::{Calculation, Source};
pub(super) use payment::Charge;
pub use relations::{Entity, Link, Role};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
pub(super) mod clock;
pub(super) mod survival;
pub(super) use clock::{budget, next_step, patrol};
pub(super) use survival::rules;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Policy {
    climate: climate::Climate,
    effects: Vec<effects::Rule>,
    clock: clock::Clock,
    history: usize,
    report_seconds: f64,
    harvest: Harvest,
    survival: survival::Rules,
}
fn policy() -> &'static Policy {
    static DATA: OnceLock<Policy> = OnceLock::new();
    DATA.get_or_init(|| {
        let p: Policy = serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/simulation.json"
        ))
        .expect("simulation policy");
        assert!(
            p.harvest.millis > 0
                && p.history > 0
                && p.report_seconds > 0.
                && (1..=255).contains(&p.harvest.cap)
        );
        p.climate.validate();
        p.clock.validate();
        p.survival.validate();
        p
    })
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct World {
    pub elapsed: f64,
    climate_seed: u32,
    sequence: u64,
    pub(in crate::simulation::campaign) events: Vec<Event>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub archive: Vec<Event>,
    links: Vec<Link>,
    memories: Vec<Memory>,
}
pub(super) fn harvest_cap() -> u8 {
    policy().harvest.cap as u8
}
pub(super) fn rich_terrain(id: u8) -> bool {
    policy().harvest.rich_terrain.contains(&id)
}
impl World {
    pub(super) fn seeded(seed: u64) -> Self {
        Self {
            climate_seed: (seed ^ (seed >> 32)) as u32,
            ..Self::default()
        }
    }

    pub(super) fn advance(&mut self, dt: f64) {
        self.elapsed += dt;
        self.memories.retain(|m| m.until > self.elapsed);
    }
    fn field_facts(
        &self,
        cell: u16,
        specialist: u16,
        regional: bool,
        terrain: bool,
        after: f64,
    ) -> (effects::Facts, Option<u64>) {
        let cause = self
            .known(&Entity::Hero, &Entity::Cell(cell), after)
            .filter(|m| m.benefit == Some(Source::Report))
            .map(|m| m.cause);
        let facts = effects::Facts {
            forecast: self.forecast(cell, after),
            specialist: specialist > 0,
            regional,
            rich: terrain,
            reported: cause.is_some(),
        };
        (facts, cause)
    }
    pub(super) fn harvest(
        &self,
        cell: u16,
        specialist: u16,
        regional: bool,
        terrain: bool,
        after: f64,
    ) -> (Calculation, Option<u64>) {
        let h = &policy().harvest;
        let (facts, cause) = self.field_facts(cell, specialist, regional, terrain, after);
        (
            facts.evaluate(effects::Stat::Grade, h.base, (1, h.cap)),
            cause,
        )
    }
    pub(super) fn harvest_time(
        &self,
        cell: u16,
        specialist: u16,
        regional: bool,
        terrain: bool,
    ) -> f64 {
        let (facts, _) = self.field_facts(cell, specialist, regional, terrain, 0.);
        let h = &policy().harvest;
        f64::from(
            facts
                .evaluate(effects::Stat::HarvestTime, h.millis, (1, i16::MAX))
                .result,
        ) / 1000.
    }
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Harvest {
    #[serde(rename = "richTerrain")]
    rich_terrain: Vec<u8>,
    base: i16,
    millis: i16,
    cap: i16,
}

#[cfg(test)]
mod tests;
