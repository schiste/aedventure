//! Continuous campaign. Reuse the live Crystal, roster, terrain, combat and save systems.
//! The menu is a projection of the same offers the command handler accepts.
pub mod career;
pub mod census;
pub mod chronicle;
pub mod composition;
pub mod crossing;
pub mod depths;
pub mod discovery;
pub mod engine;
pub mod equipment;
pub mod escape;
pub mod fair;
pub mod field;
#[cfg(not(target_arch = "wasm32"))]
pub mod guild;
pub mod hearings;
pub mod horizon;
pub mod opening;
pub mod recorder;
pub mod region;
pub mod road;
pub mod roam;
pub mod scars;
mod shore;
pub mod tenant;
pub mod town;
pub mod tuning;
pub mod vision;
pub mod workshop;
use super::*;
use serde::{Deserialize, Serialize};

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Acknowledge(u64),
    Compose(u32, u32),
    Crossing(crossing::Command),
    Opening(opening::Command),
    Record { reel: u8, side: u8 },
    Field(field::Command),
    Foot(roam::Command),
    Horizon(horizon::Command),
    Recorder(recorder::Command),
    Fair(fair::Choice),
    Hearing(hearings::Choice),
    FairTradition { receipt: u8, uphold: bool },
    Tenant(tenant::Command),
    Scar(scars::Command),
    Kit(equipment::Command),
    Career(career::Command),
    Workshop(workshop::Command),
    Mastering(tuning::Command),
    Town(town::Command),
    Depths(depths::Command),
    Region(region::Command),
    Census(census::Order),
    Begin,
    Play,
    Restore,
    Recruit,
    Choir,
    Overtone,
    Flywheel,
    Storage,
    Polish,
    Watch,
    Gather,
    Patrol,
    ReserveMore,
    ReserveLess,
    Travel,
    Cross,
    Descend,
    Listen,
    Salvage,
    Return,
    Strike,
    Echo,
    Auto,
    Manual,
    Share,
    Keep,
    Tune,
    Repeat,
    Loft,
    Stay,
    Charter,
    Seize,
}
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Scene {
    #[default]
    Arrival,
    Reply,
    Departure,
    Threshold,
    Cistern,
    Gallery,
    Fight,
    Archive,
    Home,
    Council,
    Retreat,
}
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Orders {
    #[default]
    Watch,
    Gather,
    Patrol,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Ledger {
    pub bass: f64,
    pub chorus: f64,
    pub memories: u32,
    pub shifts: u32,
    pub turns: u32,
    pub supplies: i32,
    pub trust: i16,
    pub holdings: i32,
    pub quarry: u16,
    pub strikes: u16,
    pub stood_down: bool,
}

impl Ledger {
    fn before(s: &GameState, c: &Campaign) -> Self {
        Self {
            bass: s.resources.bassline,
            chorus: s.resources.chorus,
            memories: c.memory,
            shifts: c.town.shifts,
            turns: c.region.turn,
            supplies: c.town.supplies.min(999) as i32,
            trust: c.town.trust.into(),
            holdings: c.region.holdings() as i32,
            quarry: c.census.stone,
            ..Self::default()
        }
    }
    fn accumulate(&mut self, delta: Self) {
        self.bass += delta.bass;
        self.chorus += delta.chorus;
        self.memories = self.memories.saturating_add(delta.memories);
        self.shifts = self.shifts.saturating_add(delta.shifts);
        self.turns = self.turns.saturating_add(delta.turns);
        self.supplies += delta.supplies;
        self.trust += delta.trust;
        self.holdings += delta.holdings;
        self.quarry = self.quarry.saturating_add(delta.quarry);
        // Strikes and stand-down are recorded directly by regional orders.
    }
    fn settle(&mut self, current: Self) {
        self.bass = current.bass - self.bass;
        self.chorus = current.chorus - self.chorus;
        self.memories = current.memories.saturating_sub(self.memories);
        self.shifts = current.shifts.saturating_sub(self.shifts);
        self.turns = current.turns.saturating_sub(self.turns);
        self.supplies = current.supplies - self.supplies;
        self.trust = current.trust - self.trust;
        self.holdings = current.holdings - self.holdings;
        self.quarry = current.quarry.saturating_sub(self.quarry);
    }
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Campaign {
    pub world: engine::World,
    #[serde(skip_serializing_if = "composition::Record::empty")]
    pub authored: composition::Record,
    #[serde(skip_serializing_if = "census::Census::empty")]
    pub census: census::Census,
    #[serde(default = "vision::heirlooms")]
    pub inventory: std::collections::BTreeSet<String>,
    pub vision: vision::Vision,
    /// First physical visits to world hexes beyond the opening journal.
    pub diary: Vec<usize>,
    #[serde(
        default,
        deserialize_with = "crossing::load",
        skip_serializing_if = "Option::is_none"
    )]
    pub crossing: Option<crossing::Crossing>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub opening: Option<opening::Opening>,
    pub ledger: Ledger,
    pub absence: engine::clock::Absence,
    pub chronicle: chronicle::Chronicle,
    pub field: field::Field,
    #[serde(skip_serializing_if = "horizon::Horizon::empty")]
    pub horizon: horizon::Horizon,
    #[serde(skip_serializing_if = "recorder::Recorder::hidden")]
    pub recorder: recorder::Recorder,
    #[serde(skip_serializing_if = "fair::Hall::empty")]
    pub fair: fair::Hall,
    #[serde(skip_serializing_if = "hearings::Register::hidden")]
    pub hearings: hearings::Register,
    #[serde(skip_serializing_if = "tenant::Tenant::hidden")]
    pub tenant: tenant::Tenant,
    #[serde(skip_serializing_if = "scars::Scars::hidden")]
    pub scars: scars::Scars,
    #[serde(skip_serializing_if = "equipment::Equipment::hidden")]
    pub equipment: equipment::Equipment,
    #[serde(skip_serializing_if = "career::Career::hidden")]
    pub career: career::Career,
    #[serde(skip_serializing_if = "tuning::Tuning::hidden")]
    pub tuning: tuning::Tuning,
    #[serde(skip_serializing_if = "discovery::Journal::empty")]
    pub discovery: discovery::Journal,
    pub town: town::Town,
    pub depths: depths::Depths,
    pub region: region::Region,
    pub scene: Scene,
    pub cycle: u32,
    pub journeys: u32,
    pub memory: u32,
    pub shared: u32,
    pub kept: u32,
    pub orders: Orders,
    pub reserve: u8,
    pub cooldown: f64,
    pub crew_arrival: f64,
    pub automation: bool,
    pub overtone: bool,
    pub auto: bool,
    pub deep: bool,
    pub route: Vec<Scene>,
    pub room: usize,
    pub cargo: u32,
    pub last_haul: u32,
    pub last_offline: f64,
    pub last_patrols: u32,
    pub patrol_time: f64,
    pub last_choice: Option<Action>,
    pub decision: Option<Action>,
    pub allies: u32,
    pub rebellions: u32,
}

