//! The survival counter is authoritative for forced returns, rescue and
//! deep defeats. An unclaimed choice grants no adaptation or new penalty.
use super::{GameState, Simulation};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Copy, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum Kind {
    #[serde(rename = "echo_scar_deeper_voice")]
    DeeperVoice,
    #[serde(rename = "echo_scar_tinnitus_bloom")]
    TinnitusBloom,
    #[serde(rename = "echo_scar_metronome_heart")]
    MetronomeHeart,
    #[serde(rename = "echo_scar_filter_sneeze")]
    FilterSneeze,
    #[serde(rename = "echo_scar_bone_conduction")]
    BoneConduction,
    #[serde(rename = "echo_scar_muffled_world")]
    MuffledWorld,
    #[serde(rename = "echo_scar_hairline_fracture")]
    HairlineFracture,
    #[serde(rename = "echo_scar_echo_laugh")]
    EchoLaugh,
    #[serde(rename = "echo_scar_glass_teeth")]
    GlassTeeth,
    #[serde(rename = "echo_scar_static_fingers")]
    StaticFingers,
    #[serde(rename = "echo_scar_pulse_memory")]
    PulseMemory,
    #[serde(rename = "echo_scar_low_battery_miracle")]
    LowBatteryMiracle,
    #[serde(rename = "echo_scar_rhythm_sickness")]
    RhythmSickness,
    #[serde(rename = "echo_scar_salt_and_snow")]
    SaltAndSnow,
    #[serde(rename = "echo_scar_polite_panic")]
    PolitePanic,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Select { kind: Kind, turn: u32 },
    Brew,
    Treat { kind: Kind, stacks: u16 },
}

#[derive(Debug, Default, PartialEq, Eq, Clone, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Scars {
    stacks: BTreeMap<Kind, u16>,
    offers: Vec<Kind>,
    pending: u16,
    turn: u32,
    doses: u16,
    muffled: bool,
}

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Effects {
    pub hit: i16,
    pub reply: i16,
    pub crit: i16,
    pub head: f64,
    pub advantage: f64,
    pub wounds: f64,
    pub cooldown: f64,
    pub consumable: f64,
    pub repair: f64,
    pub glue: u16,
    pub rings: u8,
    pub fewer: u8,
    pub drops: f64,
    pub extra_glue: u8,
    pub muffled: bool,
}

impl Scars {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub fn count(&self, k: Kind) -> u16 {
        self.stacks.get(&k).copied().unwrap_or_default()
    }
    pub fn effects(&self) -> Effects {
        use Kind::*;
        let n = |k| self.count(k).min(4) as i16;
        Effects {
            hit: 5 * n(GlassTeeth) - 5 * n(TinnitusBloom) - 3 * n(PolitePanic),
            reply: 6 * n(PolitePanic),
            crit: 5 * n(TinnitusBloom) + 3 * n(RhythmSickness),
            head: 1.10f64.powi(i32::from(n(BoneConduction))),
            advantage: 0.01 * f64::from(n(BoneConduction)),
            wounds: 0.95f64.powi(i32::from(n(GlassTeeth))),
            cooldown: 1.05f64.powi(i32::from(n(MetronomeHeart))),
            consumable: 0.9f64.powi(i32::from(n(FilterSneeze))),
            repair: 1.1f64.powi(i32::from(n(HairlineFracture))),
            glue: n(HairlineFracture) as u16,
            rings: n(StaticFingers) as u8,
            fewer: n(LowBatteryMiracle) as u8,
            drops: 1.05f64.powi(i32::from(n(StaticFingers))),
            extra_glue: n(LowBatteryMiracle) as u8,
            muffled: n(MuffledWorld) > 0,
        }
    }
}

