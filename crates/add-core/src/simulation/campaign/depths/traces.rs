//! Each first floor has an optional track at the entrance. The ordinary
//! route never consumes it. A report remains in the pack until the player
//! actually banks the descent.
use super::super::{horizon::Horizon, scars::Effects};
use super::{Command, Depths, Find, Gear, Route, Run, maze};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::OnceLock;

#[derive(Debug, Copy, Clone, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Subject {
    Chitin,
    Hare,
    Lemur,
    Leopard,
    Panda,
    Piranha,
    Guardian,
    Bouche,
    Curator,
    Porter,
    Parrot,
    Vulture,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Open,
    Close,
    Watch,
    Commit,
    Strike,
    Press,
    Slip,
    Bandage,
    Glue,
    Cut,
}
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) enum Phase {
    Clue,
    Inspect,
    Contest,
    Report,
    Closed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Trace {
    at: usize,
    subject: Subject,
    phase: Phase,
    pages: u8,
    payment: Option<Gear>,
    encounter: Option<Contest>,
    pub(super) sounding: u8,
    pub(super) spring: u8,
}

pub(super) type Archive = BTreeMap<Subject, u8>;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Profile {
    majors: u8,
    light_per_major: u8,
    armour: u8,
    tempo: u8,
    crit: u8,
    load: u8,
    // Each slot is the response to a player turn. 0 rests, 1 deals
    // a light wound, 2 a major wound. At half health the pattern changes.
    cadence: [u8; 3],
    alarm: [u8; 3],
}

#[derive(Deserialize)]
struct Deck {
    tables: BTreeMap<Route, Vec<(Subject, u32)>>,
    creatures: BTreeMap<Subject, Profile>,
    patrons: BTreeMap<Subject, Gear>,
}

fn deck() -> &'static Deck {
    static DECK: OnceLock<Deck> = OnceLock::new();
    DECK.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/depths-field.json"
        ))
        .expect("checked field encounter tables")
    })
}

impl Depths {
    pub(super) fn study(&self, id: Subject) -> u8 {
        self.archive.get(&id).copied().unwrap_or_default().min(3)
    }

    pub(super) fn choose_subject(&self, route: Route, seed: u32) -> Subject {
        let options = &deck().tables[&route];
        // Still visit known creatures, but favour blank pages. Drawing on
        // a separate stream cannot change the path to the tuning fork.
        let weight = |(id, w): &(Subject, u32)| w * (4 - u32::from(self.study(*id)));
        let total = options.iter().map(weight).sum::<u32>();
        let mut ticket = maze::next(seed ^ 0x48657374) % total;
        for entry in options {
            if ticket < weight(entry) {
                return entry.0;
            }
            ticket -= weight(entry);
        }
        unreachable!("nonempty weighted table")
    }

    pub(super) fn sign_up(&self, run: &mut Run, h: &Horizon, e: Effects) {
        use Subject::*;
        let subject = if let Some(stop) = run.duty {
            stop.subject()
        } else if let Some(w) = &run.wild {
            w.site.subject(run.seed)
        } else {
            self.choose_subject(run.route, run.seed)
        };
        run.guard_bonus += u32::from(self.study(Bouche));
        run.gate_bonus += u32::from(self.study(Curator));
        run.focus = self.study(Porter);
        let payment = deck()
            .patrons
            .get(&subject)
            .copied()
            .filter(|&gear| self.rank(gear) == 0);
        run.trace = Some(Trace {
            at: run.position,
            subject,
            phase: if run.duty.is_some() {
                Phase::Inspect
            } else {
                Phase::Clue
            },
            pages: 0,
            payment,
            sounding: 3 - self.study(Guardian),
            spring: 10 + self.study(Parrot),
            encounter: deck()
                .creatures
                .get(&subject)
                .map(|p| Contest::new(*p, self, h, run.seed, e)),
        });
    }
}

impl Trace {
    pub(super) fn report(&self) -> Option<(Subject, u8)> {
        (self.pages > 0).then_some((self.subject, self.pages))
    }

    fn settle(&mut self, active: bool) -> u32 {
        self.phase = Phase::Report;
        self.pages = if active { 2 } else { 1 };
        if !active {
            1
        } else if self.encounter.is_some() {
            6
        } else {
            4
        }
    }
}

