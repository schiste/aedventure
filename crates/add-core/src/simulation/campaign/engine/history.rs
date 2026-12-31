//! One event ID space, two retention policies. Durable entries move on
//! eviction so each event is serialized once. Gameplay never reads a UI limit.
use super::super::region;
use super::{Calculation, Deserialize, Entity, Serialize, World, policy};
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Outcome {
    Council(CouncilChoice, u32),
    Recording(u8, u8, u32),
    Retuned(u32),
    Exchange(u32),
    Survey,
    Report,
    Harvest(Calculation),
    Hearing(u64),
    Region(region::Event, u32),
    Return(u32),
    Challenge,
    Victory,
    Retreat,
    Rescue,
    Succession,
    Rest(u16),
    Patrol,
}
#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CouncilChoice {
    Stay,
    Charter,
    Seize,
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

impl Event {
    fn significant(&self) -> bool {
        use region::Event::{Capture, Found, Pact, Truce};
        matches!(
            self.outcome,
            Outcome::Council(..)
                | Outcome::Recording(..)
                | Outcome::Retuned(_)
                | Outcome::Exchange(_)
                | Outcome::Hearing(_)
                | Outcome::Succession
                | Outcome::Region(Found | Pact | Truce | Capture, _)
        ) || matches!(self.outcome, Outcome::Region(event, _) if event.governance())
            || (matches!(self.outcome, Outcome::Victory)
                && self
                    .participants
                    .iter()
                    .any(|e| matches!(e, Entity::Gear(_))))
    }
}
impl World {
    pub(in crate::simulation::campaign) fn latest(
        &self,
        predicate: impl Fn(&Event) -> bool,
    ) -> Option<u64> {
        self.events
            .iter()
            .rev()
            .chain(self.archive.iter().rev())
            .find(|e| predicate(e))
            .map(|e| e.id)
    }
    pub(in crate::simulation::campaign) fn record(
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
        self.archive
            .extend(self.events.drain(..excess).filter(Event::significant));
        self.sequence
    }
}
