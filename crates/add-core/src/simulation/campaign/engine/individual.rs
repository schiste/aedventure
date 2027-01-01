//! An individual is a short-lived view of one authoritative record. Never
//! persist it, reroll it on promotion, or enumerate an entire census for it.
use super::super::town::traditions::{custom_after, resonance};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Identity {
    // Includes band chairs after the household slots. Transfers retain the
    // origin and generation even when someone takes over the old seat.
    Studio(u8, u32),
    Inhabitant(u16, u32),
    Contact(u32),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum Stage {
    Youth = 0,
    Adult = 1,
    Elder = 2,
}

#[derive(Clone, Copy)]
pub enum Duty {
    Work,
    Teach,
    Learn,
    Office,
    Perform,
}

#[derive(Clone, Copy)]
pub struct Individual {
    pub id: Identity,
    pub traits: [u8; 2],
    pub methods: u32,
    pub skill: u8,
    pub stage: Stage,
    pub unavailable: bool,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Exchange {
    pub contrast: bool,
    pub bonus: u8,
    // Apply this only on success. A preview or failed lesson has no effect.
    pub custom: i8,
}

impl Individual {
    pub fn can(self, duty: Duty) -> bool {
        !self.unavailable
            && match duty {
                Duty::Work => self.stage == Stage::Adult,
                Duty::Perform => self.stage != Stage::Elder,
                Duty::Teach => self.stage != Stage::Youth && self.methods != 0,
                Duty::Office => self.stage != Stage::Youth,
                Duty::Learn => true,
            }
    }

    pub fn exchange(self, peer: Self, custom: i8) -> Exchange {
        let contrast = self.methods != peer.methods
            || self.traits[0].abs_diff(peer.traits[0]) >= 2
            || self.traits[1].abs_diff(peer.traits[1]) >= 2;
        Exchange {
            contrast,
            bonus: resonance(custom, contrast) + u8::from(self.skill > 0),
            custom: custom_after(custom, contrast),
        }
    }

    /// The domain still checks the edition and pays its actual price. A
    /// holder can study a later edition without changing their first source.
    pub fn lesson(self, pupil: Self, method: u32, custom: i8) -> Option<Exchange> {
        (self.id != pupil.id
            && self.can(Duty::Teach)
            && pupil.can(Duty::Learn)
            && method.is_power_of_two()
            && self.methods & method != 0)
            .then(|| {
                // Compare their other trades. Merely lacking today's lesson
                // should not turn every novice into a contrasting school.
                self.exchange(
                    Self {
                        methods: pupil.methods | method,
                        ..pupil
                    },
                    custom,
                )
            })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn identity_and_opportunity_follow_the_person() {
        let adult = Individual {
            id: Identity::Studio(0, 1),
            traits: [1, 2],
            methods: 3,
            skill: 0,
            stage: Stage::Adult,
            unavailable: false,
        };
        let elder = Individual {
            stage: Stage::Elder,
            ..adult
        };
        let pupil = Individual {
            id: Identity::Studio(0, 2),
            stage: Stage::Youth,
            methods: 0,
            ..adult
        };
        assert!(!elder.can(Duty::Perform));
        assert!(elder.can(Duty::Teach));
        assert!(!pupil.can(Duty::Office));
        assert!(pupil.can(Duty::Learn));
        assert!(!pupil.can(Duty::Work));
        assert!(elder.lesson(adult, 1, 0).is_none());
        for bit in [0, 3, 4] {
            assert!(elder.lesson(pupil, bit, 0).is_none());
        }
        let busy = Individual {
            unavailable: true,
            ..pupil
        };
        assert!(elder.lesson(busy, 1, 0).is_none());
        for id in [pupil.id, Identity::Inhabitant(0, 1), Identity::Contact(0)] {
            let novice = Individual { id, ..pupil };
            let exchange = elder.lesson(novice, 1, 2).unwrap();
            assert!(exchange.contrast);
            assert_eq!(exchange.custom, 3);
            assert_eq!(exchange.bonus, 1);
            let familiar = Individual {
                methods: 2,
                ..novice
            };
            let same = elder.lesson(familiar, 1, 2).unwrap();
            assert!(!same.contrast);
            assert_eq!(same.bonus, 0);
            let different = Individual {
                traits: [3, 2],
                ..familiar
            };
            assert_eq!(exchange, elder.lesson(different, 1, 2).unwrap());
        }
    }
}
