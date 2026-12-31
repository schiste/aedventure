//! Current directed relationships. Pairing is represented in both directions.
//! Domains own membership. Resync their edges at mutation boundaries only.
use super::{Deserialize, Serialize, World};
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Entity {
    Hero,
    Bag,
    Inhabitant(u16, u32),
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
    Governs,
    Custodian,
}
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Link {
    pub subject: Entity,
    pub role: Role,
    pub target: Entity,
}
impl World {
    pub(in crate::simulation::campaign) fn transfer_gear(
        &mut self,
        serial: usize,
        from: Entity,
        to: Entity,
    ) -> bool {
        let item = Entity::Gear(serial);
        if from == to
            || self.target(&item, Role::Owner) != Some(&Entity::Hero)
            || self.target(&item, Role::Custodian) != Some(&from)
        {
            return false;
        }
        self.relate(item, Role::Custodian, to);
        true
    }
    pub(in crate::simulation::campaign) fn relate(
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
    pub(in crate::simulation::campaign) fn retire(&mut self, old: &Entity) {
        self.links.retain(|l| &l.subject != old && &l.target != old);
    }
    pub(in crate::simulation::campaign) fn refresh_assignments(&mut self) {
        self.links.retain(|l| {
            !matches!(
                l.role,
                Role::Governs | Role::Partner | Role::AssignedTo | Role::Employer | Role::Family
            )
        });
    }
    // Called once per role during a refresh. Avoid scanning every prior household.
    pub(in crate::simulation::campaign) fn assign(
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
    pub(in crate::simulation::campaign) fn target(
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
