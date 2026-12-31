//! Equipment is carried by the persistent Hero. The catalogue of letters,
//! keepsakes and maps is separate from the four consumable slots. A crack
//! never destroys an object or makes an extra ring fit on the same finger.
use super::{Campaign, GameState, Simulation, career, opening, scars::Effects};
use crate::game_data::STATION_WORKSHOP;
use serde::{Deserialize, Serialize};
mod skirmish;
pub use skirmish::{Bout, Foe};
#[cfg(test)]
mod tests;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Bind,
    Patch(u8),
    Mend(u8),
    Forge(Slot),
    Wear(u8),
    Stow(u8),
    Brew(Supply),
    Release { at: u16, risk: bool },
    Drop(Supply),
    Challenge { at: u16 },
    Attack,
    Chord,
    Cycle,
    Leave,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Supply {
    Bandage,
    Glue,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, PartialOrd, Ord)]
#[serde(rename_all = "camelCase")]
pub enum Slot {
    Head,
    Shoulders,
    Body,
    Arms,
    Belt,
    Necklace,
    Ring,
    Legs,
}
use Slot::*;
const SLOTS: [Slot; 8] = [Head, Shoulders, Body, Arms, Belt, Necklace, Ring, Legs];
impl Slot {
    /// Tenths of a percent. A ring absorbs a hit on one particular
    /// finger, not every hit directed at the hands.
    const fn odds(self) -> u16 {
        match self {
            Head => 100,
            Shoulders => 120,
            Body => 350,
            Arms => 180,
            Belt => 50,
            Necklace => 10,
            Ring => 1,
            Legs => 189,
        }
    }
    const fn units(self) -> u16 {
        match self {
            Body => 4,
            Necklace | Ring => 2,
            _ => 3,
        }
    }
    const fn capacity(self) -> u16 {
        self.units()
            * match self {
                Body => 3,
                Arms | Legs | Shoulders => 2,
                _ => 1,
            }
    }
    const fn scrap(self) -> u32 {
        match self {
            Body => 4,
            Head | Arms | Shoulders | Legs => 2,
            _ => 1,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Piece {
    // Legacy gear is numbered in original append order on first sync.
    #[serde(skip_serializing_if = "Option::is_none")]
    serial: Option<usize>,
    slot: Slot,
    wear: u16,
    equipped: bool,
    /// Survey cell where the piece was found or earned. Bench-made pieces
    /// have no field provenance. Older saves deserialize this as `None`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    origin: Option<u16>,
}
impl Default for Piece {
    fn default() -> Self {
        Self {
            serial: None,
            slot: Body,
            wear: 0,
            equipped: true,
            origin: None,
        }
    }
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Equipment {
    next_serial: usize,
    pieces: Vec<Piece>,
    bandages: u8,
    glue: u8,
    rest: f64,
    lost: u8,
    last: Option<Find>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bout: Option<Bout>,
    pub victories: u32,
    pub retreat: Option<u16>,
    pub won: Option<u16>,
    pub defeat: Option<u16>,
    pub trapped: bool,
    pub released: bool,
}
impl Equipment {
    pub(super) fn lendable(&self, serial: usize) -> bool {
        self.pieces
            .iter()
            .any(|p| p.serial == Some(serial) && !p.equipped && p.wear < p.slot.capacity())
    }
    pub(super) fn return_loan(
        &mut self,
        world: &mut super::engine::World,
        serial: usize,
        from: super::engine::Entity,
    ) -> bool {
        let Some(piece) = self
            .pieces
            .iter_mut()
            .find(|p| p.serial == Some(serial) && !p.equipped && p.wear < p.slot.capacity())
        else {
            return false;
        };
        if !world.transfer_gear(serial, from, super::engine::Entity::Bag) {
            return false;
        }
        piece.wear += 1;
        true
    }

    pub(super) fn sync_ownership(&mut self, world: &mut super::engine::World) {
        use super::engine::{Entity, Role};
        // Preserve the first claim on an existing serial. Old mixed saves may
        // contain numbered and unnumbered pieces together.
        let mut used = std::collections::BTreeSet::new();
        for p in &mut self.pieces {
            if let Some(id) = p.serial {
                if id == usize::MAX || !used.insert(id) {
                    p.serial = None
                } else {
                    self.next_serial = self.next_serial.max(id + 1)
                }
            }
        }
        for (i, piece) in self.pieces.iter_mut().enumerate() {
            let id = *piece.serial.get_or_insert_with(|| {
                let mut id = i;
                while !used.insert(id) {
                    id += 1;
                }
                id
            });
            self.next_serial = self.next_serial.max(id.saturating_add(1));
            world.relate(Entity::Gear(id), Role::Owner, Entity::Hero);
            world.relate(
                Entity::Gear(id),
                Role::Custodian,
                if piece.equipped {
                    Entity::Hero
                } else {
                    Entity::Bag
                },
            );
            if let Some(cell) = piece.origin {
                world.relate(Entity::Gear(id), Role::Origin, Entity::Cell(cell));
            }
        }
    }
    pub(super) fn sight(&self) -> u8 {
        u8::from(self.usable(Head) > 0)
    }
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub fn active(&self) -> bool {
        self.bout.is_some()
    }
    pub(super) fn repair_trail(&mut self, spot: Option<u16>) {
        if self.bout.as_ref().is_some_and(|b| Some(b.at) != spot) {
            self.bout = None;
        }
    }
    pub(super) fn retune(mut self) -> Self {
        self.bout = None;
        self.won = None;
        self.defeat = None;
        self.retreat = None;
        self
    }
    fn count(&self, k: Supply) -> u8 {
        match k {
            Supply::Bandage => self.bandages,
            Supply::Glue => self.glue,
        }
    }
    fn amount(&mut self, k: Supply) -> &mut u8 {
        match k {
            Supply::Bandage => &mut self.bandages,
            Supply::Glue => &mut self.glue,
        }
    }
    fn used(&self) -> u8 {
        self.bandages.saturating_add(self.glue)
    }
    fn free(&self, e: &Effects) -> u8 {
        4u8.saturating_sub(e.fewer)
            .max(1)
            .saturating_sub(self.used())
    }
    fn capacity(&self, slot: Slot, e: &Effects) -> u8 {
        if slot == Ring {
            10u8.saturating_sub(e.rings).saturating_sub(self.lost)
        } else {
            1
        }
    }
    fn worn(&self, slot: Slot) -> usize {
        self.pieces
            .iter()
            .filter(|p| p.slot == slot && p.equipped)
            .count()
    }
    fn owns(&self, slot: Slot) -> usize {
        self.pieces.iter().filter(|p| p.slot == slot).count()
    }
    pub(super) fn usable(&self, slot: Slot) -> u16 {
        self.pieces
            .iter()
            .filter(|p| p.slot == slot && p.equipped && p.wear < slot.capacity())
            .count() as u16
    }
    pub(super) fn reconcile(&mut self, e: &Effects) {
        let mut allowed = self.capacity(Ring, e);
        for piece in &mut self.pieces {
            if piece.slot == Ring && piece.equipped {
                if allowed > 0 {
                    allowed -= 1
                } else {
                    piece.equipped = false
                }
            }
        }
    }
    fn add(&mut self, slot: Slot, e: &Effects) -> bool {
        self.add_from(slot, e, None)
    }
    fn add_from(&mut self, slot: Slot, e: &Effects, origin: Option<u16>) -> bool {
        if self.owns(slot) >= usize::from(self.capacity(slot, e)) {
            return false;
        }
        let serial = self.next_serial.max(self.pieces.len());
        self.next_serial = serial.saturating_add(1);
        self.pieces.push(Piece {
            serial: Some(serial),
            slot,
            origin,
            ..Piece::default()
        });
        self.last = Some(Find::Piece(slot));
        true
    }
    fn stash(&mut self, k: Supply, e: &Effects) -> bool {
        let n = self.free(e).min(
            1 + if k == Supply::Glue {
                e.extra_glue.min(3)
            } else {
                0
            },
        );
        if n == 0 {
            return false;
        }
        *self.amount(k) += n;
        self.last = Some(Find::Kit(k));
        true
    }
    pub(super) fn search(&mut self, cell: u16, number: u32, e: &Effects) {
        // A first hands-on lesson, then a different shelf for each location.
        // Called only on the transition from surveyed to fully searched.
        let seed = u32::from(cell).wrapping_mul(8191).wrapping_add(17);
        let what = if number == 1 {
            Some(Arms)
        } else if number == 3 {
            Some(Body)
        } else if seed % 4 == 0 {
            Some(SLOTS[((seed / 4) % 8) as usize])
        } else {
            None
        };
        let piece = what.is_some_and(|slot| self.add_from(slot, e, Some(cell)));
        if !piece && (number == 2 || f64::from(seed % 100) < (50. * e.drops).clamp(0., 100.)) {
            self.stash(
                if number == 2 || seed % 3 != 0 {
                    Supply::Bandage
                } else {
                    Supply::Glue
                },
                e,
            );
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Find {
    Piece(Slot),
    Kit(Supply),
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    serial: Option<usize>,
    slot: Slot,
    capacity: u16,
    worn: bool,
    wear: u16,
    can_equip: bool,
    repair: u32,
    origin: Option<u16>,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub gear: Vec<Entry>,
    pub forge: Vec<(Slot, u32)>,
    pub scrap: u32,
    pub bandages: u8,
    pub glue: u8,
    pub room: u8,
    pub fingers: u8,
    pub rest: f64,
    pub at_bench: bool,
    pub field_repair: bool,
    pub may_use: bool,
    pub may_change: bool,
    pub automatic: bool,
    pub foe: Option<Foe>,
    pub odds: u8,
    pub crit: f64,
    pub recharge: f64,
    pub sonic: bool,
    pub glue_amount: u16,
}
const METAL: &str = "item.scrap_metal";
impl Simulation {
    pub fn equipment_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if self.crossing_active() || opening::dormant(s) {
            return None;
        }
        let eq = &c.equipment;
        let e = c.scars.effects();
        let trapped = s.hero_survival.exposure.fatal
            || self.hero_locked_by_survival()
            || s.hero_survival.return_journey_seconds > 0.;
        let present = career::on_site(s, c);
        let may_change = !c.tuning.busy()
            && !trapped
            && !eq.active()
            && !c.depths.active()
            && !c.tenant.busy()
            && s.active_combat.is_none()
            && c.field.walk.is_none()
            && c.horizon.task.is_none();
        let at_bench = present
            && may_change
            && s.base.workshop_built
            && self.station_powered(STATION_WORKSHOP);
        let field_repair =
            may_change && (present || !c.horizon.outside() && c.town.resting_at_post(s));
        let gear = eq
            .pieces
            .iter()
            .map(|p| Entry {
                serial: p.serial,
                slot: p.slot,
                capacity: p.slot.capacity(),
                worn: p.equipped,
                wear: p.wear,
                can_equip: eq.worn(p.slot) < usize::from(eq.capacity(p.slot, &e)),
                repair: (f64::from(p.wear) * e.repair / 3.).ceil() as u32,
                origin: p.origin,
            })
            .collect();
        let forge = SLOTS
            .into_iter()
            .filter(|&slot| eq.owns(slot) < usize::from(eq.capacity(slot, &e)))
            .map(|slot| (slot, slot.scrap()))
            .collect();
        let foe = skirmish::challenge(s, c);
        let odds = skirmish::odds(c, foe.unwrap_or(Foe::Warren), &e);
        Some(Offer {
            gear,
            forge,
            bandages: eq.bandages,
            glue: eq.glue,
            at_bench,
            field_repair,
            automatic: c.automation,
            sonic: eq.usable(Necklace) > 0,
            room: eq.used() + eq.free(&e),
            fingers: eq.capacity(Ring, &e),
            may_use: !trapped && (!eq.active() && eq.rest <= 0. || eq.active()),
            may_change,
            scrap: s.inventory.get(METAL).copied().unwrap_or_default(),
            rest: eq.rest,
            foe,
            odds,
            glue_amount: 3 + e.glue,
            crit: skirmish::crit(c, &e),
            recharge: skirmish::recharge(c, &e),
        })
    }
    pub(super) fn equipment_action(&mut self, cmd: Command) -> bool {
        let Some(q) = self.equipment_offer() else {
            return false;
        };
        let s = &mut self.state;
        let c = s.campaign.as_mut().unwrap();
        let e = c.scars.effects();
        let eq = &mut c.equipment;
        let mut fee = 0;
        let mut supply = None;
        use Command::*;
        match cmd {
            Bind if q.may_use
                && eq.bandages > 0
                && s.hero_survival.wounds.wound_units_taken > 0 =>
            {
                if eq.bout.as_ref().is_some_and(|b| b.bind > 0.) {
                    return false;
                }
                s.hero_survival.wounds.wound_units_taken -= 1;
                supply = Some(Supply::Bandage)
            }
            Patch(i) if q.may_use && eq.glue > 0 => {
                if eq.bout.as_ref().is_some_and(|b| b.patch > 0.) {
                    return false;
                }
                let Some(p) = eq.pieces.get_mut(i as usize).filter(|p| p.wear > 0) else {
                    return false;
                };
                p.wear = p.wear.saturating_sub(q.glue_amount);
                supply = Some(Supply::Glue)
            }
            Mend(i) if q.field_repair && q.may_change => {
                let Some(piece) = q
                    .gear
                    .get(i as usize)
                    .filter(|p| p.wear > 0 && p.repair <= c.town.supplies)
                else {
                    return false;
                };
                let Some(ticket) =
                    super::engine::Charge::reserve(&mut c.town.supplies, piece.repair, 0)
                else {
                    return false;
                };
                ticket.settle();
                eq.pieces[i as usize].wear = 0;
            }
            Wear(i) | Stow(i) if q.may_change => {
                let Some(p) = q.gear.get(i as usize) else {
                    return false;
                };
                let put_on = matches!(cmd, Wear(_));
                if p.worn == put_on || put_on && !p.can_equip {
                    return false;
                }
                use super::engine::Entity;
                let piece = &mut eq.pieces[i as usize];
                let Some(serial) = piece.serial else {
                    return false;
                };
                let (from, to) = if put_on {
                    (Entity::Bag, Entity::Hero)
                } else {
                    (Entity::Hero, Entity::Bag)
                };
                if !c.world.transfer_gear(serial, from, to) {
                    return false;
                }
                piece.equipped = put_on;
            }
            Forge(slot) if q.at_bench && q.scrap >= slot.scrap() && eq.add(slot, &e) => {
                fee = slot.scrap()
            }
            Brew(k) if q.at_bench && q.scrap >= 1 && eq.stash(k, &e) => fee = 1,
            Release { at, risk }
                if at == super::horizon::frontier::APPROACH
                    && c.horizon.trail.last() == Some(&at)
                    && eq.trapped
                    && !eq.released
                    && !c.horizon.busy()
                    && q.may_change =>
            {
                // Only a player choosing the risky shortcut can lose a slot.
                if risk {
                    if q.fingers == 0 {
                        return false;
                    }
                    eq.lost = eq.lost.saturating_add(1);
                    eq.reconcile(&e);
                } else if c.horizon.packs >= 2 {
                    c.horizon.packs -= 2
                } else {
                    return false;
                }
                eq.released = true;
                c.horizon.notes = c.horizon.notes.saturating_add(2);
                c.inventory.insert("item.brass_spring".into());
            }
            Drop(k) if q.may_change && eq.count(k) > 0 => *eq.amount(k) -= 1,
            Challenge { at }
                if !eq.active()
                    && q.foe.is_some()
                    && s.hero_survival.wounds.wound_units_taken
                        < s.hero_survival.wounds.total_light_wound_capacity() =>
            {
                if c.horizon.trail.last() != Some(&at) {
                    return false;
                }
                eq.defeat = None;
                eq.retreat = None;
                eq.won = None;
                c.horizon.encounter.get_or_insert(3);
                let mut bout = Bout::new(at, q.foe.unwrap(), s.rng_seed, c);
                let record = c.horizon.at(at);
                record.disturbances = record.disturbances.saturating_add(1);
                use super::engine::{Entity, Outcome};
                bout.cause = Some(c.world.record(
                    Outcome::Challenge,
                    vec![Entity::Hero, Entity::Colony(at)],
                    vec![Entity::Hero],
                    None,
                ));
                super::horizon::frontier::disturb(c, at);
                c.equipment.bout = Some(bout);
                return true;
            }
            Attack | Cycle | Chord | Leave if eq.active() => {
                return skirmish::act(&mut s.hero_survival, c, cmd);
            }
            _ => return false,
        }
        if let Some(k) = supply {
            *eq.amount(k) -= 1;
            if let Some(b) = &mut eq.bout {
                if k == Supply::Bandage {
                    b.bind = 3.
                } else {
                    b.patch = 3.
                }
            } else {
                eq.rest = e.consumable
            }
        }
        if fee > 0 {
            if q.scrap == fee {
                s.inventory.remove(METAL);
            } else {
                s.inventory.insert(METAL.into(), q.scrap - fee);
            }
        }
        true
    }
}

pub(super) fn tick(s: &mut GameState, c: &mut Campaign, dt: f64, offline: bool) {
    if offline {
        return;
    }
    c.equipment.rest = (c.equipment.rest - dt).max(0.);
    if c.equipment.active() {
        skirmish::tick(&mut s.hero_survival, c, dt)
    }
}