impl Scars {
    fn factor(&self, kind: Kind, base: f64) -> f64 {
        base.powi(i32::from(self.count(kind).min(4)))
    }
    pub(in crate::simulation) fn band(&self, role: &str) -> f64 {
        use crate::game_data::{ROLE_CRYSTAL_BASSLINE, ROLE_CRYSTAL_HARMONICS};
        match role {
            ROLE_CRYSTAL_BASSLINE => self.factor(Kind::DeeperVoice, 1.5),
            ROLE_CRYSTAL_HARMONICS => self.factor(Kind::DeeperVoice, 0.8),
            _ => 1.,
        }
    }
    pub(in crate::simulation) fn water(&self) -> f64 {
        self.factor(Kind::SaltAndSnow, 0.95)
    }
    pub(in crate::simulation) fn endurance(&self) -> f64 {
        self.factor(Kind::SaltAndSnow, 1.05)
    }
    pub(in crate::simulation) fn recovery(&self) -> f64 {
        self.factor(Kind::FilterSneeze, 1.05)
    }
    pub(in crate::simulation) fn pulse(&self) -> f64 {
        self.factor(Kind::PulseMemory, 0.95)
    }
    pub(in crate::simulation) fn retreat(&self) -> f64 {
        self.factor(Kind::PulseMemory, 0.98)
    }
    pub(in crate::simulation) fn presence(&self, s: &GameState) -> f64 {
        if !s
            .chapter
            .as_ref()
            .is_some_and(|c| super::career::on_site(s, c))
        {
            return 1.;
        }
        let crowded = s.base.missing_bunks > 0;
        self.factor(Kind::EchoLaugh, if crowded { 0.95 } else { 1.05 })
    }
    pub(in crate::simulation) fn scouting(&self) -> f64 {
        self.factor(Kind::MetronomeHeart, 0.95)
    }
    pub(in crate::simulation) fn encounters(&self) -> f64 {
        self.factor(Kind::RhythmSickness, 1.05)
    }

    /// Offers persist until chosen. Bias toward new conditions, keeping
    /// duplicates both within the pool and across sessions under control.
    fn draw(&self, mut seed: u64, travelled: bool, delved: bool) -> Vec<Kind> {
        use Kind::*;
        const ALL: [Kind; 15] = [
            DeeperVoice,
            TinnitusBloom,
            MetronomeHeart,
            FilterSneeze,
            BoneConduction,
            MuffledWorld,
            HairlineFracture,
            EchoLaugh,
            GlassTeeth,
            StaticFingers,
            PulseMemory,
            LowBatteryMiracle,
            RhythmSickness,
            SaltAndSnow,
            PolitePanic,
        ];
        let mut pool = ALL
            .into_iter()
            .filter(|&k| k != MuffledWorld || self.count(k) == 0)
            .map(|k| {
                let affinity = match k {
                    PulseMemory | MetronomeHeart | SaltAndSnow if travelled => 2,
                    HairlineFracture | BoneConduction | GlassTeeth if delved => 2,
                    _ => 1,
                };
                (k, u64::from(5 - self.count(k).min(4)) * affinity)
            })
            .collect::<Vec<_>>();
        let mut result = Vec::with_capacity(3);
        seed ^= u64::from(self.turn).wrapping_mul(0x9E37_79B9_7F4A_7C15);
        while !pool.is_empty() && result.len() < 3 {
            seed = seed
                .wrapping_mul(6364136223846793005)
                .wrapping_add(1442695040888963407);
            let mut draw = (seed >> 32) % pool.iter().map(|(_, weight)| weight).sum::<u64>();
            let i = pool
                .iter()
                .position(|&(_, weight)| {
                    if draw < weight {
                        return true;
                    }
                    draw -= weight;
                    false
                })
                .expect("positive selection weights");
            result.push(pool.swap_remove(i).0);
        }
        result
    }
}

pub(super) fn sync(s: &mut GameState) {
    let Some(c) = &mut s.chapter else { return };
    let total = s.hero_survival.echo_scars;
    let book = &mut c.scars;
    if total == 0
        && book.stacks.is_empty()
        && book.offers.is_empty()
        && book.pending == 0
        && !book.muffled
    {
        return;
    }
    book.stacks.retain(|_, n| *n > 0);
    let known = book
        .stacks
        .values()
        .copied()
        .try_fold(0u16, u16::checked_add);
    if let Some(known) = known.filter(|&n| n <= total) {
        book.pending = total - known;
    } else {
        // An impossible import cannot grant extra adaptations.
        book.stacks.clear();
        book.pending = total;
    }
    book.muffled = book.count(Kind::MuffledWorld) > 0;
    if book.pending == 0 {
        book.offers.clear();
    } else if book.offers.len() != 3
        || book.offers.iter().enumerate().any(|(i, k)| {
            book.offers[..i].contains(k) || (*k == Kind::MuffledWorld && book.muffled)
        })
    {
        book.offers = book.draw(s.rng_seed, c.horizon.legs > 0, c.depths.clears > 0);
    }
}

