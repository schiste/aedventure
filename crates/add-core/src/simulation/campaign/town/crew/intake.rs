//! Queue the real cave invitations. The ticket is the lowest unarrived
//! queue position. A paid batch always consumes the instant stock first, so the
//! original pending_recruits timers and the named people share one order.
use super::super::super::Orders;
use super::*;
#[cfg(test)]
mod tests;
use crate::game_data::recruit_cost_for_index;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Standing {
    reserve: u16,
    away: bool,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Booking {
    serial: u32,
    first: u8,
    count: u8,
    quote: u32,
    instant: u8,
    standing: Option<Standing>,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum End {
    Done,
    Cancel,
    Road,
    Authority,
    Beds,
    Terms,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Receipt {
    booking: Booking,
    checked: u32,
    sent: u8,
    arrived: u8,
    lost: u8,
    paid: u32,
    offline: u32,
    stop: Option<End>,
}
impl Receipt {
    fn active(&self) -> bool {
        self.stop.is_none()
    }
    fn includes(&self, id: u8) -> bool {
        (self.booking.first..self.booking.first.saturating_add(self.sent)).contains(&id)
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Options {
    serial: u32,
    totals: Vec<u32>,
    maximum: u8,
    scheduled: u8,
    quick: f64,
    timed: f64,
    standing: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Passenger {
    id: u8,
    name: String,
    remaining: f64,
}

fn beds(s: &GameState) -> u16 {
    s.base
        .bunks_capacity
        .saturating_sub(u16::from(s.roster.total_crew) + 1)
}

const REFERRALS: [u8; LIMIT] = include!(concat!(env!("OUT_DIR"), "/referrals.rs"));

impl Band {
    // Swap two invitation positions exactly once. Batch receipts still
    // address tickets. Passengers, payroll and lessons use the person's ID.
    fn cast_id(&self, rank: u8) -> u8 {
        if let Some((a, b)) = self.guest
            && a >= 4
            && a < b
            && usize::from(b) < LIMIT
        {
            if rank == a {
                return b;
            }
            if rank == b {
                return a;
            }
        }
        rank
    }
    pub(super) fn recommend(&self, seed: Option<u32>) -> Option<u8> {
        let seed = seed?;
        if self.guest.is_some() || self.next < 4 || self.booked() || self.ticket.is_some() {
            return None;
        }
        // Never redraw a departed worker, an occupied chair, a pending
        // booking, a founder or a person excluded from the referral list.
        let start = usize::from(self.next) + 1;
        let candidates = REFERRALS.get(start..)?;
        let total: u32 = candidates.iter().map(|&w| u32::from(w)).sum();
        let mut draw = seed.checked_rem(total)?;
        for (i, &weight) in candidates.iter().enumerate() {
            if draw < u32::from(weight) {
                let id = (start + i) as u8;
                return self.person(id).is_none().then_some(id);
            }
            draw -= u32::from(weight);
        }
        None
    }
    pub(super) fn booked(&self) -> bool {
        self.intake.as_ref().is_some_and(Receipt::active)
    }
    fn next_serial(&self) -> u32 {
        self.intake
            .as_ref()
            .map_or(1, |r| r.booking.serial.saturating_add(1))
    }
    fn halt(&mut self, reason: End) {
        if let Some(receipt) = self.intake.as_mut().filter(|r| r.active()) {
            receipt.stop = Some(reason);
        }
    }
    fn parties(&self, sim: &Simulation, automatic: bool) -> Option<Options> {
        let s = &sim.state;
        let space = beds(s).min((LIMIT as u16).saturating_sub(u16::from(self.next))) as u8;
        if self.next <= 4u8.saturating_add(self.lost)
            || self.booked()
            || self.ticket.is_some()
            || space == 0
            || !s.base.fire_pit_built
            || !s.base.studio_restored
            || !s.objectives.recruitment_enabled
            || !s.recruitment.pending_recruits.is_empty()
        {
            return None;
        }
        let base = s.recruitment.total_recruited_this_run;
        let mut totals = Vec::with_capacity(space as usize);
        let mut cost = 0u32;
        let mut maximum = 0;
        let mut scheduled = 0;
        for i in 1..=space {
            let one = recruit_cost_for_index(base.saturating_add(u16::from(i)));
            if !one.is_finite() || one > s.resources.vibes_cap {
                break;
            }
            cost = cost.checked_add(one as u32)?;
            totals.push(cost);
            if f64::from(cost) <= s.resources.vibes {
                maximum = i;
            }
            if automatic {
                scheduled = i
            }
        }
        let travel = sim.balance().recruitment;
        (!totals.is_empty()).then_some(Options {
            serial: self.next_serial(),
            totals,
            maximum,
            scheduled,
            quick: travel.instant_recruit_delay_seconds,
            timed: travel.recruit_travel_seconds,
            standing: automatic,
        })
    }

    pub(super) fn gate(&mut self, s: &GameState) {
        // refresh_objectives may close the gate after an unrelated action.
        // Settle all remaining tickets exactly once, never a later passenger.
        if let Some(first) = self.ticket
            && s.recruitment.pending_recruits.is_empty()
            && self.members.len() >= usize::from(s.roster.total_crew)
        {
            let count = self.next.saturating_sub(first);
            self.ticket = None;
            self.passengers.clear();
            self.lost = self.lost.saturating_add(count);
            if let Some(r) = self.intake.as_mut().filter(|r| r.includes(first)) {
                r.lost = r.lost.saturating_add(count);
            }
            self.halt(End::Road);
        }
        if !s.objectives.recruitment_enabled {
            self.halt(End::Road);
            self.batch = None;
        }
    }

    pub(super) fn arrivals(&mut self, count: usize, registry: &[archive::Line]) {
        while let Some(id) = self.ticket {
            if self.members.len() >= count || usize::from(id) >= LIMIT || id >= self.next {
                break;
            }
            let member = self.cast_id(id);
            let specialty = cast()[member as usize].trade.specialty();
            self.members
                .push(Person::new(member, specialty, Post::Reserve, registry));
            self.manual = true;
            self.ticket = (id + 1 < self.next).then_some(id + 1);
            if let Some(receipt) = self.intake.as_mut().filter(|r| r.includes(id)) {
                receipt.arrived += 1;
                if receipt.arrived == receipt.booking.count && receipt.active() {
                    receipt.stop = Some(End::Done);
                }
            }
        }
    }
    pub(super) fn publish(
        &mut self,
        sim: &Simulation,
        registry: &[archive::Line],
        automatic: bool,
    ) {
        self.batch = self.parties(sim, automatic);
        self.passengers.clear();
        if let Some(first) = self.ticket {
            for (id, task) in (first..self.next).zip(&sim.state.recruitment.pending_recruits) {
                let id = self.cast_id(id);
                let who = &cast()[id as usize];
                self.passengers.push(Passenger {
                    id,
                    name: format!(
                        "{} {}",
                        archive::name(id, archive::year(registry, id)),
                        who.family
                    ),
                    remaining: task.remaining_seconds,
                });
            }
        }
    }
}

impl Simulation {
    fn invite_group(&mut self, b: &mut Band, count: u8, offline: bool) {
        // Preflight has validated every price, bed and identity for this
        // transaction. The core charges each ticket and owns arrival times.
        b.ticket = Some(b.next);
        let receipt = b.intake.as_mut().unwrap();
        for _ in 0..count {
            let price = self.next_recruit_cost() as u32;
            self.recruit_from_survivor_cave();
            b.next += 1;
            receipt.paid += price;
            receipt.sent += 1;
            if offline {
                receipt.offline += price;
            }
        }
    }

    pub(in super::super) fn enroll(&mut self, c: &mut Campaign, q: Booking) -> bool {
        let automatic = c.automation && c.town.tech.contains(&super::super::Clockwork);
        let b = &mut c.town.band;
        let Some(options) = b.parties(self, automatic) else {
            return false;
        };
        if q.first != b.next
            || q.serial != options.serial
            || q.count == 0
            || options.totals.get(usize::from(q.count) - 1) != Some(&q.quote)
            || q.instant != self.instant_recruits_available().min(u16::from(q.count)) as u8
        {
            return false;
        }
        if let Some(plan) = q.standing {
            let i = usize::from(q.count) - 1;
            let peak = options.totals[i] - if i == 0 { 0 } else { options.totals[i - 1] };
            if q.count > options.scheduled
                || ![0, 25, 100, 300].contains(&plan.reserve)
                || f64::from(peak) + f64::from(plan.reserve) > self.state.resources.vibes_cap
                || (plan.away && c.orders == Orders::Watch)
            {
                return false;
            }
        } else if q.count > options.maximum {
            return false;
        }
        b.intake = Some(Receipt {
            booking: q,
            checked: c.town.shifts,
            sent: 0,
            arrived: 0,
            lost: 0,
            paid: 0,
            offline: 0,
            stop: None,
        });
        if q.standing.is_none() {
            self.invite_group(b, q.count, false);
        }
        true
    }

    pub(in super::super) fn close_book(&mut self, b: &mut Band, serial: u32) -> bool {
        if b.intake
            .as_ref()
            .is_none_or(|r| !r.active() || r.booking.serial != serial || r.sent == r.booking.count)
        {
            return false;
        }
        b.halt(End::Cancel);
        true
    }

    pub(super) fn shift_intake(&mut self, c: &mut Campaign, offline: bool) {
        let b = &mut c.town.band;
        let Some(r) = b.intake.as_mut().filter(|r| r.active()) else {
            return;
        };
        let Some(plan) = r.booking.standing else {
            return;
        };
        if r.sent == r.booking.count || r.checked == c.town.shifts {
            return;
        }
        r.checked = c.town.shifts;
        let s = &self.state;
        if !c.automation
            || !c.town.tech.contains(&super::super::Clockwork)
            || !s.base.fire_pit_built
            || !s.base.studio_restored
        {
            return b.halt(End::Authority);
        }
        if !s.objectives.recruitment_enabled {
            return b.halt(End::Road);
        }
        if b.ticket.is_some()
            || !s.recruitment.pending_recruits.is_empty()
            || offline && (!plan.away || c.orders == Orders::Watch)
        {
            return;
        }
        if beds(s) == 0 {
            return b.halt(End::Beds);
        }
        let price = self.next_recruit_cost();
        if b.next != r.booking.first.saturating_add(r.sent)
            || usize::from(b.next) >= LIMIT
            || !price.is_finite()
            || f64::from(r.paid) + price > f64::from(r.booking.quote)
            || price + f64::from(plan.reserve) > s.resources.vibes_cap
        {
            return b.halt(End::Terms);
        }
        if s.resources.vibes < price + f64::from(plan.reserve) {
            return;
        }
        self.invite_group(b, 1, offline);
    }
}
