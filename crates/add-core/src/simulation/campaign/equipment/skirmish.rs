//! A cache belongs to someone. A dispute can be avoided, settled with
//! a ration or played out one cooldown at a time. Never fight offline.
use super::*;
use crate::simulation::campaign::horizon::{frontier as rules, grid};
use crate::state::HeroSurvivalState;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Foe {
    Warren,
    Nest,
}
impl Foe {
    fn rating(self) -> f64 {
        f64::from(if self == Self::Warren {
            rules::WARREN[0]
        } else {
            rules::NEST[0]
        })
    }
    fn period(self) -> f64 {
        f64::from(if self == Self::Warren {
            rules::WARREN[1]
        } else {
            rules::NEST[1]
        })
    }
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum StrikeResult {
    Miss,
    Hit,
    Crit,
    Glance,
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Bout {
    pub(super) at: u16,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(super) cause: Option<u64>,
    foe: Foe,
    state: u32,
    left: [u8; 2],
    attack: f64,
    bite: f64,
    auto: bool,
    charges: u8,
    notes: u32,
    pub(super) bind: f64,
    pub(super) patch: f64,
    mine: Option<StrikeResult>,
    theirs: Option<StrikeResult>,
    plate: Option<Slot>,
    #[serde(default)]
    reply: bool,
}
impl Bout {
    pub(in crate::simulation::campaign) fn deadline(&self) -> f64 {
        if self.auto && self.attack > 1e-8 {
            self.attack.min(self.bite)
        } else {
            self.bite
        }
    }
    pub(super) fn new(at: u16, foe: Foe, seed: u64, c: &Campaign) -> Self {
        let visits = c
            .horizon
            .records
            .iter()
            .find(|r| r.cell == at)
            .map_or(0, |r| r.visits);
        // Nest size responds to the wider field history. Survey work and
        // careful returns let wildlife repopulate; sustained victories keep
        // the next disturbed nest smaller. The encounter remains seed-stable.
        let disturbances = c
            .horizon
            .records
            .iter()
            .find(|r| r.cell == at)
            .map_or(0, |r| r.disturbances);
        let colony = (2 + disturbances / 2 + visits / 3)
            .saturating_sub((c.horizon.beaten / 4).min(u32::from(u16::MAX)) as u16)
            .clamp(1, rules::MAX_COLONY.into()) as u8;
        let colony = super::super::horizon::frontier::colony_size(c, at).unwrap_or(colony);
        let state = seed as u32 ^ (u32::from(at) << 16) ^ u32::from(visits);
        Self {
            cause: None,
            at,
            foe,
            state,
            left: if foe == Foe::Warren {
                [4, 0]
            } else {
                [colony, colony]
            },
            attack: 0.,
            bite: foe.period(),
            auto: false,
            charges: if c.equipment.usable(Necklace) > 0 {
                2
            } else {
                0
            },
            notes: 0,
            bind: 0.,
            patch: 0.,
            mine: None,
            theirs: None,
            plate: None,
            reply: false,
        }
    }
    fn die(&mut self, sides: u32) -> u32 {
        // Keeping this sequence in the encounter avoids changing a roll
        // through a reload or an unrelated simulation action.
        self.state = self.state.wrapping_mul(1664525).wrapping_add(1013904223);
        ((u64::from(self.state) * u64::from(sides)) >> 32) as u32 + 1
    }
    fn strike(&mut self, a: f64, d: f64, crit: f64) -> StrikeResult {
        let attack = self.die(100);
        if !hit(attack, a, d) {
            return StrikeResult::Miss;
        }
        if f64::from(self.die(1000)) <= crit.clamp(0., 100.) * 10. {
            StrikeResult::Crit
        } else {
            StrikeResult::Hit
        }
    }
}

pub(super) fn challenge(s: &GameState, c: &Campaign) -> Option<Foe> {
    let h = &c.horizon;
    let at = *h.trail.last()?;
    if h.task.is_some()
        || h.diverted
        || s.hero_survival.exposure.fatal
        || s.hero_survival.forced_return.is_some()
        || c.depths.active()
        || grid::id(s.hero_map) != Some(at)
        || c.discovery.run.is_some()
    {
        return None;
    }
    if let Some(b) = &c.equipment.bout {
        return Some(b.foe);
    }
    let r = h.records.iter().find(|r| r.cell == at)?;
    // No repeat farming. The first challenge is at the station cache at
    // Bel-Air, others depend on surroundings and the site's own history.
    if r.settled
        || h.encounter.is_none()
            && (!r.searched
                || !(at == rules::HEEL
                    || at % rules::INTERVAL == rules::OFFSET
                    || at == rules::APPROACH))
    {
        return None;
    }
    Some(
        if at == rules::HEEL || rules::NEST_TERRAIN & (1 << grid::data(at)[0]) != 0 {
            Foe::Nest
        } else {
            Foe::Warren
        },
    )
}

fn hit(roll: u32, a: f64, d: f64) -> bool {
    let (a, d) = (a.max(0.), d.max(0.));
    // Cross multiply so exact d100 boundaries don't change by one due to
    // floating-point subtraction. Equality with the miss cutoff still misses.
    if a + d == 0. {
        roll > 50
    } else {
        f64::from(roll) * (a + d) > 100. * d
    }
}
fn rating(c: &Campaign, e: &Effects, reply: bool) -> f64 {
    let gear = &c.equipment;
    let bonus = f64::from(
        gear.usable(Arms) * 3 + gear.usable(Legs) * 2 + gear.usable(Head) + gear.usable(Ring),
    );
    let raw = rules::BASERATING
        + f64::from(c.horizon.tempo)
        + bonus
        + f64::from(e.hit)
        + if reply { f64::from(e.reply) } else { 0. };
    raw.max(0.) * (rules::ADVANTAGE + e.advantage)
}
pub(super) fn odds(c: &Campaign, foe: Foe, e: &Effects) -> u8 {
    let bonus = c.equipment.bout.as_ref().is_some_and(|b| b.reply);
    let a = rating(c, e, bonus);
    let d = foe.rating();
    if a + d == 0. {
        50
    } else {
        100 - (100. * d / (a + d)).floor() as u8
    }
}
pub(super) fn crit(c: &Campaign, e: &Effects) -> f64 {
    let theory = match c.horizon.theory {
        0 => 0.,
        1..=2 => 0.1,
        3..=4 => 0.3,
        5..=9 => 0.6,
        _ => 1.,
    };
    (theory
        + f64::from(e.crit)
        + f64::from(c.equipment.usable(Ring))
        + f64::from(c.equipment.usable(Belt)) * 2.)
        .clamp(0., 100.)
}
pub(super) fn recharge(c: &Campaign, e: &Effects) -> f64 {
    (rules::COOLDOWN * e.cooldown / (1. + rules::TEMPO * f64::from(c.horizon.tempo)))
        .max(rules::MINCOOLDOWN)
}
fn target(roll: u32, bias: f64) -> Slot {
    let total = 900. + 100. * bias;
    let mut at = (f64::from(roll) - 0.5) * total / 10000.;
    for slot in SLOTS {
        at -= f64::from(slot.odds()) * if slot == Head { bias } else { 1. };
        if at < 0. {
            return slot;
        }
    }
    Legs
}
fn damage(
    hero: &mut HeroSurvivalState,
    gear: &mut Equipment,
    hit: StrikeResult,
    major: bool,
    load: f64,
    slot: Slot,
    finger: usize,
) -> Option<Slot> {
    use crate::simulation::campaign::depths::tactics::{Contact, contact};
    let index = if slot == Ring { finger } else { 0 };
    let piece = gear
        .pieces
        .iter_mut()
        .filter(|p| p.slot == slot && p.equipped)
        .nth(index);
    let plate = piece
        .as_ref()
        .map_or(0, |p| slot.capacity().saturating_sub(p.wear));
    let payload = if major {
        u16::from(hero.wounds.light_wounds_per_major)
    } else {
        1
    };
    match contact(
        hit != StrikeResult::Miss,
        hit == StrikeResult::Crit,
        payload,
        plate,
        if major { slot.units() } else { 1 },
    ) {
        Contact::Miss => None,
        Contact::Plate(spent) => {
            piece
                .expect("available plate belongs to an equipped piece")
                .wear += spent;
            Some(slot)
        }
        Contact::Wound(units) => {
            hero.wounds.add_light_units(units);
            hero.viral_load_ratio = (hero.viral_load_ratio + load).min(1.);
            None
        }
    }
}

fn play(c: &mut Campaign, b: &mut Bout, chord: bool) {
    let e = c.scars.effects();
    let power = rating(c, &e, b.reply) + if chord { 4. } else { 0. };
    b.reply = false;
    let crit = crit(c, &e);
    let cd = recharge(c, &e);
    if chord {
        b.charges -= 1
    }
    b.attack = cd * if chord { 1.25 } else { 1. };
    b.notes = b.notes.saturating_add(1);
    for i in 0..b.left.len() {
        if b.left[i] == 0 {
            continue;
        }
        let result = b.strike(power, b.foe.rating(), crit);
        b.mine = Some(result);
        if result != StrikeResult::Miss {
            let bonus = if chord { 0.5 } else { 0. };
            let wounds = ((1. + bonus * (1. + 0.015 * f64::from(c.horizon.theory))) * e.wounds)
                .round()
                .clamp(1., 255.) as u8;
            b.left[i] = b.left[i]
                .saturating_sub(wounds.saturating_add(u8::from(result == StrikeResult::Crit)));
        }
        if !chord {
            break;
        }
    }
}
fn swing(hero: &mut HeroSurvivalState, c: &mut Campaign, b: &mut Bout) {
    let e = c.scars.effects();
    let result = b.strike(
        b.foe.rating(),
        rating(c, &e, false),
        if b.foe == Foe::Warren { 3. } else { 1. },
    );
    let slot = target(b.die(10000), e.head);
    let finger = (b.die(10) - 1) as usize;
    let major = b.foe == Foe::Warren && b.die(10) == 10;
    b.plate = damage(
        hero,
        &mut c.equipment,
        result,
        major,
        if b.foe == Foe::Warren { 0.01 } else { 0.02 },
        slot,
        finger,
    );
    b.theirs = Some(if b.plate.is_some() {
        StrikeResult::Glance
    } else {
        result
    });
    b.reply = true;
    b.bite = b.foe.period();
    if c.equipment.usable(Necklace) == 0 {
        b.charges = 0
    }
}
fn finish(hero: &mut HeroSurvivalState, c: &mut Campaign, b: &Bout, leave: bool) -> bool {
    let before = c.equipment.pieces.len();
    let exhausted = hero.wounds.wound_units_taken >= hero.wounds.total_light_wound_capacity()
        || hero.viral_load_ratio >= 1. - 1e-10;
    if exhausted {
        // The voluntary rescue has a price. It cannot consume the player's
        // one proving grant or cause an unconfirmed fatal crossing.
        hero.viral_load_ratio = hero.viral_load_ratio.min(0.999);
        hero.echo_scars = hero.echo_scars.saturating_add(1);
        c.equipment.defeat = Some(b.at);
        c.horizon.packs = c.horizon.packs.saturating_sub(1);
        c.horizon.diverted = true;
    } else if leave {
        c.equipment.retreat = Some(b.at);
        c.horizon.diverted = true;
    } else if b.left == [0, 0] {
        c.horizon.beaten = c.horizon.beaten.saturating_add(1);
        c.horizon.notes = c.horizon.notes.saturating_add(2);
        c.town.supplies = c.town.supplies.saturating_add(3);
        c.equipment.victories = c.equipment.victories.saturating_add(1);
        c.equipment.won = Some(b.at);
        if let Some(r) = c.horizon.records.iter_mut().find(|r| r.cell == b.at) {
            r.settled = true
        }
        let slot = if b.foe == Foe::Warren { Legs } else { Necklace };
        if !c.equipment.add_from(slot, &c.scars.effects(), Some(b.at)) {
            c.equipment.stash(Supply::Glue, &c.scars.effects());
        }
    } else {
        return false;
    }
    use crate::simulation::campaign::engine::{Entity, Outcome};
    let outcome = if exhausted {
        Outcome::Rescue
    } else if leave {
        Outcome::Retreat
    } else {
        Outcome::Victory
    };
    let colony = Entity::Colony(b.at);
    let cause = b.cause.or_else(|| {
        c.world
            .latest(|e| e.outcome == Outcome::Challenge && e.participants.contains(&colony))
    });
    let mut participants = vec![Entity::Hero, colony];
    if let Some(serial) = c
        .equipment
        .pieces
        .get(before)
        .and_then(|piece| piece.serial)
    {
        c.world.relate(
            Entity::Gear(serial),
            crate::simulation::campaign::engine::Role::Origin,
            Entity::Cell(b.at),
        );
        participants.push(Entity::Gear(serial))
    }
    c.world
        .record(outcome, participants, vec![Entity::Hero], cause);
    c.horizon.encounter = None;
    true
}
pub(super) fn act(hero: &mut HeroSurvivalState, c: &mut Campaign, cmd: Command) -> bool {
    let Some(mut b) = c.equipment.bout.take() else {
        return false;
    };
    let allowed = match cmd {
        Command::Cycle if c.automation => {
            b.auto = !b.auto;
            true
        }
        Command::Attack | Command::Chord
            if b.attack <= 0. && (cmd == Command::Attack || b.charges > 0) =>
        {
            play(c, &mut b, cmd == Command::Chord);
            true
        }
        Command::Leave => true,
        _ => false,
    };
    if !allowed || !finish(hero, c, &b, cmd == Command::Leave) {
        c.equipment.bout = Some(b)
    }
    allowed
}
pub(super) fn tick(hero: &mut HeroSurvivalState, c: &mut Campaign, mut dt: f64) {
    let Some(mut b) = c.equipment.bout.take() else {
        return;
    };
    while dt > 1e-8 {
        if b.auto && b.attack <= 1e-8 {
            let chord = b.charges > 0 && b.notes % 2 == 1;
            play(c, &mut b, chord);
            if finish(hero, c, &b, false) {
                return;
            }
        }
        let step = if b.auto {
            dt.min(b.bite).min(b.attack)
        } else {
            dt.min(b.bite)
        };
        let budget = c.field.endurance.max(1.);
        hero.viral_load_ratio =
            (hero.viral_load_ratio + crate::exposure::cost(step, budget)).min(1.);
        if hero.viral_load_ratio >= 1. - 1e-10 && finish(hero, c, &b, false) {
            return;
        }
        b.bite -= step;
        b.attack = (b.attack - step).max(0.);
        b.bind = (b.bind - step).max(0.);
        b.patch = (b.patch - step).max(0.);
        dt -= step;
        if b.bite <= 1e-8 {
            swing(hero, c, &mut b);
            if finish(hero, c, &b, false) {
                return;
            }
        }
    }
    c.equipment.bout = Some(b);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nest_groups_change_with_persistent_site_pressure() {
        let at = 24388;
        let mut c = Campaign::default();
        c.horizon
            .records
            .push(crate::simulation::campaign::horizon::Record {
                cell: at,
                ..Default::default()
            });
        let calm = Bout::new(at, Foe::Nest, 1, &c).left;
        c.horizon.records[0].disturbances = 4;
        let pressured = Bout::new(at, Foe::Nest, 1, &c).left;
        assert!(pressured[0] > calm[0]);
        assert!(pressured[1] > calm[1]);
    }
    #[test]
    fn published_odds_and_critical_exceptions() {
        assert!(!hit(50, 0., 0.));
        assert!(hit(51, 0., 0.));
        assert!(hit(100, 10., 0.));
        assert!(!hit(100, 0., 10.));
        assert!(!hit(50, 5., 5.));
        let c = Campaign::default();
        for slot in SLOTS {
            assert_eq!(
                (1..=10000).filter(|&i| target(i, 1.) == slot).count(),
                10 * usize::from(slot.odds())
            );
        }
        let mut eq = Equipment::default();
        eq.add(Body, &c.scars.effects());
        let mut s = GameState::new();
        let hero = &mut s.hero_survival;
        assert_eq!(
            damage(hero, &mut eq, StrikeResult::Hit, true, 0.01, Body, 0),
            Some(Body)
        );
        assert_eq!(eq.pieces[0].wear, 4);
        assert_eq!(hero.viral_load_ratio, 0.);
        damage(hero, &mut eq, StrikeResult::Crit, true, 0.01, Body, 0);
        assert_eq!(eq.pieces[0].wear, 4);
        assert_eq!(hero.viral_load_ratio, 0.01);
        assert_eq!(hero.wounds.wound_units_taken, 7);
        damage(hero, &mut eq, StrikeResult::Hit, true, 0.01, Body, 0);
        damage(hero, &mut eq, StrikeResult::Hit, true, 0.01, Body, 0);
        damage(hero, &mut eq, StrikeResult::Hit, false, 0.01, Body, 0);
        assert_eq!(eq.pieces[0].wear, 12);
        assert_eq!(hero.wounds.wound_units_taken, 8);
        assert_eq!(hero.viral_load_ratio, 0.02);
        assert!(eq.pieces[0].equipped);
    }
    #[test]
    fn tempo_and_theory_keep_their_legacy_breakpoints() {
        let mut c = Campaign::default();
        let e = c.scars.effects();
        let before = odds(&c, Foe::Warren, &e);
        c.horizon.tempo = 3;
        assert!(odds(&c, Foe::Warren, &e) > before);
        for (t, pct) in [(0, 0.), (1, 0.1), (3, 0.3), (5, 0.6), (10, 1.)] {
            c.horizon.theory = t;
            assert_eq!(crit(&c, &e), pct);
        }
    }
}