impl Simulation {
    pub(super) fn scar_action(&mut self, cmd: Command) -> bool {
        // A forced return clears the Hero’s work assignment. The bench
        // belongs to the Studio, so being home is enough to use it.
        if self.state.hero_map != crate::state::HexCoordState::base()
            || self.state.roster.total_crew == 0
            || !self.horizon_offer().is_some_and(|o| !o.outside)
        {
            return false;
        }
        let s = &mut self.state;
        let Some(c) = &mut s.chapter else {
            return false;
        };
        let book = &mut c.scars;
        if c.horizon.busy() || c.equipment.active() || s.active_combat.is_some() {
            return false;
        }
        match cmd {
            Command::Select { kind, turn } => {
                if turn != book.turn || book.pending == 0 || !book.offers.contains(&kind) {
                    return false;
                }
                *book.stacks.entry(kind).or_default() += 1;
                book.turn = book.turn.wrapping_add(1);
                book.offers.clear();
            }
            Command::Brew => {
                if book.stacks.is_empty()
                    || book.doses != 0
                    || c.town.supplies < 2
                    || c.horizon.notes == 0
                {
                    return false;
                }
                c.town.supplies -= 2;
                c.horizon.notes -= 1;
                book.doses = 1;
            }
            Command::Treat { kind, stacks } => {
                if stacks == 0
                    || book.count(kind) != stacks
                    || book.doses == 0
                    || s.hero_survival.echo_scars == 0
                {
                    return false;
                }
                book.doses -= 1;
                book.stacks.insert(kind, stacks - 1);
                s.hero_survival.echo_scars -= 1;
            }
        }
        sync(s);
        self.refresh_hero_survival_state();
        true
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Action, crossing, equipment, horizon, roam};
    use super::*;
    use crate::game_data::{
        ROLE_CRYSTAL_BASSLINE, ROLE_CRYSTAL_CHORUS, ROLE_CRYSTAL_HARMONICS, ROLE_WATER,
    };
    use crate::{GameCommand, state::HeroLocationState};
    use Kind::*;

