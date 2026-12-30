//! Chapter-wide services. The domains own their entities. These handles point
//! back into their save data, never into a transient offer or display name.
use super::{Chapter, Orders};
use crate::narrative::knowledge::{FIDELITY_PER_HOP, Knowledge};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;
mod clock;
pub(super) mod survival;
pub(super) use clock::{budget, next_step, patrol};
pub(super) use survival::rules;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Policy {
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
        assert!(p.history > 0 && p.report_seconds > 0. && p.harvest.cap > 0);
        p.clock.validate();
        p.survival.validate();
        p
    })
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Entity {
    Hero,
    Studio,
    Worker(u8, u32),
    Family(String),
    Resident(u8, u32),
    Settlement(u32, u8),
    Colony(u16),
    Cell(u16),
    // The equipment ledger is append-only, including across retunes.
    Gear(usize),
    Expedition(u32, u32),
    Council,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Outcome {
    Survey,
    Report,
    Harvest(Calculation),
    Hearing(u64),
    Region(super::region::Event, u32),
    Return(u32),
    Challenge,
    Victory,
    Retreat,
    Rescue,
    Succession,
    Rest(u16),
    Patrol,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub id: u64,
    pub at: f64,
    pub outcome: Outcome,
    pub participants: Vec<Entity>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cause: Option<u64>,
    pub witnesses: Vec<Entity>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
struct Memory {
    owner: Entity,
    subject: Entity,
    benefit: Option<Source>,
    cause: u64,
    evidence: Knowledge,
    until: f64,
}
/// One current target per (subject, role). Past occupants belong to the
/// bounded journal, so succession never grows an unbounded family tree.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Role {
    Family,
    Predecessor,
    Origin,
    Ally,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Link {
    pub subject: Entity,
    pub role: Role,
    pub target: Entity,
}
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct World {
    pub elapsed: f64,
    sequence: u64,
    pub events: Vec<Event>,
    pub links: Vec<Link>,
    memories: Vec<Memory>,
}
pub(super) fn rich_terrain(id: u8) -> bool {
    policy().harvest.rich_terrain.contains(&id)
}
impl World {
    pub(super) fn relate(&mut self, subject: Entity, role: Role, target: Entity) {
        self.links
            .retain(|l| l.role != role || l.subject != subject);
        self.links.push(Link {
            subject,
            role,
            target,
        });
    }
    pub(super) fn retune(mut self) -> Self {
        self.links.retain(|l| matches!(l.role, Role::Origin));
        self
    }
    pub(super) fn advance(&mut self, dt: f64) {
        self.elapsed += dt;
        self.memories.retain(|m| m.until > self.elapsed);
    }
    pub(super) fn record(
        &mut self,
        outcome: Outcome,
        participants: Vec<Entity>,
        witnesses: Vec<Entity>,
        cause: Option<u64>,
    ) -> u64 {
        self.sequence = self.sequence.saturating_add(1);
        self.events.push(Event {
            id: self.sequence,
            at: self.elapsed,
            outcome,
            participants,
            witnesses,
            cause,
        });
        let excess = self.events.len().saturating_sub(policy().history);
        self.events.drain(..excess);
        self.sequence
    }
    // Fresh knowledge has its own lifetime. Trimming diagnostics must never
    // change a reward. A new report replaces the same source, never stacks.
    fn learn(&mut self, memory: Memory) {
        self.memories
            .retain(|m| m.subject != memory.subject || m.owner != memory.owner);
        self.memories.push(memory);
    }
    fn observe(&mut self, owner: Entity, subject: Entity, cause: u64, benefit: Option<Source>) {
        self.learn(Memory {
            owner,
            subject,
            cause,
            benefit,
            evidence: Knowledge::first_hand(self.elapsed),
            until: self.elapsed + policy().report_seconds,
        });
    }
    pub(super) fn survey(&mut self, cell: u16) {
        let id = self.record(
            Outcome::Survey,
            vec![Entity::Cell(cell)],
            vec![Entity::Hero],
            None,
        );
        self.observe(Entity::Hero, Entity::Cell(cell), id, None);
    }
    pub(super) fn report(&mut self, cell: u16, source: u64) {
        let id = self.record(
            Outcome::Report,
            vec![Entity::Cell(cell), Entity::Studio],
            vec![Entity::Studio],
            Some(source),
        );
        self.observe(Entity::Studio, Entity::Cell(cell), id, Some(Source::Report));
        self.relay(Entity::Studio, Entity::Hero, &Entity::Cell(cell));
    }
    fn known(&self, owner: &Entity, subject: &Entity, after: f64) -> Option<&Memory> {
        self.memories
            .iter()
            .find(|m| &m.owner == owner && &m.subject == subject && m.until > self.elapsed + after)
    }
    fn relay(&mut self, from: Entity, to: Entity, subject: &Entity) {
        let Some(origin) = self.known(&from, subject, 0.) else {
            return;
        };
        let evidence = Knowledge {
            learned_at: self.elapsed,
            hops: origin.evidence.hops.saturating_add(1),
            fidelity: origin.evidence.fidelity * FIDELITY_PER_HOP,
        };
        if self
            .known(&to, subject, 0.)
            .is_some_and(|m| m.evidence.fidelity >= evidence.fidelity)
        {
            return;
        }
        self.learn(Memory {
            owner: to,
            evidence,
            ..origin.clone()
        });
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
        let mut calc = Calculation::new(h.base);
        if specialist > 0 {
            calc.set(Source::Specialist, h.specialist)
        }
        if regional {
            calc.set(Source::Regional, h.regional)
        }
        if terrain {
            calc.set(Source::Terrain, h.terrain)
        }
        let cause = self
            .known(&Entity::Hero, &Entity::Cell(cell), after)
            .filter(|m| m.benefit == Some(Source::Report))
            .map(|m| m.cause);
        if cause.is_some() {
            calc.set(Source::Report, h.report)
        }
        (calc.resolve(1, h.cap), cause)
    }
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Harvest {
    #[serde(rename = "richTerrain")]
    rich_terrain: Vec<u8>,
    base: i16,
    specialist: i16,
    regional: i16,
    terrain: i16,
    report: i16,
    cap: i16,
}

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
}
/// Independent sources add. Reapplying one source replaces it. Clamp once,
/// after both bonuses and penalties, and retain the inputs for inspection.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Calculation {
    pub base: i16,
    pub terms: Vec<(Source, i16)>,
    pub result: i16,
}
impl Calculation {
    pub(super) fn new(base: i16) -> Self {
        Self {
            base,
            terms: vec![],
            result: base,
        }
    }
    pub(super) fn set(&mut self, source: Source, value: i16) {
        self.terms.retain(|(s, _)| *s != source);
        if value != 0 {
            self.terms.push((source, value))
        }
    }
    pub(super) fn resolve(mut self, min: i16, max: i16) -> Self {
        let sum = self
            .terms
            .iter()
            .fold(i32::from(self.base), |sum, (_, n)| sum + i32::from(*n));
        self.result = sum.clamp(min.into(), max.into()) as i16;
        self
    }
}
#[cfg(test)]
mod tests;