impl Run {
    pub(super) fn inspecting(&self) -> bool {
        self.trace
            .as_ref()
            .is_some_and(|t| matches!(t.phase, Phase::Inspect | Phase::Contest | Phase::Report))
    }

    pub(super) fn trace_action(&mut self, action: Command, armour: u32) -> bool {
        use Action::*;
        let Some(t) = self.trace.as_ref() else {
            return false;
        };
        if self.depth != 1 || self.cleared() || self.fight.is_some() || self.find == Find::Decide {
            return false;
        }
        if t.phase == Phase::Contest && matches!(action, Command::Auto | Command::Manual) {
            self.auto = action == Command::Auto;
            self.elapsed = 0.;
            return true;
        }
        let Command::Trace(cmd) = action else {
            return false;
        };
        if t.phase == Phase::Clue && cmd == Open && self.position != t.at {
            // A distant inspection must physically return to the entrance
            // along known stones. Any event interrupts it as usual.
            let at = t.at;
            if !self.step(Command::Move(at), armour) {
                return false;
            }
            if self.position != at {
                return true;
            }
        }
        let t = self.trace.as_mut().unwrap();
        match (t.phase, cmd) {
            (Phase::Clue, Open) => t.phase = Phase::Inspect,
            (Phase::Inspect, Close) => t.phase = Phase::Clue,
            (Phase::Inspect, Watch) => self.haul = self.haul.saturating_add(t.settle(false)),
            (Phase::Inspect, Commit) if t.encounter.is_some() => t.phase = Phase::Contest,
            (Phase::Inspect, Commit) => {
                if t.payment.is_some() {
                    if self.tonics == 0 {
                        return false;
                    }
                    self.tonics -= 1;
                }
                self.haul = self.haul.saturating_add(t.settle(true));
            }
            (Phase::Contest, Cut) => {
                t.phase = Phase::Closed;
                self.auto = false;
            }
            (Phase::Contest, Strike | Press | Slip | Bandage | Glue) => {
                let Some(f) = t.encounter.as_mut() else {
                    return false;
                };
                if !f.step(cmd) {
                    return false;
                }
                if f.won() {
                    self.haul = self.haul.saturating_add(t.settle(true));
                    self.auto = false;
                    self.elapsed = 0.;
                } else if f.wounds >= 18 || f.load >= 100 {
                    self.hp = 0;
                    self.auto = false;
                }
            }
            (Phase::Report, Close) => t.phase = Phase::Closed,
            _ => return false,
        }
        true
    }

    pub(super) fn auto_trace(&mut self, armour: u32) {
        let cmd = self
            .trace
            .as_ref()
            .filter(|t| t.phase == Phase::Contest)
            .and_then(|t| t.encounter.as_ref())
            .map(Contest::automatic);
        if !cmd.is_some_and(|a| self.trace_action(Command::Trace(a), armour)) {
            self.auto = false;
        }
    }

