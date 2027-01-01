//! A school keeps the authors of an edition, not a town-wide unlock.
//! A person must still learn that edition from someone who knows it.
use super::*;

impl Town {
    pub(in crate::simulation::campaign) fn custom(&self) -> i8 {
        self.notebook.custom
    }
}

#[cfg(test)]
impl Town {
    pub(in crate::simulation::campaign) fn set_custom(&mut self, value: i8) {
        self.notebook.custom = value.clamp(-3, 3);
    }
}

impl Practice {
    pub(super) fn version(self, bit: u32) -> u32 {
        u32::from(self.versions[0] & bit != 0) + 2 * u32::from(self.versions[1] & bit != 0)
    }

    fn adopt(&mut self, bit: u32, revision: u32) {
        for (i, plane) in self.versions.iter_mut().enumerate() {
            *plane &= !bit;
            if revision & (1 << i) != 0 {
                *plane |= bit;
            }
        }
    }

    // Only the specific copy held by this teacher can be transmitted.
    pub(super) fn study(&mut self, bit: u32, revision: u32, source: Source) -> bool {
        if bit & BOOK.all == 0 || !bit.is_power_of_two() {
            return false;
        }
        if !self.learn(bit, source) && self.version(bit) >= revision {
            return false;
        }
        self.adopt(bit, revision);
        true
    }
}

impl Town {
    // Each number identifies exactly one edition within a method. Discarding
    // the final pupil does not erase the authors or confer the knowledge.
    fn publish(&mut self, bit: u32, pair: [Key; 2], school: u32, parents: [u32; 2]) -> u32 {
        let v = self
            .editions
            .iter()
            .rev()
            .find(|r| r[0] == bit)
            .map_or(1, |r| r[1].saturating_add(1));
        if v > 3 || bit & BOOK.all == 0 || !bit.is_power_of_two() {
            return 0;
        }
        let [(a, x), (b, y)] = pair;
        self.editions.push([
            bit,
            v,
            a.into(),
            x,
            b.into(),
            y,
            school,
            parents[0],
            parents[1],
        ]);
        v
    }

    pub(in crate::simulation::campaign) fn receive_edition(
        &mut self,
        household: usize,
        method: u32,
        elder: Key,
        branch: u8,
    ) -> bool {
        let school = 2 + u32::from(branch);
        let Some(p) = self.residents.get(household) else {
            return false;
        };
        if p.escort
            || p.practice.methods & method == 0
            || self.editions.iter().any(|r| {
                r[0] == method && r[2] == u32::from(elder.0) && r[3] == elder.1 && r[6] == school
            })
        {
            return false;
        }
        let v = self.publish(
            method,
            [elder, (household as u8, p.generation)],
            school,
            [method, 0],
        );
        if v == 0 {
            return false;
        }
        self.residents[household].practice.adopt(method, v);
        self.notebook.custom = self.notebook.custom.saturating_add(1).min(3);
        true
    }

    pub(super) fn revise(&mut self, pair: [Key; 2], parents: [u32; 2], mixed: bool, variant: u32) {
        self.notebook.custom = super::super::traditions::custom_after(self.custom(), mixed);
        // An invention already has a new catalogue identity. Otherwise
        // refine a shared technique both people actually know. Publishing
        // requires a current copy, and a pupil must catch up by teaching.
        if variant != 0 {
            return;
        }
        let (Some(a), Some(b)) = (self.known(pair[0]), self.known(pair[1])) else {
            return;
        };
        let mut common = parents[0] & parents[1] & BOOK.all;
        while common != 0 {
            let bit = common & common.wrapping_neg();
            common &= common - 1;
            let v = a.version(bit);
            if v != b.version(bit) {
                continue;
            }
            let recorded = self.editions.iter().any(|r| r[0] == bit && r[1] > v);
            let next = if recorded {
                // A local holder (even an elder or an absent worker) must
                // teach it. If that line is gone, two specialists can work
                // back one edition at a time without claiming authorship.
                if mixed
                    || self
                        .practices()
                        .chain(self.retired.iter().map(|r| r.1))
                        .any(|p| p.methods & bit != 0 && p.version(bit) > v)
                {
                    continue;
                }
                v + 1
            } else if v < 2 {
                self.publish(bit, pair, u32::from(mixed), parents)
            } else {
                continue;
            };
            if next != 0 {
                for (id, year) in pair {
                    if let Some(p) = self.practitioner(id, year) {
                        p.adopt(bit, next);
                    }
                }
            }
            break;
        }
    }
}

