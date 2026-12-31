//! First expansion crisis. Keep the witness even if a floor opens or
//! the signatory leaves. This is a one-off experiment for this settlement.
use super::{Band, GameState, Town};
use serde::{Deserialize, Serialize};

const SHIFTS: u8 = 3;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Plan {
    Tales,
    Salvage,
    Rota,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Terms {
    plan: Plan,
    food: u32,
    vibes: u32,
    song: u32,
    scrap: u32,
}

const TERMS: [Terms; 3] = [
    Terms {
        plan: Plan::Tales,
        food: 3,
        vibes: 0,
        song: 25,
        scrap: 0,
    },
    Terms {
        plan: Plan::Salvage,
        food: 0,
        vibes: 20,
        song: 0,
        scrap: 5,
    },
    Terms {
        plan: Plan::Rota,
        food: 1,
        vibes: 0,
        song: 9,
        scrap: 2,
    },
];

#[derive(Clone, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Minutes {
    witness: String,
    missing: u16,
    terms: [Terms; 3],
    choice: Option<Plan>,
    finished: u8,
    rescued: u32,
    lifted: f64,
    heard: u8,
}

impl Band {
    pub(super) fn note_shortage(&mut self, s: &GameState) {
        if let Some(record) = &mut self.minutes {
            // Offers come from the current rules, never from a saved quotation.
            record.terms = TERMS;
            return;
        }
        let missing = s.base.missing_bunks;
        if missing == 0 || !s.base.fire_pit_built || self.members.len() <= 2 {
            return;
        }
        let Some(p) = self.members.iter().max_by_key(|p| p.id) else {
            return;
        };
        self.minutes = Some(Minutes {
            witness: p.voice.name.clone(),
            missing,
            terms: TERMS,
            choice: None,
            finished: 0,
            rescued: 0,
            lifted: 0.,
            heard: 0,
        });
    }
}
pub(super) fn accept(t: &mut Town, s: &mut GameState, offer: Terms) -> bool {
    let Some(m) = &mut t.band.minutes else {
        return false;
    };
    if !TERMS.contains(&offer)
        || m.choice.is_some()
        || !s.base.fire_pit_built
        || t.food < offer.food
        || (offer.vibes > 0 && s.resources.vibes < f64::from(offer.vibes))
    {
        return false;
    }
    t.food -= offer.food;
    s.resources.vibes -= f64::from(offer.vibes);
    m.choice = Some(offer.plan);
    true
}

// Watch pauses the agreement like the rest of the paid work in the yard.
// A musician actually at the fire brings the extra verse. Credit only what
// fits so a plate left on an already full table never becomes a receipt.
impl Town {
    pub(in crate::simulation::campaign::town) fn settle_shortage(&mut self, s: &mut GameState) {
        let Some(m) = &mut self.band.minutes else {
            return;
        };
        let Some(plan) = m.choice else { return };
        if m.finished >= SHIFTS {
            return;
        }
        let terms = TERMS.iter().find(|t| t.plan == plan).unwrap();
        let fire = s.base.fire_pit_built
            && self
                .band
                .members
                .iter()
                .any(|p| p.post == super::Post::Hearth && p.free());
        let credit = f64::from(terms.song + if fire { 6 } else { 0 })
            .min((s.resources.vibes_cap - s.resources.vibes).max(0.));
        let got = terms
            .scrap
            .min(super::super::BIN.saturating_sub(self.scrap));
        s.resources.vibes += credit;
        self.scrap += got;
        m.finished += 1;
        m.lifted += credit;
        m.rescued += got;
        if fire {
            m.heard = m.heard.saturating_add(1)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Command::*, Post, Simulation, tests::*};
    use super::*;
    use crate::{
        GameCommand,
        simulation::campaign::{Action, Orders},
    };
    fn shortage() -> Simulation {
        let mut s = ready(Action::Stay);
        assert!(band(&s).minutes.is_none());
        rejected(&mut s, Meet(TERMS[0]));
        order(&mut s, Invite { over: true });
        tick(&mut s, 2.);
        assert_eq!(band(&s).minutes.as_ref().unwrap().missing, 1);
        order(&mut s, Floor);
        s
    }
    #[test]
    fn only_a_real_shortage_opens_the_meeting_and_a_stale_price_spends_nothing() {
        let mut s = shortage();
        let mut false_price = TERMS[0];
        false_price.food = 0;
        rejected(&mut s, Meet(false_price));
        s.state.resources.vibes = 19.;
        rejected(&mut s, Meet(TERMS[1]));
        s.state.campaign.as_mut().unwrap().town.food = 2;
        rejected(&mut s, Meet(TERMS[0]));
        s.state.resources.vibes = -100.;
        order(&mut s, Meet(TERMS[2]));
        assert_eq!(s.state.campaign.as_ref().unwrap().town.food, 1);
        assert_eq!(s.state.resources.vibes, -100.);
        rejected(&mut s, Meet(TERMS[2]));
    }
    #[test]
    fn watch_holds_all_three_shifts_and_the_hearth_pays_only_once() {
        for offer in TERMS {
            let mut s = shortage();
            let c = s.state.campaign.as_mut().unwrap();
            c.town.food = 6;
            c.town.scrap = 0;
            s.state.resources.vibes = 25.;
            order(&mut s, Meet(offer));
            assert_eq!(s.state.resources.vibes, 25. - f64::from(offer.vibes));
            order(
                &mut s,
                Seat {
                    member: 4,
                    post: Post::Hearth,
                },
            );
            assert_eq!(s.state.campaign.as_ref().unwrap().orders, Orders::Watch);
            s.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: 300.,
            });
            let mut s = reload(&s);
            assert_eq!(band(&s).minutes.as_ref().unwrap().finished, 0);
            s.state.resources.vibes = -500.;
            tick(&mut s, 24.);
            let mut s = reload(&s);
            assert_eq!(band(&s).minutes.as_ref().unwrap().finished, 1);
            tick(&mut s, 48.);
            let record = band(&s).minutes.clone().unwrap();
            assert_eq!((record.finished, record.heard), (3, 3));
            assert_eq!(record.rescued, 3 * offer.scrap);
            assert_eq!(record.lifted, 3. * f64::from(offer.song + 6));
            tick(&mut s, 200.);
            assert_eq!(band(&s).minutes.as_ref(), Some(&record));
            rejected(&mut s, Meet(TERMS[0]));
        }
    }
    #[test]
    fn receipts_record_headroom_in_both_stores() {
        let mut s = shortage();
        let mut c = s.state.campaign.take().unwrap();
        c.town.food = 2;
        assert!(accept(&mut c.town, &mut s.state, TERMS[2]));
        c.town.scrap = 239;
        s.state.resources.vibes = s.state.resources.vibes_cap - 0.25;
        for _ in 0..5 {
            c.town.settle_shortage(&mut s.state)
        }
        let r = c.town.band.minutes.unwrap();
        assert_eq!((r.rescued, r.lifted, r.finished), (1, 0.25, 3));
    }
}
