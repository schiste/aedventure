//! One teaching post per branch. No Studio lookup may still resolve the
//! emigrant as a local elder. Earlier pupils keep their source references.
use super::{BOOK, Deserialize, Key, Practice, Serialize, Source, Stage, Town};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(in crate::simulation::campaign) struct Teacher {
    key: Key,
    practice: Practice,
    turn: u32,
    dissident: bool,
    method: u32,
    pupil: Option<Key>,
}

impl Town {
    pub(in crate::simulation::campaign) fn applicant(&self) -> Option<Key> {
        self.retired.iter().rev().find_map(|&(key, ref practice)| {
            let resident = self.residents.get(usize::from(key.0))?;
            (key.1 > 0 && key.1 < resident.generation && practice.methods & BOOK.all != 0)
                .then_some(key)
        })
    }

    pub(in crate::simulation::campaign) fn move_teacher(
        &mut self,
        key: Key,
        turn: u32,
        dissident: bool,
    ) -> Option<Teacher> {
        if self.applicant() != Some(key) {
            return None;
        }
        let row = self.retired.iter().rposition(|r| r.0 == key)?;
        let (_, mut practice) = self.retired.remove(row);
        let id = usize::from(key.0);
        if self.residents[id].generation - 1 == key.1 {
            self.notebook.elders[id] = 0;
        }
        practice.available = false;
        let methods = practice.methods & BOOK.all;
        Some(Teacher {
            key,
            practice,
            turn,
            dissident,
            method: methods & methods.wrapping_neg(),
            pupil: None,
        })
    }
}

impl Teacher {
    pub(in crate::simulation::campaign) fn methods(&self) -> u32 {
        self.practice.methods & BOOK.all
    }

    /// The branch has a permanent archive, two trade contacts and has had a
    /// turn to adapt the work. Send the edition with the next eligible visitor.
    pub(in crate::simulation::campaign) fn send_edition(
        &mut self,
        town: &mut Town,
        pupil: usize,
        turn: u32,
        site: u8,
    ) -> bool {
        if self.pupil.is_some() || turn <= self.turn {
            return false;
        }
        let custom = town.custom();
        let Some(p) = town.residents.get_mut(pupil).filter(|p| !p.escort) else {
            return false;
        };
        let key = (pupil as u8, p.generation);
        let original = p.practice;
        if self
            .practice
            .individual(self.key, Stage::Elder)
            .lesson(original.individual(key, Stage::Adult), self.method, custom)
            .is_none()
        {
            return false;
        }
        p.practice.study(
            self.method,
            self.practice.version(self.method),
            Source::Teacher(self.key.0, self.key.1),
        );
        if town.receive_edition(pupil, self.method, self.key, site) {
            self.pupil = Some(key);
            return true;
        }
        // The catalogue can be full or already hold this edition. An
        // unsuccessful proposal has no side effects on the visitor.
        town.residents[pupil].practice = original;
        false
    }
}