impl Town {
    pub(in crate::simulation::campaign) fn visiting_lesson(
        &mut self,
        target: u8,
        method: u32,
        mentor: Individual,
        story: Option<u32>,
        cycle: u32,
    ) -> bool {
        let Some((id, p)) = self.residents.iter().enumerate().find(|(i, p)| {
            (target == u8::MAX || target as usize == *i)
                && !p.escort
                && (p.practice.methods & method == 0) == story.is_some()
        }) else {
            return false;
        };
        let key = (id as u8, p.generation);
        let Identity::Inhabitant(_, teacher) = mentor.id else {
            return false;
        };
        let Some(lesson) = mentor.lesson(
            p.practice.individual(key, Stage::Adult),
            method,
            self.custom(),
        ) else {
            return false;
        };
        if let Some(source) = story {
            if !self.residents[id]
                .practice
                .learn(method, Source::Story(source))
            {
                return false;
            }
            self.notebook.custom = lesson.custom;
            return true;
        }
        // Keep external identity separate from the Studio's seat register.
        let v = self.publish(method, [key, key], 258, [teacher, cycle]);
        if v == 0 {
            return false;
        }
        self.residents[id].practice.adopt(method, v);
        self.notebook.custom = super::super::traditions::custom_after(self.custom(), true);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::super::super::Action;
    use super::*;
    fn workshop() -> (GameState, Town) {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 2;
        let mut t = Town::default();
        t.found(Action::Stay);
        t.welcome(None);
        t.notes = 100;
        for i in 0..3 {
            t.train_player(i);
        }
        (s, t)
    }

    #[test]
    fn same_repertoire_different_profiles_make_distinct_work_and_customs() {
        let (s, mut same) = workshop();
        for i in 0..2 {
            same.share_method(i, BRASS);
        }
        same.residents[1].practice.aptitudes = same.residents[0].practice.aptitudes;
        let mut mixed = same.clone();
        mixed.residents[1].practice.aptitudes = [3, 3];
        let play = Order::Ensemble((0, 1), (1, 1));
        assert!(same.rehearse(&s, play) && mixed.rehearse(&s, play));
        assert!(same.notebook.session.unwrap().reliable > mixed.notebook.session.unwrap().reliable);
        for (t, method) in [(&mut same, RETURN), (&mut mixed, REST)] {
            for _ in 0..50 {
                if t.methods_at(0) & method != 0 {
                    break;
                }
                assert!(t.rehearse(&s, play));
            }
            assert_ne!(t.methods_at(0) & method, 0);
        }
        assert!(mixed.custom() > 0 && same.custom() < 0);
        let mut newcomer = mixed.clone();
        newcomer.notebook.custom = 0;
        mixed.notebook.custom = 2;
        assert!(newcomer.rehearse(&s, play) && mixed.rehearse(&s, play));
        assert_eq!(
            mixed.notebook.session.unwrap().reliable,
            newcomer.notebook.session.unwrap().reliable + 1
        );
    }

    #[test]
    fn an_edition_survives_retirement_but_the_heir_must_learn_it() {
        let (s, mut t) = workshop();
        let play = Order::Ensemble((0, 1), (1, 1));
        for _ in 0..16 {
            if !t.editions.is_empty() {
                break;
            }
            assert!(t.rehearse(&s, play));
        }
        assert_eq!(t.editions[0], [1, 1, 0, 1, 1, 1, 0, 1, 1]);
        assert_eq!(t.residents[0].practice.bonus(Building::Belfry), 2);
        t.residents[0].generation += 1;
        t.successor(0);
        let mut t: Town = serde_json::from_slice(&serde_json::to_vec(&t).unwrap()).unwrap();
        assert_eq!(t.methods_at(0), 0);
        assert_eq!(t.residents[0].practice.versions, [0, 0]);
        assert_eq!(t.residents[0].practice.claim, Theory::Unsure);
        let original = t.residents[2].practice.sources[0];
        let lesson = |pupil, generation| Order::Teach {
            teacher: 0,
            year: 1,
            pupil,
            generation,
            method: TURNS,
        };
        // Rehearsal pupils have their own right to attend.
        t.residents[0].fatigue = 0;
        assert!(t.rehearse(&s, lesson(0, 2)));
        assert!(t.rehearse(&s, lesson(2, 1)));
        assert_eq!(t.residents[2].practice.sources[0], original);
        assert_eq!(t.residents[2].practice.bonus(Building::Belfry), 2);
        let old = t.clone();
        assert!(!t.rehearse(&s, lesson(2, 1)));
        assert_eq!(old, t);
        assert!(t.receive_edition(2, TURNS, (3, 1), 2));
        assert!(!t.receive_edition(2, TURNS, (3, 1), 2));
        assert_eq!(t.residents[2].practice.bonus(Building::Belfry), 3);
        assert_eq!(t.residents[0].practice.bonus(Building::Belfry), 2);
    }
}

#[cfg(test)]
mod continuity {
    use super::super::super::Action;
    use super::*;
    #[test]
    fn a_lost_copy_requires_a_pair_and_paid_work_not_an_archive_lookup() {
        let mut s = GameState::new();
        s.bubble.reach_from_base = 1;
        let mut t = Town::default();
        t.found(Action::Stay);
        t.welcome(None);
        t.notes = 40;
        for i in 0..3 {
            t.train_player(i);
        }
        let original = t.residents[0].practice.sources[0];
        let pair = [(0, 1), (1, 1)];
        assert_eq!(t.publish(TURNS, [(2, 1), (3, 1)], 0, [1, 1]), 1);
        t.residents[2].practice.adopt(TURNS, 1);
        t.residents[2].generation += 1;
        t.successor(2);
        t.revise(pair, [1, 1], false, 0);
        assert_eq!(t.residents[0].practice.version(TURNS), 0);
        let archive = t.editions.clone();
        let departed = t.move_teacher((2, 1), 1, true).unwrap();
        assert_eq!(departed.methods(), TURNS);
        let mut t: Town = serde_json::from_slice(&serde_json::to_vec(&t).unwrap()).unwrap();
        let play = Order::Ensemble(pair[0], pair[1]);
        assert!(t.rehearse(&s, play));
        assert_eq!(t.residents[0].practice.version(TURNS), 0);
        while t.residents[0].practice.version(TURNS) == 0 {
            assert!(t.rehearse(&s, play));
        }
        assert_eq!(t.editions, archive);
        assert_eq!(t.residents[1].practice.version(TURNS), 1);
        assert_eq!(t.residents[0].practice.sources[0], original);
        assert_eq!(t.residents[2].practice.methods, 0);
    }