    fn play(s: &mut Simulation, action: Action) -> bool {
        s.apply(GameCommand::Chapter { action }).accepted
    }
    fn awake() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(play(&mut s, Action::Play));
        assert!(play(&mut s, Action::Restore));
        s.apply(GameCommand::Tick { seconds: 500. });
        assert!(play(&mut s, Action::Recruit));
        s.apply(GameCommand::Tick { seconds: 300. });
        assert!(s.career_offer().is_some_and(|o| o.stationed));
        s
    }
    fn mark(s: &mut Simulation, kind: Kind, count: u16) {
        s.state.hero_survival.echo_scars += count;
        s.state
            .chapter
            .as_mut()
            .unwrap()
            .scars
            .stacks
            .insert(kind, count);
        s.chapter_sync();
    }
    fn book(s: &Simulation) -> &Scars {
        &s.state.chapter.as_ref().unwrap().scars
    }
    fn reload(s: &Simulation) -> Simulation {
        Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
    }
    fn close(a: f64, b: f64) {
        assert!((a - b).abs() < 1e-8, "actual {a}, expected {b}")
    }

    #[test]
    fn fifteen_original_ids_only_weighted_deterministic_three_at_a_time() {
        let mut b = Scars::default();
        let data: serde_json::Value = serde_json::from_str(include_str!(
            "../../../../../legacy/add/documentation/object-templates.json"
        ))
        .unwrap();
        let catalog = data["templates"]["EchoScarSystemConfig"]["catalog_tbd"]
            .as_array()
            .unwrap();
        assert_eq!(catalog.len(), 15);
        let mut draws = std::collections::BTreeSet::new();
        for seed in 0..1024 {
            let cards = b.draw(seed, seed % 2 == 0, seed % 3 == 0);
            assert_eq!(cards, b.draw(seed, seed % 2 == 0, seed % 3 == 0));
            for (index, k) in cards.iter().enumerate() {
                assert!(!cards[..index].contains(k));
                draws.insert(*k);
            }
            assert_eq!(cards.len(), 3);
        }
        assert_eq!(draws.len(), 15);
        for id in catalog {
            assert!(draws.contains(&serde_json::from_value(id["scar_id"].clone()).unwrap()));
        }
        b.stacks.insert(MuffledWorld, 1);
        for seed in 0..512 {
            assert!(!b.draw(seed, true, true).contains(&MuffledWorld));
        }
    }

    #[test]
    fn forced_return_earns_one_stable_choice_without_a_hidden_adaptation() {
        let mut s = awake();
        assert!(book(&s).hidden());
        assert!(!play(&mut s, Action::Scar(Command::Brew)));
        let v = &mut s.state.hero_survival;
        v.location = HeroLocationState::OutsideBubble;
        v.required_time_to_reenter_bubble_seconds = 2.;
        v.return_to_studio_seconds = 3.;
        v.viral_load_ratio = 0.5;
        s.trigger_forced_return();
        s.trigger_forced_return();
        s.chapter_sync();
        let pending = book(&s).clone();
        assert_eq!(pending.pending, 1);
        assert_eq!(pending.offers.len(), 3);
        assert_eq!(pending.effects(), Scars::default().effects());
        let kind = pending.offers[0];
        let select = Action::Scar(Command::Select { kind, turn: 0 });
        assert!(!play(&mut s, select));
        s.apply(GameCommand::Tick { seconds: 600. });
        let mut s = reload(&s);
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        assert_eq!(book(&s), &pending);
        let wrong = [EchoLaugh, StaticFingers, GlassTeeth, DeeperVoice]
            .into_iter()
            .find(|k| !pending.offers.contains(k))
            .unwrap();
        assert!(!play(
            &mut s,
            Action::Scar(Command::Select {
                kind: wrong,
                turn: 0
            })
        ));
        assert!(play(&mut s, select));
        assert!(!play(&mut s, select));
        assert_eq!(book(&s).count(kind), 1);
        assert_eq!(book(&s).pending, 0);
        assert!(book(&s).offers.is_empty());
    }

    #[test]
    fn two_roads_two_distinct_emergency_choices_but_no_automatic_acceptance() {
        let mut s = crossing::arrive(crossing::Command::Start);
        for r in [2, 3] {
            if r == 3 {
                s.state.hero_survival.exposure.proving_restore_available = false;
                s.state.hero_survival.viral_load_ratio = 0.999;
            }
            let cell = s
                .state
                .hexes
                .iter()
                .position(|h| (h.q, h.r) == (0, r))
                .unwrap();
            let map = s.foot_routes().unwrap();
            let route = map.routes[cell].as_ref().unwrap();
            assert_eq!(route.rescue, r == 3);
            assert!(play(
                &mut s,
                Action::Foot(roam::Command::Move {
                    cell,
                    from: map.from,
                    limit: route.limit,
                    exposed: route.exposed,
                    rescue: route.rescue,
                })
            ));
            assert_eq!(book(&s).pending, u16::from(r == 3));
        }
        let draw = book(&s).offers.clone();
        let at = 24388;
        let edge = s
            .state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (2, 4))
            .unwrap();
        let c = s.state.chapter.as_mut().unwrap();
        c.field.position = Some(edge);
        c.horizon.trail.push(at);
        s.state.hero_map = horizon::grid::xy(at);
        s.state.roster.hero_assigned = false;
        s.chapter_sync();
        let rescue = Action::Horizon(horizon::Command::Rescue { at });
        assert!(s.horizon_offer().unwrap().rescue.is_some());
        assert!(play(&mut s, rescue));
        assert!(!play(&mut s, rescue));
        assert_eq!(book(&s).pending, 2);
        assert_eq!(book(&s).offers, draw);
        assert!(book(&s).stacks.is_empty());
    }

    #[test]
    fn a_field_battle_holds_the_current_draw_and_only_charges_on_collapse() {
        use equipment::Command::*;
        let mut s = awake();
        s.state.hero_survival.echo_scars = 1;
        s.state.hero_survival.wounds.wound_units_taken = 17;
        let at = 24388;
        let edge = s
            .state
            .hexes
            .iter()
            .position(|h| (h.q, h.r) == (2, 4))
            .unwrap();
        let c = s.state.chapter.as_mut().unwrap();
        c.field.position = Some(edge);
        c.horizon.trail.push(at);
        c.horizon.records.push(horizon::Record {
            cell: at,
            visits: 1,
            searched: true,
            surveyed: true,
            ..Default::default()
        });
        s.state.hero_map = horizon::grid::xy(at);
        s.state.roster.hero_assigned = false;
        s.chapter_sync();
        let first = book(&s).clone();
        assert!(play(&mut s, Action::Kit(Challenge { at })));
        let accept = Action::Scar(Command::Select {
            kind: first.offers[0],
            turn: first.turn,
        });
        assert!(!play(&mut s, accept));
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        assert_eq!(book(&s), &first);
        let mut retreat = s.clone();
        assert!(play(&mut retreat, Action::Kit(Leave)));
        assert_eq!(book(&retreat), &first);
        s.apply(GameCommand::Tick { seconds: 240. });
        assert_eq!(book(&s).pending, 2);
        assert_eq!(book(&s).offers, first.offers);
        assert!(!play(&mut s, accept));
    }

    #[test]
    fn one_bottle_removes_one_chosen_stack_and_preserves_a_waiting_offer() {
        let mut s = awake();
        mark(&mut s, DeeperVoice, 2);
        mark(&mut s, MuffledWorld, 1);
        s.state.hero_survival.echo_scars += 2;
        s.chapter_sync();
        let old = book(&s).offers.clone();
        let brew = Action::Scar(Command::Brew);
        let treat = Action::Scar(Command::Treat {
            kind: DeeperVoice,
            stacks: 2,
        });
        assert!(!play(&mut s, treat));
        let c = s.state.chapter.as_mut().unwrap();
        c.town.supplies = 2;
        c.horizon.notes = 0;
        assert!(!play(&mut s, brew));
        let c = s.state.chapter.as_mut().unwrap();
        assert_eq!(c.town.supplies, 2);
        c.horizon.notes = 1;
        assert!(play(&mut s, brew));
        assert!(!play(&mut s, brew));
        let mut s = reload(&s);
        let c = s.state.chapter.as_ref().unwrap();
        assert_eq!((c.town.supplies, c.horizon.notes), (0, 0));
        assert!(!play(
            &mut s,
            Action::Scar(Command::Treat {
                kind: DeeperVoice,
                stacks: 1
            })
        ));
        assert!(play(&mut s, treat));
        assert!(!play(&mut s, treat));
        assert!(book(&s).muffled);
        assert_eq!(book(&s).count(DeeperVoice), 1);
        assert_eq!(book(&s).offers, old);
        assert_eq!(book(&s).pending, 2);
        assert_eq!(s.state.hero_survival.echo_scars, 4);
        let c = s.state.chapter.as_mut().unwrap();
        c.town.supplies = 2;
        c.horizon.notes = 1;
        assert!(play(&mut s, brew));
        assert!(play(
            &mut s,
            Action::Scar(Command::Treat {
                kind: MuffledWorld,
                stacks: 1
            })
        ));
        assert!(!book(&s).muffled);
        let keep = book(&s).clone();
        let previous = s.state.chapter.take();
        s.chapter_start(previous, None, None);
        assert_eq!(book(&s), &keep);
        assert_eq!(s.state.hero_survival.echo_scars, 3);
    }

    #[test]
    fn hero_only_production_and_field_effects_match_their_costs() {
        let mut s = awake();
        let ordinary = s.hero_band_multiplier();
        let exposure = s.hero_outside_time_seconds_0_to_1();
        let rest = s.hero_recovery_time_seconds_1_to_0();
        let mut control = s.clone();
        mark(&mut s, DeeperVoice, 1);
        mark(&mut s, SaltAndSnow, 1);
        mark(&mut s, FilterSneeze, 1);
        mark(&mut s, EchoLaugh, 1);
        mark(&mut s, MetronomeHeart, 1);
        mark(&mut s, PulseMemory, 1);
        mark(&mut s, RhythmSickness, 1);
        s.state.roster.hero_role_id = ROLE_CRYSTAL_BASSLINE.into();
        close(s.hero_band_multiplier(), ordinary * 1.5);
        s.state.roster.hero_role_id = ROLE_CRYSTAL_HARMONICS.into();
        close(s.hero_band_multiplier(), ordinary * 0.8);
        s.state.roster.hero_role_id = ROLE_CRYSTAL_CHORUS.into();
        close(s.hero_band_multiplier(), ordinary);
        close(s.hero_outside_time_seconds_0_to_1(), exposure * 1.05);
        close(s.hero_recovery_time_seconds_1_to_0(), rest * 1.05);
        for sim in [&mut control, &mut s] {
            sim.state.roster.hero_role_id = ROLE_WATER.into();
            sim.state.roster.crew_by_role.remove(ROLE_WATER);
            sim.state.base.water_collection_unlocked = true;
            sim.state.resources.water = 0.;
            sim.state.resources.base_water_stock = 20.;
            sim.state.base.fire_pit_built = true;
            sim.state.base.missing_bunks = 0;
            sim.state.resources.vibes = 0.;
            sim.progress_vibes(1., 1.);
        }
        let gathered = control.progress_water_collection(1., 1.);
        assert!(gathered > 0.);
        close(s.progress_water_collection(1., 1.), gathered * 0.95);
        assert!(control.state.resources.vibes > 0.);
        close(
            s.state.resources.vibes,
            control.state.resources.vibes * 1.05,
        );
        s.state.base.missing_bunks = 1;
        close(book(&s).presence(&s.state), 0.95);
        s.state.hero_survival.location = HeroLocationState::OutsideBubble;
        s.state
            .hero_survival
            .required_time_to_reenter_bubble_seconds = 5.;
        s.refresh_hero_survival_state();
        close(s.state.hero_survival.encounter_rate_multiplier, 1.05);
        close(s.state.hero_survival.movement_speed_multiplier, 1. / 0.95);
        close(
            s.state.hero_survival.point_of_no_return_ratio,
            (1. - 5. / (exposure * 1.05)) * 0.95,
        );
        s.trigger_forced_return();
        close(
            s.state.hero_survival.forced_return.unwrap().total_seconds,
            5. * 0.98,
        );
    }

    #[test]
    fn bounded_effects_keep_untuned_counts_and_neutral_values() {
        let mut b = Scars::default();
        let e = b.effects();
        assert_eq!(
            (
                e.hit,
                e.reply,
                e.crit,
                e.advantage,
                e.glue,
                e.rings,
                e.fewer,
                e.extra_glue
            ),
            (0, 0, 0, 0., 0, 0, 0, 0)
        );
        assert_eq!(
            (
                e.cooldown,
                e.consumable,
                e.repair,
                e.drops,
                e.head,
                e.wounds
            ),
            (1., 1., 1., 1., 1., 1.)
        );
        assert!(!e.muffled);
        for k in [
            TinnitusBloom,
            HairlineFracture,
            GlassTeeth,
            StaticFingers,
            LowBatteryMiracle,
            PolitePanic,
            BoneConduction,
            RhythmSickness,
        ] {
            b.stacks.insert(k, 1);
        }
        let e = b.effects();
        assert_eq!(
            (
                e.hit,
                e.reply,
                e.crit,
                e.advantage,
                e.glue,
                e.rings,
                e.fewer,
                e.extra_glue
            ),
            (-3, 6, 8, 0.01, 1, 1, 1, 1)
        );
        assert_eq!(
            (e.repair, e.drops, e.head, e.wounds),
            (1.1, 1.05, 1.1, 0.95)
        );
        b.stacks.insert(DeeperVoice, 500);
        assert_eq!(b.count(DeeperVoice), 500);
        assert!(b.band(ROLE_CRYSTAL_HARMONICS) > 0.4);
        b.stacks.insert(StaticFingers, 500);
        assert_eq!(b.effects().rings, 4);
    }
}
