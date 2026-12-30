//! Personal focus is distinct from a work order. The first Studio jobs
//! teach duties for free. Once the first pair arrives the Hero can choose
//! a standing Crystal class and learn perks, retaining them through tuning.
use super::{Chapter, GameState, Simulation, opening, road};
use crate::game_data::{ROLE_CRYSTAL_BASSLINE, ROLE_CRYSTAL_CHORUS, ROLE_CRYSTAL_HARMONICS};
use crate::state::HexCoordState;
use serde::{Deserialize, Serialize};

#[derive(Debug, Default, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Band {
    #[default]
    Drummer,
    Vocalist,
    Synth,
}
impl Band {
    pub(super) fn role(self) -> &'static str {
        match self {
            Self::Drummer => ROLE_CRYSTAL_BASSLINE,
            Self::Vocalist => ROLE_CRYSTAL_CHORUS,
            Self::Synth => ROLE_CRYSTAL_HARMONICS,
        }
    }
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Focus(Band),
    Perk(Perk),
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Perk {
    Scavenger,
    SteadyHands,
    CrystalAttuned,
    FieldMedic,
}
impl Perk {
    fn id(self) -> &'static str {
        match self {
            Self::Scavenger => "perk.scavenger",
            Self::SteadyHands => "perk.steady_hands",
            Self::CrystalAttuned => "perk.crystal_attuned",
            Self::FieldMedic => "perk.field_medic",
        }
    }
}
#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Career {
    pub focus: Band,
    pub changes: u32,
    pub rest: f64,
    pub grace: f64,
}
impl Career {
    pub fn hidden(&self) -> bool {
        self == &Self::default()
    }
    pub fn tick(&mut self, dt: f64) {
        self.rest = (self.rest - dt).max(0.);
        self.grace = (self.grace - dt).max(0.);
    }
    fn can_change(&self) -> bool {
        self.rest <= 0. || self.grace > 0.
    }
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    pub stationed: bool,
    pub changeable: Vec<Band>,
    pub points: u16,
    pub next: f64,
    pub factor: f64,
    pub endurance: f64,
    pub recovery: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub escape: Option<super::escape::Advice>,
    pub available: Vec<Perk>,
}

