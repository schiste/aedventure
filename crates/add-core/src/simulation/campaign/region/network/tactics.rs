//! The convoy and its named escort share one bounded encounter. Group orders
//! only change intent. Time and the encounter result belong to the region.
use serde::{Deserialize, Serialize};

const WINDOW: f64 = 10.;
const STEPS: u8 = 100;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Order {
    Take,
    Delegate,
    Move,
    Hold,
    Screen,
    Column,
    Defend,
    Focus,
    Rally,
    Retreat,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Front {
    pub(super) live: bool,
    elapsed: f64,
    last_order: u8,
    step: u8,
    pub(super) position: u8,
    pub(super) guard: u8,
    threat: u8,
    screen: bool,
    stance: Order,
}

impl Front {
    pub(super) fn new(rank: u8, covered: bool) -> Self {
        Self {
            live: false,
            elapsed: 0.,
            last_order: 0,
            step: 0,
            position: 0,
            guard: if covered { 10 } else { 8 },
            threat: rank.clamp(1, 3) + 2,
            screen: true,
            stance: Order::Defend,
        }
    }

    pub(super) fn deadline(&self) -> f64 {
        (WINDOW - self.elapsed).max(0.001)
    }

    pub(super) fn delegate(&mut self) {
        self.live = false;
        self.screen = true;
        self.stance = Order::Defend;
    }

    pub(super) fn issue(&mut self, order: Order) -> bool {
        match order {
            Order::Take if !self.live => self.live = true,
            Order::Delegate if self.live => self.delegate(),
            Order::Screen if self.live && !self.screen => self.screen = true,
            Order::Column if self.live && self.screen => self.screen = false,
            Order::Move | Order::Hold | Order::Defend | Order::Focus | Order::Rally
                if self.live && self.stance != order =>
            {
                self.stance = order
            }
            _ => return false,
        }
        self.last_order = self.step;
        true
    }

    pub(super) fn advance(&mut self, seconds: f64) -> Option<bool> {
        self.elapsed = (self.elapsed + seconds).min(WINDOW);
        let due = ((self.elapsed * 10. + 1e-7).floor() as u8).min(STEPS);
        while self.step < due && self.guard > 0 && self.position < 12 {
            self.step += 1;
            if self.live && self.step.saturating_sub(self.last_order) > 30 {
                self.delegate();
            }
            if self.step % 10 == 0 {
                let incoming = self.threat > 0 && self.position >= 3 && self.position <= 9;
                match self.stance {
                    Order::Move => self.position += if self.screen { 2 } else { 3 },
                    Order::Hold => {}
                    Order::Focus => self.threat = self.threat.saturating_sub(2),
                    Order::Rally => self.guard = (self.guard + 1).min(10),
                    _ => self.position += 1,
                }
                if incoming && (!self.screen || self.stance == Order::Move || self.step % 30 == 0) {
                    self.guard = self.guard.saturating_sub(1);
                }
            }
        }
        if due < STEPS {
            return None;
        }
        Some(self.guard > 0 && self.position + 2 >= 12)
    }
}
