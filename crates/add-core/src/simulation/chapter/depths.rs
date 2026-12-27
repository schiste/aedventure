//! Optional Bresme crawl. The chapter retains its Studio scene while the
//! Hero is out. Both manual and delegated runs use the same turns.
use super::{Chapter, GameState, Scene};
use serde::{Deserialize, Serialize};

mod maze;
use maze::CELLS;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Enter(Route),
    Equip(Gear),
    Move(usize),
    Strike,
    Guard,
    Burst,
    Heal,
    Sound,
    Auto,
    Manual,
    Withdraw,
    Bank,
    Deeper,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Route {
    Drift,
    Bells,
    Well,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Gear {
    Mallet,
    Cloak,
    Flask,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Tile {
    Wall,
    Floor,
    Fork,
    Gate,
    Cache,
    Spring,
    Trap,
    Rat,
    Bat,
    Open,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Note {
    Arrive,
    Sound,
    Fork,
    Cache,
    Spring,
    Trap,
    Ambush,
    Strike,
    Guard,
    Burst,
    Heal,
    Kill,
    Clear,
    Locked,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
enum Outcome {
    #[default]
    None,
    Bank,
    Withdraw,
    Defeat,
    Scar,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
struct Relics {
    mallet: u8,
    cloak: u8,
    flask: u8,
}

impl Relics {
    fn rank(&mut self, gear: Gear) -> &mut u8 {
        match gear {
            Gear::Mallet => &mut self.mallet,
            Gear::Cloak => &mut self.cloak,
            Gear::Flask => &mut self.flask,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Fight {
    kind: Tile,
    hp: u32,
    max_hp: u32,
    round: u32,
    incoming: u32,
}

impl Fight {
    fn new(kind: Tile, depth: u32) -> Self {
        let base = match kind {
            Tile::Rat => 11,
            Tile::Bat => 15,
            _ => 26,
        };
        let hp = base + (depth - 1) * (base / 4);
        let mut fight = Self {
            kind,
            hp,
            max_hp: hp,
            round: 0,
            incoming: 0,
        };
        fight.intent(depth);
        fight
    }

    fn intent(&mut self, depth: u32) {
        let pattern = match self.kind {
            Tile::Rat => [3, 6, 2],
            Tile::Bat => [3, 3, 7],
            _ => [4, 9, 6],
        };
        self.incoming = pattern[(self.round % 3) as usize] + 2 * (depth - 1);
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Run {
    route: Route,
    seed: u32,
    depth: u32,
    board: Vec<Tile>,
    seen: Vec<bool>,
    trail: Vec<bool>,
    position: usize,
    hp: u32,
    max_hp: u32,
    attack: u32,
    focus: u8,
    tonics: u8,
    fork: bool,
    haul: u32,
    fight: Option<Fight>,
    auto: bool,
    elapsed: f64,
    note: Note,
    dealt: u32,
    taken: u32,
    prize: Gear,
}

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Depths {
    attempts: u32,
    pub clears: u32,
    best: u32,
    relics: Relics,
    equipped: Option<Gear>,
    run: Option<Run>,
    result: Outcome,
    last_haul: u32,
    last_prize: Option<Gear>,
}

impl Depths {
    pub fn active(&self) -> bool {
        self.run.is_some()
    }

    fn bonus(&self, gear: Gear) -> u32 {
        if self.equipped != Some(gear) {
            return 0;
        }
        let rank = match gear {
            Gear::Mallet => self.relics.mallet,
            Gear::Cloak => self.relics.cloak,
            Gear::Flask => self.relics.flask,
        };
        rank.min(3).into()
    }
}

pub fn retune(old: &Depths) -> Depths {
    Depths {
        attempts: old.attempts,
        clears: old.clears,
        best: old.best,
        relics: old.relics.clone(),
        equipped: old.equipped,
        ..Depths::default()
    }
}

impl Run {
    fn new(route: Route, seed: u32, s: &GameState, d: &Depths) -> Self {
        let max_hp = 34
            + u32::from(s.hero_progress.drummer_level.min(10))
            + u32::from(s.crystal_circle.field_polish_level);
        let attack =
            5 + d.bonus(Gear::Mallet) + u32::from(s.hero_progress.vocalist_level.min(6)) / 2;
        let (board, position) = maze::layout(route, seed);
        let prize = match route {
            Route::Drift => Gear::Mallet,
            Route::Bells => Gear::Cloak,
            Route::Well => Gear::Flask,
        };
        let mut run = Self {
            route,
            seed,
            depth: 1,
            board,
            position,
            max_hp,
            hp: max_hp,
            attack,
            focus: 0,
            tonics: 1 + d.bonus(Gear::Flask) as u8,
            fork: false,
            haul: 0,
            fight: None,
            auto: false,
            elapsed: 0.,
            note: Note::Arrive,
            dealt: 0,
            taken: 0,
            prize,
            seen: vec![false; CELLS],
            trail: vec![false; CELLS],
        };
        run.reveal();
        run
    }

    fn deeper(&mut self) {
        self.depth += 1;
        self.seed = maze::next(self.seed);
        self.route = Route::Drift;
        self.attack += 1;
        (self.board, self.position) = maze::layout(self.route, self.seed);
        self.hp = (self.hp + 10).min(self.max_hp);
        self.fork = false;
        self.note = Note::Arrive;
        self.seen.fill(false);
        self.trail.fill(false);
        self.reveal();
    }

    fn reveal(&mut self) {
        self.trail[self.position] = true;
        maze::light(self);
    }

    fn cleared(&self) -> bool {
        self.board.get(self.position) == Some(&Tile::Open)
    }

    fn arrive(&mut self, next: usize) {
        let tile = self.board[next];
        if tile == Tile::Gate && !self.fork {
            self.note = Note::Locked;
            return;
        }
        self.position = next;
        self.reveal();
        self.note = match tile {
            Tile::Fork => {
                self.fork = true;
                Note::Fork
            }
            Tile::Cache => {
                self.haul = self.haul.saturating_add(2);
                self.tonics = self.tonics.saturating_add(1);
                Note::Cache
            }
            Tile::Spring => {
                self.hp = (self.hp + 10).min(self.max_hp);
                Note::Spring
            }
            Tile::Trap => {
                self.taken = self.depth + 2;
                self.hp = self.hp.saturating_sub(self.taken);
                Note::Trap
            }
            Tile::Rat | Tile::Bat | Tile::Gate => {
                self.fight = Some(Fight::new(tile, self.depth));
                self.note = Note::Ambush;
                return;
            }
            _ => return,
        };
        self.board[next] = Tile::Floor;
    }

    // Intent previews and resolution share the same damage and block values.
    fn technique(&self, action: Command) -> Option<(u32, u32, u8, Note)> {
        match action {
            Command::Strike => Some((self.attack, 0, (self.focus + 1).min(3), Note::Strike)),
            Command::Guard if self.focus < 3 => Some((1, 8, (self.focus + 2).min(3), Note::Guard)),
            Command::Burst if self.focus == 3 => Some((3 * self.attack + 2, 0, 0, Note::Burst)),
            _ => None,
        }
    }

    fn protect(&self, action: Command, armor: u32) -> Command {
        // The usual one-third policy can miss a stronger announced attack.
        // Never waste a tonic when this action cancels the retaliation.
        if self.tonics > 0
            && self.hp < self.max_hp
            && let Some(f) = &self.fight
            && let Some((damage, shield, _, _)) = self.technique(action)
            && f.hp > damage
            && f.incoming.saturating_sub(armor + shield) >= self.hp
        {
            return Command::Heal;
        }
        action
    }

    fn turn(&mut self, action: Command, armor: u32) -> bool {
        let Some((damage, shield, focus, note)) = self.technique(action) else {
            return false;
        };
        let Some(f) = self.fight.as_mut() else {
            return false;
        };
        self.focus = focus;
        self.note = note;
        self.dealt = damage.min(f.hp);
        self.taken = 0;
        f.hp -= self.dealt;
        if f.hp > 0 {
            self.taken = f.incoming.saturating_sub(armor + shield);
            self.hp = self.hp.saturating_sub(self.taken);
            f.round += 1;
            f.intent(self.depth);
        } else {
            if f.kind == Tile::Gate {
                self.note = Note::Clear;
                self.board[self.position] = Tile::Open;
                self.haul = self.haul.saturating_add(3 * self.depth);
                self.auto = false;
            } else {
                self.note = Note::Kill;
                self.board[self.position] = Tile::Floor;
                self.haul = self.haul.saturating_add(self.depth);
            }
            self.fight = None;
        }
        true
    }

    fn step(&mut self, action: Command, armor: u32) -> bool {
        if self.cleared() {
            if action == Command::Deeper && self.depth < u32::from(u16::MAX) {
                self.deeper();
                return true;
            }
            return false;
        }
        match action {
            Command::Auto | Command::Manual => {
                self.auto = action == Command::Auto;
                self.elapsed = 0.;
            }
            Command::Heal if self.tonics > 0 && self.hp < self.max_hp => {
                self.hp = (self.hp + 14).min(self.max_hp);
                self.tonics -= 1;
                self.note = Note::Heal;
            }
            Command::Move(goal) if self.fight.is_none() => {
                let Some(path) = maze::path(self, goal) else {
                    return false;
                };
                for i in path {
                    let event = self.board[i] != Tile::Floor;
                    self.arrive(i);
                    if event {
                        break;
                    }
                }
            }
            _ => return self.turn(action, armor),
        }
        true
    }

    fn automatic(&mut self, armor: u32) {
        if self.hp <= self.max_hp / 3 && self.tonics > 0 {
            self.step(Command::Heal, armor);
        } else if let Some(f) = self.fight.as_ref() {
            let action = if self.attack >= f.hp {
                Command::Strike
            } else if self.focus >= 3 {
                Command::Burst
            } else if f.incoming >= 7 + armor {
                Command::Guard
            } else {
                Command::Strike
            };
            self.step(self.protect(action, armor), armor);
        } else {
            let target = if self.fork { Tile::Gate } else { Tile::Fork };
            let next = self
                .board
                .iter()
                .position(|t| *t == target)
                .and_then(|goal| maze::path(self, goal))
                .and_then(|path| path.first().copied());
            if let Some(i) = next {
                self.arrive(i);
            } else {
                self.auto = false;
            }
        }
    }
}

fn resolve(s: &mut GameState, d: &mut Depths) {
    let Some(run) = &d.run else { return };
    if run.hp == 0 {
        d.result = if run.depth > 1 {
            s.hero_survival.echo_scars = s.hero_survival.echo_scars.saturating_add(1);
            Outcome::Scar
        } else {
            Outcome::Defeat
        };
        d.run = None;
        s.roster.hero_assigned = true;
    } else if run.cleared() {
        d.clears = d.clears.saturating_add(1);
        d.best = d.best.max(run.depth);
    }
}

pub fn apply(s: &mut GameState, c: &mut Chapter, command: Command) -> bool {
    let d = &mut c.depths;
    if d.run.is_none() {
        if !matches!(c.scene, Scene::Departure | Scene::Retreat | Scene::Home)
            || !s.roster.hero_assigned
            || s.hero_survival.location != crate::state::HeroLocationState::Studio
            || s.active_combat.is_some()
        {
            return false;
        }
        match command {
            Command::Equip(gear) if *d.relics.rank(gear) > 0 => {
                d.equipped = Some(gear);
            }
            Command::Enter(route) if s.objectives.recruitment_enabled => {
                if (route == Route::Bells && d.clears < 1) || (route == Route::Well && d.clears < 2)
                {
                    return false;
                }
                d.attempts = d.attempts.saturating_add(1);
                let seed = maze::next(s.rng_seed as u32 ^ d.attempts.wrapping_mul(0x9e3779b9));
                d.run = Some(Run::new(route, seed, s, d));
                d.result = Outcome::None;
                d.last_haul = 0;
                d.last_prize = None;
                s.roster.hero_assigned = false;
            }
            _ => return false,
        }
        return true;
    }
    let armor = d.bonus(Gear::Cloak);
    let run = d.run.as_mut().unwrap();
    match command {
        Command::Withdraw if !run.cleared() => {
            d.result = Outcome::Withdraw;
            d.run = None;
            s.roster.hero_assigned = true;
        }
        Command::Bank if run.cleared() => {
            d.last_haul = run.haul;
            c.memory = c.memory.saturating_add(run.haul);
            let rank = d.relics.rank(run.prize);
            *rank = rank.saturating_add(run.depth.min(3) as u8).min(3);
            d.last_prize = Some(run.prize);
            d.equipped.get_or_insert(run.prize);
            d.result = Outcome::Bank;
            d.run = None;
            s.roster.hero_assigned = true;
        }
        _ if run.auto && command != Command::Manual => return false,
        Command::Sound
            if !run.cleared()
                && run.fight.is_none()
                && !run.seen.iter().all(|seen| *seen)
                && s.resources.chorus >= 3. =>
        {
            s.resources.chorus -= 3.;
            run.seen.fill(true);
            run.note = Note::Sound;
        }
        _ if run.step(command, armor) => resolve(s, d),
        _ => return false,
    }
    true
}

pub fn tick(s: &mut GameState, c: &mut Chapter, seconds: f64, offline: bool) {
    if offline || !seconds.is_finite() || seconds <= 0. {
        return;
    }
    let d = &mut c.depths;
    let armor = d.bonus(Gear::Cloak);
    let Some(run) = d.run.as_mut().filter(|r| r.auto) else {
        return;
    };
    // A catch-up frame cannot queue more than one board worth of turns.
    const STEP: f64 = 0.75;
    run.elapsed = run.elapsed.clamp(0., STEP) + seconds.min(120.);
    while run.auto && run.hp > 0 && run.elapsed >= STEP {
        run.elapsed -= STEP;
        run.automatic(armor);
    }
    resolve(s, d);
}

#[cfg(test)]
mod tests {
    use super::*;
    use Command::*;

    fn setup() -> (GameState, Chapter) {
        let mut s = GameState::new();
        s.objectives.recruitment_enabled = true;
        s.roster.hero_assigned = true;
        let c = Chapter {
            scene: Scene::Departure,
            ..Chapter::default()
        };
        (s, c)
    }

    #[test]
    fn studio_resources_are_spent_only_for_direct_soundings() {
        let (mut s, mut c) = setup();
        assert!(apply(&mut s, &mut c, Enter(Route::Drift)));
        s.resources.chorus = 2.;
        assert!(!apply(&mut s, &mut c, Sound));
        s.resources.chorus = 6.;
        assert!(apply(&mut s, &mut c, Auto));
        assert!(!apply(&mut s, &mut c, Sound));
        assert!(apply(&mut s, &mut c, Manual));
        assert!(apply(&mut s, &mut c, Sound));
        assert!(!apply(&mut s, &mut c, Sound));
        assert_eq!(s.resources.chorus, 3.);
        assert!(c.depths.run.as_ref().unwrap().seen.iter().all(|v| *v));
    }

    #[test]
    fn full_chapter_roundtrip_keeps_one_hero_and_resumes_delegated_route() {
        use super::super::{Action, GameCommand, Simulation};
        let act = |simulation: &mut Simulation, action| {
            simulation.apply(GameCommand::Chapter { action }).accepted
        };
        use super::super::crossing;
        let mut sim = crossing::arrive(crossing::Command::Start);
        for action in [Action::Play, Action::Restore] {
            assert!(act(&mut sim, action));
        }
        sim.apply(GameCommand::Tick { seconds: 500. });
        assert!(act(&mut sim, Action::Recruit));
        sim.apply(GameCommand::Tick { seconds: 300. });
        assert!(act(&mut sim, Action::Depths(Enter(Route::Drift))));
        assert!(!act(&mut sim, Action::Travel));
        assert!(act(&mut sim, Action::Depths(Auto)));
        sim.apply(GameCommand::Tick { seconds: 2. });
        let before = sim.state.chapter.as_ref().unwrap().depths.clone();
        let data = crate::export_save(&sim.state).unwrap();
        let mut sim = Simulation::from_state(crate::import_save(&data).unwrap());
        sim.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 86400.,
        });
        assert_eq!(sim.state.chapter.as_ref().unwrap().depths, before);
        sim.apply(GameCommand::Tick { seconds: 120. });
        assert!(act(&mut sim, Action::Depths(Bank)));
        assert!(sim.state.roster.hero_assigned);
        assert!(sim.state.chapter.as_ref().unwrap().memory >= 3);
        assert!(act(&mut sim, Action::Travel));
    }

    #[test]
    fn studio_only_and_opt_in() {
        let (mut s, mut c) = setup();
        for action in [
            Enter(Route::Well),
            Enter(Route::Bells),
            Equip(Gear::Mallet),
            Deeper,
            Bank,
            Auto,
        ] {
            assert!(!apply(&mut s, &mut c, action));
        }
        c.scene = Scene::Threshold;
        assert!(!apply(&mut s, &mut c, Enter(Route::Drift)));
        c.scene = Scene::Home;
        s.objectives.recruitment_enabled = false;
        assert!(!apply(&mut s, &mut c, Enter(Route::Drift)));
        s.objectives.recruitment_enabled = true;
        assert!(apply(&mut s, &mut c, Enter(Route::Drift)));
        assert!(!s.roster.hero_assigned);
        for action in [
            Move(CELLS),
            Move(usize::MAX),
            Enter(Route::Drift),
            Bank,
            Strike,
            Deeper,
        ] {
            assert!(!apply(&mut s, &mut c, action));
        }
        assert!(apply(&mut s, &mut c, Withdraw));
        assert!(s.roster.hero_assigned);
        assert_eq!(c.scene, Scene::Home);
        assert_eq!(c.memory, 0);
        assert_eq!(s.hero_survival.echo_scars, 0);
    }

    #[test]
    fn story_turns_and_consumed_caches_survive_reload() {
        let (mut s, mut c) = setup();
        c.depths.clears = 1;
        assert!(apply(&mut s, &mut c, Enter(Route::Bells)));
        assert!(!apply(&mut s, &mut c, Move(8)));
        for i in [18, 0, 18] {
            assert!(apply(&mut s, &mut c, Move(i)));
        }
        let r = c.depths.run.as_ref().unwrap();
        assert_eq!((r.haul, r.tonics), (2, 2));
        assert!(apply(&mut s, &mut c, Auto));
        for _ in 0..50 {
            tick(&mut s, &mut c, 0.75, false);
            if c.depths.run.as_ref().unwrap().fight.is_some() {
                break;
            }
        }
        let before = c.depths.clone();
        let data = serde_json::to_string(&before).unwrap();
        c.depths = serde_json::from_str(&data).unwrap();
        tick(&mut s, &mut c, 86400., true);
        assert_eq!(c.depths, before);
        assert!(!apply(&mut s, &mut c, Strike));
        assert!(apply(&mut s, &mut c, Manual));
        assert!(!apply(&mut s, &mut c, Burst));
        assert!(apply(&mut s, &mut c, Guard));
        assert!(apply(&mut s, &mut c, Strike));
        assert!(apply(&mut s, &mut c, Burst));
        assert!(c.depths.run.as_ref().unwrap().fight.is_none());
        assert_eq!(c.depths.run.as_ref().unwrap().focus, 0);
    }

    #[test]
    fn auto_stops_at_gate_and_banked_relic_survives_tuning() {
        let (mut s, mut c) = setup();
        for (route, gear) in [
            (Route::Drift, Gear::Mallet),
            (Route::Bells, Gear::Cloak),
            (Route::Well, Gear::Flask),
        ] {
            let clears = c.depths.clears;
            let memory = c.memory;
            assert!(apply(&mut s, &mut c, Enter(route)));
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            let r = c.depths.run.as_ref().unwrap();
            assert!(r.cleared() && r.fork && !r.auto);
            assert_eq!(c.depths.clears, clears + 1);
            assert_eq!(c.memory, memory);
            let haul = r.haul;
            tick(&mut s, &mut c, 1000., false);
            assert!(!apply(&mut s, &mut c, Auto));
            assert_eq!(c.depths.clears, clears + 1);
            assert!(apply(&mut s, &mut c, Bank));
            assert!(!apply(&mut s, &mut c, Bank));
            assert!(apply(&mut s, &mut c, Equip(gear)));
            assert_eq!(c.memory, memory + haul);
            c.depths = retune(&c.depths);
            assert_eq!(c.depths.equipped, Some(gear));
            assert_eq!(c.depths.best, 1);
            assert!(s.roster.hero_assigned);
        }
    }

    #[test]
    fn only_a_second_descent_risks_a_scar() {
        for deeper in [false, true] {
            let (mut s, mut c) = setup();
            assert!(apply(&mut s, &mut c, Enter(Route::Drift)));
            if deeper {
                assert!(apply(&mut s, &mut c, Auto));
                tick(&mut s, &mut c, 120., false);
                assert!(apply(&mut s, &mut c, Deeper));
            }
            let run = c.depths.run.as_mut().unwrap();
            run.hp = 1;
            run.tonics = 0;
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            assert_eq!(c.memory, 0);
            assert!(!c.depths.active());
            assert!(s.roster.hero_assigned);
            assert_eq!(s.hero_survival.echo_scars, u16::from(deeper));
        }
    }
}

#[cfg(test)]
mod pacing;
