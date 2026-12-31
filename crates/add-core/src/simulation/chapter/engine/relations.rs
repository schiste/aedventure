//! Current directed relationships. Pairing is represented in both directions.
//! Domains own membership. Resync their edges at mutation boundaries only.
use super::{Deserialize, Serialize, World};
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
    Workplace(u32, u8),
    Gear(usize),
    Expedition(u32, u32),
    Council,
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
    Partner,
    Employer,
    AssignedTo,
    Owner,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Link {
    pub subject: Entity,
    pub role: Role,
    pub target: Entity,
}
impl World {
    pub(in crate::simulation::chapter) fn relate(
        &mut self,
        subject: Entity,
        role: Role,
        target: Entity,
    ) {
        if self.target(&subject, role) == Some(&target) {
            return;
        }
        self.links
            .retain(|l| l.role != role || l.subject != subject);
        self.links.push(Link {
            subject,
            role,
            target,
        });
    }
    pub(in crate::simulation::chapter) fn retune(mut self) -> Self {
        self.links
            .retain(|l| matches!(l.role, Role::Origin | Role::Owner));
        self
    }

    pub(in crate::simulation::chapter) fn retire(&mut self, old: &Entity) {
        self.links.retain(|l| &l.subject != old && &l.target != old);
    }
    pub(in crate::simulation::chapter) fn refresh_assignments(&mut self) {
        self.links.retain(|l| {
            !matches!(
                l.role,
                Role::Partner | Role::AssignedTo | Role::Employer | Role::Family
            )
        });
    }
    // Called once per role during a refresh. Avoid scanning every prior household.
    pub(in crate::simulation::chapter) fn assign(
        &mut self,
        subject: Entity,
        role: Role,
        target: Entity,
    ) {
        self.links.push(Link {
            subject,
            role,
            target,
        });
    }
    pub(in crate::simulation::chapter) fn target(
        &self,
        subject: &Entity,
        role: Role,
    ) -> Option<&Entity> {
        self.links
            .iter()
            .find(|l| &l.subject == subject && l.role == role)
            .map(|l| &l.target)
    }
}
