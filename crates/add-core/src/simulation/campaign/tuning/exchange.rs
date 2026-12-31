//! A passage uses the existing Tuning manifest, equipment and participant
//! register. Remember references and costs, never a copy of the musician.
use super::super::{horizon::grid, town::people::Duty};
use super::{
    Campaign, Exchange, Key,
    engine::{self, Entity, Outcome, Role},
};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Lesson {
    teacher: Key,
    gear: Option<usize>,
    strain: u8,
    cycle: u32,
    absence: Option<u64>,
}

fn bresme() -> Entity {
    Entity::Cell(grid::id(crate::state::HexCoordState::survivor_cave()).unwrap())
}

impl Campaign {
    pub(super) fn valid_exchange(&self, (key, piece): Exchange) -> bool {
        self.tuning.placements.contains(&(key, true))
            && self.town.can_exchange(key)
            && piece.is_none_or(|id| {
                self.equipment.lendable(id)
                    && self.world.target(&Entity::Gear(id), Role::Owner) == Some(&Entity::Hero)
                    && self.world.target(&Entity::Gear(id), Role::Custodian) == Some(&Entity::Bag)
            })
    }

    pub(in crate::simulation::campaign) fn reserve_exchange(&mut self) -> bool {
        let Some(order) = self.tuning.exchange else {
            return true;
        };
        if !self.valid_exchange(order) {
            return false;
        }
        let (key, Some(serial)) = order else {
            return true;
        };
        let Some(worker) = self.town.person(key, Duty::Passage) else {
            return false;
        };
        self.world.transfer_gear(serial, Entity::Bag, worker)
    }

    pub(in crate::simulation::campaign) fn exchange_assignment(&mut self) {
        let Some(recovery) = self.tuning.recovery else {
            return;
        };
        let Some((key, _)) = self.tuning.exchange else {
            return;
        };
        let Some(worker) = self.town.person(key, Duty::Passage) else {
            return;
        };
        let destination = match recovery.phase {
            super::recovery::Phase::Silence | super::recovery::Phase::Restart => bresme(),
            _ => Entity::Expedition(self.cycle, 0),
        };
        self.world.relate(worker, Role::AssignedTo, destination);
    }

    pub(super) fn finish_exchange(&mut self, base: u8, exchanged: bool) {
        let Some((key, gear)) = self.tuning.exchange.take() else {
            return;
        };
        let Some(worker) = self.town.person(key, Duty::Passage) else {
            return;
        };
        let mut participants = vec![worker.clone(), bresme()];
        let extra = if let Some(serial) = gear {
            if !self
                .equipment
                .return_loan(&mut self.world, serial, worker.clone())
            {
                return;
            }
            participants.push(Entity::Gear(serial));
            0
        } else {
            engine::rules().strain
        };
        if !exchanged || !self.town.receive_lesson(key) {
            return;
        }
        if extra > 0 {
            self.town.return_passengers(&[(key, true)], extra)
        }
        self.tuning.lesson = Some(Lesson {
            teacher: key,
            gear,
            strain: base.saturating_add(extra),
            cycle: self.cycle,
            absence: self.absence.open.then_some(self.absence.id),
        });
        let cause = self
            .world
            .latest(|e| matches!(e.outcome,Outcome::Retuned(n) if n==self.cycle));
        self.world.record(
            Outcome::Exchange(self.cycle),
            participants,
            vec![Entity::Hero, worker],
            cause,
        );
    }
}
