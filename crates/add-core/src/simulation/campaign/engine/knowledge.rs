use super::{Deserialize, Entity, Outcome, Serialize, Source, World, policy};
use crate::narrative::knowledge::{FIDELITY_PER_HOP, Knowledge};
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub(in crate::simulation::campaign) struct Memory {
    owner: Entity,
    subject: Entity,
    pub(in crate::simulation::campaign) benefit: Option<Source>,
    pub(in crate::simulation::campaign) cause: u64,
    pub(in crate::simulation::campaign) evidence: Knowledge,
    pub(in crate::simulation::campaign) until: f64,
}
impl World {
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
    pub(in crate::simulation::campaign) fn survey(&mut self, cell: u16) {
        let id = self.record(
            Outcome::Survey,
            vec![Entity::Cell(cell)],
            vec![Entity::Hero],
            None,
        );
        self.observe(Entity::Hero, Entity::Cell(cell), id, None);
    }
    pub(in crate::simulation::campaign) fn report(&mut self, cell: u16, source: u64) {
        let id = self.record(
            Outcome::Report,
            vec![Entity::Cell(cell), Entity::Studio],
            vec![Entity::Studio],
            Some(source),
        );
        self.observe(Entity::Studio, Entity::Cell(cell), id, Some(Source::Report));
        self.relay(Entity::Studio, Entity::Hero, &Entity::Cell(cell));
    }
    pub(in crate::simulation::campaign) fn known(
        &self,
        owner: &Entity,
        subject: &Entity,
        after: f64,
    ) -> Option<&Memory> {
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
}
