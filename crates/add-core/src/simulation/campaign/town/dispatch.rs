//! The Fire Pit dispatches Crystal workers, never the Hero or yard families.
//! Deployed listening posts receive Chorus over the same protected routes
//! walked on the 3 km map. A camp cannot make its own route safe.
use super::super::engine::tasks;
use super::super::{crossing, field::Routes, road};
use super::{Campaign, Clockwork, GameState, Town};
use crate::game_data::{
    EXPEDITION_FAR_RUINS_PROBE, EXPEDITION_LOCAL_SCAVENGE_SWEEP, EXPEDITION_SURVIVOR_CAVE_WATCH,
    ExpeditionTargetDef, ROLE_CRYSTAL_BASSLINE, ROLE_CRYSTAL_CHORUS, ROLE_CRYSTAL_HARMONICS,
    expedition_target_def,
};
use crate::state::{ExpeditionReport, HexCoordState, HexVisualState};
use serde::{Deserialize, Serialize};

mod company;
mod guides;
mod returns;
#[cfg(test)]
mod tests;

const TEMPORARY: f64 = 0.025;
const PERMANENT: f64 = 0.012;
const HOUR: f64 = crate::exposure::GAME_HOUR_SECONDS;
const EPS: f64 = 0.000001;
const ALL: [Target; 3] = [Target::Local, Target::Watch, Target::Ruins];

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Target {
    #[default]
    Local,
    Watch,
    Ruins,
}

