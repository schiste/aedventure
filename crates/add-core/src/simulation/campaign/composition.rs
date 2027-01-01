//! Shared authored rule runtime. Spatial, economic and social facts are
//! borrowed from the real save. Only author-defined deviations are stored.
//! A rule is a transaction. Native commands use the ordinary campaign
//! dispatcher and cannot be supplied by a client or recursively compose.
use super::*;
mod society;
pub use society::Report;
use society::*;

struct Price(Option<Scene>, Action, u16, u16, Option<u8>, Gate, u16);
enum Gate {
    Always,
    Dormant,
    Manual,
    Automatic,
    BeforeCouncil,
    Perform,
    ChangeChoir,
    ChangeOvertone,
    Install,
    Expand,
    Polish,
    Watch,
    Gather,
    Patrol,
    Lower,
    Raise,
}

pub(super) fn prices(
    s: &GameState,
    c: &Campaign,
    road: u8,
    mut add: impl FnMut(Action, u16, u16, u8),
) {
    let crew = s.roster.total_crew > 0;
    let level = s.crystal_circle.storage_level;
    let patrol = crew && c.automation && c.memory > 0;
    for Price(scene, action, bass, chorus, ring, gate, extra) in OFFERS {
        if scene.is_some_and(|at| at != c.scene) {
            continue;
        }
        let allowed = match gate {
            Gate::Always => true,
            Gate::Dormant => c.opening.is_none(),
            Gate::Manual => !c.auto,
            Gate::Automatic => c.auto,
            Gate::BeforeCouncil => c.decision.is_none(),
            Gate::Perform => {
                s.roster.hero_assigned
                    && !opening::dormant(s)
                    && (c.opening.is_none() || opening::idle(s))
            }
            Gate::ChangeChoir | Gate::ChangeOvertone => {
                crew && c.town.departed_crew() == 0
                    && !c.town.manual_crew()
                    && c.overtone == matches!(gate, Gate::ChangeChoir)
            }
            Gate::Install => crew && !c.automation,
            Gate::Expand => crew && level < 4,
            Gate::Polish => crew && s.crystal_circle.field_polish_level < 10,
            Gate::Watch => crew && c.orders != Orders::Watch,
            Gate::Gather => crew && c.automation && c.orders != Orders::Gather,
            Gate::Patrol => patrol && c.orders != Orders::Patrol,
            Gate::Lower => patrol && c.reserve > 10,
            Gate::Raise => patrol && c.reserve < 80,
        };
        if allowed {
            add(
                *action,
                bass.saturating_add(extra.saturating_mul(level.into())),
                *chorus,
                ring.unwrap_or(road),
            )
        }
    }
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Record {
    pub revision: u32,
    #[serde(deserialize_with = "Record::read_values")]
    values: Vec<(u32, i32)>,
}
impl Record {
    // Pack order and the number of catch-up deliveries must not leak into
    // save bytes. Accept the old insertion order, but never ambiguous keys.
    fn read_values<'de, D: serde::Deserializer<'de>>(d: D) -> Result<Vec<(u32, i32)>, D::Error> {
        let mut rows = Vec::<(u32, i32)>::deserialize(d)?;
        rows.sort_unstable_by_key(|r| r.0);
        if rows.windows(2).any(|p| p[0].0 == p[1].0) {
            return Err(serde::de::Error::custom("duplicate world fact"));
        }
        Ok(rows)
    }
    pub(super) fn empty(&self) -> bool {
        self.revision == 0 && self.values.is_empty()
    }
    fn get(&self, key: u32, default: i32) -> i32 {
        self.values
            .binary_search_by_key(&key, |r| r.0)
            .map_or(default, |i| self.values[i].1)
    }
    fn put(&mut self, key: u32, v: i32) {
        match self.values.binary_search_by_key(&key, |r| r.0) {
            Ok(i) => self.values[i].1 = v,
            Err(i) => self.values.insert(i, (key, v)),
        }
    }
}

// These are stable authoring operations. A particular release's packs
// typically exercise only a subset.
#[allow(dead_code)]
#[derive(Clone, Copy)]
enum Fact {
    Local(u32, i32),
    Crew,
    Trust,
    Supplies,
    Stone,
    Memory,
    Bass,
    Chorus,
    Reach,
    Cycle,
    Journeys,
    Daylight,
    Weather,
    Season,
    Allies,
    Rebellions,
    Automation,
    Council,
    Population,
    HeroLevel,
    Q,
    R,
    Shifts,
    Elapsed,
    Studio,
    Gather,
    Patrol,
    Exposure,
}
#[allow(dead_code)]
enum Op {
    Number(i32),
    Read(Fact),
    Knows(u8, u32),
    Draw,
    Divide,
    Plus,
    Minus,
    Times,
    Min,
    Max,
    Eq,
    Ne,
    Lt,
    Gte,
    And,
    Or,
}
type Expr = &'static [Op];
#[allow(dead_code)]
enum Change {
    Add(Fact, Expr),
    Set(Fact, Expr),
    After(Fact, Expr),
    Teach(u8, u32, u32),
    Adapt(u8, u32),
}
type Words = [&'static str; 2];
struct Rule {
    id: &'static str,
    key: u32,
    title: Words,
    label: Words,
    story: Words,
    locked: Words,
    when: &'static [Expr],
    needs: &'static [Expr],
    changes: &'static [Change],
    repeat: bool,
    command: &'static str,
    location: Option<(i16, i16)>,
}
include!(concat!(env!("OUT_DIR"), "/world_rules.rs"));

fn fact(s: &GameState, c: &Campaign, f: Fact) -> i32 {
    use Fact::*;
    match f {
        Local(k, d) => c.authored.get(k, d),
        Crew => s.roster.total_crew.into(),
        Trust => c.town.trust.into(),
        Supplies => c.town.supplies as i32,
        Stone => s.resources.stone.floor() as i32,
        Memory => c.memory as i32,
        Bass => s.resources.bassline.floor() as i32,
        Chorus => s.resources.chorus.floor() as i32,
        Reach => s.bubble.reach_from_base.into(),
        Cycle => c.cycle as i32,
        Journeys => c.journeys as i32,
        Daylight | Weather | Season => {
            let forecast = c
                .world
                .forecast(horizon::grid::id(s.hero_map).unwrap_or_default(), 0.);
            match f {
                Daylight => forecast.daylight as i32,
                Weather => forecast.weather as i32,
                _ => forecast.season as i32,
            }
        }
        Allies => c.allies as i32,
        Rebellions => c.rebellions as i32,
        Automation => c.automation as i32,
        Council => c.decision.is_some() as i32,
        Population => c.town.population() as i32,
        HeroLevel => s.hero_progress.drummer_level.into(),
        Q => s.hero_map.q.into(),
        R => s.hero_map.r.into(),
        Shifts => c.town.shifts as i32,
        Elapsed => c.world.elapsed.floor() as i32,
        Studio => career::on_site(s, c) as i32,
        Gather => (c.orders == Orders::Gather) as i32,
        Patrol => (c.orders == Orders::Patrol) as i32,
        Exposure => (s.hero_survival.viral_load_ratio * 100.).floor() as i32,
    }
}
fn eval(s: &GameState, c: &Campaign, expr: Expr) -> Option<i32> {
    use Op::*;
    let mut stack = [0i32; 16];
    let mut n = 0;
    for op in expr {
        let v = match *op {
            Number(x) => x,
            Read(f) => fact(s, c, f),
            Knows(u8::MAX, m) => {
                (0..c.town.population()).any(|i| c.town.methods_at(i) & m != 0) as i32
            }
            Knows(i, m) => ((c.town.methods_at(i as usize) & m) != 0) as i32,
            _ => {
                if n < 2 {
                    return None;
                }
                n -= 2;
                let (a, b) = (stack[n], stack[n + 1]);
                match op {
                    Draw if b > 0 => (draw(a as u32) % b as u32) as i32,
                    Divide => a.checked_div(b)?,
                    Plus => a.checked_add(b)?,
                    Minus => a.checked_sub(b)?,
                    Times => a.checked_mul(b)?,
                    Min => a.min(b),
                    Max => a.max(b),
                    Eq => (a == b) as i32,
                    Ne => (a != b) as i32,
                    Lt => (a < b) as i32,
                    Gte => (a >= b) as i32,
                    And => (a != 0 && b != 0) as i32,
                    Or => (a != 0 || b != 0) as i32,
                    _ => return None,
                }
            }
        };
        *stack.get_mut(n)? = v;
        n += 1;
    }
    (n == 1).then_some(stack[0])
}
fn matches_all(s: &GameState, c: &Campaign, exprs: &[Expr]) -> bool {
    exprs.iter().all(|e| eval(s, c, e).is_some_and(|x| x != 0))
}
fn apply_changes(s: &mut GameState, c: &mut Campaign, rule: &Rule) -> Option<()> {
    use Fact::*;
    for step in rule.changes {
        if let Change::Adapt(target, method) = *step {
            let site = COMMUNITIES
                .iter()
                .find(|site| Some(site.at) == rule.location && site.method == method)?;
            site.exchange(c, target)?;
            continue;
        }
        if let Change::Teach(i, m, teacher) = *step {
            if teacher != 0 {
                let site = COMMUNITIES
                    .iter()
                    .find(|site| Some(site.at) == rule.location && site.method == m)?;
                site.demonstrate(c, i, teacher, rule.key)?;
                continue;
            }
            if (i == u8::MAX || c.town.methods_at(i as usize) & m == 0)
                && !c.town.story_lesson(i, m, rule.key)
            {
                return None;
            }
            continue;
        }
        let (target, value) = match *step {
            Change::Set(f, e) => (f, eval(s, c, e)?),
            Change::After(f, e) => {
                let t = eval(s, c, e)?;
                if t < 1 {
                    return None;
                }
                (f, (c.world.elapsed.ceil() as i32).checked_add(t)?)
            }
            Change::Add(f, e) => (f, fact(s, c, f).checked_add(eval(s, c, e)?)?),
            _ => return None,
        };
        if value < 0 {
            return None;
        }
        match target {
            Local(k, _) => c.authored.put(k, value),
            Memory => c.memory = value as u32,
            Supplies if value <= 240 => {
                let next = value as u32;
                if let Some(price) = c.town.supplies.checked_sub(next) {
                    engine::Charge::reserve(&mut c.town.supplies, price, 0)?.settle();
                } else {
                    c.town.supplies = next;
                }
            }
            Trust if value <= 100 => c.town.trust = value as u8,
            Stone | Bass | Chorus => {
                let r = &mut s.resources;
                let (stock, cap) = match target {
                    Stone => (&mut r.stone, r.stone_cap),
                    Bass => (&mut r.bassline, r.bassline_cap),
                    _ => (&mut r.chorus, r.chorus_cap),
                };
                let delta = f64::from(value) - stock.floor();
                if *stock + delta > cap {
                    return None;
                }
                *stock += delta;
                if matches!(target, Bass) {
                    r.lifetime_spent += (-delta).max(0.)
                }
            }
            _ => return None,
        }
    }
    c.authored.revision = c.authored.revision.checked_add(1)?;
    if !rule.repeat {
        c.authored.put(rule.key, 1)
    }
    Some(())
}
impl Rule {
    fn visible(&self, s: &GameState, c: &Campaign) -> bool {
        (self.repeat || c.authored.get(self.key, 0) == 0)
            && match self.location {
                None => career::on_site(s, c),
                Some((q, r)) => s.hero_map.q == q && s.hero_map.r == r,
            }
            && matches_all(s, c, self.when)
    }
}
#[derive(Serialize)]
pub struct Choice {
    id: &'static str,
    key: u32,
    revision: u32,
    title: Words,
    story: Words,
    label: Words,
    enabled: bool,
}
// Decode through the same Value deserializer used for saves. Keeping a second
// specialization of the entire command graph in WASM would inflate the download.
fn native(raw: &str) -> Option<Action> {
    let value: serde_json::Value = serde_json::from_str(raw).ok()?;
    serde_json::from_value(value).ok()
}
pub(in crate::simulation) fn observe(s: &mut GameState, action: Action) {
    static BINDINGS: std::sync::OnceLock<Vec<Action>> = std::sync::OnceLock::new();
    let bindings = BINDINGS.get_or_init(|| {
        OBSERVERS
            .iter()
            .map(|(raw, _, _)| native(raw).expect("validated action"))
            .collect()
    });
    for (i, &(_, fact, tests)) in OBSERVERS.iter().enumerate() {
        if bindings[i] != action {
            continue;
        }
        let Some(c) = s.campaign.as_ref() else { return };
        if let Fact::Local(key, initial) = fact
            && matches_all(s, c, tests)
        {
            let next = c.authored.get(key, initial).saturating_add(1);
            s.campaign.as_mut().unwrap().authored.put(key, next);
        }
    }
}
impl Simulation {
    fn available_for_rules(&self) -> Option<&Campaign> {
        let s = &self.state;
        let c = s.campaign.as_ref()?;
        if self.crossing_active()
            || opening::dormant(s)
            || c.tuning.busy()
            || c.recorder.busy()
            || c.tenant.busy()
            || c.depths.active()
            || c.discovery.run.is_some()
            || c.horizon.busy()
            || c.field.walk.is_some()
            || s.hero_survival.exposure.fatal
            || s.hero_survival.forced_return.is_some()
            || s.hero_survival.return_journey_seconds > 0.
            || s.active_world_action.is_some()
            || s.active_combat.is_some()
        {
            return None;
        }
        Some(c)
    }
    pub fn story_choices(&self) -> Vec<Choice> {
        let Some(c) = self.available_for_rules() else {
            return vec![];
        };
        RULES
            .iter()
            .filter(|r| r.visible(&self.state, c))
            .map(|r| {
                let enabled = matches_all(&self.state, c, r.needs) && self.try_rule(r).is_some();
                Choice {
                    id: r.id,
                    key: r.key,
                    revision: c.authored.revision,
                    title: r.title,
                    story: r.story,
                    label: if enabled { r.label } else { r.locked },
                    enabled,
                }
            })
            .collect()
    }
    fn try_rule(&self, r: &Rule) -> Option<Simulation> {
        let mut next = self.clone();
        next.command_blocker = None;
        let mut c = next.state.campaign.take()?;
        apply_changes(&mut next.state, &mut c, r)?;
        next.state.campaign = Some(c);
        if !r.command.is_empty() {
            next.campaign_sync();
            let action = native(r.command)?;
            if matches!(
                action,
                Action::Compose(..) | Action::Begin | Action::Crossing(_)
            ) {
                return None;
            }
            next.campaign_action(action);
            if next.command_blocker.is_some() {
                return None;
            }
            observe(&mut next.state, action);
        }
        Some(next)
    }
    pub(super) fn compose(&mut self, key: u32, revision: u32) -> Option<()> {
        let c = self.available_for_rules()?;
        if c.authored.revision != revision {
            return None;
        }
        let r = RULES.iter().find(|r| r.key == key)?;
        if !r.visible(&self.state, c) || !matches_all(&self.state, c, r.needs) {
            return None;
        }
        *self = self.try_rule(r)?;
        if r.command.is_empty() {
            self.campaign_sync();
        }
        Some(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn world_facts_are_order_independent_even_when_loading_an_old_record() {
        let mut r: Record = serde_json::from_str(r#"{"values":[[9,17],[2,-1]]}"#).unwrap();
        assert_eq!(r.get(2, 0), -1);
        assert_eq!(r.get(7, 14), 14);
        r.put(9, 18);
        r.put(4, 3);
        assert_eq!(r.values, [(2, -1), (4, 3), (9, 18)]);
        assert!(serde_json::from_str::<Record>(r#"{"values":[[7,1],[9,0],[7,2]]}"#).is_err());
    }

    #[test]
    fn every_native_binding_deserializes() {
        for raw in RULES
            .iter()
            .map(|r| r.command)
            .chain(OBSERVERS.iter().map(|o| o.0))
            .filter(|s| !s.is_empty())
        {
            let a = native(raw).unwrap();
            assert!(!matches!(
                a,
                Action::Compose(..) | Action::Begin | Action::Crossing(_)
            ));
        }
    }
}