    pub(super) fn sounding(&self) -> f64 {
        self.trace.as_ref().map_or(3., |t| f64::from(t.sounding))
    }
    pub(super) fn spring(&self) -> u32 {
        self.trace.as_ref().map_or(10, |t| u32::from(t.spring))
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Hit {
    Quiet,
    Miss,
    Block,
    Light,
    Major,
    Critical,
    Dodge,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Contest {
    profile: Profile,
    seed: u32,
    turn: u16,
    foe_wounds: u8,
    foe_plate: u8,
    wounds: u8,
    load: u8,
    plate: u8,
    plate_max: u8,
    hit: u8,
    heavy: u8,
    crit: u8,
    danger: u8,
    bandages: u8,
    glues: u8,
    charges: u8,
    wait: u8,
    cooldown: u8,
    glue_amount: u8,
    power: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    responses: Option<[u8; 4]>,
    slips: u8,
    alarm: bool,
    next: u8,
    dealt: Hit,
    received: Hit,
}

/// A d100 succeeds when roll > 100 * (1 - A/(A+D)). Keep integer
/// thresholds identical on both targets and apply 1.15 to the hero only.
fn odds(attacker: u32, defender: u32, hero_attacks: bool) -> u8 {
    let a = u64::from(attacker) * if hero_attacks { 115 } else { 100 };
    let d = u64::from(defender) * if hero_attacks { 100 } else { 115 };
    (d * 100)
        .checked_div(a + d)
        .map_or(50, |miss| (100 - miss) as u8)
}

impl Contest {
    fn new(profile: Profile, d: &Depths, h: &Horizon, seed: u32, e: Effects) -> Self {
        use Subject::*;
        let study = |id| d.study(id);
        let tempo = u32::from(h.tempo).min(100);
        let theory = u32::from(h.theory).min(100);
        let stamina = u32::from(h.stamina).min(24) as u8;
        let attack = 10 + tempo + u32::from(study(Hare));
        let accuracy = |heavy: bool, reply: bool| {
            let bonus = i32::from(e.hit) + if reply { i32::from(e.reply) } else { 0 };
            let raw = i32::try_from(attack).unwrap_or(100) - if heavy { 2 } else { 0 };
            // Enough force for a last desperate strike even at the worst deficit.
            let a = (raw + bonus).max(1) as u32;
            let advantage = (100. * e.advantage).round() as u32;
            if advantage == 0 {
                odds(a, profile.tempo.into(), true)
            } else {
                let score = a * (115 + advantage);
                let defence = 100 * u32::from(profile.tempo);
                (100 - defence * 100 / (score + defence)) as u8
            }
        };
        let hit = accuracy(false, false);
        let heavy = accuracy(true, false);
        let responses =
            (e.reply > 0).then(|| [hit, heavy, accuracy(false, true), accuracy(true, true)]);

        let defence = 10 + tempo + 2 * u32::from(study(Lemur));
        let plate = 3 + stamina + study(Chitin);
        Self {
            profile,
            seed: maze::next(seed ^ 0x43524654),
            turn: 0,
            foe_wounds: 0,
            foe_plate: profile.armour,
            wounds: 0,
            load: 0,
            plate,
            plate_max: plate,
            hit,
            heavy,
            responses,
            crit: (5 + 2 * theory + 2 * u32::from(study(Panda)) + e.crit as u32).min(100) as u8,
            danger: odds(profile.tempo.into(), defence, false),
            bandages: 1 + study(Piranha),
            glues: 1 + study(Vulture) + e.extra_glue,
            glue_amount: 3 + e.glue as u8,
            cooldown: (3. * e.cooldown).ceil() as u8,
            power: (f64::from(profile.light_per_major) * e.wounds)
                .floor()
                .max(1.) as u8,
            charges: 2 + study(Leopard),
            wait: 0,
            slips: 1,
            alarm: false,
            next: profile.cadence[0],
            dealt: Hit::Quiet,
            received: Hit::Quiet,
        }
    }

    fn won(&self) -> bool {
        self.foe_wounds >= self.profile.majors * self.profile.light_per_major
    }

    fn automatic(&self) -> Action {
        use Action::*;
        if self.plate == 0 && self.glues > 0 {
            Glue
        } else if self.wounds >= 11 && self.bandages > 0 {
            Bandage
        } else if self.next == 2 && self.slips > 0 && self.plate == 0 {
            Slip
        } else if self.charges > 0 && self.wait == 0 && self.foe_plate == 0 {
            Press
        } else {
            Strike
        }
    }

    fn step(&mut self, cmd: Action) -> bool {
        use Action::*;
        let heavy = cmd == Press;
        match cmd {
            // Gear and bandages act instantly. Neither can roll the stream.
            Bandage if self.bandages > 0 && self.wounds > 0 => {
                self.bandages -= 1;
                self.wounds -= 1;
                return true;
            }
            Glue if self.glues > 0 && self.plate < self.plate_max => {
                self.glues -= 1;
                self.plate = self
                    .plate
                    .saturating_add(self.glue_amount)
                    .min(self.plate_max);
                return true;
            }
            Slip if self.slips > 0 => self.slips -= 1,
            Press if self.charges > 0 && self.wait == 0 => {
                self.charges -= 1;
                self.wait = self.cooldown.saturating_add(1);
            }
            Strike => (),
            _ => return false,
        }
        self.wait = self.wait.saturating_sub(1);
        self.turn = self.turn.saturating_add(1);
        let p = self.profile;
        self.dealt = Hit::Quiet;
        self.received = Hit::Quiet;
        if cmd == Slip {
            self.received = Hit::Dodge;
        } else {
            self.dealt = impact(
                &mut self.seed,
                if heavy { self.heavy } else { self.hit },
                self.crit,
                if heavy { self.power } else { 1 },
                &mut self.foe_plate,
                &mut self.foe_wounds,
            );
            if self.won() {
                return true;
            }
            if self.next > 0 {
                self.received = impact(
                    &mut self.seed,
                    self.danger,
                    p.crit,
                    if self.next == 2 { 6 } else { 1 },
                    &mut self.plate,
                    &mut self.wounds,
                );
                // The filter belongs to this optional encounter. It never
                // writes to the overworld exposure meter or spends a scar.
                if matches!(self.received, Hit::Critical | Hit::Light | Hit::Major) {
                    self.load = self.load.saturating_add(p.load).min(100);
                }
            }
        }
        if let Some([plain, heavy, reply, reply_heavy]) = self.responses {
            (self.hit, self.heavy) = if self.next > 0 {
                (reply, reply_heavy)
            } else {
                (plain, heavy)
            };
        }
        let angry = self.foe_wounds * 2 >= p.majors * p.light_per_major;
        let index = usize::from(self.turn % 3);
        self.next = if angry {
            p.alarm[index]
        } else {
            p.cadence[index]
        };
        self.alarm = angry;
        true
    }
}

fn impact(seed: &mut u32, hit: u8, crit: u8, payload: u8, plate: &mut u8, wounds: &mut u8) -> Hit {
    use super::tactics::{Contact, contact};
    *seed = maze::next(*seed);
    let landed = *seed % 100 >= 100 - u32::from(hit);
    let critical = landed && {
        *seed = maze::next(*seed);
        *seed % 100 < u32::from(crit)
    };
    match contact(landed, critical, u16::from(payload), u16::from(*plate), if payload > 1 {3} else {1}) {
        Contact::Miss => Hit::Miss,
        Contact::Plate(spent) => {
            *plate -= spent as u8;
            Hit::Block
        }
        Contact::Wound(units) => {
            *wounds = wounds.saturating_add(units as u8);
            if critical { Hit::Critical } else if payload > 1 { Hit::Major } else { Hit::Light }
        }
    }
}
#[cfg(test)]
mod tests {
    use super::super::super::scars::Scars;
    use super::super::{Campaign, GameState, Scene, apply, retune, tick};
    use super::*;
    use Action::*;
    use Command::{Annotate, Auto, Bank, Enter, Manual, Sound, Trace as Track, Withdraw};
    use Route::*;
    use Subject::*;

    fn start(route: Route, subject: Subject) -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.objectives.recruitment_enabled = true;
        s.roster.hero_assigned = true;
        s.resources.chorus = 10.;
        let mut c = Campaign {
            scene: Scene::Departure,
            ..Campaign::default()
        };
        c.depths.clears = 8;
        for _ in 0..100 {
            assert!(apply(&mut s, &mut c, Enter(route)));
            if c.depths
                .run
                .as_ref()
                .unwrap()
                .trace
                .as_ref()
                .unwrap()
                .subject
                == subject
            {
                return (s, c);
            }
            assert!(apply(&mut s, &mut c, Withdraw));
        }
        panic!("no trace for {subject:?}");
    }
    fn trace(c: &Campaign) -> &Trace {
        c.depths.run.as_ref().unwrap().trace.as_ref().unwrap()
    }

    #[test]
    fn region_decks_have_witnesses_or_wildlife_and_respect_neutrality() {
        let d = deck();
        assert_eq!(d.tables.len(), 11);
        assert_eq!(d.creatures.len() + d.patrons.len(), 12);
        for (&route, choices) in &d.tables {
            assert!(choices.len() > 1);
            for (id, weight) in choices {
                assert!(*weight > 0);
                assert_ne!(d.creatures.contains_key(id), d.patrons.contains_key(id));
                if route == Quay {
                    assert!(!d.creatures.contains_key(id));
                }
            }
        }
        for id in d.patrons.keys().chain(d.creatures.keys()) {
            assert!(d.tables.values().any(|t| t.iter().any(|p| p.0 == *id)));
        }
        for f in d.creatures.values() {
            assert!(f.majors > 0 && f.light_per_major >= 2);
            assert!(f.cadence.iter().chain(f.alarm.iter()).all(|n| *n <= 2));
        }
    }

    #[test]
    fn one_shot_entering_a_contest_uses_the_active_scar_set() {
        let d = Depths::default();
        let h = Horizon {
            stamina: 2,
            ..Horizon::default()
        };
        let p = deck().creatures[&Panda];
        let mut e = Scars::default().effects();
        let ordinary = Contest::new(p, &d, &h, 74, e);
        e.hit = -3;
        e.reply = 6;
        e.crit = 5;
        e.glue = 1;
        e.extra_glue = 1;
        e.cooldown = 1.05;
        e.wounds = 0.95;
        let mut f = Contest::new(p, &d, &h, 74, e);
        assert!(f.hit < ordinary.hit);
        assert_eq!(f.crit, ordinary.crit + 5);
        assert!(f.power < ordinary.power);
        f.next = 1;
        assert!(f.step(Press));
        assert_eq!(f.wait, 4);
        assert!(f.hit > ordinary.hit);
        f.plate = 0;
        assert!(f.step(Glue));
        assert_eq!(f.plate, 4);
        assert_eq!(f.glues, 1);
        assert_eq!(f.wait, 4);
    }

    #[test]
    fn deterministic_rolls_distinguish_miss_armour_critical_and_wounds() {
        assert_eq!(odds(0, 0, true), 50);
        assert_eq!(odds(10, 10, true), 54);
        assert_eq!(odds(10, 10, false), 47);
        assert_eq!(odds(0, 1, false), 0);
        assert_eq!(odds(1, 0, false), 100);
        let (mut seed, mut gear, mut wounds) = (7, 2, 0);
        assert_eq!(
            impact(&mut seed, 0, 100, 6, &mut gear, &mut wounds),
            Hit::Miss
        );
        assert_eq!(
            impact(&mut seed, 100, 0, 1, &mut gear, &mut wounds),
            Hit::Block
        );
        assert_eq!((gear, wounds), (1, 0));
        assert_eq!(
            impact(&mut seed, 100, 100, 6, &mut gear, &mut wounds),
            Hit::Critical
        );
        assert_eq!((gear, wounds), (1, 7));
        assert_eq!(
            impact(&mut seed, 100, 0, 6, &mut gear, &mut wounds),
            Hit::Block
        );
        assert_eq!(
            impact(&mut seed, 100, 0, 6, &mut gear, &mut wounds),
            Hit::Major
        );
        assert_eq!(
            impact(&mut seed, 100, 0, 1, &mut gear, &mut wounds),
            Hit::Light
        );
        assert_eq!((gear, wounds), (0, 14));
    }

    #[test]
    fn crit_bypasses_the_liner_and_spends_load_once_even_on_a_major() {
        let mut f = Contest::new(
            deck().creatures[&Piranha],
            &Depths::default(),
            &Horizon::default(),
            77,
            Scars::default().effects(),
        );
        f.hit = 0;
        f.danger = 100;
        f.profile.crit = 0;
        f.next = 2;
        assert!(f.step(Strike));
        assert_eq!((f.wounds, f.load, f.plate), (0, 0, 0));
        let turn = f.turn;
        let seed = f.seed;
        assert!(f.step(Glue));
        assert!(!f.step(Glue));
        assert_eq!((f.turn, f.seed, f.plate), (turn, seed, 3));
        f.profile.crit = 100;
        f.next = 2;
        assert!(f.step(Strike));
        assert_eq!((f.wounds, f.load, f.plate), (7, 22, 3));
        assert!(f.step(Bandage));
        assert_eq!((f.wounds, f.load, f.plate), (6, 22, 3));
    }

    #[test]
    fn field_pressure_is_offline_safe_and_the_manual_and_delegated_rolls_match() {
        let (mut s, mut c) = start(Drift, Chitin);
        for a in [Commit, Watch, Strike, Close, Cut] {
            assert!(!apply(&mut s, &mut c, Track(a)));
        }
        assert!(apply(&mut s, &mut c, Track(Open)));
        assert!(apply(&mut s, &mut c, Track(Close)));
        assert!(apply(&mut s, &mut c, Track(Open)));
        for a in [Sound, Auto, Bank, Track(Strike), Track(Glue)] {
            assert!(!apply(&mut s, &mut c, a));
        }
        assert!(apply(&mut s, &mut c, Track(Commit)));
        assert!(apply(&mut s, &mut c, Track(Press)));
        assert!(!apply(&mut s, &mut c, Track(Press)));
        assert_eq!(trace(&c).encounter.as_ref().unwrap().wait, 3);
        assert!(apply(&mut s, &mut c, Auto));
        let before = c.depths.clone();
        let data = serde_json::to_string(&c.depths).unwrap();
        c.depths = serde_json::from_str(&data).unwrap();
        tick(&mut s, &mut c, 100000., true);
        assert_eq!(before, c.depths);
        assert!(!apply(&mut s, &mut c, Track(Cut)));
        assert!(apply(&mut s, &mut c, Manual));
        let mut manual = c.clone();
        assert!(apply(&mut s, &mut c, Auto));
        tick(&mut s, &mut c, 120., false);
        for _ in 0..80 {
            if trace(&manual).phase != Phase::Contest {
                break;
            }
            let command = trace(&manual).encounter.as_ref().unwrap().automatic();
            assert!(apply(&mut s, &mut manual, Track(command)));
        }
        assert_eq!(trace(&c).phase, Phase::Report);
        assert_eq!(trace(&c), trace(&manual));
        assert_eq!(trace(&c).pages, 2);
        assert!(apply(&mut s, &mut c, Track(Close)));
        assert!(!apply(&mut s, &mut c, Track(Open)));
        assert!(apply(&mut s, &mut c, Withdraw));
        assert_eq!(c.depths.study(Chitin), 0);
    }

    #[test]
    fn watch_or_help_pay_once_only_at_the_gate_and_can_teach_the_next_descent() {
        for action in [Watch, Commit] {
            let (mut s, mut c) = start(Piaf, Guardian);
            let stock = c.depths.run.as_ref().unwrap().tonics;
            assert!(apply(&mut s, &mut c, Track(Open)));
            assert!(apply(&mut s, &mut c, Track(action)));
            assert_eq!(
                c.depths.run.as_ref().unwrap().tonics,
                stock - u8::from(action == Commit)
            );
            assert_eq!(c.depths.study(Guardian), 0);
            assert!(!apply(&mut s, &mut c, Track(Watch)));
            assert!(apply(&mut s, &mut c, Track(Close)));
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            assert!(apply(&mut s, &mut c, Bank));
            let rank = if action == Watch { 1 } else { 2 };
            assert_eq!(c.depths.study(Guardian), rank);
            c.depths = retune(&c.depths);
            assert_eq!(c.depths.study(Guardian), rank);
            c.horizon.notes = 2;
            assert!(!apply(&mut s, &mut c, Annotate(Hare)));
            assert!(apply(&mut s, &mut c, Annotate(Guardian)));
            assert!(!apply(&mut s, &mut c, Annotate(Guardian)));
            assert_eq!(c.horizon.notes, 0);
            assert!(apply(&mut s, &mut c, Enter(Drift)));
            let chorus = s.resources.chorus;
            assert!(apply(&mut s, &mut c, Sound));
            assert_eq!(s.resources.chorus, chorus - f64::from(2 - rank));
        }
    }

    #[test]
    fn wild_encounters_respond_to_theory_sustain_and_tempo_and_end_within_a_board() {
        let d = Depths::default();
        for (creature, p) in &deck().creatures {
            let mut wins = [0, 0];
            for (index, training) in [0, 5].into_iter().enumerate() {
                let h = Horizon {
                    theory: training,
                    stamina: training,
                    tempo: training,
                    ..Horizon::default()
                };
                for seed in 0..1000 {
                    let mut f = Contest::new(*p, &d, &h, seed, Scars::default().effects());
                    for _ in 0..128 {
                        if f.won() || f.wounds >= 18 || f.load >= 100 {
                            break;
                        }
                        assert!(f.step(f.automatic()));
                    }
                    assert!(f.won() || f.wounds >= 18 || f.load >= 100);
                    wins[index] += u32::from(f.won());
                }
            }
            println!(
                "{creature:?} survey auto wins in 1000 trials, baseline and level 5: {wins:?}"
            );
            assert!(wins[1] >= wins[0] && wins[0] > 0);
        }
    }
}
