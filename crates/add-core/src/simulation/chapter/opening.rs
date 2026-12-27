//! Studio Echo before the first crew. Only a fresh prologue enters here.
//! The Hero works the actual Crystal roles and builds the catalog projects.
//! The crossing replaces the legacy introduction's unrelated choice gates.
use super::*;
use crate::game_data::{
    CONSTRUCTION_REMOVING_MOSS, PROJECT_BUILD_FIRE_PIT, PROJECT_RESTORE_STUDIO,
    WORLD_ACTION_EXPLORE_BASE, WORLD_ACTION_INVESTIGATE_BASE,
};

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Investigate,
    Explore,
    Clean,
    GatherStone,
    Restore,
    Bass,
    Chorus,
    FirePit,
    Vibes,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Opening {
    pub voiced: bool,
    pub tended: bool,
    /// Both survivors cross together. Lock their quoted price for this run.
    pub invitation: f64,
}

impl Default for Opening {
    fn default() -> Self {
        Self {
            voiced: false,
            tended: false,
            invitation: recruit_cost_for_index(1) + recruit_cost_for_index(2),
        }
    }
}

pub(super) fn idle(s: &GameState) -> bool {
    s.active_world_action.is_none()
        && s.active_construction.is_none()
        && s.hero_survival.return_journey_seconds <= 0.
        && s.roster.hero_assigned
}

impl Opening {
    pub(super) fn ready(&self, s: &GameState) -> bool {
        idle(s)
            && self.tended
            && s.base.fire_pit_built
            && s.base.free_bunks >= 2
            && s.resources.vibes >= self.invitation
    }
}

impl Simulation {
    pub(super) fn opening_action(&mut self, command: Command) -> bool {
        use Command::*;
        let s = &self.state;
        let Some(c) = s.chapter.as_ref() else {
            return false;
        };
        let Some(opening) = c.opening.as_ref() else {
            return false;
        };
        if !idle(s)
            || self.hero_locked_by_survival()
            || c.discovery.run.is_some()
            || c.field.position.is_some()
            || c.field.walk.is_some()
            || c.crew_arrival > 0.
            || !matches!(c.scene, Scene::Arrival | Scene::Reply)
        {
            return false;
        }
        let clean = s.crystal_circle.removing_moss_completed;
        let assigned = |role: &str| s.roster.hero_role_id == role;
        match command {
            Investigate if !s.base.tutorial_investigated => {
                self.start_world_action(WORLD_ACTION_INVESTIGATE_BASE)
            }
            Explore if s.base.tutorial_investigated && !s.base.tutorial_explored => {
                self.start_world_action(WORLD_ACTION_EXPLORE_BASE)
            }
            Clean if s.base.tutorial_explored && !clean => {
                self.opening_build(CONSTRUCTION_REMOVING_MOSS)
            }
            GatherStone if clean && !s.base.fire_pit_built && !assigned(ROLE_SCAVENGE) => {
                self.set_hero_role(ROLE_SCAVENGE)
            }
            Restore if clean && !s.base.studio_restored => {
                self.opening_build(PROJECT_RESTORE_STUDIO)
            }
            Bass if clean && !assigned(ROLE_CRYSTAL_BASSLINE) => {
                self.set_hero_role(ROLE_CRYSTAL_BASSLINE)
            }
            Chorus if s.base.studio_restored && !assigned(ROLE_CRYSTAL_CHORUS) => {
                self.set_hero_role(ROLE_CRYSTAL_CHORUS);
                self.state
                    .chapter
                    .as_mut()
                    .unwrap()
                    .opening
                    .as_mut()
                    .unwrap()
                    .voiced = true;
            }
            FirePit
                if s.base.studio_restored
                    && opening.voiced
                    && s.resources.chorus >= 1.
                    && !s.base.fire_pit_built =>
            {
                self.opening_build(PROJECT_BUILD_FIRE_PIT)
            }
            Vibes if s.base.fire_pit_built && !assigned(ROLE_FIRE_PIT) => {
                self.set_hero_role(ROLE_FIRE_PIT);
                self.state
                    .chapter
                    .as_mut()
                    .unwrap()
                    .opening
                    .as_mut()
                    .unwrap()
                    .tended = true;
            }
            _ => return false,
        }
        if self.command_blocker.is_some() {
            return false;
        }
        self.chapter_sync();
        true
    }

