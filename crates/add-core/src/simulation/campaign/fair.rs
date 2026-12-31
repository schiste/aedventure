//! Residents bring objects to the hall only after the founding vote.
//! Tickets accrue while staff work. Nobody resolves a request unattended.
//! A ticket is the object's id, so stale clicks cannot advance the next one.
use super::{Campaign, GameState, career};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

const N: usize = 32;
const CASE: &str = "item.fair_book";
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Choice {
    pub ticket: u8,
    pub second: bool,
    pub packed: bool,
}

#[derive(Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Receipt {
    pub ticket: u8,
    pub second: bool,
    pub packed: bool,
    pub host: usize,
    pub generation: u32,
}
#[derive(Clone, Default, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Hall {
    pub receipts: Vec<Receipt>,
    pub offered: u8,
    pub past_shifts: u32,
    pub ready: bool,
    pub packed: [bool; 2],
    pub host: usize,
    pub generation: u32,
    /// The last answered request returns to the next generation for review.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub inherited: Option<Receipt>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub upheld: Option<bool>,
}

#[derive(Debug, Clone, Copy, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
enum Prize {
    Meals,
    Timber,
    Study,
    Goods,
    Pack,
    Field,
    Repair,
    Welcome,
}

fn table() -> &'static [(String, Prize, Prize); N] {
    static CATALOGUE: OnceLock<[(String, Prize, Prize); N]> = OnceLock::new();
    CATALOGUE.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../packages/add-content/src/content/fair.json"
        ))
        .expect("fair register")
    })
}
fn overflow(t: &super::town::Town, prize: Prize) -> bool {
    use super::town::BIN;
    match prize {
        Prize::Meals => t.food > BIN - 4,
        Prize::Timber => t.scrap > BIN - 3,
        Prize::Study => t.notes > BIN - 2,
        Prize::Goods => t.supplies > 996,
        Prize::Welcome => t.food >= BIN,
        _ => false,
    }
}
impl Hall {
    pub fn empty(&self) -> bool {
        self == &Self::default()
    }
    pub(super) fn retune(mut self, worked: u32) -> Self {
        self.past_shifts = self.past_shifts.saturating_add(worked);
        if self.inherited.is_none()
            || (self.upheld.is_some() && self.inherited.as_ref() != self.receipts.last())
        {
            self.inherited = self.receipts.last().cloned();
            self.upheld = None;
        }
        self.ready = false;
        self.generation = 0;
        self
    }
}

pub(super) fn review(c: &mut Campaign, ticket: u8, uphold: bool) -> bool {
    let Some(receipt) = c.fair.inherited.as_ref() else {
        return false;
    };
    if c.fair.upheld.is_some() || receipt.ticket != ticket || !c.tuning.review(ticket, uphold) {
        return false;
    }
    c.fair.upheld = Some(uphold);
    true
}