    #[test]
    fn lessons_require_the_real_teacher_and_change_only_on_success() {
        let mut t = Town::default();
        t.found(Action::Stay);
        t.notes = 10;
        t.train_player(0);
        t.residents[0].practice.proficiency = 1;
        t.notebook.elders[0] = 1;
        let mut t: Town = serde_json::from_slice(&serde_json::to_vec(&t).unwrap()).unwrap();
        let before = t.clone();
        for bad in [(0, 0), (0, 2), (1, 1), (255, 1)] {
            assert!(t.teach_copy(bad, (1, 1), TURNS).is_none());
        }
        t.residents[0].escort = true;
        assert!(t.teach_copy((0, 1), (1, 1), TURNS).is_none());
        t.residents[0].escort = false;
        assert_eq!(before, t);
        assert!(t.teach_copy((0, 1), (1, 1), TURNS).is_some());
        assert_eq!(t.custom(), 1);
        assert_eq!(t.residents[1].practice.proficiency, 1);
        let after = t.clone();
        assert!(t.teach_copy((0, 1), (1, 1), TURNS).is_none());
        assert_eq!(after, t);
    }

    #[test]
    fn an_unexpressed_disposition_can_return_without_teaching_an_occupation() {
        let parents = [[[0, 0]; 2], [[3, 3]; 2]];
        let (shown, stored) = BOOK.family(parents, 0);
        assert_eq!(shown[0], [0, 0]);
        assert_eq!(stored[0], [3, 3]);
        let child = Practice {
            aptitudes: shown[0],
            carried: Some(stored[0]),
            methods: TURNS,
            ..Practice::default()
        };
        let child: Practice = serde_json::from_slice(&serde_json::to_vec(&child).unwrap()).unwrap();
        let other = Practice::default();
        let next = [child.dispositions(), other.dispositions()];
        assert!((0..100).any(|seed| BOOK.family(next, seed).0.iter().any(|row| row[0] == 3)));
        assert_eq!(
            next[0],
            Practice {
                methods: 0,
                ..child
            }
            .dispositions()
        );
    }
}
