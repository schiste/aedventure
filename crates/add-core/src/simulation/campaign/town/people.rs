//! A single namespace for household, band and expedition references. A key
//! never follows a seat into a new generation. No second payroll or inventory.
use super::{HOUSEHOLDS, Town, rules};

pub type Key = (u8, u32);
pub type Placement = (Key, bool);

impl Town {
    pub(in crate::simulation::campaign) fn escort_available(
        &self,
        slot: u8,
        generation: u32,
    ) -> bool {
        self.residents.get(slot as usize).is_some_and(|p| {
            generation == p.generation
                && p.post.is_none()
                && !p.escort
                && !self.evening.committed(slot)
                && p.exposure.saturating_add(rules().strain) < rules().exposure_cap
                && p.fatigue < rules().fatigue_limit
        })
    }
    pub(in crate::simulation::campaign) fn reserve_escort(
        &mut self,
        slot: u8,
        generation: u32,
    ) -> bool {
        if !self.escort_available(slot, generation) {
            return false;
        }
        let p = &mut self.residents[slot as usize];
        p.escort = true;
        p.practice.available = false;
        true
    }

    pub(in crate::simulation::campaign) fn release_escort(
        &mut self,
        slot: u8,
        generation: u32,
    ) -> bool {
        let Some(p) = self.residents.get_mut(slot as usize) else {
            return false;
        };
        if generation != p.generation || !p.escort {
            return false;
        }
        p.escort = false;
        p.exposure = p
            .exposure
            .saturating_add(rules().strain)
            .min(rules().exposure_cap);
        true
    }

    pub(in crate::simulation::campaign) fn escort_away(&self) -> bool {
        self.residents.iter().any(|p| p.escort)
    }

    // Before council the two founding chairs already belong to the people
    // who will occupy them. Preserve the old last-arrival priority by default.
    pub(in crate::simulation::campaign) fn register(&self, crew: u8) -> Vec<Key> {
        let mut keys: Vec<_> = self
            .residents
            .iter()
            .enumerate()
            .rev()
            .map(|(i, p)| (i as u8, p.generation))
            .collect();
        if self.band.members.is_empty() {
            keys.extend(
                (0..crew.min(30))
                    .rev()
                    .map(|id| (HOUSEHOLDS as u8 + id, crew_year(self, id))),
            );
        } else {
            keys.extend(
                self.band
                    .members
                    .iter()
                    .rev()
                    .map(|p| (HOUSEHOLDS as u8 + p.id, p.generation)),
            );
        }
        keys
    }

    pub(in crate::simulation::campaign) fn passage_risk(
        &self,
        key: Key,
        exposed: u8,
        limit: u8,
    ) -> bool {
        let exposure = if let Some(id) = key.0.checked_sub(HOUSEHOLDS as u8) {
            let Some(p) = self.band.person(id) else {
                return false;
            };
            if !p.can_attend() {
                return true;
            }
            p.exposure
        } else {
            self.residents[key.0 as usize].exposure
        };
        let cap = u16::from(rules().exposure_cap);
        let full = 1 + u16::from(limit);
        u16::from(exposure) * full + u16::from(exposed) * cap >= full * cap
    }

    // Sound in the Grotto gives a fresh start on the return leg. Only the
    // unprotected steps from the reserved return path incur lasting strain.
    pub(in crate::simulation::campaign) fn return_passengers(
        &mut self,
        route: &[Placement],
        strain: u8,
    ) {
        for &((slot, generation), away) in route {
            if !away {
                continue;
            }
            if let Some(id) = slot.checked_sub(HOUSEHOLDS as u8) {
                if let Some(p) = self
                    .band
                    .person_mut(id)
                    .filter(|p| p.generation == generation)
                {
                    rules().burden(
                        &mut p.exposure,
                        &mut p.recovery,
                        strain,
                        f64::from(rules().recovery(strain, false)),
                    );
                }
            } else if let Some(p) = self
                .residents
                .get_mut(slot as usize)
                .filter(|p| p.generation == generation)
            {
                p.exposure = p.exposure.saturating_add(strain).min(rules().exposure_cap);
            }
        }
    }
}

fn crew_year(town: &Town, id: u8) -> u32 {
    super::crew::archive::year(&town.chair_lines, id)
}

#[cfg(test)]
mod tests {
    use super::super::{Action, Campaign, Command::*, GameState, SHIFT, apply, tick};

    #[test]
    fn one_escort_cannot_take_a_shift_while_they_are_gone() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Default::default()
        };
        tick(&mut s, &mut c, 0., false);
        assert!(!c.town.reserve_escort(0, 1));
        assert!(apply(
            &mut s,
            &mut c,
            Assign {
                person: 0,
                lot: None
            }
        ));
        assert!(!c.town.reserve_escort(0, 2));
        assert!(c.town.reserve_escort(0, 1));
        assert!(!c.town.reserve_escort(0, 1));
        assert!(!apply(
            &mut s,
            &mut c,
            Assign {
                person: 0,
                lot: Some(5)
            }
        ));
        assert!(!c.town.release_escort(0, 2));
        assert!(c.town.release_escort(0, 1));
        assert!(!c.town.release_escort(0, 1));
        let key = (0, 1);
        assert!(c.town.residents[0].exposure > 0);
        c.town.return_passengers(&[(key, true)], 20);
        assert!(c.town.passage_risk(key, 3, 3));
        tick(&mut s, &mut c, 4. * SHIFT, false);
        assert!(!c.town.passage_risk(key, 3, 3));
        assert!(apply(
            &mut s,
            &mut c,
            Assign {
                person: 0,
                lot: Some(5)
            }
        ));
    }
}