#[derive(Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    action: Action,
    bass: u16,
    chorus: u16,
    rings: u8,
    enabled: bool,
}

impl GameState {
    // Travel and rescues consume world time but do not grant idle production.
    fn travel_time(&mut self, units: f64) {
        self.clock_seconds += units;
        if let Some(c) = &mut self.campaign {
            c.advance_world(units);
        }
    }
}

impl Simulation {
    // Movement prices an hour in 60 ledger units. The rest clock runs at
    // one second per game hour, so a covered crossing heals 1/240, never
    // 60/240. Exposed travel and automatic rescue keep their own budgets.
    fn progress_campaign_journey(&mut self, units: f64) {
        let survival = &self.state.hero_survival;
        let exposed = self.hero_beyond_the_field()
            || survival.forced_return.is_some()
            || survival.return_journey_seconds > 0.;
        let seconds = if exposed {
            units
        } else {
            units / crate::exposure::GAME_HOUR_SECONDS
        };
        self.progress_hero_survival(seconds, false);
        self.state.travel_time(units);
    }

    fn crossing_units(&self) -> f64 {
        engine::clock::from_minutes(self.balance().travel.hex_crossing_game_minutes)
    }
    fn covered_recovery_per_unit(&self, at: HexCoordState) -> f64 {
        self.hero_recovery_rate_at(at)
            / self.hero_recovery_time_at(at)
            / crate::exposure::GAME_HOUR_SECONDS
    }

    pub fn campaign_offers(&self) -> Option<Vec<Offer>> {
        use Action::*;
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if self.crossing_active()
            || c.tuning.busy()
            || c.recorder.busy()
            || c.discovery.run.is_some()
            || c.horizon.busy()
            || c.tenant.busy()
            || c.depths.active()
                && matches!(
                    c.scene,
                    Scene::Threshold | Scene::Cistern | Scene::Gallery | Scene::Archive
                )
        {
            return Some(vec![]);
        }
        let road = self.bresme_access()?;
        let mut out = vec![];
        let add = |action, bass: u16, chorus: u16, rings: u8| {
            if c.field.position.is_some()
                && (matches!(action, Restore | Recruit | Tune | Loft | Play)
                    || (matches!(action, Travel | Repeat)
                        && s.hero_map != crate::state::HexCoordState::survivor_cave()))
            {
                return;
            }
            if (c.depths.active() || c.field.walk.is_some())
                && matches!(action, Travel | Repeat | Tune | Loft | Play)
            {
                return;
            }
            let enabled = s.resources.bassline >= f64::from(bass)
                && s.resources.chorus >= f64::from(chorus)
                && s.bubble.reach_from_base >= rings
                && match action {
                    Recruit => {
                        road.recruit_ready
                            && c.crew_arrival <= 0.
                            && c.opening.as_ref().is_none_or(|o| o.ready(s))
                    }
                    Travel | Repeat => road.travel_ready,
                    Tune => self.tuning_offer().is_some_and(|o| o.plan.block.is_none()),
                    _ => true,
                }
                && (action != Play
                    || (c.cooldown <= 0. && s.resources.bassline < s.resources.bassline_cap));
            out.push(Offer {
                action,
                bass,
                chorus,
                rings,
                enabled,
            });
        };
        composition::prices(s, c, road.required_ring, add);
        Some(out)
    }

    fn campaign_start(
        &mut self,
        crossing: Option<crossing::Crossing>,
        opening: Option<opening::Opening>,
    ) {
        let mut s = GameState::new();
        let c = Campaign {
            world: engine::World::seeded(self.state.rng_seed),
            crossing,
            opening,
            inventory: vision::heirlooms(),
            cycle: 1,
            reserve: 30,
            ..Campaign::default()
        };
        s.hero_map = crate::state::HexCoordState::base();
        s.roster.total_crew = 0;
        s.roster.hero_assigned = true;
        s.hero_progress = self.state.hero_progress.clone();
        s.acquired_perks = self.state.acquired_perks.clone();
        s.hero_survival.echo_scars = self.state.hero_survival.echo_scars;
        s.rng_seed = self.state.rng_seed;
        s.crystal_circle.storage_level = c.allies.min(4) as u8;
        s.crystal_circle.output_level = (c.memory / 2).min(10) as u8;
        if c.opening.is_none() {
            s.resources.bassline = (4. + f64::from(c.memory)).min(45.);
        }
        s.campaign = Some(c);
        *self = Self::from_state(s);
    }

