//! Reserve places before withdrawing the field. The plan is frozen on consent,
//! and only its current boundary is advanced, including in the offline worker.
use super::super::field::Field;
use super::*;
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Phase {
    Evacuating,
    Silence,
    Restart,
    Returning,
}
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Recovery {
    pub(super) phase: Phase,
    left: f64,
    travel: f64,
    shutdown: f64,
    target: f64,
    rate: f64,
    away: u8,
    sheltered: u8,
    earned: u64,
    #[serde(default)]
    strain: u8,
    #[serde(default)]
    exchanged: bool,
}
#[derive(Debug, Clone, Copy, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Block {
    Work,
    Party,
    Places,
    Traveller,
    Exchange,
    Road,
    Reserve,
    Wait,
    Empty,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub block: Option<Block>,
    pub people: u8,
    pub manifest: Vec<(Key, bool, Option<bool>)>,
    pub vulnerable: Option<Key>,
    pub teachers: Vec<Key>,
    pub exchange: Option<Exchange>,
    pub lesson: Option<exchange::Lesson>,
    pub extra_strain: u8,
    pub recovery_seconds: u16,
    pub strain: u8,
    pub away: u8,
    pub sheltered: u8,
    pub missing: u8,
    pub places: u8,
    pub beds: u8,
    pub bed_gain: u8,
    pub shelter_cost: u32,
    pub can_build: bool,
    pub provisions_cost: u32,
    pub can_provision: bool,
    pub send_first: bool,
    pub standing: i8,
    pub last_exchange: i8,
    pub food: u32,
    pub returns: u32,
    pub mode: Mode,
    pub selected: Mode,
    pub reach: bool,
    pub reach_bonus: f64,
    pub reprise: bool,
    pub affinity: Option<(&'static str, u8)>,
    pub road: f64,
    pub target: f64,
    pub costs: [f64; 6],
    pub next_costs: [f64; 6],
    pub phase: Option<Phase>,
    pub left: f64,
    pub duration: f64,
    pub(super) travel: f64,
    pub(super) shutdown: f64,
    pub(super) rate: f64,
}
impl Tuning {
    pub(in crate::simulation) fn busy(&self) -> bool {
        self.recovery.is_some()
    }
    pub(in crate::simulation) fn evacuating(&self) -> bool {
        self.recovery.is_some_and(|p| p.phase == Phase::Evacuating)
    }
    pub(in crate::simulation) fn silent(&self) -> bool {
        self.recovery
            .is_some_and(|p| matches!(p.phase, Phase::Silence))
    }
    pub(in crate::simulation) fn reserve_rate(&self) -> f64 {
        self.recovery
            .filter(|p| p.phase == Phase::Restart)
            .map_or(0., |p| p.rate)
    }
}
impl Simulation {
    pub(super) fn tuning_plan(
        &self,
        c: &Campaign,
        earned: u64,
        open: bool,
        teams: usize,
    ) -> Option<Plan> {
        let s = &self.state;
        let t = &c.tuning;
        let r = rules();
        let road = self.bresme_access()?;
        let people = s
            .roster
            .total_crew
            .saturating_add(c.town.population() as u8);
        let standing = t.standing;
        let places = (i16::from(r.bresme_beds) + i16::from(standing) + i16::from(t.places))
            .clamp(0, 12) as u8;
        let beds = t.rooms.saturating_mul(r.shelter_beds);
        let keys = c.town.register(s.roster.total_crew);
        let mut manifest = Vec::with_capacity(keys.len());
        let mut away = 0u8;
        let mut local = 0u8;
        let mut seen = 0u64;
        for key in keys {
            if key.0 >= 38 || key.1 == 0 || seen & (1u64 << key.0) != 0 {
                return None;
            }
            seen |= 1u64 << key.0;
            let pin = t.placements.iter().find(|p| p.0 == key).map(|p| p.1);
            away += u8::from(pin == Some(true));
            local += u8::from(pin == Some(false));
            manifest.push((key, pin == Some(true), pin));
        }
        if manifest.len() != usize::from(people) {
            return None;
        }
        let target_away = if t.send_first {
            people - local
        } else {
            people.saturating_sub(beds)
        }
        .min(places);
        for (_, go, pin) in &mut manifest {
            if pin.is_none() && away < target_away {
                *go = true;
                away += 1;
            }
        }
        let sheltered = people - away;
        let missing = away.saturating_sub(places) + sheltered.saturating_sub(beds);
        let vulnerable = manifest
            .iter()
            .find(|(key, go, _)| {
                *go && c
                    .town
                    .passage_risk(*key, road.exposed_steps, road.safe_limit)
            })
            .map(|row| row.0);
        let strain = if away == 0 {
            0
        } else {
            let rules = engine::rules();
            (i16::from(road.safe_limit) * rules.per_step).clamp(0, i16::from(rules.strain_cap))
                as u8
        };
        let reach = t.spent > 0 || t.refinement > 0 || t.mode == Mode::Reach;
        let reprise =
            c.town.method_strength() > 0 || c.chronicle.total > 0 || t.mode == Mode::Reprise;
        let selected = match t.selected {
            Mode::Reach if !reach => Mode::Natural,
            Mode::Reprise if !reprise => Mode::Natural,
            m => m,
        };
        // Forecast the known terrain with no powered relays and no transient
        // power bonus. At restart the Hero alone must be able to fund this.
        let unassisted = if c.field.powered.is_empty() {
            c.field.costs
        } else {
            let mut field = Field::default();
            field.cast(&s.hexes, 0, 0., 0.);
            field.costs
        };
        let k = self.balance().bubble.field_k_base
            * (1.
                + f64::from(s.crystal_circle.field_polish_level)
                    * self.balance().crystal.field_k_bonus_per_polish_level);
        let price = |gain: f64| {
            std::array::from_fn(|i| unassisted[1..=i + 1].iter().sum::<f64>() / (gain * k))
        };
        let costs: [f64; 6] = price(t.field());
        let next_costs: [f64; 6] = price(t.after(earned) * focus(selected));
        let i = usize::from(road.required_ring).checked_sub(1)?.min(5);
        let target = if away > 0 {
            next_costs[i]
        } else {
            next_costs[0]
        };
        let extra_strain = if t.exchange.is_some_and(|(_, piece)| piece.is_none()) {
            engine::rules().strain
        } else {
            0
        };
        let burden = strain.saturating_add(extra_strain);
        let teachers = manifest
            .iter()
            .filter_map(|&(key, away, pin)| {
                (away && pin == Some(true) && c.town.can_exchange(key)).then_some(key)
            })
            .collect::<Vec<_>>();
        let block = if !open || c.scene != Scene::Home || c.horizon.busy() {
            Some(Block::Work)
        } else if teams > 0
            || c.town.escort_away()
            || !s.processing.active_jobs.is_empty()
            || !s.resonance.active_jobs.is_empty()
            || !s.recruitment.pending_recruits.is_empty()
        {
            Some(Block::Party)
        } else if t.cooldown(c.cycle) > 0. {
            Some(Block::Wait)
        } else if earned == 0 {
            Some(Block::Empty)
        } else if missing > 0 {
            Some(Block::Places)
        } else if away > 0
            && (!road.recruit_ready || s.resources.bassline + 1e-8 < road.recruitment_bass)
        {
            Some(Block::Road)
        } else if t.exchange.is_some_and(|order| {
            !teachers.contains(&order.0)
                || !c.valid_exchange(order)
                || !c.town.strain_fits(order.0, burden)
        }) {
            Some(Block::Exchange)
        } else if vulnerable.is_some() {
            Some(Block::Traveller)
        } else if target > s.resources.bassline_cap + 1e-8 {
            Some(Block::Reserve)
        } else {
            None
        };
        // A physical calibration aid speeds only this restart. It cannot
        // inflate permanent mastery, award an item twice or stack by copying.
        let affinity = r
            .affinities
            .iter()
            .filter(|(id, mode, _)| *mode == selected && c.inventory.contains(id))
            .max_by_key(|(_, _, bonus)| *bonus)
            .map(|(id, _, bonus)| (id.as_str(), *bonus));
        let rate = r.restart
            * (1. + f64::from(affinity.map_or(0, |a| a.1)) / 100.)
            * (1. + f64::from(sheltered) * 0.15 + f64::from(t.returns.min(8)) * 0.05)
            * if selected == Mode::Reprise { 2. } else { 1. };
        let travel = if away == 0 { 0. } else { road.crew_seconds };
        let shutdown = f64::from(r.shutdown);
        let active = t.recovery;
        Some(Plan {
            block,
            people,
            manifest,
            teachers,
            exchange: t.exchange,
            lesson: t.lesson,
            extra_strain,
            recovery_seconds: engine::rules().recovery(burden, false),
            vulnerable,
            strain: active.map_or(strain, |p| p.strain),
            away: active.map_or(away, |p| p.away),
            sheltered: active.map_or(sheltered, |p| p.sheltered),
            missing,
            places,
            beds,
            bed_gain: r.shelter_beds,
            shelter_cost: r.shelter_stone,
            can_build: t.rooms < r.rooms,
            provisions_cost: r.provisions_chorus,
            can_provision: places < 12,
            send_first: t.send_first,
            standing,
            last_exchange: t.last_exchange,
            food: t.invitation_food(),
            returns: t.returns,
            mode: t.mode,
            selected,
            reach,
            reach_bonus: r.focus,
            affinity,
            reprise,
            road: costs[i],
            target: active.map_or(target, |p| p.target),
            costs,
            next_costs,
            phase: active.map(|p| p.phase),
            left: active.map_or(0., |p| p.left),
            duration: travel * 2. + shutdown + target / rate,
            travel,
            shutdown,
            rate,
        })
    }
    pub(in crate::simulation::campaign) fn start_tuning(&mut self, c: &mut Campaign, offer: Offer) {
        let t = &mut c.tuning;
        let p = offer.plan;
        debug_assert!(p.block.is_none());
        t.selected = p.selected;
        // The player’s named visitors present their lesson before those
        // assigned automatically. Keep the approved order through reload.
        t.placements.clear();
        for pinned in [true, false] {
            t.placements.extend(
                p.manifest
                    .iter()
                    .filter(|row| row.2.is_some() == pinned)
                    .map(|&(who, away, _)| (who, away)),
            );
        }
        if let Some((key, _)) = t.exchange {
            // The chosen teacher must meet the pupil before any auto-assigned visitor.
            if let Some(index) = t.placements.iter().position(|row| row.0 == key) {
                t.placements.swap(0, index);
            }
        }
        t.recovery = Some(Recovery {
            exchanged: false,
            phase: Phase::Evacuating,
            left: p.travel,
            travel: p.travel,
            shutdown: p.shutdown,
            target: p.target,
            rate: p.rate,
            away: p.away,
            sheltered: p.sheltered,
            earned: offer.earned,
            strain: p.strain,
        });
        c.orders = Orders::Watch;
        region::stand_down(&mut c.region);
        c.census.shift = 0;
        c.cycle = c.cycle.saturating_add(1);
        c.patrol_time = 0.;
        t.elapsed = 0.;
        t.attendance = 0.;
        t.heartbeat_left = 0.;
    }
    fn enter_silence(&mut self, p: Recovery) {
        let s = &mut self.state;
        let c = s.campaign.as_mut().unwrap();
        let methods = c.town.method_strength();
        let exchange = if c.tuning.placements.is_empty() {
            // Recover an evacuation begun before named reservations existed.
            c.town.cultural_exchange(usize::from(p.away))
        } else {
            c.town.visit(&c.tuning.placements)
        };
        let t = &mut c.tuning;
        t.last_exchange = exchange;
        t.standing = t.standing.saturating_add(exchange).clamp(-3, 3);
        t.places = 0;
        let bank = t.banked();
        t.gain = t.after(p.earned);
        t.mastery = bank.saturating_add(p.earned);
        t.mode = t.selected;
        t.best_peak = t.best_peak.max(t.peak);
        t.best_depth = t.best_depth.max(t.depth);
        t.best_methods = t.best_methods.max(methods);
        t.best_fairs = t.fairs();
        t.peak = 0;
        t.depth = 0;
        t.trips = 0;
        t.spent = 0;
        t.finds = 0;
        t.stable = 0.;
        for (room, built) in [
            (Room::Bench, &mut s.base.workshop_built),
            (Room::Console, &mut s.base.mix_console_built),
            (Room::Booth, &mut s.base.research_booth_built),
        ] {
            if std::mem::take(built) && !t.shells.contains(&room) {
                t.shells.push(room);
            }
        }
        s.processing = crate::state::ProcessingState::new();
        s.resources.bassline = 0.;
        s.resources.chorus = 0.;
        s.resources.harmonics = 0.;
        s.bubble = Default::default();
        c.town.silence_posts();
        c.last_choice = None;
        c.fair = std::mem::take(&mut c.fair).retune(0);
        c.recorder = std::mem::take(&mut c.recorder).retune();
        c.equipment = std::mem::take(&mut c.equipment).retune();
        c.depths = super::super::depths::retune(&c.depths);
        use engine::{Entity, Outcome};
        let cause = c
            .world
            .latest(|e| matches!(e.outcome, Outcome::Council(..) | Outcome::Retuned(_)));
        c.world.record(
            Outcome::Retuned(c.cycle),
            vec![Entity::Hero, Entity::Studio, Entity::Council],
            vec![Entity::Hero],
            cause,
        );
    }
    pub(in crate::simulation::campaign) fn recover_tuning(&mut self, mut budget: f64) -> f64 {
        // At most four transitions. Remainder belongs to regular simulation.
        while let Some(mut p) = self.state.campaign.as_ref().and_then(|c| c.tuning.recovery) {
            let dt = budget.min(p.left);
            let s = &mut self.state;
            let c = s.campaign.as_mut().unwrap();
            c.advance_world(c.absence.wall_for(dt));
            s.clock_seconds += dt;
            p.left -= dt;
            budget -= dt;
            if p.phase == Phase::Restart {
                let stock = (p.target - p.left * p.rate).clamp(0., p.target);
                s.resources.lifetime_generated += (stock - s.resources.bassline).max(0.);
                s.resources.bassline = stock;
            }
            if p.left > 1e-8 {
                c.tuning.recovery = Some(p);
                break;
            }
            match p.phase {
                Phase::Evacuating => {
                    self.enter_silence(p);
                    let c = self.state.campaign.as_mut().unwrap();
                    if let Some((key, _)) = c.tuning.exchange {
                        p.exchanged = c.town.teach_at_bresme(key);
                    }
                    p.phase = Phase::Silence;
                    p.left = p.shutdown;
                }
                Phase::Silence => {
                    p.phase = Phase::Restart;
                    p.left = p.target / p.rate;
                }
                Phase::Restart => {
                    s.resources.bassline = p.target;
                    p.phase = Phase::Returning;
                    p.left = p.travel;
                }
                Phase::Returning => {
                    c.tuning.returns = c.tuning.returns.saturating_add(1);
                    c.town.close_season();
                    c.finish_exchange(p.strain, p.exchanged);
                    c.town.return_passengers(&c.tuning.placements, p.strain);
                    c.tuning.placements.clear();
                    c.tuning.recovery = None;
                    self.campaign_sync();
                    break;
                }
            }
            self.state.campaign.as_mut().unwrap().tuning.recovery = Some(p);
            self.campaign_sync();
        }
        budget
    }
}