pub(super) fn on_site(s: &GameState, c: &Chapter) -> bool {
    s.roster.total_crew > 0
        && s.roster.hero_assigned
        && s.active_world_action.is_none()
        && s.hero_survival.return_journey_seconds <= 0.
        && c.crew_arrival <= 0.
        && !s.hero_survival.exposure.fatal
        && s.hero_survival.forced_return.is_none()
        && c.field.position.is_none()
        && c.field.walk.is_none()
        && !c.horizon.outside()
        && c.discovery.run.is_none()
        && !c.depths.active()
        && !road::at_caves(c)
        && !c.tenant.busy()
        && s.hero_map == HexCoordState::base()
}
pub(super) fn resume(s: &mut GameState) {
    let Some(c) = &s.chapter else { return };
    if !on_site(s, c) {
        return;
    }
    use crate::game_data::{ROLE_CONSTRUCTION, ROLE_SCAVENGE, ROLE_WATER};
    if s.active_construction.is_some() {
        if s.roster.hero_role_id != ROLE_CONSTRUCTION {
            s.roster.hero_role_id = ROLE_CONSTRUCTION.into()
        }
        return;
    }
    if s.roster.hero_role_id == ROLE_SCAVENGE
        || (s.roster.hero_role_id == ROLE_WATER && s.resources.water < s.resources.water_cap)
    {
        return;
    }
    if c.career.changes == 0
        && !matches!(
            s.roster.hero_role_id.as_str(),
            ROLE_WATER | ROLE_CONSTRUCTION
        )
    {
        return;
    }
    let band = c.career.focus;
    if (band == Band::Vocalist && !s.base.studio_restored)
        || (band == Band::Synth && !s.base.resonance_chamber_built)
    {
        return;
    }
    if s.roster.hero_role_id != band.role() {
        s.roster.hero_role_id = band.role().into();
    }
}
impl Simulation {
    pub fn career_offer(&self) -> Option<Offer> {
        let s = &self.state;
        let c = s.chapter.as_ref()?;
        if self.crossing_active() || opening::dormant(s) {
            return None;
        }
        let stationed = on_site(s, c) && opening::idle(s);
        let changeable = [Band::Drummer, Band::Vocalist, Band::Synth]
            .into_iter()
            .filter(|&b| {
                stationed
                    && c.career.can_change()
                    && b != c.career.focus
                    && self.role_available(b.role())
            })
            .collect();
        let points = self.perk_points_available();
        let available = [
            Perk::Scavenger,
            Perk::SteadyHands,
            Perk::CrystalAttuned,
            Perk::FieldMedic,
        ]
        .into_iter()
        .filter(|p| {
            stationed
                && points > 0
                && !self.has_perk(p.id())
                && crate::game_data::perk_def(p.id())
                    .is_some_and(|d| d.requires.iter().all(|id| self.has_perk(id)))
        })
        .collect();
        Some(Offer {
            stationed,
            changeable,
            points,
            available,
            next: self.xp_to_next_level(self.hero_total_level()),
            factor: self.hero_band_multiplier(),
            endurance: self.hero_outside_time_seconds_0_to_1(),
            recovery: self.hero_recovery_time_seconds_1_to_0(),
            escape: self.escape_advice(),
        })
    }
    pub(super) fn career_action(&mut self, cmd: Command) -> bool {
        let Some(o) = self.career_offer() else {
            return false;
        };
        match cmd {
            Command::Focus(band) if o.changeable.contains(&band) => {
                let focus = &mut self.state.chapter.as_mut().unwrap().career;
                focus.focus = band;
                focus.grace = if focus.changes == 0 { 10. } else { 0. };
                focus.rest = 180.;
                focus.changes = focus.changes.saturating_add(1);
                self.set_hero_role(band.role());
            }
            Command::Perk(p) if o.available.contains(&p) => self.acquire_perk(p.id()),
            _ => return false,
        }
        true
    }
}
#[cfg(test)]
mod tests {
    use super::super::{Action, crossing};
    use super::*;
    use crate::GameCommand;
    fn act(s: &mut Simulation, action: Action) -> bool {
        s.apply(GameCommand::Chapter { action }).accepted
    }
    fn ready() -> Simulation {
        let mut s = crossing::arrive(crossing::Command::Start);
        assert!(act(&mut s, Action::Play));
        assert!(act(&mut s, Action::Restore));
        s.apply(GameCommand::Tick { seconds: 500. });
        assert!(act(&mut s, Action::Recruit));
        s.apply(GameCommand::Tick { seconds: 300. });
        s
    }
    fn choose(s: &mut Simulation, command: Command) -> bool {
        act(s, Action::Career(command))
    }
    #[test]
    fn one_free_correction_never_restarts_on_reload() {
        use Band::*;
        let mut s = ready();
        assert!(choose(&mut s, Command::Focus(Vocalist)));
        assert!(!choose(&mut s, Command::Focus(Vocalist)));
        s.apply(GameCommand::Tick { seconds: 9. });
        let mut s = Simulation::from_state(s.into_state());
        assert!(choose(&mut s, Command::Focus(Synth)));
        assert!(!choose(&mut s, Command::Focus(Drummer)));
        s.apply(GameCommand::Tick { seconds: 179. });
        assert!(!choose(&mut s, Command::Focus(Drummer)));
        s.apply(GameCommand::Tick { seconds: 1. });
        assert!(choose(&mut s, Command::Focus(Drummer)));
        assert_eq!(s.state.roster.hero_role_id, ROLE_CRYSTAL_BASSLINE);
    }
    #[test]
    fn skill_tree_uses_real_points_and_untuned_perks() {
        let mut s = ready();
        s.grant_track_xp(crate::game_data::HeroTrack::Drummer, 500.);
        let points = s.perk_points_available();
        assert!(!choose(&mut s, Command::Perk(Perk::CrystalAttuned)));
        assert!(choose(&mut s, Command::Perk(Perk::SteadyHands)));
        assert!(!choose(&mut s, Command::Perk(Perk::SteadyHands)));
        assert!(choose(&mut s, Command::Perk(Perk::CrystalAttuned)));
        let old = s.state.chapter.take();
        s.chapter_start(old, None, None);
        assert_eq!(s.perk_points_available(), points - 2);
        assert!(s.has_perk("perk.crystal_attuned"));
    }
}