    pub(super) fn campaign_action(&mut self, action: Action) {
        use Action::*;
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.horizon.walk.is_some())
            && !matches!(action, Horizon(horizon::Command::Itinerary(_)))
        {
            self.reject(BlockerKind::Busy);
            return;
        }
        if let Compose(key, revision) = action {
            if self.compose(key, revision).is_none() {
                self.reject(BlockerKind::MissingRequirement)
            }
            return;
        }
        if let Recorder(cmd) = action {
            if self.recorder_action(cmd) {
                self.refresh_hero_survival_state();
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement)
            }
            return;
        }
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.recorder.busy())
        {
            self.reject(BlockerKind::Busy);
            return;
        }
        if let Kit(command) = action {
            if self.equipment_action(command) {
                self.refresh_hero_survival_state();
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.equipment.active())
        {
            self.reject(BlockerKind::Busy);
            return;
        }
        if let Scar(command) = action {
            if self.scar_action(command) {
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if let Mastering(command) = action {
            if self.mastering_action(command) {
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if let Workshop(command) = action {
            if self.workshop_action(command) {
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if let Career(command) = action {
            if self.career_action(command) {
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if let Tenant(command) = action {
            if self.meet_tenant(command) {
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.tenant.busy())
        {
            self.reject(BlockerKind::MissingRequirement);
            return;
        }
        if let Horizon(command) = action {
            if !self.horizon_action(command) {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if self.state.campaign.as_ref().is_some_and(|c| {
            c.horizon.busy()
                || c.horizon.outside()
                    && matches!(
                        action,
                        Foot(_) | Field(_) | Opening(_) | Crossing(_) | Travel | Repeat | Tune
                    )
        }) {
            self.reject(BlockerKind::MissingRequirement);
            return;
        }
        if let Opening(command) = action {
            if !self.opening_action(command) {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if let Foot(command) = action {
            if !self.foot_command(command) {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.discovery.run.is_some())
        {
            self.reject(BlockerKind::MissingRequirement);
            return;
        }
        if let Crossing(command) = action {
            self.crossing_action(command);
            return;
        }
        if action == Begin && self.state.campaign.is_none() {
            self.crossing_action(crossing::Command::Start);
            return;
        }
        if matches!(
            action,
            Depths(depths::Command::Enter(_) | depths::Command::Help(_))
        ) && !self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.horizon.outside())
            && !self.bresme_access().is_some_and(|a| a.travel_ready)
        {
            self.reject(BlockerKind::ReachLocked);
            return;
        }
        if matches!(
            action,
            Record { .. }
                | Field(_)
                | Town(_)
                | Depths(_)
                | Region(_)
                | Census(_)
                | Fair(_)
                | Hearing(_)
                | FairTradition { .. }
        ) {
            let Some(mut c) = self.state.campaign.take() else {
                self.reject(BlockerKind::MissingRequirement);
                return;
            };
            let was_away = road::at_caves(&c);
            let accepted = match action {
                Record { reel, side } => chronicle::apply(&mut self.state, &mut c, reel, side),
                FairTradition { receipt, uphold } => {
                    c.decision.is_some()
                        && c.town.population() > 0
                        && !c.recorder.busy()
                        && career::on_site(&self.state, &c)
                        && fair::review(&mut c, receipt, uphold)
                }
                Hearing(command) => hearings::answer(&mut self.state, &mut c, command),
                Fair(command) => fair::answer(&mut self.state, &mut c, command),
                Field(command) => field::apply(&mut self.state, &mut c, command),
                Town(town::Command::Crew(command)) => self.crew_order(&mut c, command),
                Town(command) => town::apply(&mut self.state, &mut c, command),
                Depths(command) => depths::apply(&mut self.state, &mut c, command),
                Census(command) => census::apply(&mut self.state, &mut c, command),
                Region(command) => region::apply(&mut self.state, &mut c, command),
                _ => unreachable!(),
            };
            let away = road::at_caves(&c);
            self.state.campaign = Some(c);
            if accepted {
                if was_away != away {
                    self.state.campaign.as_mut().unwrap().field.local = None;
                    self.walk_bresme(away);
                }
                self.campaign_sync();
            } else {
                self.reject(BlockerKind::MissingRequirement);
            }
            return;
        }
        let Some(offer) = self
            .campaign_offers()
            .unwrap_or_default()
            .into_iter()
            .find(|o| o.action == action && o.enabled)
        else {
            self.reject(BlockerKind::MissingRequirement);
            return;
        };
        let tuning = (action == Tune).then(|| self.tuning_offer().expect("validated tuning"));
        let mut c = self.state.campaign.take().expect("offered campaign action");
        if action == Tune && !c.reserve_exchange() {
            self.state.campaign = Some(c);
            self.reject(BlockerKind::MissingRequirement);
            return;
        }
        let was_away = road::at_caves(&c);
        let s = &mut self.state;
        s.resources.bassline -= f64::from(offer.bass);
        s.resources.lifetime_spent += f64::from(offer.bass);
        s.resources.chorus -= f64::from(offer.chorus);
        match action {
            Acknowledge(_) => unreachable!("receipt handled at command boundary"),
            Begin
            | Compose(..)
            | Crossing(_)
            | Opening(_)
            | Horizon(_)
            | Tenant(_)
            | Scar(_)
            | Kit(_)
            | Fair(_)
            | Hearing(_)
            | FairTradition { .. }
            | Recorder(_)
            | Career(_)
            | Workshop(_)
            | Mastering(_)
            | Foot(_)
            | Record { .. }
            | Field(_)
            | Town(_)
            | Depths(_)
            | Census(_)
            | Region(_) => {
                unreachable!()
            }
            Play => {
                let gain = (s.resources.bassline_cap - s.resources.bassline).clamp(0., 4.);
                s.resources.bassline += gain;
                s.resources.lifetime_generated += gain;
                c.cooldown = 12.;
            }
            Restore => {
                s.base.studio_restored = true;
                s.base.bunks_capacity = 3;
                // In the abbreviated crossing and subsequent cycles, restoration
                // stands in for the fully played cistern discovery.
                s.base.water_collection_unlocked = true;
                s.crystal_circle.removing_moss_completed = true;
                c.scene = Scene::Reply;
            }
            Recruit => {
                // Commit once, inside the existing ten-second Bubble hold.
                // Crew have their own travel timer, separate from Hero turns.
                if let Some(opening) = &c.opening {
                    s.resources.vibes -= opening.invitation;
                }
                c.crew_arrival = self.effective_balance.recruitment.recruit_travel_seconds;
            }
            Choir | Overtone => {
                c.overtone = action == Overtone;
                let loft = u8::from(s.roster.total_crew == 4);
                s.roster
                    .crew_by_role
                    .insert(ROLE_CRYSTAL_HARMONICS.into(), loft + u8::from(c.overtone));
                s.roster
                    .crew_by_role
                    .insert(ROLE_CRYSTAL_BASSLINE.into(), u8::from(!c.overtone));
            }
            Flywheel => {
                c.automation = true;
                if let Some(chamber) = s.stations.get_mut(STATION_RESONANCE_CHAMBER) {
                    chamber.requested_enabled = true;
                }
                s.crystal_circle.output_level += 1;
            }
            Storage => s.crystal_circle.storage_level += 1,
            Polish => {
                s.crystal_circle.field_polish_level =
                    (s.crystal_circle.field_polish_level + 2).min(10)
            }
            Watch => c.orders = Orders::Watch,
            Gather => c.orders = Orders::Gather,
            Patrol => c.orders = Orders::Patrol,
            ReserveMore => c.reserve = c.reserve.saturating_add(10),
            ReserveLess => c.reserve = c.reserve.saturating_sub(10),
            Travel | Repeat => {
                c.field.local = None;
                c.field.position = None;
                c.scene = Scene::Threshold;
                c.cargo = 0;
                c.deep = false;
                c.route.clear();
                c.room = 0;
                s.roster.hero_assigned = false;
            }
            Return => {
                s.active_combat = None;
                c.return_home(s, false);
            }
            Cross | Descend => {
                c.deep = action == Descend;
                c.journeys = c.journeys.saturating_add(1);
                c.route = if c.deep {
                    // Replayable branches between the two authored anchor scenes.
                    let mut rooms = vec![Scene::Gallery, Scene::Cistern, Scene::Fight];
                    for i in (1..rooms.len()).rev() {
                        let j = (self.next_rng_f64() * (i + 1) as f64) as usize;
                        rooms.swap(i, j.min(i));
                    }
                    rooms
                } else {
                    vec![Scene::Cistern]
                };
                self.enter_room(&mut c);
            }
            Listen | Salvage => {
                c.cargo += if action == Listen { 1 } else { 3 };
                c.room += 1;
                self.enter_room(&mut c);
            }
            Auto | Manual => c.auto = action == Auto,
            Strike | Echo => {
                if let Some(fight) = s.active_combat.as_mut() {
                    if action == Echo {
                        fight.creature_hp = (fight.creature_hp - 5.).max(0.);
                    }
                    let remaining = fight.round_timer;
                    self.campaign_combat(&mut c, remaining);
                }
            }
            Share | Keep => {
                c.last_choice = Some(action);
                if action == Share {
                    c.shared = c.shared.saturating_add(1);
                    s.crystal_circle.field_polish_level =
                        (s.crystal_circle.field_polish_level + 2).min(10);
                } else {
                    c.kept = c.kept.saturating_add(1);
                    c.cargo += 1;
                }
                c.return_home(s, true);
            }
            Loft => {
                // Both future factions originate at the first settlement.
                // New residents contribute immediately, even during the vote.
                s.base.bunks_capacity = 5;
                s.crystal_circle.slot_capacity_level = 2;
                s.roster.total_crew = 4;
                s.roster.crew_by_role.insert(ROLE_CRYSTAL_CHORUS.into(), 2);
                s.roster
                    .crew_by_role
                    .insert(ROLE_CRYSTAL_HARMONICS.into(), 1 + u8::from(c.overtone));
                c.scene = Scene::Council;
            }
            Stay | Charter | Seize => {
                use engine::{CouncilChoice, Entity, Outcome};
                let choice = match action {
                    Stay => CouncilChoice::Stay,
                    Charter => CouncilChoice::Charter,
                    Seize => CouncilChoice::Seize,
                    _ => unreachable!(),
                };
                c.world.record(
                    Outcome::Council(choice, c.cycle),
                    vec![Entity::Hero, Entity::Council],
                    vec![Entity::Studio],
                    None,
                );
                c.decision = Some(action);
                c.scene = Scene::Home;
                if action != Stay {
                    s.roster.total_crew = 2;
                    s.roster.crew_by_role.insert(ROLE_CRYSTAL_CHORUS.into(), 1);
                    s.roster
                        .crew_by_role
                        .insert(ROLE_CRYSTAL_HARMONICS.into(), u8::from(c.overtone));
                }
                if action == Charter {
                    c.allies = c.allies.saturating_add(1);
                    s.crystal_circle.storage_level = (s.crystal_circle.storage_level + 1).min(4);
                } else if action == Seize {
                    c.rebellions = c.rebellions.saturating_add(1);
                }
            }
            Tune => {
                self.start_tuning(&mut c, tuning.unwrap());
                self.state.campaign = Some(c);
                self.recover_tuning(0.);
                self.campaign_sync();
                return;
            }
        }
        let away = road::at_caves(&c);
        self.state.campaign = Some(c);
        if was_away != away
            && !(away && self.state.hero_map == crate::state::HexCoordState::survivor_cave())
        {
            self.walk_bresme(away);
        }
        self.campaign_sync();
    }

    pub(super) fn campaign_sync(&mut self) {
        if self.state.campaign.is_none() {
            return;
        }
        if self
            .state
            .campaign
            .as_ref()
            .is_some_and(|c| c.tuning.busy())
        {
            // Tuning suspends ordinary home assignments and inventory sync.
            // Move the existing visitor between road and host at each boundary.
            self.state.campaign.as_mut().unwrap().exchange_assignment();
            self.refresh_power_state();
            self.refresh_bubble_state();
            self.progress_bubble(0.);
            self.refresh_bubble_state();
            return;
        }
        self.sync_crew();
        opening::sync(&mut self.state);
        career::resume(&mut self.state);
        self.refresh_base_pressure_state();
        self.refresh_power_state();
        self.refresh_bubble_state();
        self.refresh_objectives();
        vision::observe(&mut self.state);
        self.sync_recorder();
        scars::sync(&mut self.state);
        let endurance = self.hero_outside_time_seconds_0_to_1();
        let Some(mut c) = self.state.campaign.take() else {
            return;
        };
        c.equipment.reconcile(&c.scars.effects());
        c.tuning.powered(&self.state, 0.);
        if career::on_site(&self.state, &c) {
            c.tuning.deliver();
        }
        town::tick(&mut self.state, &mut c, 0., false);
        fair::sync(&self.state, &mut c);
        hearings::sync(&self.state, &mut c);
        tenant::tick(&mut self.state, &mut c, 0., false);
        region::sync(&self.state, &mut c);
        c.town.assignments(&mut c.world, c.cycle);
        region::assignments(&c.region, &mut c.world);
        c.known_assignments();
        c.equipment.sync_ownership(&mut c.world);
        c.field.endurance = endurance;
        chronicle::sync(&self.state, &mut c);
        self.state.campaign = Some(c);
    }

    fn enter_room(&mut self, c: &mut Campaign) {
        c.scene = c.route.get(c.room).copied().unwrap_or(Scene::Archive);
        if c.scene == Scene::Fight {
            c.auto = false;
            self.engage("giant_rat", format!("bresme:{}", c.journeys), None, 0);
            if let Some(f) = &mut self.state.active_combat {
                f.creature_hp_max += f64::from(c.cycle.saturating_sub(1).min(20)) * 3.;
                if c.decision == Some(Action::Seize) {
                    f.creature_hp_max += 15.;
                }
                f.creature_hp = f.creature_hp_max;
            } else {
                c.return_home(&mut self.state, false);
            }
        }
    }

    fn campaign_combat(&mut self, c: &mut Campaign, dt: f64) {
        self.progress_combat(dt);
        if self.state.active_combat.is_some() {
            return;
        }
        if self
            .state
            .cleared_locations
            .remove(&format!("bresme:{}", c.journeys))
        {
            c.cargo += if c.decision == Some(Action::Seize) {
                8
            } else {
                4
            };
            c.room += 1;
            self.enter_room(c);
        } else {
            c.return_home(&mut self.state, false);
        }
    }

    pub(super) fn campaign_tick(&mut self, dt: f64, offline: bool) {
        // The community scheduler stores absolute whole seconds in i32.
        // Never iterate over an unrepresentable or corrupt wall-time delta.
        if !dt.is_finite()
            || dt <= 0.
            || self.state.campaign.as_ref().unwrap().world.elapsed + dt >= f64::from(i32::MAX)
        {
            self.reject(BlockerKind::Inaccessible);
            return;
        }
        // Interleave only the short, consented part of an itinerary with
        // paid work. A stopped walk must never turn a long return into a
        // per-second loop. The open receipt owns the fractional second.
        let mut left = dt;
        if offline {
            for _ in 0..horizon::itinerary::LENGTH {
                let c = self.state.campaign.as_ref().unwrap();
                if c.orders != Orders::Patrol
                    || !c
                        .horizon
                        .walk
                        .as_ref()
                        .is_some_and(|w| w.active && w.night && w.pause.is_none())
                {
                    break;
                }
                // Count a boundary once even when ten tenths add up a
                // fraction short. Never increase the actual time credited.
                let elapsed = if c.absence.open {
                    c.absence.elapsed
                } else {
                    0.
                };
                let until = (elapsed + 1e-9).floor() + 1. - elapsed;
                if left + 1e-9 < until {
                    break;
                }
                let span = until.min(left);
                self.campaign_interval(span, true, true);
                left -= span;
            }
        }
        if left > 0. {
            self.campaign_interval(left, offline, false);
        }
    }

    // Only an explicit field deployment may draw down reserves while
    // away. Watch suspends the posts and their upkeep.
    pub(super) fn absence_chorus_rate(&self) -> f64 {
        let c = self.state.campaign.as_ref().unwrap();
        let p = &self.state.power;
        let net = p.chorus_generation_per_second * p.chorus_output_multiplier
            - p.active_upkeep_per_second;
        let upkeep = c.town.outpost_upkeep();
        if c.orders == Orders::Watch {
            (net + upkeep).max(0.)
        } else {
            net.max(-upkeep)
        }
    }

    fn campaign_interval(&mut self, dt: f64, offline: bool, walk_due: bool) {
        let was_away = road::at_caves(self.state.campaign.as_ref().unwrap());
        self.state
            .campaign
            .as_mut()
            .unwrap()
            .tuning
            .clock(dt, offline);
        let orders = self.state.campaign.as_ref().unwrap().orders;
        // Credit a bounded amount of actual production time. Defensive returns
        // never spend resources, advance a fight or commit a story choice.
        let continuing = offline && self.state.campaign.as_ref().unwrap().absence.open;
        let before =
            offline.then(|| Ledger::before(&self.state, self.state.campaign.as_ref().unwrap()));
        let c = self.state.campaign.as_mut().unwrap();
        let seconds = engine::budget(c, dt, offline);
        let calendar_tail = dt - c.absence.wall_for(seconds);
        if offline && !continuing {
            c.ledger = Ledger::default();
        }
        let mut left = self.recover_tuning(seconds);
        let mut paid = 0;
        while left > 0. {
            let c = self.state.campaign.as_ref().unwrap();
            let built = self.opening_build_boundary();
            let step = engine::next_step(
                c,
                left,
                offline,
                built,
                self.state
                    .recruitment
                    .pending_recruits
                    .first()
                    .map(|p| p.remaining_seconds),
                self.state
                    .hero_survival
                    .forced_return
                    .as_ref()
                    .map(|r| r.remaining_seconds),
                self.state.active_combat.as_ref().map(|b| b.round_timer),
            );
            let step = self.training_boundary(step);
            let c = self.state.campaign.as_mut().unwrap();
            c.advance_world(c.absence.wall_for(step));
            let before = self.state.resources.chorus;
            let rate = offline.then(|| self.absence_chorus_rate());
            self.tick_internal(step, offline);
            let r = &mut self.state.resources;
            if let Some(net) = rate {
                r.chorus = (before + step * net).clamp(0., r.chorus_cap);
            }
            if orders == Orders::Patrol {
                let c = self.state.campaign.as_mut().unwrap();
                c.patrol_time += step;
                // Fractional level deadlines can leave a completed period
                // a few ulps short. Settle the tie once, retaining overshoot.
                if c.patrol_time + 1e-9 >= engine::patrol() {
                    c.patrol_time = (c.patrol_time - engine::patrol()).max(0.);
                    if r.bassline >= f64::from(c.reserve) + 8. {
                        r.bassline -= 8.;
                        r.lifetime_spent += 8.;
                        c.memory = c.memory.saturating_add(1);
                        c.world.record(
                            engine::Outcome::Patrol,
                            vec![engine::Entity::Studio],
                            vec![engine::Entity::Studio],
                            None,
                        );
                        paid += 1;
                        self.refresh_bubble_state();
                    }
                }
            }
            // Interleave production, staffing and orders. A long absence
            // must not spend resources from the end of the run up front.
            let mut c = self.state.campaign.take().unwrap();
            discovery::tick(&self.state, &mut c, step);
            town::tick(&mut self.state, &mut c, step, offline);
            let dispatch_changed = self.tick_dispatch(&mut c, step, offline);
            let band_changed = self.crew_tick(&mut c, step, offline);
            field::tick(&mut self.state, &mut c, step, offline);
            horizon::tick(&mut self.state, &mut c, step, offline);
            c.recorder.wait = (c.recorder.wait - step).max(0.);
            tenant::tick(&mut self.state, &mut c, step, offline);
            c.career.tick(step);
            equipment::tick(&mut self.state, &mut c, step, offline);
            c.tuning.powered(&self.state, step);
            depths::tick(&mut self.state, &mut c, step, offline);
            region::tick(&mut self.state, &mut c, step, offline);
            census::tick(&mut c, step, offline);
            let arrived = c.crew_arrival > 0. && step >= c.crew_arrival;
            c.crew_arrival = (c.crew_arrival - step).max(0.);
            if arrived {
                let s = &mut self.state;
                opening::arrived(s, &mut c);
                if let Some((parent, h)) = s.hexes.iter().enumerate().find(|(_, h)| h.distance == 0)
                {
                    c.discovery.lead(parent, h.q, h.r, discovery::Source::Crew);
                }
                s.roster.total_crew = 2;
                // The chamber is a workplace. It only draws power once
                // the flywheel can sustain it without starving the choir.
                s.base.resonance_chamber_built = true;
                if let Some(chamber) = s.stations.get_mut(STATION_RESONANCE_CHAMBER) {
                    chamber.requested_enabled = false;
                }
                s.roster
                    .crew_by_role
                    .insert(ROLE_CRYSTAL_BASSLINE.into(), 1);
                s.roster.crew_by_role.insert(ROLE_CRYSTAL_CHORUS.into(), 1);
                c.scene = Scene::Departure;
            }
            if c.scene == Scene::Fight && c.auto && !offline {
                self.campaign_combat(&mut c, step);
            }
            self.state.campaign = Some(c);
            if arrived || band_changed || dispatch_changed || step >= built {
                self.campaign_sync();
            }
            left -= step;
        }
        if walk_due {
            self.advance_walk(true);
            self.refresh_hero_survival_state();
        }
        let mut c = self.state.campaign.take().unwrap();
        c.cooldown = (c.cooldown - dt).max(0.);
        if offline {
            // The uncredited interval advances the world once, without
            // running player production, patrols, upkeep or travel again.
            if calendar_tail > 0. {
                c.advance_world(calendar_tail);
            }
            let mut delta = before.unwrap();
            delta.settle(Ledger::before(&self.state, &c));
            c.ledger.accumulate(delta);
            c.last_offline = c.absence.credit();
            c.last_patrols = c.last_patrols.saturating_add(paid);
        }
        let away = road::at_caves(&c);
        self.state.campaign = Some(c);
        if was_away != away
            && !(away && self.state.hero_map == crate::state::HexCoordState::survivor_cave())
        {
            self.walk_bresme(away);
        }
        self.campaign_sync();
    }
}

impl Campaign {
    fn return_home(&mut self, s: &mut GameState, success: bool) {
        if success {
            self.tuning.completed();
        }
        self.last_haul = if success { self.cargo } else { 0 };
        self.memory = self.memory.saturating_add(self.last_haul);
        self.cargo = 0;
        self.scene = if success { Scene::Home } else { Scene::Retreat };
        self.auto = false;
        s.roster.hero_assigned = true;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use Action::*;
    fn act(s: &mut Simulation, action: Action) {
        assert!(
            s.apply(GameCommand::Campaign { action }).accepted,
            "{action:?} rejected {:?} {:?} {:?}",
            s.state.campaign,
            s.state.resources,
            s.state.bubble
        );
    }
    fn tick(s: &mut Simulation, seconds: f64) {
        s.apply(GameCommand::Tick { seconds });
    }
    fn away(s: &mut Simulation) {
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 86400.,
        });
    }
    #[test]
    fn pre_office_saves_recover_rights_but_no_modern_vacancy_does() {
        let s = ready();
        let raw = crate::save::export_save(&s.state).unwrap();
        let mut v: serde_json::Value = serde_json::from_str(&raw).unwrap();
        let owner = |v: &serde_json::Value| {
            let state = crate::save::import_save(&v.to_string()).unwrap();
            serde_json::to_value(state).unwrap()["campaign"]["region"]["sites"][0]["authority"]
                .clone()
        };
        assert_eq!(owner(&v), "hero");
        v["campaign"]["region"]["sites"][0]["authority"] = serde_json::Value::Null;
        assert!(owner(&v).is_null());
        for site in v["campaign"]["region"]["sites"].as_array_mut().unwrap() {
            site.as_object_mut().unwrap().remove("authority");
        }
        v["chapter"] = v.as_object_mut().unwrap().remove("campaign").unwrap();
        assert_eq!(owner(&v), "hero");
    }
    fn ready() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        act(&mut s, Play);
        assert!(!s.apply(GameCommand::Campaign { action: Play }).accepted);
        act(&mut s, Restore);
        tick(&mut s, 500.);
        act(&mut s, Recruit);
        tick(&mut s, 300.);
        assert!(s.state.bubble.reach_from_base > 0);
        s
    }
    fn load(s: &Simulation) -> Simulation {
        Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
    }
    #[test]
    fn orders_limit_work_but_share_a_calendar() {
        let start = ready();
        let initial = start.state.campaign.as_ref().unwrap().world.elapsed;
        for orders in [Orders::Watch, Orders::Gather, Orders::Patrol] {
            let mut s = load(&start);
            s.state.campaign.as_mut().unwrap().orders = orders;
            away(&mut s);
            let restored = load(&s);
            let c = restored.state.campaign.as_ref().unwrap();
            assert!((c.world.elapsed - initial - 86_400.).abs() < 1e-6);
            assert!(
                (restored.state.clock_seconds - start.state.clock_seconds - c.last_offline).abs()
                    < 1e-6
            );
            assert!(c.last_offline < 28_800.);
            if orders == Orders::Watch {
                assert_eq!(c.last_offline, 45.);
                assert_eq!(c.last_patrols, 0);
            }
        }
    }

    #[test]
    fn one_absence_keeps_one_allowance_across_reload_and_rejection() {
        let original = ready();
        let mut whole = load(&original);
        away(&mut whole);
        let mut split = load(&original);
        for _ in 0..100 {
            split = load(&split);
            assert!(!split.apply(GameCommand::Campaign { action: Play }).accepted);
            assert!(
                split
                    .apply(GameCommand::RunOfflineCatchup {
                        elapsed_seconds: 864.
                    })
                    .accepted
            );
        }
        let c = split.state.campaign.as_ref().unwrap();
        let other = whole.state.campaign.as_ref().unwrap();
        assert_eq!(c.absence, other.absence);
        assert_eq!(c.last_offline, 45.);
        assert_eq!(c.ledger, other.ledger);
        assert_eq!(c.world.elapsed, other.world.elapsed);
        assert_eq!(c.authored, other.authored);
        assert_eq!(split.state.resources, whole.state.resources);
        tick(&mut split, 1.);
        away(&mut split);
        assert_eq!(
            split.state.campaign.unwrap().absence.id,
            other.absence.id + 1
        );
    }

    #[test]
    fn partial_watch_intervals_do_not_refill_work() {
        let mut s = ready();
        let start = s.state.clock_seconds;
        for dt in [60., 120., 3420.] {
            assert!(
                s.apply(GameCommand::RunOfflineCatchup {
                    elapsed_seconds: dt
                })
                .accepted
            );
        }
        let c = s.state.campaign.unwrap();
        assert_eq!(s.state.clock_seconds - start, 45.);
        assert_eq!(c.absence.elapsed, 3600.);
        assert_eq!(c.last_offline, 45.);
    }

    #[test]
    fn idle_cap_and_choir_persist() {
        let mut s = crossing::arrive(crossing::Command::Start);
        let arrival = s.state.clock_seconds;
        away(&mut s);
        assert_eq!(s.state.clock_seconds, arrival + 45.);
        assert!(s.state.resources.bassline > 4. && s.state.resources.bassline < 15.);
        let mut s = ready();
        act(&mut s, Overtone);
        let mut copy = load(&s);
        tick(&mut copy, 10.);
        assert!(copy.state.resources.harmonics > 0.);
        assert!(copy.state.resources.chorus > 0.);
    }
    #[test]
    fn chamber_does_not_spend_everything_while_idle() {
        let mut s = ready();
        let initial = s.state.resources.chorus;
        away(&mut s);
        assert!(s.state.resources.chorus >= initial);
        act(&mut s, Flywheel);
        act(&mut s, Gather);
        away(&mut s);
        assert!(s.state.resources.chorus >= 50.);
        assert!(s.state.resources.bassline >= 80.);
    }

    #[test]
    fn voluntary_tuning_keeps_memory_and_hero() {
        let mut s = ready();
        assert!(!s.apply(GameCommand::Campaign { action: Patrol }).accepted);
        for a in [Travel, Cross, Listen, Share, Flywheel, Patrol, ReserveMore] {
            act(&mut s, a);
        }
        away(&mut s);
        let c = s.state.campaign.as_ref().unwrap();
        assert!(c.last_patrols > 0);
        assert!(s.state.resources.bassline >= 40.);
        let memory = c.memory;
        let progress = s.state.hero_progress.clone();
        act(&mut s, Tune);
        let c = s.state.campaign.unwrap();
        assert_eq!(
            (c.memory, c.shared, c.cycle, c.orders),
            (memory, 1, 2, Orders::Watch)
        );
        assert_eq!(s.state.hero_progress, progress);
        assert_eq!(s.state.roster.total_crew, 2);
        assert!(c.tuning.busy());
    }
    #[test]
    fn new_settlements_come_from_the_crew_and_respect_the_vote() {
        for vote in [Stay, Charter, Seize] {
            let mut s = ready();
            for a in [Travel, Cross, Listen, Keep, Loft, Overtone] {
                act(&mut s, a);
            }
            let mut s = load(&s);
            assert_eq!(s.state.roster.total_crew, 4);
            act(&mut s, vote);
            assert_eq!(s.state.roster.total_crew, if vote == Stay { 4 } else { 2 });
            assert_eq!(
                s.state.roster.crew_by_role.values().sum::<u8>(),
                s.state.roster.total_crew
            );
            assert!(!s.apply(GameCommand::Campaign { action: Loft }).accepted);
            s.state.resources.stone = 24.;
            for _ in 0..3 {
                act(&mut s, Mastering(tuning::Command::Shelter));
            }
            act(&mut s, Tune);
            let c = s.state.campaign.unwrap();
            assert_eq!(c.allies, u32::from(vote == Charter));
            assert_eq!(c.rebellions, u32::from(vote == Seize));
            assert_eq!(
                s.state.crystal_circle.storage_level,
                u8::from(vote == Charter)
            );
            assert_eq!(c.decision, Some(vote));
        }
    }

    #[test]
    fn cave_fight_pauses_and_replays() {
        let mut s = ready();
        for a in [Travel, Descend] {
            act(&mut s, a);
        }
        while s.state.active_combat.is_none() {
            act(&mut s, Listen);
        }
        let mut copy = load(&s);
        for game in [&mut s, &mut copy] {
            act(game, Strike);
            act(game, Auto);
            let before = game.state.active_combat.clone();
            away(game);
            assert_eq!(game.state.active_combat, before);
            tick(game, 30.);
            assert!(game.state.active_combat.is_none());
        }
        assert_eq!(s.state.campaign, copy.state.campaign);
        assert_eq!(s.state.rng_seed, copy.state.rng_seed);
        assert!(s.state.campaign.unwrap().cargo >= 4);
    }
    #[test]
    fn tape_graph_branches_persist_and_reopen_on_a_new_cycle() {
        let mut s = ready();
        act(&mut s, Record { reel: 1, side: 1 });
        let before = s.state.campaign.as_ref().unwrap().memory;
        for action in [
            Record { reel: 1, side: 1 },
            Record { reel: 4, side: 0 },
            Record { reel: 2, side: 2 },
        ] {
            assert!(!s.apply(GameCommand::Campaign { action }).accepted);
        }
        assert_eq!(s.state.campaign.as_ref().unwrap().memory, before);
        for action in [
            Travel,
            Cross,
            Listen,
            Share,
            Loft,
            Stay,
            Record { reel: 4, side: 0 },
        ] {
            act(&mut s, action);
        }
        let mut s = load(&s);
        let h = &s.state.campaign.as_ref().unwrap().chronicle;
        assert!(h.open.contains(&2));
        assert!(!h.open.contains(&3));
        assert!(
            h.missing
                .iter()
                .any(|g| g.reel == 6 && g.key == chronicle::Metric::Side)
        );
        s.state.resources.stone = 24.;
        for _ in 0..3 {
            act(&mut s, Mastering(tuning::Command::Shelter));
        }
        act(&mut s, Tune);
        tick(&mut s, 120.);
        assert!(!s.state.campaign.as_ref().unwrap().tuning.busy());
        assert_eq!(s.state.roster.total_crew, 4);
        let h = &s.state.campaign.as_ref().unwrap().chronicle;
        assert_eq!(h.total, 2);
        let world = &s.state.campaign.as_ref().unwrap().world;
        assert_eq!(
            world
                .events
                .iter()
                .filter(|e| matches!(e.outcome, engine::Outcome::Recording(..)))
                .count(),
            2
        );
        let next = world
            .events
            .iter()
            .find(|e| matches!(e.outcome, engine::Outcome::Retuned(2)))
            .unwrap();
        assert!(next.cause.is_some());
        assert!(h.open.contains(&1) && h.open.contains(&13));
        act(&mut s, Record { reel: 13, side: 0 });
        away(&mut s);
        assert_eq!(s.state.campaign.unwrap().last_offline, 60.);
    }
    #[test]
    fn a_field_trip_excludes_other_travel_and_pays_only_once() {
        let mut s = ready();
        let i = s
            .state
            .hexes
            .iter()
            .position(|h| h.distance == 1 && h.state == HexVisualState::Stabilized)
            .unwrap();
        let walk = Field(field::Command::Walk {
            cell: i,
            exposed: false,
        });
        act(&mut s, walk);
        assert!(!s.apply(GameCommand::Campaign { action: Travel }).accepted);
        tick(&mut s, 59.);
        assert_eq!(s.state.hero_map, HexCoordState::base());
        tick(&mut s, 16.);
        let mut s = load(&s);
        assert_eq!(
            s.state.hero_map,
            HexCoordState::new(s.state.hexes[i].q, s.state.hexes[i].r)
        );
        away(&mut s);
        assert_eq!(s.state.campaign.as_ref().unwrap().memory, 1);
        assert!(s.state.roster.hero_assigned);
        assert!(!s.apply(GameCommand::Campaign { action: walk }).accepted);
        act(&mut s, Field(field::Command::Relay(i)));
        assert_eq!(s.state.campaign.as_ref().unwrap().field.powered, vec![i]);
        s.state.resources.chorus = 0.;
        s.campaign_sync();
        assert!(s.state.campaign.as_ref().unwrap().field.powered.is_empty());
    }
    #[test]
    fn bresme_uses_the_actual_road_and_rechecks_at_dispatch() {
        let mut sim = crossing::arrive(crossing::Command::Start);
        act(&mut sim, Play);
        act(&mut sim, Restore);
        let mut known = vec![];
        for (i, (q, r)) in [(0, 3), (1, 2), (2, 2), (3, 1), (4, 1), (5, 0), (6, 0)]
            .into_iter()
            .enumerate()
        {
            let id = sim.bresme_access().unwrap().path[i];
            assert_eq!((sim.state.hexes[id].q, sim.state.hexes[id].r), (q, r));
            known.push(id);
        }
        let offer = |s: &Simulation| {
            s.campaign_offers()
                .unwrap()
                .into_iter()
                .find(|o| o.action == Recruit)
                .unwrap()
                .enabled
        };
        for (stock, ring) in [(12., 0), (20., 1), (60., 2)] {
            sim.state.resources.bassline = stock;
            tick(&mut sim, 0.01);
            let road = sim.bresme_access().unwrap();
            assert_eq!(road.protected_steps, ring);
            assert!(!offer(&sim));
            assert!(
                !sim.apply(GameCommand::Campaign { action: Recruit })
                    .accepted
            );
        }
        let target = sim.bresme_access().unwrap().recruitment_bass;
        assert!(target <= sim.state.resources.bassline_cap);
        sim.state.resources.bassline = target;
        tick(&mut sim, 0.01);
        let access = sim.bresme_access().unwrap();
        assert_eq!(
            (access.hours, access.safe_limit, access.exposed_steps),
            (6., 3, 3)
        );
        assert!(offer(&sim));
        sim.state.hexes[known[2]].state = HexVisualState::Inactive;
        assert!(sim.state.bubble.reach_from_base >= 3);
        assert!(!offer(&sim));
        assert!(
            !sim.apply(GameCommand::Campaign { action: Recruit })
                .accepted
        );
        sim.campaign_sync();
        act(&mut sim, Recruit);
        assert!(!offer(&sim));
        tick(&mut sim, 3.);
        let mut sim = load(&sim);
        assert_eq!(sim.state.roster.total_crew, 0);
        tick(&mut sim, 3.);
        assert_eq!(sim.state.roster.total_crew, 2);
        // The small unfinished frontier falls first, then the third
        // ring. At 31s production has not yet covered the 12 spent.
        tick(&mut sim, 25.);
        assert!(!sim.bresme_access().unwrap().recruit_ready);
        assert!(!sim.apply(GameCommand::Campaign { action: Travel }).accepted);
        assert!(
            !sim.apply(GameCommand::Campaign {
                action: Depths(depths::Command::Enter(depths::Route::Drift))
            })
            .accepted
        );
        tick(&mut sim, 120.);
        let clock = sim.state.clock_seconds;
        act(&mut sim, Travel);
        assert_eq!(sim.state.hero_map, HexCoordState::survivor_cave());
        assert!((sim.state.clock_seconds - clock - 360.).abs() < 1e-8);
        let mut copy = load(&sim);
        assert!((copy.state.clock_seconds - sim.state.clock_seconds).abs() < 1e-8);
        act(&mut copy, Return);
        assert_eq!(copy.state.hero_map, HexCoordState::base());
        assert!((copy.state.clock_seconds - clock - 720.).abs() < 1e-8);
    }

    #[test]
    fn exposure_requires_consent_and_pauses_during_absence() {
        let mut s = ready();
        let i = s
            .state
            .hexes
            .iter()
            .position(|h| h.distance == 5 && h.state != HexVisualState::Blocked)
            .unwrap();
        assert!(
            !s.apply(GameCommand::Campaign {
                action: Field(field::Command::Walk {
                    cell: i,
                    exposed: false
                })
            })
            .accepted
        );
        act(
            &mut s,
            Field(field::Command::Walk {
                cell: i,
                exposed: true,
            }),
        );
        tick(&mut s, 4.);
        let before = s.state.campaign.as_ref().unwrap().field.walk.clone();
        away(&mut s);
        assert_eq!(s.state.campaign.as_ref().unwrap().field.walk, before);
        tick(&mut s, 1200.);
        assert!(s.state.roster.hero_assigned);
        assert!(!s.state.hero_survival.exposure.fatal);
    }
}
