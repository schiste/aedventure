//! Optional Bresme and expedition crawls. The campaign retains its scene
//! and previous map position. Both manual and delegated runs use the same turns.
use super::{Campaign, GameState, Scene};
use serde::{Deserialize, Serialize};

mod aiguille;
pub use aiguille::Choice as AiguilleChoice;
mod duties;
pub use duties::Stop;
mod galleries;
mod maze;
mod policy;
use policy::{CombatRules, RULES};
mod outposts;
pub(super) mod tactics;
mod traces;
mod wild;
use maze::CELLS;
pub use traces::{Action as TraceAction, Subject};
pub use wild::Wilderness;
pub(super) use wild::wilderness_offer;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Enter(Route),
    Help(Stop),
    Aiguille(AiguilleChoice),
    Scout {
        at: u16,
        quiet: bool,
    },
    Hide,
    Trace(TraceAction),
    Annotate(Subject),
    /// Seek the optional alcove, then stop for a decision.
    Seek,
    Pack,
    Use,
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

#[derive(Debug, Copy, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Route {
    Drift,
    Bells,
    Well,
    Cellar,
    Garden,
    Piaf,
    Refuge,
    Echo,
    Faluns,
    Beauval,
    Quay,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Gear {
    Mallet,
    Cloak,
    Flask,
    Cork,
    Spore,
    Needle,
    Chalk,
    Muffler,
    Shell,
    Whistle,
    Ticket,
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
    Niche,
    Ratroach,
    Reverb,
    Glass,
    Spores,
    Rubble,
    Lemur,
    Panda,
    Audit,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Note {
    Arrive,
    Hide,
    Skirt,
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
    Niche,
    Packed,
    Spent,
    Glass,
    Spores,
    Rubble,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
enum Find {
    /// The original three plans award their relic on any successful return.
    #[default]
    Ordinary,
    Hidden,
    Decide,
    Packed,
    Spent,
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
    cork: u8,
    spore: u8,
    needle: u8,
    chalk: u8,
    muffler: u8,
    shell: u8,
    whistle: u8,
    ticket: u8,
}

impl Relics {
    fn rank(&mut self, gear: Gear) -> &mut u8 {
        match gear {
            Gear::Mallet => &mut self.mallet,
            Gear::Cloak => &mut self.cloak,
            Gear::Flask => &mut self.flask,
            Gear::Cork => &mut self.cork,
            Gear::Spore => &mut self.spore,
            Gear::Needle => &mut self.needle,
            Gear::Chalk => &mut self.chalk,
            Gear::Muffler => &mut self.muffler,
            Gear::Shell => &mut self.shell,
            Gear::Whistle => &mut self.whistle,
            Gear::Ticket => &mut self.ticket,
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
    #[cfg(test)]
    fn new(kind: Tile, depth: u32) -> Self {
        Self::with_rules(kind, depth, &RULES)
    }

    fn with_rules(kind: Tile, depth: u32, rules: &CombatRules) -> Self {
        let base = rules.enemy(kind).hp;
        let hp = base + (depth - 1) * (base / rules.hp_depth_divisor);
        let mut fight = Self {
            kind,
            hp,
            max_hp: hp,
            round: 0,
            incoming: 0,
        };
        fight.intent(depth, rules);
        fight
    }

    fn intent(&mut self, depth: u32, rules: &CombatRules) {
        self.incoming = rules.incoming(rules.enemy(self.kind).pattern, self.round, depth);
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
    #[serde(default)]
    find: Find,
    #[serde(default)]
    seeking: bool,
    #[serde(default)]
    burst_bonus: u32,
    #[serde(default)]
    guard_bonus: u32,
    #[serde(default)]
    light_bonus: u32,
    #[serde(default)]
    focus_bonus: u8,
    #[serde(default)]
    riposte_bonus: u32,
    #[serde(default)]
    recovery_bonus: u32,
    #[serde(default)]
    gate_bonus: u32,
    #[serde(default)]
    decoy: bool,
    #[serde(default)]
    trace: Option<traces::Trace>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    wild: Option<wild::WildRun>,
    #[serde(default)]
    in_place: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    duty: Option<Stop>,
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
    last_notes: u16,
    last_prize: Option<Gear>,
    last_supplies: u32,
    last_wounds: u16,
    last_route: Option<Route>,
    #[serde(skip_serializing_if = "Option::is_none")]
    last_duty: Option<Stop>,
    archive: traces::Archive,
    last_subject: Option<Subject>,
    #[serde(skip_serializing_if = "wild::Log::empty")]
    wild: wild::Log,
    #[serde(skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    replies: duties::Replies,
    #[serde(skip_serializing_if = "aiguille::Case::hidden")]
    aiguille: aiguille::Case,
}

impl Depths {
    pub(super) fn has_ticket(&self) -> bool {
        self.relics.ticket > 0
    }
    pub(super) fn needle_returned(&self) -> bool {
        matches!(
            self.aiguille,
            aiguille::Case::Lesson | aiguille::Case::Delivered
        )
    }
    pub(super) fn heard_threshold(&self) -> bool {
        self.replies.contains_key(&Stop::Threshold)
    }
    pub(super) fn heard_archive(&self) -> bool {
        self.replies.contains_key(&Stop::Archive)
    }
    pub(super) fn wildlife_report(&self) -> bool {
        [
            Subject::Chitin,
            Subject::Hare,
            Subject::Lemur,
            Subject::Leopard,
            Subject::Panda,
            Subject::Piranha,
            Subject::Parrot,
            Subject::Vulture,
        ]
        .iter()
        .any(|subject| self.archive.contains_key(subject))
    }
    pub fn active(&self) -> bool {
        self.run.is_some()
    }

    fn bonus(&self, gear: Gear) -> u32 {
        if self.equipped != Some(gear) {
            return 0;
        }
        u32::from(self.rank(gear))
    }

    fn rank(&self, gear: Gear) -> u8 {
        let rank = match gear {
            Gear::Mallet => self.relics.mallet,
            Gear::Cloak => self.relics.cloak,
            Gear::Flask => self.relics.flask,
            Gear::Cork => self.relics.cork,
            Gear::Spore => self.relics.spore,
            Gear::Needle => self.relics.needle,
            Gear::Chalk => self.relics.chalk,
            Gear::Muffler => self.relics.muffler,
            Gear::Shell => self.relics.shell,
            Gear::Whistle => self.relics.whistle,
            Gear::Ticket => self.relics.ticket,
        };
        rank.min(3)
    }
}

// Called after the horizon has validated the hero’s path on load.
pub(super) fn restore(s: &mut GameState) {
    aiguille::restore(s);
    outposts::restore(s)
}

pub fn retune(old: &Depths) -> Depths {
    Depths {
        attempts: old.attempts,
        clears: old.clears,
        best: old.best,
        relics: old.relics.clone(),
        archive: old.archive.clone(),
        wild: old.wild.clone(),
        replies: old.replies.clone(),
        aiguille: old.aiguille,
        equipped: old.equipped,
        ..Depths::default()
    }
}

impl Run {
    fn new(route: Route, seed: u32, s: &GameState, d: &Depths) -> Self {
        let max_hp = 34
            + u32::from(s.hero_progress.drummer_level.min(10))
            + u32::from(s.crystal_circle.field_polish_level)
            + 5 * d.bonus(Gear::Cork);
        let attack =
            5 + d.bonus(Gear::Mallet) + u32::from(s.hero_progress.vocalist_level.min(6)) / 2;
        let (board, position) = maze::layout(route, seed);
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
            prize: route.gear(),
            find: if route.gallery() {
                Find::Hidden
            } else {
                Find::Ordinary
            },
            seeking: false,
            burst_bonus: 4 * d.bonus(Gear::Needle),
            guard_bonus: 2 * d.bonus(Gear::Muffler) + d.aiguille.protection(route),
            light_bonus: d.bonus(Gear::Chalk),
            focus_bonus: d.bonus(Gear::Spore) as u8,
            riposte_bonus: d.bonus(Gear::Shell),
            recovery_bonus: 3 * d.bonus(Gear::Whistle),
            gate_bonus: d.bonus(Gear::Ticket) + d.aiguille.memory(route),
            decoy: false,
            trace: None,
            wild: None,
            in_place: false,
            duty: None,
            seen: vec![false; CELLS],
            trail: vec![false; CELLS],
        };
        run.reveal();
        run
    }

    fn deeper(&mut self) {
        self.depth += 1;
        self.seed = maze::next(self.seed);
        if !self.route.gallery() {
            self.route = Route::Drift;
        }
        self.attack += 1;
        (self.board, self.position) = maze::continuation(self.route, self.seed, self.find);
        self.wild_floor();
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
        if self
            .wild
            .as_mut()
            .is_some_and(|w| w.enter(tile, self.depth))
        {
            self.board[next] = Tile::Floor;
            self.haul = self.haul.saturating_add(1);
            self.note = Note::Skirt;
            return;
        }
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
                self.hp = (self.hp + self.spring()).min(self.max_hp);
                Note::Spring
            }
            Tile::Glass | Tile::Spores | Tile::Rubble | Tile::Trap => self.hazard(tile),
            Tile::Niche => {
                self.find = Find::Decide;
                self.auto = false;
                self.seeking = false;
                self.elapsed = 0.;
                Note::Niche
            }
            Tile::Gate if self.decoy && self.route == Route::Faluns => {
                self.decoy = false;
                self.clear_gate();
                return;
            }
            tile if tile.enemy() || tile == Tile::Gate => {
                self.focus = (self.focus + self.focus_bonus).min(3);
                let mut fight = Fight::with_rules(tile, self.depth, &RULES);
                if tile == Tile::Gate {
                    let extra = RULES.guardian(self.route).map_or(0, |row| row.extra_hp)
                        + self.wild.as_ref().map_or(0, |w| {
                            u32::from(w.site.risk) * RULES.wilderness_gate_hp_per_risk
                        });
                    fight.hp += extra;
                    fight.max_hp += extra;
                }
                fight.guardian(self.route, self.depth, self.find);
                if let Some(w) = &self.wild {
                    w.intent(&mut fight, self.depth)
                }
                self.fight = Some(fight);
                self.note = Note::Ambush;
                return;
            }
            _ => return,
        };
        self.board[next] = Tile::Floor;
    }

    // Intent previews and resolution share the same damage and block values.
    fn technique(&self, action: Command) -> Option<(u32, u32, u8, Note)> {
        self.technique_with(action, &RULES)
    }

    fn technique_with(&self, action: Command, rules: &CombatRules) -> Option<(u32, u32, u8, Note)> {
        match action {
            Command::Strike => Some((
                self.attack,
                0,
                self.focus.saturating_add(rules.strike_focus).min(3),
                Note::Strike,
            )),
            Command::Guard if self.focus < 3 => Some((
                rules.guard_damage + self.riposte_bonus,
                rules.guard_block + self.guard_bonus,
                self.focus.saturating_add(rules.guard_focus).min(3),
                Note::Guard,
            )),
            Command::Burst if self.focus == 3 => Some((
                rules.burst_multiplier * self.attack + rules.burst_damage + self.burst_bonus,
                0,
                0,
                Note::Burst,
            )),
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

    fn clear_gate(&mut self) {
        self.note = Note::Clear;
        self.board[self.position] = Tile::Open;
        self.haul = self.haul.saturating_add(3 * self.depth + self.gate_bonus);
        self.auto = false;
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
        if action == Command::Burst
            && let Some(w) = &mut self.wild
        {
            w.raise(2);
        }
        f.hp -= self.dealt;
        if f.hp > 0 {
            self.taken = f.incoming.saturating_sub(armor + shield);
            self.hp = self.hp.saturating_sub(self.taken);
            f.round += 1;
            f.intent(self.depth, &RULES);
            f.guardian(self.route, self.depth, self.find);
            if let Some(w) = &self.wild {
                w.intent(f, self.depth)
            }
        } else {
            self.hp = (self.hp + self.recovery_bonus).min(self.max_hp);
            if f.kind == Tile::Gate {
                self.clear_gate();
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
        if self.find == Find::Decide {
            return self.choose_find(action);
        }
        if self.cleared() {
            if action == Command::Deeper && self.depth < u32::from(u16::MAX) {
                self.deeper();
                return true;
            }
            return false;
        }
        match action {
            Command::Hide => return self.hush(),
            Command::Seek if self.find == Find::Hidden && self.fight.is_none() => {
                self.auto = true;
                self.seeking = true;
                self.elapsed = 0.;
            }
            Command::Auto | Command::Manual => {
                self.seeking = false;
                self.auto = action == Command::Auto;
                self.elapsed = 0.;
            }
            Command::Heal if self.tonics > 0 && self.hp < self.max_hp => {
                self.hp = (self.hp + RULES.tonic_healing).min(self.max_hp);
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
        if self.inspecting() {
            self.auto_trace(armor);
            return;
        }
        if self.hp <= self.max_hp / RULES.auto_heal_divisor && self.tonics > 0 {
            self.step(Command::Heal, armor);
        } else if let Some(f) = self.fight.as_ref() {
            let action = if self.attack >= f.hp {
                Command::Strike
            } else if self.focus >= 3 {
                Command::Burst
            } else if f.incoming >= RULES.auto_guard_incoming + armor {
                Command::Guard
            } else {
                Command::Strike
            };
            self.step(self.protect(action, armor), armor);
        } else {
            let target = if self.seeking {
                Tile::Niche
            } else if self.fork {
                Tile::Gate
            } else {
                Tile::Fork
            };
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
            let damage = run.max_hp.saturating_sub(run.hp);
            let units = crate::state::WoundTrackState::units_for_damage(damage, 10);
            d.last_wounds = s.hero_survival.wounds.add_light_units(units);
            Outcome::Scar
        } else {
            Outcome::Defeat
        };
        s.roster.hero_assigned = run.studio_bound();
        d.run = None;
    } else if run.cleared() {
        d.clears = d.clears.saturating_add(1);
        d.best = d.best.max(run.depth);
    }
}

pub fn apply(s: &mut GameState, c: &mut Campaign, command: Command) -> bool {
    let requested = match command {
        Command::Enter(route) => Some(route),
        Command::Help(_) => Some(Route::Drift),
        _ => None,
    };
    if !c.depths.active() && !Route::can_start(s, c, requested) {
        return false;
    }
    if let Command::Aiguille(choice) = command {
        return aiguille::answer(s, c, choice);
    }
    let place = Stop::here(s, c);
    let duty = if let Command::Help(stop) = command {
        if place != Some(stop)
            || c.depths.replies.contains_key(&stop)
            || !s.objectives.recruitment_enabled
        {
            return false;
        }
        Some(stop)
    } else {
        None
    };
    let site = if let Command::Scout { at, .. } = command {
        let Some(v) = wild::available(s, c).filter(|v| v.at == at) else {
            return false;
        };
        Some(v)
    } else {
        None
    };
    let d = &mut c.depths;
    if d.run.is_none() {
        match command {
            Command::Annotate(subject)
                if (1..3).contains(&d.study(subject)) && c.horizon.notes >= 2 =>
            {
                c.horizon.notes -= 2;
                *d.archive.entry(subject).or_default() += 1;
            }
            Command::Equip(gear) if *d.relics.rank(gear) > 0 => {
                d.equipped = Some(gear);
            }
            Command::Enter(_) | Command::Help(_) | Command::Scout { .. } => {
                let route = if let Command::Enter(r) = command {
                    if r.destination().is_none() && !s.objectives.recruitment_enabled {
                        return false;
                    }
                    r
                } else {
                    Route::Drift
                };
                if !route.open(d) {
                    return false;
                }
                d.attempts = d.attempts.saturating_add(1);
                let seed = maze::next(s.rng_seed as u32 ^ d.attempts.wrapping_mul(0x9e3779b9));
                let seed = site.as_ref().map_or(seed, Wilderness::seed);
                d.wild.start(site.as_ref());
                let mut run = Run::new(route, seed, s, d);
                if let (Some(site), Command::Scout { quiet, .. }) = (site, command) {
                    run.begin_wild(d, site, quiet)
                }
                run.in_place = place.is_some();
                run.duty = duty;
                run.help_from_bresme(d);
                d.sign_up(&mut run, &c.horizon, c.scars.effects());
                d.last_route = run.wild.is_none().then_some(route);
                d.run = Some(run);
                d.last_duty = duty;
                d.last_subject = None;
                d.result = Outcome::None;
                d.last_haul = 0;
                d.last_prize = None;
                d.last_supplies = 0;
                d.last_wounds = 0;
                d.last_notes = 0;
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
            s.roster.hero_assigned = run.studio_bound();
            d.run = None;
        }
        Command::Bank if run.cleared() => {
            if run.route == Route::Beauval
                && run.route.destination().map(|d| d.0) == c.horizon.trail.last().copied()
            {
                c.horizon.frontier.keeper_return = true;
            }
            d.last_haul = run.haul;
            d.last_notes = 0;
            if let Some((id, pages)) = run.trace.as_ref().and_then(traces::Trace::report) {
                let rank = d.archive.entry(id).or_default();
                // Only the first field report earns a transferable note.
                d.last_notes = u16::from(*rank == 0);
                *rank = rank.saturating_add(pages).min(3);
                d.last_subject = Some(id);
                if let Some(stop) = run.duty.filter(|x| x.subject() == id) {
                    d.replies.entry(stop).or_insert(pages);
                }
            }
            c.tuning.bank(run.depth);
            c.memory = c.memory.saturating_add(run.haul);
            if let Some(w) = &run.wild {
                d.wild.bank(w, run.find == Find::Packed);
            } else if matches!(run.find, Find::Ordinary | Find::Packed) {
                let rank = d.relics.rank(run.prize);
                *rank = rank.saturating_add(run.depth.min(3) as u8).min(3);
                d.last_prize = Some(run.prize);
                d.equipped.get_or_insert(run.prize);
            } else if run.find == Find::Spent && run.route == Route::Piaf {
                // Operation Aiguille. Like the rest of the haul the voucher
                // has to reach the surface before the Studio can spend it.
                d.last_supplies = 7.min(999u32.saturating_sub(c.town.supplies));
                c.town.supplies += d.last_supplies;
                d.aiguille.sign();
            } else if run.find == Find::Spent && run.route == Route::Quay {
                d.last_notes += 3;
            }
            d.last_notes = d.last_notes.min(u16::MAX - c.horizon.notes);
            c.horizon.notes += d.last_notes;
            d.result = Outcome::Bank;
            s.roster.hero_assigned = run.studio_bound();
            d.run = None;
        }
        _ if run.auto && command != Command::Manual => return false,
        _ if run.inspecting() || matches!(command, Command::Trace(_)) => {
            if !run.trace_action(command, armor) {
                return false;
            }
            resolve(s, d);
        }
        Command::Sound
            if !run.cleared()
                && run.find != Find::Decide
                && run.fight.is_none()
                && !run.seen.iter().all(|seen| *seen)
                && s.resources.chorus >= run.sounding() =>
        {
            s.resources.chorus -= run.sounding();
            if let Some(w) = &mut run.wild {
                w.raise(2);
            }
            run.seen.fill(true);
            run.note = Note::Sound;
        }
        _ if run.step(command, armor) => resolve(s, d),
        _ => return false,
    }
    true
}

pub fn tick(s: &mut GameState, c: &mut Campaign, seconds: f64, offline: bool) {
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

    fn setup() -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.objectives.recruitment_enabled = true;
        s.roster.hero_assigned = true;
        let c = Campaign {
            scene: Scene::Departure,
            ..Campaign::default()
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
    fn full_campaign_roundtrip_keeps_one_hero_and_resumes_delegated_route() {
        use super::super::{Action, GameCommand, Simulation};
        let act = |simulation: &mut Simulation, action| {
            simulation.apply(GameCommand::Campaign { action }).accepted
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
        let before = sim.state.campaign.as_ref().unwrap().depths.clone();
        let data = crate::export_save(&sim.state).unwrap();
        let mut sim = Simulation::from_state(crate::import_save(&data).unwrap());
        sim.apply(GameCommand::RunOfflineCatchup {
            elapsed_seconds: 86400.,
        });
        assert_eq!(sim.state.campaign.as_ref().unwrap().depths, before);
        sim.apply(GameCommand::Tick { seconds: 120. });
        assert!(act(&mut sim, Action::Depths(Bank)));
        assert!(sim.state.roster.hero_assigned);
        assert!(sim.state.campaign.as_ref().unwrap().memory >= 3);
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
    fn only_a_banked_run_carries_one_fragment_and_records_its_floor() {
        let (mut s, mut c) = setup();
        for depth in [2, 1] {
            assert!(apply(&mut s, &mut c, Enter(Route::Drift)));
            for floor in 1..=depth {
                if floor > 1 {
                    assert!(apply(&mut s, &mut c, Deeper));
                }
                assert!(apply(&mut s, &mut c, Auto));
                tick(&mut s, &mut c, 120., false);
                assert!(c.depths.run.as_ref().unwrap().cleared());
            }
            let before = serde_json::to_value(&c.tuning).unwrap();
            assert_eq!(before["carried"], 2 - depth);
            assert!(apply(&mut s, &mut c, Bank));
            assert!(!apply(&mut s, &mut c, Bank));
            let after = serde_json::to_value(&c.tuning).unwrap();
            assert_eq!(after["depth"], 2);
            assert_eq!(after["carried"], 3 - depth);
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
            assert_eq!(
                s.hero_survival.wounds.wound_units_taken > 0,
                deeper,
                "only a deeper defeat transfers cavern HP loss into field wounds"
            );
        }
    }

    #[test]
    fn voluntary_cavern_retreat_does_not_transfer_hp_loss_to_field_wounds() {
        let (mut s, mut c) = setup();
        assert!(apply(&mut s, &mut c, Enter(Route::Drift)));
        c.depths.run.as_mut().unwrap().hp -= 17;
        assert!(apply(&mut s, &mut c, Withdraw));
        assert_eq!(s.hero_survival.wounds.wound_units_taken, 0);
        assert_eq!(c.depths.result, Outcome::Withdraw);
        assert_eq!(c.depths.last_wounds, 0);
    }

    #[test]
    fn wildlife_report_ignores_human_witnesses() {
        let mut d = Depths::default();
        d.archive.insert(Subject::Curator, 1);
        d.archive.insert(Subject::Porter, 1);
        assert!(!d.wildlife_report());
        d.archive.insert(Subject::Panda, 1);
        assert!(d.wildlife_report());
    }
}

#[cfg(test)]
mod pacing;
