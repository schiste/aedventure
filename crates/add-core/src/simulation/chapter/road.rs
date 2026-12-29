//! The authored Bresme road uses the same hex indices as field orders.
//! A distant patch lit by a relay is not a continuous route to the Studio.
use super::{Chapter, GameState, Scene, Simulation, crossing};
use crate::exposure::GAME_HOUR_SECONDS;
use crate::state::{
    HexCoordState, HexVisualState, REACH_OBJECTIVE_TARGET, RECRUITMENT_RANGE_TILES,
};
use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Access {
    pub path: Vec<usize>,
    pub protected_steps: u8,
    pub exposed_steps: u8,
    pub safe_limit: u8,
    pub required_ring: u8,
    pub recruit_ready: bool,
    pub travel_ready: bool,
    pub seconds: f64,
    pub crew_seconds: f64,
    pub hours: f64,
    pub next_bass: f64,
    pub recruitment_bass: f64,
}

pub(super) fn sheltered(path: &[usize], state: &GameState) -> u8 {
    path.iter()
        .take_while(|&&i| state.hexes[i].state == HexVisualState::Stabilized)
        .count()
        .saturating_sub(1) as u8
}

pub(crate) fn at_caves(c: &Chapter) -> bool {
    (c.depths.active() && c.field.position.is_none() && !c.horizon.outside())
        || matches!(
            c.scene,
            Scene::Threshold | Scene::Cistern | Scene::Gallery | Scene::Fight | Scene::Archive
        )
}

impl Simulation {
    pub fn bresme_access(&self) -> Option<Access> {
        let s = &self.state;
        let c = s.chapter.as_ref()?;
        let path = crossing::corridor(s);
        let distance = s.objectives.survivor_cave_distance;
        let protected_steps = sheltered(&path, s);
        let exposed_steps = distance.saturating_sub(protected_steps);
        let hours = self.balance().travel.hex_crossing_game_minutes / 60.;
        let normal_hours = self.balance().survival.normal_human_exposure_game_hours;
        // A step that would use the last of a survivor's endurance is lethal.
        let safe_limit =
            RECRUITMENT_RANGE_TILES.min(((normal_hours / hours).ceil() as u8).saturating_sub(1));
        let required_ring = REACH_OBJECTIVE_TARGET.max(distance.saturating_sub(safe_limit));
        let recruit_ready =
            path.len() == usize::from(distance) + 1 && protected_steps >= required_ring;
        let seconds = f64::from(distance) * hours * GAME_HOUR_SECONDS;
        let survival = &s.hero_survival;
        // Price the entire return as exposed in case reserves fall while
        // underground. Never strand a player for accepting an expedition.
        let margin = (1. - survival.viral_load_ratio) * self.hero_outside_time_seconds_0_to_1();
        let travel_ready = recruit_ready
            && !survival.exposure.fatal
            && (survival.exposure.proving_restore_available
                || margin > seconds + f64::from(exposed_steps) * hours * GAME_HOUR_SECONDS);
        let per_bass = self.balance().bubble.field_k_base
            * self.field_k_multiplier()
            * s.power.field_multiplier;
        let cost = |n: u8| {
            c.field.costs.iter().take(usize::from(n) + 1).sum::<f64>() / per_bass.max(f64::EPSILON)
        };
        Some(Access {
            path,
            protected_steps,
            exposed_steps,
            safe_limit,
            required_ring,
            recruit_ready,
            travel_ready,
            seconds,
            crew_seconds: self.balance().recruitment.recruit_travel_seconds,
            hours: seconds / GAME_HOUR_SECONDS,
            next_bass: cost(s.bubble.stabilized_ring.saturating_add(1)),
            recruitment_bass: cost(required_ring),
        })
    }

    /// Chapter journeys resolve as turns. As on the first crossing the
    /// player pays time and exposure on departure from EACH source hex.
    /// No accelerated Studio income or unattended attacks accrue on a turn.
    pub(super) fn walk_bresme(&mut self, outbound: bool) {
        let mut path = crossing::corridor(&self.state);
        if !outbound {
            path.reverse();
        }
        let step = self.balance().travel.hex_crossing_game_minutes * GAME_HOUR_SECONDS / 60.;
        for leg in path.windows(2) {
            let from = &self.state.hexes[leg[0]];
            self.state.hero_map = HexCoordState::new(from.q, from.r);
            self.progress_chapter_journey(step);
            self.state.clock_seconds += step;
            let to = &self.state.hexes[leg[1]];
            let (q, r) = (to.q, to.r);
            self.state.hero_map = HexCoordState::new(q, r);
            self.reveal_hero_vision_at(q, r);
        }
    }
}
