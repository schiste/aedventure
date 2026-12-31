//! Studio Echo, Storage Room B. Dweller Bane's profile explicitly keeps
//! him alive and off the critical path. This optional duel teaches measured
//! commands, passive rounds, a telegraphed bite and a no-cost withdrawal.
use super::{Campaign, GameState, Simulation, opening, road};
use crate::state::HexCoordState;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Observe,
    Offer,
    Challenge,
    Parry,
    Yield,
    Dress,
    Attack,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Fate {
    Neighbours,
    Kitchen,
    Peace,
}
#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Tenant {
    pub fate: Option<Fate>,
    pub watched: bool,
    pub rounds: u8,
    pub countdown: f64,
    pub defended: bool,
    pub strikes: u8,
    pub taps: u8,
    pub attack: f64,
    pub bites: u8,
    pub cycles: u8,
    pub landed: Option<bool>,
    pub bite: bool,
    pub tolerated: bool,
    pub tradition: bool,
}
impl Tenant {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub fn busy(&self) -> bool {
        self.rounds > 0
    }
}

const PERIOD: f64 = 5.;
const ROUND: f64 = PERIOD / 3.;

fn conclude(c: &mut Campaign, fate: Fate) {
    c.tenant.rounds = 0;
    c.tenant.countdown = 0.;
    c.tenant.fate = Some(fate);
    observe(c)
}