impl Target {
    fn def(self) -> &'static ExpeditionTargetDef {
        expedition_target_def(match self {
            Self::Local => EXPEDITION_LOCAL_SCAVENGE_SWEEP,
            Self::Watch => EXPEDITION_SURVIVOR_CAVE_WATCH,
            Self::Ruins => EXPEDITION_FAR_RUINS_PROBE,
        })
        .expect("stable expedition target")
    }
    fn forward(self) -> bool {
        self != Self::Local
    }
    fn lifespan(self) -> f64 {
        (self.def().duration_seconds + 2. * HOUR * f64::from(self.def().required_bubble_reach)) * 2.
            + 60.
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Deploy(Target),
    Refit(Target),
    Power(Target),
    Send {
        target: Target,
        extra: bool,
        team: Team,
    },
    Prepare {
        target: Target,
        extra: bool,
        members: [Option<u8>; 3],
    },
    Assemble {
        target: Target,
        members: [Option<u8>; 3],
        carriers: u32,
    },
    Lead(guides::Brief),
    Recall(Target),
    Rescue {
        target: Target,
        job: u32,
    },
    Repeat {
        target: Target,
        count: u8,
    },
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct Team {
    bass: u8,
    chorus: u8,
    harmonics: u8,
    free: u8,
    members: [Option<u8>; 3],
}
impl Team {
    fn size(self) -> u16 {
        [self.bass, self.chorus, self.harmonics, self.free]
            .into_iter()
            .map(u16::from)
            .sum()
    }
    fn take(mut self, count: u16, keep_harmonics: bool) -> Self {
        let mut left = count;
        let mut borrow = |available: &mut u8| {
            *available = u16::from(*available).min(left) as u8;
            left -= u16::from(*available);
        };
        borrow(&mut self.free);
        if keep_harmonics {
            // At the outer edge, preserve the field multiplier and a singer.
            // Removing the only Synth can immediately black out the route.
            borrow(&mut self.bass);
            let mut spare = self.chorus.saturating_sub(1);
            borrow(&mut spare);
            borrow(&mut self.harmonics);
            self.chorus = self.chorus.min(1);
            borrow(&mut self.chorus);
            self.chorus += spare;
        } else {
            // Near home it is more useful to keep the choir on duty.
            borrow(&mut self.harmonics);
            borrow(&mut self.bass);
            borrow(&mut self.chorus);
        }
        self
    }
    fn staff(self, s: &mut GameState, returning: bool) {
        for (role, n) in [
            (ROLE_CRYSTAL_BASSLINE, self.bass),
            (ROLE_CRYSTAL_CHORUS, self.chorus),
            (ROLE_CRYSTAL_HARMONICS, self.harmonics),
        ] {
            if n == 0 {
                continue;
            }
            let workers = s.roster.crew_by_role.entry(role.into()).or_default();
            *workers = if returning {
                workers.saturating_add(n)
            } else {
                workers.saturating_sub(n)
            };
        }
    }
}

fn available(s: &GameState, t: &Town) -> Team {
    let counts = t.band.available_staff();
    let all: u16 = counts.iter().map(|n| u16::from(*n)).sum();
    let classic = s
        .expeditions
        .active_jobs
        .iter()
        .fold(0u16, |n, j| n.saturating_add(j.assigned_crew));
    let here = u16::from(s.roster.total_crew)
        .saturating_sub(classic)
        .saturating_sub(t.departed_crew());
    let assigned = Team {
        bass: counts[0],
        chorus: counts[1],
        harmonics: counts[2],
        free: counts[3],
        members: [None; 3],
    };
    if all > here {
        Team::default()
    } else {
        assigned
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Price {
    stone: u16,
    water: u16,
    echo_shards: u16,
    signal_scrap: u16,
    harmonic_residue: u16,
    supplies: u32,
    gears: u32,
    notes: u32,
    chorus: u16,
}
impl Price {
    fn new(target: Target, refit: bool) -> Self {
        if refit {
            Self {
                stone: 300,
                water: 2,
                echo_shards: 3,
                signal_scrap: 3,
                harmonic_residue: 2,
                supplies: 6,
                gears: 4,
                notes: 5,
                chorus: 8,
            }
        } else {
            let distant = target == Target::Ruins;
            Self {
                stone: if distant { 160 } else { 80 },
                water: u16::from(distant),
                echo_shards: 1,
                signal_scrap: 1,
                harmonic_residue: u16::from(distant),
                supplies: if distant { 4 } else { 2 },
                gears: 1,
                notes: 0,
                chorus: 4,
            }
        }
    }
    fn affordable(self, s: &GameState, t: &Town) -> bool {
        let m = &s.resonance.materials;
        s.resources.stone >= f64::from(self.stone)
            && s.resources.water >= f64::from(self.water)
            && m.echo_shards >= self.echo_shards
            && m.signal_scrap >= self.signal_scrap
            && m.harmonic_residue >= self.harmonic_residue
            && t.supplies >= self.supplies
            && t.gears >= self.gears
            && t.notes >= self.notes
            && s.resources.chorus >= f64::from(self.chorus) + 1.
    }
    fn pay(self, s: &mut GameState, t: &mut Town) {
        let m = &mut s.resonance.materials;
        s.resources.stone -= f64::from(self.stone);
        s.resources.water -= f64::from(self.water);
        m.echo_shards -= self.echo_shards;
        m.signal_scrap -= self.signal_scrap;
        m.harmonic_residue -= self.harmonic_residue;
        t.supplies -= self.supplies;
        t.gears -= self.gears;
        t.notes -= self.notes;
        s.resources.chorus -= f64::from(self.chorus);
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Lock {
    Exposure,
    Crew,
    Slots,
    Packs,
    Post,
    Cover,
    Power,
    Paused,
    Whistle,
    Clockwork,
    Watch,
    Stores,
    Timer,
    Busy,
    Fire,
}

#[derive(Debug, Copy, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Offer {
    team: Team,
    count: u16,
    supplies: u32,
    duration: f64,
    hold: Option<Lock>,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
enum Reason {
    #[default]
    Home,
    Manual,
    Cover,
    Power,
    Expired,
}
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Last {
    #[serde(default)]
    team: Team,
    #[serde(default)]
    missed_bass_rate: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    investigation: Option<u16>,
    reason: Reason,
    report: ExpeditionReport,
    revealed: Vec<usize>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    brief: Option<guides::Brief>,
    stopped: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Job {
    #[serde(default)]
    rescued: bool,
    id: u32,
    team: Team,
    extra: bool,
    duration: f64,
    remaining: f64,
    reason: Reason,
    /// Snapshot of outward progress when recalled. No advancing it on the way home.
    fraction: f64,
    resting: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    brief: Option<guides::Brief>,
    repeats: u8,
}

impl tasks::Timed for Job {
    const EPS: f64 = super::dispatch::EPS;
    fn remaining(&mut self) -> &mut f64 {
        &mut self.remaining
    }
}
impl Job {
    fn fraction(&self) -> f64 {
        tasks::fraction(self.duration.max(1.), self.remaining)
    }
    fn lag(&self) -> f64 {
        let fraction = self.fraction();
        let rounded = if fraction < 0.05 {
            fraction
        } else {
            (fraction * 4.).ceil() / 4.
        };
        60. + rounded * self.duration
    }
    fn running(&self) -> bool {
        self.reason == Reason::Home && !self.resting
    }
    fn recall(&mut self, reason: Reason) {
        if !self.running() {
            return;
        }
        self.fraction = self.fraction();
        self.remaining = self.lag();
        self.reason = reason;
        self.repeats = 0;
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Route {
    deployed: bool,
    permanent: bool,
    paused: bool,
    lifetime: f64,
    job: Option<Job>,
    last: Option<Last>,
    completed: u32,

    // The following fields are calculated from the same world as the Hero.
    target: Target,
    cell: Option<usize>,
    ring: u8,
    steps: u8,
    covered: bool,
    online: bool,
    upkeep: f64,
    next_upkeep: f64,
    lifespan: f64,
    price: Price,
    lock: Option<Lock>,
    offers: [Offer; 2],
    #[serde(skip_serializing_if = "Option::is_none")]
    draft: Option<guides::Draft>,
    recall: f64,
    fraction: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub(super) struct Desk {
    routes: [Route; 3],
    slots: u8,
    company_seats: u8,
    available: u16,
    away: u16,
    automation: bool,
    candidates: Vec<u8>,
}
impl Desk {
    pub(super) fn hidden(&self) -> bool {
        self.slots == 0
    }
    fn uncommitted(&self) -> bool {
        self.routes.iter().filter(|r| r.job.is_some()).count() < usize::from(self.slots)
    }
    pub(super) fn boundary(&self) -> f64 {
        self.routes
            .iter()
            .flat_map(|r| {
                [
                    r.deployed.then_some(r.lifetime),
                    r.job.as_ref().map(|j| j.remaining),
                ]
            })
            .flatten()
            .filter(|t| *t > EPS)
            .fold(f64::INFINITY, f64::min)
    }
}

impl Town {
    pub(crate) fn departed_crew(&self) -> u16 {
        self.dispatch
            .routes
            .iter()
            .filter_map(|r| r.job.as_ref())
            .map(|j| j.team.size())
            .sum()
    }

    /// The field is absent throughout shutdown. Retain the anchors and
    /// remaining lifetimes, but never charge a disconnected post.
    pub(in crate::simulation::campaign) fn silence_posts(&mut self) {
        for route in &mut self.dispatch.routes {
            if route.deployed {
                route.online = false;
                route.covered = false;
            }
        }
    }

    pub(crate) fn outpost_upkeep(&self) -> f64 {
        self.dispatch
            .routes
            .iter()
            .filter(|r| r.online && r.deployed)
            .map(|r| if r.permanent { PERMANENT } else { TEMPORARY })
            .sum()
    }

    pub(crate) fn resting_at_post(&self, s: &GameState) -> bool {
        self.resting_at(s, s.hero_map)
    }

    pub(crate) fn resting_at(&self, s: &GameState, at: HexCoordState) -> bool {
        !s.roster.hero_assigned
            && self.dispatch.routes.iter().any(|r| {
                r.deployed
                    && r.online
                    && r.cell.and_then(|i| s.hexes.get(i)).is_some_and(|h| {
                        at == HexCoordState::new(h.q, h.r) && h.state == HexVisualState::Stabilized
                    })
            })
    }
}

fn offer(s: &GameState, t: &Town, route: &Route, extra: bool) -> Offer {
    let target = route.target;
    let count = target.def().required_crew + u16::from(extra);
    let supplies = target as u32 + u32::from(extra);
    let mut team = available(s, t).take(
        count,
        target == Target::Ruins || t.dispatch.routes[2].online,
    );
    team.members = t
        .band
        .fill(team.free, team.bass, team.chorus, team.harmonics);
    let support = (f64::from(s.resonance.expedition_support_level)
        * crate::simulation::RESONANCE_SUPPORT_DURATION_REDUCTION_PER_LEVEL)
        .min(crate::simulation::RESONANCE_SUPPORT_DURATION_REDUCTION_CAP);
    let chamber = if s
        .resonance
        .station_specializations
        .get(crate::game_data::STATION_RESONANCE_CHAMBER)
        == Some(&crate::state::StationSpecializationPathState::Field)
    {
        crate::simulation::STATION_SPECIALIZATION_FIELD_DURATION_BONUS
    } else {
        0.
    };
    let duration = f64::from(route.steps) * 2. * HOUR
        + target.def().duration_seconds
            * (1. - support - chamber).clamp(0.4, 1.)
            * if extra { 0.75 } else { 1. };
    let hold = terms(t, route, team, count, supplies, duration).or_else(|| {
        let rules = super::rules();
        team.members
            .iter()
            .flatten()
            .any(|&id| {
                t.band
                    .person(id)
                    .is_some_and(|p| p.exposure.saturating_add(rules.strain) >= rules.exposure_cap)
            })
            .then_some(Lock::Exposure)
    });
    Offer {
        team,
        count,
        supplies,
        duration,
        hold,
    }
}

fn terms(
    t: &Town,
    route: &Route,
    team: Team,
    count: u16,
    supplies: u32,
    duration: f64,
) -> Option<Lock> {
    if route.job.is_some() {
        Some(Lock::Busy)
    } else if !route.online {
        Some(if !route.deployed {
            Lock::Post
        } else if !route.covered {
            Lock::Cover
        } else if route.paused {
            Lock::Paused
        } else {
            Lock::Power
        })
    } else if route.deployed && !route.permanent && route.lifetime + EPS < duration {
        Some(Lock::Timer)
    } else if !t.dispatch.uncommitted() {
        Some(Lock::Slots)
    } else if team.size() < count || team.members.iter().flatten().count() < usize::from(count) {
        Some(Lock::Crew)
    } else if t.supplies < supplies {
        Some(Lock::Packs)
    } else {
        None
    }
}

fn project_post(s: &GameState, c: &Campaign, t: &Town, r: &Route) -> Option<Lock> {
    if !r.target.forward() || r.permanent {
        return None;
    }
    let support = &r.target.def().support;
    if support.requires_studio_restored && !s.base.studio_restored
        || support.requires_fire_pit && !s.base.fire_pit_built && c.opening.is_some()
    {
        return Some(Lock::Fire);
    }
    if !c.inventory.contains(super::evening::WHISTLE) {
        return Some(Lock::Whistle);
    }
    if r.target == Target::Ruins && t.dispatch.routes[1].completed == 0 {
        return Some(Lock::Watch);
    }
    if !r.covered {
        return Some(Lock::Cover);
    }
    if r.deployed && !t.dispatch.automation {
        return Some(Lock::Clockwork);
    }
    if !r.price.affordable(s, t) {
        return Some(Lock::Stores);
    }
    None
}

pub(super) fn refresh(s: &GameState, c: &Campaign, t: &mut Town) {
    t.dispatch.away = t.departed_crew();
    t.dispatch.company_seats = if t.band.expanded() { company::SEATS } else { 0 };
    t.dispatch.available = available(s, t).size();
    t.dispatch.candidates = t.band.candidates();
    t.dispatch.slots = 1 + u8::from(t.tech.contains(&Clockwork));
    t.dispatch.automation =
        t.tech.contains(&Clockwork) && c.inventory.contains(super::evening::GAUGE);
    let path = crossing::corridor(s);
    let safe = road::sheltered(&path, s);
    let mut routes = None;
    for target in ALL {
        let index = target as usize;
        let mut r = std::mem::take(&mut t.dispatch.routes[index]);
        r.target = target;
        r.ring = target.def().required_bubble_reach;
        r.cell = path.get(usize::from(r.ring)).copied();
        r.steps = r.ring;
        r.covered = !target.forward();
        if target.forward()
            && let Some(i) = r.cell
        {
            let h = &s.hexes[i];
            if h.state == HexVisualState::Stabilized
                && s.discovered_cells.contains(&HexCoordState::new(h.q, h.r))
            {
                r.covered = safe >= r.ring;
                if !r.covered {
                    let tree = routes.get_or_insert_with(|| Routes::from_base(&s.hexes, false));
                    if let Some(p) = tree.as_ref().and_then(|tree| tree.path(i)) {
                        r.covered = true;
                        r.steps = p.len().saturating_sub(1) as u8;
                    }
                }
            }
        }
        r.upkeep = if r.permanent { PERMANENT } else { TEMPORARY };
        r.next_upkeep = if r.deployed { PERMANENT } else { TEMPORARY };
        r.online = !target.forward()
            || (r.deployed
                && !r.paused
                && r.covered
                && s.resources.chorus > EPS
                && (r.permanent || r.lifetime > EPS));
        r.lifespan = target.lifespan();
        r.price = Price::new(target, r.deployed);
        r.lock = project_post(s, c, t, &r);
        if let Some(j) = r.job.as_mut() {
            if !r.online {
                j.recall(if !r.deployed {
                    Reason::Expired
                } else if !r.covered {
                    Reason::Cover
                } else {
                    Reason::Power
                })
            }
            r.recall = if j.running() { j.lag() } else { 0. };
            r.fraction = if j.running() {
                j.fraction()
            } else {
                j.fraction
            };
        } else {
            r.recall = 0.;
            r.fraction = 0.;
        }
        r.offers = [offer(s, t, &r, false), offer(s, t, &r, true)];
        r.draft = r.draft.and_then(|d| {
            guides::compose(
                s,
                t,
                &r,
                d.brief.extra,
                d.brief.team.members,
                d.brief.carriers.map(|x| x.roster),
            )
        });
        t.dispatch.routes[index] = r;
    }
}

pub(super) fn sync(s: &GameState, c: &mut Campaign) {
    let mut t = std::mem::take(&mut c.town);
    refresh(s, c, &mut t);
    c.town = t;
}

fn new_job(s: &mut GameState, plan: Offer, extra: bool, repeats: u8) -> Job {
    let id = s.expeditions.next_job_id;
    s.expeditions.next_job_id = id.saturating_add(1);
    Job {
        rescued: false,
        id,
        team: plan.team,
        extra,
        duration: plan.duration,
        remaining: plan.duration,
        reason: Reason::Home,
        fraction: 0.,
        resting: false,
        brief: None,
        repeats,
    }
}

pub(super) fn issue(s: &mut GameState, c: &Campaign, t: &mut Town, cmd: Command) -> bool {
    use Command::*;
    refresh(s, c, t);
    match cmd {
        Deploy(target) | Refit(target) => {
            let i = target as usize;
            let r = &t.dispatch.routes[i];
            if !target.forward()
                || r.permanent
                || r.deployed != matches!(cmd, Refit(_))
                || r.lock.is_some()
            {
                return false;
            }
            r.price.pay(s, t);
            let r = &mut t.dispatch.routes[i];
            r.deployed = true;
            r.paused = false;
            r.permanent = matches!(cmd, Refit(_));
            r.lifetime = if r.permanent { 0. } else { r.lifespan };
        }
        Power(target) => {
            let r = &mut t.dispatch.routes[target as usize];
            if !target.forward() || !r.deployed || r.job.is_some() {
                return false;
            }
            r.paused = !r.paused;
        }
        Send {
            target,
            extra,
            team,
        } => {
            let r = &mut t.dispatch.routes[target as usize];
            let plan = r.offers[usize::from(extra)];
            if plan.hold.is_some() || plan.team != team {
                return false;
            }
            return tasks::schedule(
                &mut r.job,
                t.supplies >= plan.supplies,
                plan.duration,
                || {
                    t.supplies -= plan.supplies;
                    team.staff(s, false);
                    let job = new_job(s, plan, extra, 0);
                    job.depart(&mut t.band);
                    job
                },
            );
        }
        Prepare {
            target,
            extra,
            members,
        } => return guides::prepare(s, t, target, extra, members, None),
        Assemble {
            target,
            members,
            carriers,
        } => return guides::prepare(s, t, target, true, members, Some(carriers)),
        Lead(seal) => return guides::commit(s, t, seal),
        Rescue { target, job } => {
            let Some(j) = &mut t.dispatch.routes[target as usize].job else {
                return false;
            };
            if j.id != job
                || j.rescued
                || j.resting
                || j.reason == Reason::Home
                || j.remaining <= 0.
                || t.supplies < 2
            {
                return false;
            }
            t.supplies -= 2;
            j.remaining *= 0.5;
            j.rescued = true;
        }
        Recall(target) => {
            let Some(j) = &mut t.dispatch.routes[target as usize].job else {
                return false;
            };
            if !j.running() {
                return false;
            }
            j.recall(Reason::Manual);
        }
        Repeat { target, count } => {
            let Some(j) = &mut t.dispatch.routes[target as usize].job else {
                return false;
            };
            if count > 3 || (count != 0 && (!j.running() || !t.dispatch.automation)) {
                return false;
            }
            j.repeats = count;
        }
    }
    true
}
