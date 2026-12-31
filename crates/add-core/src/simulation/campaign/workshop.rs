//! The first pair can reopen the old production floor. Jobs here are
//! real Studio jobs. There is one order book, set of stores and power
//! allocator for the campaign, offline progress and the original simulation.
use super::*;
use crate::game_data::{DurationDef, STATION_CRYSTAL_CIRCLE};
use StationSpecializationPathState as Path;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Duty(Duty),
    Make(Plan),
    Power { room: Room, on: bool },
    Path { room: Room, path: Path },
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Duty {
    Band,
    Stone,
    Water,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Room {
    Circle,
    Chamber,
    Console,
    Bench,
    Booth,
}
impl Room {
    fn id(self) -> &'static str {
        match self {
            Self::Circle => STATION_CRYSTAL_CIRCLE,
            Self::Chamber => STATION_RESONANCE_CHAMBER,
            Self::Console => STATION_MIX_CONSOLE,
            Self::Bench => STATION_WORKSHOP,
            Self::Booth => STATION_RESEARCH_BOOTH,
        }
    }
    fn paths(self) -> Vec<Path> {
        let mut ps = vec![Path::Balanced];
        if self == Room::Bench {
            ps.push(Path::Extraction)
        } else {
            ps.push(Path::Conversion)
        }
        if self == Room::Chamber {
            ps.push(Path::Field)
        }
        ps
    }
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Plan {
    BuildBench,
    BuildConsole,
    BuildBooth,
    Bunks,
    Plumbing,
    Staging,
    Relay,
    Calibrate,
    Balance,
    Tools,
    Condenser,
    Routing,
    Study,
    Overtone,
    Carrier,
    Lattice,
    Attune,
}
use Plan::*;
impl Plan {
    fn id(self) -> &'static str {
        match self {
            BuildBench => "project.build_workshop",
            BuildConsole => "project.build_mix_console",
            BuildBooth => "project.build_research_booth",
            Bunks => "project.expand_bunks",
            Plumbing => "project.safe_water_systems",
            Staging => "project.expedition_staging",
            Relay => "project.prepare_loudspeakers",
            Calibrate => "recipe.resonance_field_calibration",
            Balance => "recipe.mix_signal_balancing",
            Tools => "recipe.workshop_builder_tools",
            Condenser => "recipe.workshop_water_condensers",
            Routing => "recipe.research_chorus_routing",
            Study => "recipe.research_harmonic_study",
            Overtone => "resonance.recipe.bassline_overtone",
            Carrier => "resonance.recipe.chorus_carrier",
            Lattice => "resonance.recipe.harmonic_lattice",
            Attune => "resonance.recipe.field_attunement",
        }
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub present: bool,
    pub duty: Duty,
    pub can_draw: bool,
    pub jobs: Vec<Quote>,
    pub rooms: Vec<Machine>,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Quote {
    pub plan: Plan,
    pub room: Option<Room>,
    pub price: Vec<(&'static str, f64)>,
    pub level: Option<u16>,
    pub time: f64,
    pub remaining: Option<f64>,
    pub limit: Option<Limit>,
}
#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Limit {
    Away,
    Busy,
    Dark,
    Stock,
    Done,
}
#[derive(Debug, Serialize)]
pub struct Machine {
    pub room: Room,
    pub switch: bool,
    pub cost: f64,
    pub on: bool,
    pub powered: bool,
    pub path: Path,
    pub paths: Vec<Path>,
}
impl Simulation {
    fn shop_price(&self, cost: CostDef) -> Option<(Vec<(&'static str, f64)>, bool)> {
        match cost {
            CostDef::Upfront {
                resource_id,
                amount,
            } => Some((
                vec![(resource_id, amount)],
                self.can_afford(resource_id, amount),
            )),
            CostDef::UpfrontBundle { costs } => Some((
                costs.iter().map(|p| (p.item_id, p.amount)).collect(),
                costs.iter().all(|p| self.can_afford_cost_item(p)),
            )),
            _ => None,
        }
    }
    fn shop_quote(&self, plan: Plan, present: bool, rooms: &[Machine]) -> Option<Quote> {
        let id = plan.id();
        let s = &self.state;
        let mut q = Quote {
            plan,
            room: None,
            price: vec![],
            level: None,
            time: 0.,
            remaining: None,
            limit: None,
        };
        let funded;
        let busy;
        if let Some(def) = construction_option_def(id) {
            let frame = match plan {
                BuildBench => Some(Room::Bench),
                BuildBooth => Some(Room::Booth),
                BuildConsole => Some(Room::Console),
                _ => None,
            };
            if let Some(room) = frame
                && s.campaign.as_ref()?.tuning.holds(room)
            {
                return None;
            }
            if !self.requirements_met(def.requirements) {
                return None;
            }
            (q.price, funded) = self.shop_price(def.cost)?;
            // One builder, the hero. An unstaffed job pauses until they return.
            let efficiency = (self.crew_efficiency_multiplier()
                * s.hero_survival.work_efficiency_multiplier)
                .max(0.01);
            q.time = self.construction_duration(def) / efficiency;
            if let Some(job) = s.active_construction.as_ref().filter(|j| j.option_id == id) {
                q.remaining = Some(job.remaining_work_seconds / efficiency);
            }
            busy = s.active_construction.is_some();
            q.level = match plan {
                Bunks => Some(s.base.bunks_capacity),
                Staging => Some(s.crystal_circle.field_polish_level.into()),
                Relay => Some(s.processing.research_chorus_routing_level.into()),
                Plumbing => Some(s.processing.workshop_water_condensers_level.into()),
                _ => None,
            };
            // Alternate projects feed the same upgrade tracks as processing.
            if matches!(plan, Relay | Plumbing) && q.level >= Some(5)
                || plan == Staging && q.level >= Some(10)
                || plan == Bunks && s.base.bunks_capacity >= 255
            {
                q.limit = Some(Limit::Done)
            }
            if plan == Plumbing
                && s.processing
                    .active_jobs
                    .get(STATION_WORKSHOP)
                    .is_some_and(|j| j.recipe_id == Condenser.id())
                || plan == Relay
                    && s.processing
                        .active_jobs
                        .get(STATION_RESEARCH_BOOTH)
                        .is_some_and(|j| j.recipe_id == Routing.id())
            {
                q.limit = Some(Limit::Busy)
            }
        } else {
            let station;
            if let Some(def) = processing_recipe_def(id) {
                if !self.requirements_met(def.requirements) {
                    return None;
                }
                station = def.station_id;
                (q.price, funded) = self.shop_price(def.cost)?;
                let level = self.processing_track_level_for_recipe(id);
                q.level = Some(level.into());
                if level >= def.max_level {
                    q.limit = Some(Limit::Done)
                }
                if s.active_construction.as_ref().is_some_and(|j| {
                    plan == Condenser && j.option_id == Plumbing.id()
                        || plan == Routing && j.option_id == Relay.id()
                }) {
                    q.limit = Some(Limit::Busy)
                }
                q.time = match def.duration {
                    DurationDef::Fixed { seconds } => seconds,
                    DurationDef::CrystalLevelScaled {
                        track,
                        base_seconds,
                        per_level_seconds,
                    } => {
                        base_seconds
                            + f64::from(self.crystal_track_level(track)) * per_level_seconds
                    }
                };
                q.remaining = s
                    .processing
                    .active_jobs
                    .get(station)
                    .filter(|j| j.recipe_id == id)
                    .map(|j| j.remaining_work_seconds)
            } else {
                let def = resonance_recipe_def(id)?;
                station = def.station_id;
                q.time = self.resonance_recipe_duration_seconds(def);
                q.price = def
                    .costs
                    .iter()
                    .map(|p| (p.material_id, f64::from(p.amount)))
                    .collect();
                funded = def
                    .costs
                    .iter()
                    .all(|p| self.resonance_material_amount(p.material_id) >= p.amount);
                q.level = Some(match plan {
                    Overtone => s.resonance.tuning.bassline_level,
                    Carrier => s.resonance.tuning.chorus_level,
                    Lattice => s.resonance.tuning.harmonics_level,
                    Attune => s.resonance.expedition_support_level,
                    _ => return None,
                });
                if q.level == Some(u16::MAX) {
                    q.limit = Some(Limit::Done)
                }
                q.remaining = s
                    .resonance
                    .active_jobs
                    .get(station)
                    .filter(|j| j.recipe_id == id)
                    .map(|j| j.remaining_work_seconds)
            }
            let m = rooms.iter().find(|m| m.room.id() == station)?;
            q.room = Some(m.room);
            if !m.powered && q.limit.is_none() {
                q.limit = Some(Limit::Dark)
            }
            busy = s.processing.active_jobs.contains_key(station)
                || s.resonance.active_jobs.contains_key(station);
        }
        if q.limit.is_none() {
            q.limit = if !present {
                Some(Limit::Away)
            } else if busy {
                Some(Limit::Busy)
            } else if !funded {
                Some(Limit::Stock)
            } else {
                None
            };
        }
        Some(q)
    }
    pub fn workshop_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if self.crossing_active()
            || c.opening.is_some()
            || !s.base.studio_restored
            || s.roster.total_crew == 0
            || c.crew_arrival > 0.
        {
            return None;
        }
        let present = career::on_site(s, c);
        let duty = match s.roster.hero_role_id.as_str() {
            ROLE_WATER => Duty::Water,
            ROLE_SCAVENGE => Duty::Stone,
            _ => Duty::Band,
        };
        let can_draw = self.role_available(ROLE_WATER) && s.resources.water < s.resources.water_cap;
        let rooms = [
            Room::Chamber,
            Room::Bench,
            Room::Console,
            Room::Booth,
            Room::Circle,
        ]
        .into_iter()
        .filter_map(|room| {
            let def = station_def(room.id())?;
            if !self.requirements_met(def.requirements) {
                return None;
            }
            let st = s.stations.get(room.id())?;
            Some(Machine {
                room,
                switch: def.manual_power,
                cost: def.chorus_upkeep_per_second,
                on: st.requested_enabled,
                powered: st.is_powered,
                path: self.station_specialization(room.id()),
                paths: room.paths(),
            })
        })
        .collect::<Vec<_>>();
        let jobs = [
            BuildBench,
            BuildConsole,
            BuildBooth,
            Bunks,
            Plumbing,
            Staging,
            Relay,
            Calibrate,
            Balance,
            Tools,
            Condenser,
            Routing,
            Study,
            Overtone,
            Carrier,
            Lattice,
            Attune,
        ]
        .into_iter()
        .filter_map(|p| self.shop_quote(p, present, &rooms))
        .collect();
        Some(Offer {
            present,
            duty,
            can_draw,
            jobs,
            rooms,
        })
    }
    pub(super) fn workshop_action(&mut self, cmd: Command) -> bool {
        let Some(o) = self.workshop_offer().filter(|o| o.present) else {
            return false;
        };
        match cmd {
            Command::Duty(duty) if self.state.active_construction.is_none() && duty != o.duty => {
                let role = match duty {
                    Duty::Water if o.can_draw => ROLE_WATER,
                    Duty::Band => self.state.campaign.as_ref().unwrap().career.focus.role(),
                    Duty::Stone => ROLE_SCAVENGE,
                    _ => return false,
                };
                if !self.role_available(role) {
                    return false;
                }
                self.set_hero_role(role);
            }
            Command::Make(plan) if o.jobs.iter().any(|q| q.plan == plan && q.limit.is_none()) => {
                if construction_option_def(plan.id()).is_some() {
                    self.start_construction(plan.id());
                    if self.state.active_construction.is_none() {
                        return false;
                    }
                    self.set_hero_role(ROLE_CONSTRUCTION);
                } else if processing_recipe_def(plan.id()).is_some() {
                    self.start_processing(plan.id())
                } else {
                    self.start_resonance_recipe(plan.id())
                }
            }
            Command::Power { room, on }
                if o.rooms
                    .iter()
                    .any(|m| m.room == room && m.switch && m.on != on) =>
            {
                self.set_station_enabled(room.id(), on)
            }
            Command::Path { room, path }
                if o.rooms
                    .iter()
                    .any(|m| m.room == room && m.path != path && m.paths.contains(&path)) =>
            {
                self.set_station_specialization(room.id(), path)
            }
            _ => return false,
        }
        true
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    fn try_act(s: &mut Simulation, command: Command) -> bool {
        s.apply(GameCommand::Campaign {
            action: Action::Workshop(command),
        })
        .accepted
    }
    fn do_act(s: &mut Simulation, command: Command) {
        assert!(
            try_act(s, command),
            "{command:?} rejected {:?} {:?}",
            s.state.base,
            s.workshop_offer()
        )
    }
    fn tick(s: &mut Simulation, seconds: f64) {
        s.apply(GameCommand::Tick { seconds });
    }
    fn ready() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(s.workshop_offer().is_none());
        assert!(!try_act(&mut s, Command::Duty(Duty::Stone)));
        for action in [Action::Play, Action::Restore, Action::Recruit] {
            assert!(s.apply(GameCommand::Campaign { action }).accepted);
            tick(&mut s, 300.);
        }
        assert!(s.workshop_offer().is_some(), "{:?}", s.state.base);
        s
    }
    fn funded() -> Simulation {
        let mut s = ready();
        assert!(s.state.base.water_collection_unlocked);
        do_act(&mut s, Command::Duty(Duty::Stone));
        let before = s.state.resources.stone;
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 40.,
        });
        assert_eq!(before, s.state.resources.stone);
        tick(&mut s, 35.);
        assert!(s.state.resources.stone >= 420.);
        do_act(&mut s, Command::Duty(Duty::Water));
        let before = s.state.resources.water;
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 40.,
        });
        assert_eq!(before, s.state.resources.water);
        tick(&mut s, 120.);
        assert!(s.state.resources.water >= 2.);
        s
    }
    #[test]
    fn resources_are_spent_once_and_orders_survive_reloads() {
        let mut s = funded();
        let initial = s.state.resources.stone;
        do_act(&mut s, Command::Make(BuildBench));
        assert_eq!(initial - s.state.resources.stone, 260.);
        assert!(!try_act(&mut s, Command::Make(BuildBench)));
        assert!(!try_act(&mut s, Command::Duty(Duty::Water)));
        assert!(!try_act(&mut s, Command::Make(Tools)));
        let mut s = Simulation::from_state(s.into_state());
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 80.,
        });
        assert!(s.state.base.workshop_built);
        assert_ne!(s.state.roster.hero_role_id, ROLE_CONSTRUCTION);
        assert!(!try_act(&mut s, Command::Make(BuildBench)));
        do_act(&mut s, Command::Make(Condenser));
        assert!(!try_act(&mut s, Command::Make(Plumbing)));
        assert!(!try_act(&mut s, Command::Make(Tools)));
        do_act(
            &mut s,
            Command::Power {
                room: Room::Bench,
                on: false,
            },
        );
        tick(&mut s, 60.);
        assert_eq!(s.state.processing.workshop_water_condensers_level, 0);
        do_act(
            &mut s,
            Command::Power {
                room: Room::Bench,
                on: true,
            },
        );
        tick(&mut s, 60.);
        assert_eq!(s.state.processing.workshop_water_condensers_level, 1);
        do_act(
            &mut s,
            Command::Path {
                room: Room::Bench,
                path: Path::Extraction,
            },
        );
        assert!(!try_act(
            &mut s,
            Command::Path {
                room: Room::Bench,
                path: Path::Field
            }
        ));
        assert_eq!(s.expedition_material_reward(1), 2);
    }
    #[test]
    fn no_remote_labour_and_every_recipe_has_a_live_quote() {
        let mut s = ready();
        s.state.roster.hero_assigned = false;
        assert!(!try_act(&mut s, Command::Duty(Duty::Stone)));
        assert!(!try_act(
            &mut s,
            Command::Power {
                room: Room::Chamber,
                on: true
            }
        ));
        s.state.roster.hero_assigned = true;
        assert!(s.state.base.water_collection_unlocked);
        s.state.base.mix_console_built = true;
        s.state.base.workshop_built = true;
        s.state.base.research_booth_built = true;
        s.campaign_sync();
        let o = s.workshop_offer().unwrap();
        assert_eq!(o.rooms.len(), 5);
        assert_eq!(o.jobs.len(), 14, "{o:?}");
        assert!(!try_act(&mut s, Command::Make(Overtone)));
        s.state.resonance.materials.echo_shards = 12;
        s.state.resonance.materials.signal_scrap = 12;
        do_act(
            &mut s,
            Command::Path {
                room: Room::Circle,
                path: Path::Conversion,
            },
        );
        do_act(&mut s, Command::Make(Overtone));
        assert_eq!(
            s.state.resonance.active_jobs[STATION_CRYSTAL_CIRCLE].total_work_seconds,
            36.
        );
        tick(&mut s, 37.);
        assert_eq!(s.state.resonance.tuning.bassline_level, 1);
    }
}