fn d100(seed: &mut u64) -> u8 {
    // Separate the tutorial's contest of vibrations from ongoing quests.
    *seed = seed
        .wrapping_mul(6364136223846793005)
        .wrapping_add(1442695040888963407);
    ((*seed >> 32) % 100) as u8 + 1
}
fn observe(c: &mut Campaign) {
    if !c.tenant.watched {
        c.tenant.watched = true;
        c.horizon.notes = c.horizon.notes.saturating_add(1);
    }
}
impl Simulation {
    pub(super) fn meet_tenant(&mut self, command: Command) -> bool {
        let s = &mut self.state;
        let idle = opening::idle(s);
        let Some(c) = s.campaign.as_mut() else {
            return false;
        };
        if !idle
            || c.crossing.as_ref().is_some_and(|x| x.active)
            || (!s.base.tutorial_explored && !s.base.studio_restored)
            || s.hero_map != HexCoordState::base()
            || c.horizon.outside()
            || c.horizon.busy()
            || c.field.position.is_some()
            || c.field.walk.is_some()
            || road::at_caves(c)
            || c.discovery.run.is_some()
            || s.hero_survival.exposure.fatal
            || s.hero_survival.forced_return.is_some()
        {
            return false;
        }
        let t = &mut c.tenant;
        use Command::*;
        match command {
            Observe if !t.busy() && t.fate.is_none() => {
                t.fate = Some(Fate::Neighbours);
                observe(c)
            }
            Challenge if t.fate.is_none() && !t.busy() => {
                t.rounds = 3;
                t.countdown = ROUND;
            }
            Attack if t.busy() && t.attack <= 0. && !t.defended => {
                t.attack = 3.;
                t.taps = t.taps.saturating_add(1);
                // The boot hits the floor, never the animal. Three
                // successful beats turn the old tenant back to his nest.
                let hit = d100(&mut s.rng_seed) > 40;
                t.landed = Some(hit);
                if hit {
                    t.strikes += 1;
                }
                if t.strikes == 3 {
                    conclude(c, Fate::Peace)
                }
            }
            Yield if t.busy() => {
                t.rounds = 0;
                t.countdown = 0.;
                t.fate = Some(Fate::Peace);
                observe(c)
            }
            Parry if t.rounds <= 2 && t.busy() && !t.defended => {
                t.defended = true;
            }
            Dress if t.bite && c.town.supplies > 0 => {
                c.town.supplies -= 1;
                t.bites = t.bites.saturating_sub(1);
                t.bite = t.bites > 0;
                let wounds = &mut s.hero_survival.wounds.wound_units_taken;
                *wounds = wounds.saturating_sub(1);
            }
            Offer if !t.busy() && !t.tolerated && c.town.supplies > 0 => {
                c.town.supplies -= 1;
                t.tolerated = true;
                t.fate = Some(Fate::Neighbours);
                c.inventory.insert("item.bane_plate".into());
                c.horizon.notes = c.horizon.notes.saturating_add(1);
                observe(c);
            }
            _ => return false,
        }
        true
    }
}
pub(super) fn tick(s: &mut GameState, c: &mut Campaign, dt: f64, offline: bool) {
    let t = &mut c.tenant;
    if t.busy() && !offline {
        t.attack = (t.attack - dt).max(0.);
        t.countdown -= dt;
        while t.countdown <= 1e-8 {
            t.rounds -= 1;
            if t.busy() {
                t.countdown += ROUND;
                continue;
            }
            t.cycles = t.cycles.saturating_add(1);
            if t.defended {
                conclude(c, Fate::Peace);
                break;
            }
            if t.taps == 0 || d100(&mut s.rng_seed) > 60 {
                t.bites = t.bites.saturating_add(1);
                t.bite = true;
                let hero = &mut s.hero_survival;
                // This introductory dispute ends before a lasting injury.
                hero.wounds.wound_units_taken = hero
                    .wounds
                    .wound_units_taken
                    .saturating_add(1)
                    .min(hero.wounds.total_light_wound_capacity().saturating_sub(1));
                hero.viral_load_ratio = (hero.viral_load_ratio + 0.01).min(0.99);
            }
            if t.taps == 0 || t.cycles >= 6 || t.bites >= 3 {
                conclude(c, Fate::Kitchen);
                break;
            }
            t.rounds = 3;
            t.countdown += ROUND;
        }
    }
    let t = &mut c.tenant;
    if !t.tradition && t.fate == Some(Fate::Neighbours) && c.town.population() >= 2 {
        // The apprentice shows each newcomer how to walk past his nest.
        c.town.trust = c.town.trust.saturating_add(3).min(100);
        t.tradition = true;
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Action, crossing};
    use super::*;
    use crate::GameCommand;
    use Command::*;
    fn act(s: &mut Simulation, command: Command) -> bool {
        s.apply(GameCommand::Campaign {
            action: Action::Tenant(command),
        })
        .accepted
    }
    fn ready() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Prologue);
        assert!(!act(&mut s, Challenge));
        for cmd in [opening::Command::Investigate, opening::Command::Explore] {
            assert!(
                s.apply(GameCommand::Campaign {
                    action: Action::Opening(cmd)
                })
                .accepted
            );
            for _ in 0..24 {
                s.apply(GameCommand::Tick { seconds: 1. });
            }
        }
        assert_eq!(s.state.base.skins, 1);
        assert!(s.state.base.water_collection_unlocked);
        s
    }
    #[test]
    fn the_tenant_outlasts_a_reload_and_wins_no_more_than_one_bite() {
        let mut s = ready();
        assert!(act(&mut s, Challenge));
        assert!(!act(&mut s, Parry));
        assert!(s.foot_routes().is_none());
        s.apply(GameCommand::Tick { seconds: 2. });
        let mut s = Simulation::from_state(
            crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap(),
        );
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        assert_eq!(s.state.campaign.as_ref().unwrap().tenant.rounds, 2);
        let mut counter = Simulation::from_state(s.state.clone());
        assert!(act(&mut counter, Parry));
        counter.apply(GameCommand::Tick { seconds: 3. });
        assert_eq!(counter.state.hero_survival.wounds.wound_units_taken, 0);
        assert!(counter.foot_routes().is_some());
        s.apply(GameCommand::Tick { seconds: 4. });
        assert_eq!(s.state.hero_survival.wounds.wound_units_taken, 1);
        assert!(!act(&mut s, Challenge));
        s.state.campaign.as_mut().unwrap().town.supplies = 2;
        assert!(act(&mut s, Dress));
        assert!(!act(&mut s, Dress));
        assert!(act(&mut s, Offer));
        assert!(!act(&mut s, Offer));
        assert_eq!(s.state.hero_survival.wounds.wound_units_taken, 0);
        let c = s.state.campaign.unwrap();
        assert_eq!(c.town.supplies, 0);
        assert_eq!(c.horizon.notes, 2);
        assert!(c.inventory.contains("item.bane_plate"));
    }
    #[test]
    fn the_three_beats_are_manual_and_never_lethal() {
        let mut s = ready();
        assert!(act(&mut s, Challenge));
        for _ in 0..10 {
            if !s.state.campaign.as_ref().unwrap().tenant.busy() {
                break;
            }
            assert!(act(&mut s, Attack));
            assert!(!act(&mut s, Attack));
            s.apply(GameCommand::Tick { seconds: 3. });
        }
        let c = s.state.campaign.as_ref().unwrap();
        assert!(c.tenant.fate.is_some());
        assert!(c.tenant.bites <= 3);
        assert!(c.tenant.taps >= 3);
        assert_eq!(c.horizon.notes, 1);
        assert_eq!(s.state.base.skins, 1);
        assert!(
            s.apply(GameCommand::Campaign {
                action: Action::Opening(opening::Command::Clean)
            })
            .accepted
        );
    }
    #[test]
    fn peaceful_watch_is_optional_and_not_repeatable() {
        let mut s = ready();
        assert!(act(&mut s, Observe));
        assert!(!act(&mut s, Observe));
        assert!(!act(&mut s, Challenge));
        assert_eq!(s.state.campaign.as_ref().unwrap().horizon.notes, 1);
        assert!(
            s.apply(GameCommand::Campaign {
                action: Action::Opening(opening::Command::Clean)
            })
            .accepted
        );
    }
}