    fn opening_build(&mut self, project: &str) {
        // A shortage must leave the scavenger working. Price and duration
        // come from the normal project, including construction speed perks.
        self.start_construction(project);
        if self.command_blocker.is_none() {
            self.set_hero_role(ROLE_CONSTRUCTION);
            let throughput = self.construction_worker_throughput();
            if let Some(job) = &mut self.state.active_construction {
                job.estimated_completion_seconds =
                    (throughput > 0.).then(|| job.total_work_seconds / throughput);
            }
        }
    }
}

pub(super) fn sync(s: &mut GameState) {
    let Some(c) = &mut s.chapter else { return };
    if c.opening.is_none() {
        return;
    }
    if s.base.studio_restored && c.scene == Scene::Arrival {
        c.scene = Scene::Reply;
    }
    if s.active_construction.is_none() && s.roster.hero_role_id == ROLE_CONSTRUCTION {
        s.roster.hero_role_id = ROLE_CRYSTAL_BASSLINE.into();
    }
}

pub(super) fn arrived(s: &mut GameState, c: &mut Chapter) {
    if c.opening.take().is_some() {
        s.recruitment.total_recruited_this_run = 2;
        s.recruitment.next_recruit_cost = recruit_cost_for_index(3);
        s.roster.hero_role_id = ROLE_CRYSTAL_BASSLINE.into();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use Command::*;
    fn act(s: &mut Simulation, action: Action) -> bool {
        s.apply(GameCommand::Chapter { action }).accepted
    }
    fn do_job(s: &mut Simulation, cmd: Command) {
        assert!(
            act(s, Action::Opening(cmd)),
            "{cmd:?} {:?} {:?} {:?}",
            s.state.base,
            s.state.resources,
            s.state.notes.last()
        );
    }
    fn tick(s: &mut Simulation, seconds: f64) {
        assert!(s.apply(GameCommand::Tick { seconds }).accepted);
    }
    fn reload(s: &Simulation) -> Simulation {
        Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
    }
    fn arrive() -> Simulation {
        use crossing::Command::*;
        let mut s = Simulation::new();
        for cmd in [Prologue, TurnPage, TurnPage, Direct] {
            assert!(act(&mut s, Action::Crossing(cmd)));
        }
        s
    }
    fn wait_idle(s: &mut Simulation) {
        for _ in 0..60 {
            if idle(&s.state) {
                return;
            }
            tick(s, 1.);
        }
        panic!(
            "job stalled: {:?} {:?} {:?}",
            s.state.active_world_action, s.state.active_construction, s.state.hero_survival
        );
    }
    fn uncover(s: &mut Simulation) {
        for cmd in [Investigate, Explore, Clean] {
            do_job(s, cmd);
            wait_idle(s);
        }
        assert!(s.state.crystal_circle.removing_moss_completed);
    }
    #[test]
    fn studio_does_not_skip_the_hero_jobs_or_charge_twice() {
        let mut s = arrive();
        assert!(!act(&mut s, Action::Opening(Explore)));
        assert!(!act(&mut s, Action::Opening(Clean)));
        do_job(&mut s, Investigate);
        assert!(!act(&mut s, Action::Opening(Investigate)));
        tick(&mut s, 2.);
        let mut s = reload(&s);
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        assert!(!s.state.base.tutorial_investigated);
        tick(&mut s, 4.);
        assert!(s.state.base.tutorial_investigated);
        assert!(!act(&mut s, Action::Restore));
        do_job(&mut s, Explore);
        tick(&mut s, 13.);
        assert!(s.state.base.tutorial_explored);
        assert!(!act(&mut s, Action::Opening(Clean)));
        tick(&mut s, 6.);
        do_job(&mut s, Clean);
        tick(&mut s, 5.);
        let mut s = reload(&s);
        wait_idle(&mut s);
        assert!(s.state.crystal_circle.removing_moss_completed);
        do_job(&mut s, GatherStone);
        tick(&mut s, 3.);
        assert!(!act(&mut s, Action::Opening(Restore)));
        assert!(s.hero_on_role(ROLE_SCAVENGE));
        tick(&mut s, 6.);
        let stone = s.state.resources.stone;
        do_job(&mut s, Restore);
        assert_eq!(s.state.resources.stone, stone - 600.);
        assert!(!act(&mut s, Action::Opening(Restore)));
        assert!(!act(&mut s, Action::Opening(Bass)));
        let mut s = reload(&s);
        wait_idle(&mut s);
        assert!(s.state.base.studio_restored);
        assert_eq!(s.state.chapter.as_ref().unwrap().scene, Scene::Reply);
        assert!(!act(&mut s, Action::Opening(FirePit)));
    }

    #[test]
    fn opening_jobs_are_local_and_the_legacy_shortcuts_stay_closed() {
        let mut s = arrive();
        for cmd in [
            GameCommand::SetHeroAssigned { assigned: false },
            GameCommand::StartWorldAction {
                action_id: WORLD_ACTION_INVESTIGATE_BASE.to_string(),
            },
            GameCommand::StartConstruction {
                option_id: PROJECT_BUILD_FIRE_PIT.to_string(),
            },
            GameCommand::RecruitFromSurvivorCave,
        ] {
            assert!(!s.apply(cmd).accepted);
        }
        let base = s.state.hexes.iter().position(|h| h.distance == 0).unwrap();
        let step = Action::Foot(roam::Command::Local {
            parent: base,
            from: 22,
            section: 21,
            exposed: false,
            limit: false,
        });
        do_job(&mut s, Investigate);
        assert!(!act(&mut s, step));
        wait_idle(&mut s);
        assert!(act(&mut s, step));
        do_job(&mut s, Explore);
        wait_idle(&mut s);
        do_job(&mut s, Clean);
        assert!(!act(&mut s, Action::Play));
        let mut s = reload(&s);
        s.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 7200.,
        });
        assert!(s.state.crystal_circle.removing_moss_completed);
        assert!(s.hero_on_role(ROLE_CRYSTAL_BASSLINE));
    }

    #[test]
    fn two_bunks_and_a_lit_path_for_the_first_crew() {
        let mut s = arrive();
        let start = s.state.clock_seconds;
        uncover(&mut s);
        do_job(&mut s, GatherStone);
        tick(&mut s, 9.);
        do_job(&mut s, Restore);
        wait_idle(&mut s);
        do_job(&mut s, Chorus);
        tick(&mut s, 12.);
        assert!(s.state.resources.chorus >= 1.);
        do_job(&mut s, GatherStone);
        tick(&mut s, 3.);
        do_job(&mut s, FirePit);
        wait_idle(&mut s);
        assert!(s.state.base.fire_pit_built);
        assert!(s.state.base.free_bunks >= 2);
        do_job(&mut s, Vibes);
        tick(&mut s, 220.);
        let mut s = reload(&s);
        let price = s
            .state
            .chapter
            .as_ref()
            .unwrap()
            .opening
            .as_ref()
            .unwrap()
            .invitation;
        assert!(s.state.resources.vibes > 25.);
        assert!(!act(&mut s, Action::Recruit));
        do_job(&mut s, Bass);
        tick(&mut s, 435.);
        assert!(s.bresme_access().unwrap().recruit_ready);
        let stock = s.state.resources.vibes;
        assert!(act(&mut s, Action::Recruit));
        assert_eq!(s.state.resources.vibes, stock - price);
        assert!(!act(&mut s, Action::Recruit));
        let mut s = reload(&s);
        tick(&mut s, 7.);
        assert_eq!(s.state.roster.total_crew, 2);
        assert!(s.state.chapter.as_ref().unwrap().opening.is_none());
        assert!(s.state.clock_seconds - start < 900.);
        assert!(act(&mut s, Action::Overtone));
        tick(&mut s, 20.);
        assert!(s.state.resources.harmonics > 0.);
    }
}