pub(super) fn sync(s: &GameState, c: &mut Campaign) {
    let n = c.town.population();
    if c.decision.is_none() || n == 0 {
        c.fair.ready = false;
        return;
    }
    let here = career::on_site(s, c);
    let d = &mut c.fair;
    let i = d.receipts.len();
    let shifts = d.past_shifts.saturating_add(c.town.shifts);
    // Different surveys, expeditions and clears also bring people to market.
    let active = c
        .discovery
        .charts
        .saturating_add(c.horizon.discoveries)
        .saturating_add(c.depths.clears);
    d.offered = d
        .offered
        .max((1 + shifts / 5).saturating_add(active).min(N as u32) as u8)
        .min(N as u8);
    if let Some((_, a, b)) = table().get(i) {
        d.packed = [overflow(&c.town, *a), overflow(&c.town, *b)];
    }
    d.ready = here && i < usize::from(d.offered);
    if i < N && (d.generation == 0 || d.host >= n) {
        d.host = (i * 5 + i / 3) % n;
        d.generation = c.town.fair_generation(d.host)
    }
}
pub(super) fn answer(s: &mut GameState, c: &mut Campaign, choice: Choice) -> bool {
    let i = usize::from(choice.ticket);
    if c.decision.is_none()
        || c.town.population() == 0
        || c.recorder.busy()
        || !career::on_site(s, c)
        || !c.fair.ready
        || i >= N
        || i != c.fair.receipts.len()
        || choice.ticket >= c.fair.offered
    {
        return false;
    }
    let (_, a, b) = &table()[i];
    let prize = if choice.second { *b } else { *a };
    if choice.packed != overflow(&c.town, prize) {
        return false;
    }
    let d = &mut c.fair;
    d.receipts.push(Receipt {
        ticket: choice.ticket,
        second: choice.second,
        packed: choice.packed,
        host: d.host,
        generation: d.generation,
    });
    d.generation = 0;
    d.ready = false;
    c.inventory.insert(CASE.into());
    let t = &mut c.town;
    let h = &mut c.horizon;
    if choice.packed {
        h.packs = h.packs.saturating_add(1);
        return true;
    }
    match prize {
        Prize::Meals => t.food = t.food.saturating_add(4),
        Prize::Timber => t.scrap = t.scrap.saturating_add(3),
        Prize::Study => t.notes = t.notes.saturating_add(2),
        Prize::Goods => t.supplies = t.supplies.saturating_add(3),
        Prize::Pack => h.packs = h.packs.saturating_add(2),
        Prize::Field => h.notes = h.notes.saturating_add(2),
        Prize::Repair => {
            let scrap = s.inventory.entry("item.scrap_metal".into()).or_default();
            *scrap = scrap.saturating_add(2)
        }
        Prize::Welcome => {
            t.trust = t.trust.saturating_add(5).min(100);
            t.food = t.food.saturating_add(1)
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::simulation::campaign::{Action, Orders, town};
    fn base() -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.hero_map = crate::state::HexCoordState::base();
        s.roster.hero_assigned = true;
        s.roster.total_crew = 2;
        let mut c = Campaign {
            decision: Some(Action::Stay),
            ..Default::default()
        };
        town::tick(&mut s, &mut c, 0., false);
        sync(&s, &mut c);
        (s, c)
    }
    #[test]
    fn voluntary_answers_are_scoped_to_the_current_host_and_ticket() {
        let (mut s, mut c) = base();
        assert!(c.fair.ready);
        let first = Choice {
            packed: false,
            ticket: 0,
            second: false,
        };
        let future = Choice {
            packed: false,
            ticket: 1,
            second: true,
        };
        assert!(!answer(&mut s, &mut c, future));
        s.roster.hero_assigned = false;
        assert!(!answer(&mut s, &mut c, first));
        s.roster.hero_assigned = true;
        let before = c.town.notes;
        assert!(answer(&mut s, &mut c, first));
        assert_eq!(c.town.notes, before + 2);
        assert!(c.inventory.contains(CASE));
        sync(&s, &mut c);
        assert!(!c.fair.ready);
        assert!(!answer(&mut s, &mut c, first));
        assert!(!answer(&mut s, &mut c, future));
        c.discovery.charts = 1;
        sync(&s, &mut c);
        assert!(answer(&mut s, &mut c, future));
        assert_eq!(c.fair.receipts.len(), 2)
    }
    #[test]
    fn watch_cannot_spend_or_choose_and_work_brings_the_next_guest() {
        let (mut s, mut c) = base();
        c.orders = Orders::Watch;
        town::tick(&mut s, &mut c, 120., true);
        sync(&s, &mut c);
        assert_eq!(c.fair.offered, 1);
        c.orders = Orders::Gather;
        town::tick(&mut s, &mut c, 120., true);
        sync(&s, &mut c);
        assert_eq!(c.fair.offered, 2);
        assert!(c.fair.receipts.is_empty());
        assert!(!c.inventory.contains(CASE));
        assert!(answer(
            &mut s,
            &mut c,
            Choice {
                packed: false,
                ticket: 0,
                second: true
            }
        ));
        let hall = c.fair.retune(c.town.shifts);
        assert_eq!(hall.receipts.len(), 1);
        assert_eq!(hall.past_shifts, 5);
        assert!(!hall.ready)
    }
    #[test]
    fn the_two_versions_of_every_request_survive_the_complete_register() {
        for second in [false, true] {
            let (mut s, mut c) = base();
            c.horizon.discoveries = u32::MAX;
            for (ticket, (slug, a, b)) in table().iter().enumerate() {
                assert_ne!(a, b, "{slug}");
                sync(&s, &mut c);
                let pick = Choice {
                    packed: false,
                    ticket: ticket as u8,
                    second,
                };
                assert!(answer(&mut s, &mut c, pick));
                c.fair = serde_json::from_slice(&serde_json::to_vec(&c.fair).unwrap()).unwrap();
                assert_eq!(c.fair.receipts.len(), ticket + 1);
                assert!(!answer(&mut s, &mut c, pick));
            }
            sync(&s, &mut c);
            assert!(!c.fair.ready);
            assert!(!answer(
                &mut s,
                &mut c,
                Choice {
                    packed: false,
                    ticket: 32,
                    second: false
                }
            ))
        }
    }

    #[test]
    fn full_bins_offer_one_travel_pack_and_refuse_stale_promises() {
        let (mut s, mut c) = base();
        c.town.notes = 239;
        sync(&s, &mut c);
        assert_eq!(c.fair.packed, [true, false]);
        let mut pick = Choice {
            ticket: 0,
            second: false,
            packed: false,
        };
        assert!(!answer(&mut s, &mut c, pick));
        pick.packed = true;
        let before = c.horizon.packs;
        assert!(answer(&mut s, &mut c, pick));
        assert_eq!(c.town.notes, 239);
        assert_eq!(c.horizon.packs, before + 1);
        assert!(c.fair.receipts[0].packed)
    }
}
