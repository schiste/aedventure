//! The Loire relay network. A route is live only while every stop on a path
//! home is friendly. Town, map and expedition share the one resource ledger.
use super::{Action, Chapter, GameState, Orders};
use serde::{Deserialize, Serialize};

const N: usize = 11;
const TURN: f64 = 60.;
const ROUTES: [[u8; 2]; 19] = [
    [0, 1],
    [0, 2],
    [0, 9],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [3, 8],
    [4, 8],
    [4, 5],
    [4, 9],
    [5, 6],
    [5, 7],
    [5, 9],
    [6, 7],
    [6, 9],
    [6, 10],
    [7, 10],
    [7, 8],
];

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum Policy {
    #[default]
    Hold,
    Trade,
    Expand,
    March,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Survey(u8),
    Settle(u8),
    Fortify(u8),
    Charter(u8),
    Envoy(u8),
    Exchange(u8),
    Strike(u8),
    Policy(Policy),
    Target(Option<u8>),
    Reserve(u8),
    Budget(u16),
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
enum Holder {
    #[default]
    Free,
    Studio,
    Relay,
    Ally,
    Rebel,
}
use Holder::*;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
enum Goods {
    #[default]
    None,
    Supplies,
    Bass,
    Chorus,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Offer {
    command: Command,
    bass: u8,
    supplies: u8,
    memory: u8,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
struct Site {
    charted: bool,
    holder: Holder,
    rank: u8,
    // Snapshot projections. Neither commands nor production trust saved quotes.
    connected: bool,
    adjacent: bool,
    goods: Goods,
    offers: Vec<Offer>,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Event {
    Chart,
    Found,
    Guard,
    Pact,
    Truce,
    Parley,
    Deal,
    Siege,
    Capture,
    Mutiny,
    Breach,
    Patrol,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Dispatch {
    turn: u32,
    site: u8,
    event: Event,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Region {
    sites: [Site; N],
    routes: [[u8; 2]; 19],
    founded: bool,
    policy: Policy,
    target: Option<u8>,
    reserve: u8,
    pub(super) turn: u32,
    progress: f64,
    budget: u16,
    pressure: u8,
    dispatches: Vec<Dispatch>,
}

impl Default for Region {
    fn default() -> Self {
        let mut r = Self {
            sites: Default::default(),
            routes: ROUTES,
            founded: false,
            policy: Policy::Hold,
            target: None,
            reserve: 4,
            turn: 0,
            progress: 0.,
            pressure: 0,
            budget: 1,
            dispatches: Vec::new(),
        };
        r.sites[0] = Site {
            charted: true,
            holder: Studio,
            ..Site::default()
        };
        r.project();
        r
    }
}

fn neighbours(i: usize) -> impl Iterator<Item = usize> {
    ROUTES.iter().filter_map(move |&[a, b]| {
        if i == a as usize {
            Some(b as usize)
        } else if i == b as usize {
            Some(a as usize)
        } else {
            None
        }
    })
}

impl Region {
    pub(super) fn until_turn(&self) -> f64 {
        (TURN - self.progress).clamp(0.001, TURN)
    }
    pub fn holdings(&self) -> u32 {
        self.sites.iter().filter(|s| s.holder == Relay).count() as u32
    }
    fn report(&mut self, site: usize, event: Event) {
        self.dispatches.truncate(4);
        self.dispatches.insert(
            0,
            Dispatch {
                turn: self.turn,
                site: site as u8,
                event,
            },
        );
    }
    fn project(&mut self) {
        self.routes = ROUTES;
        self.target = self.target.filter(|t| (1..N as u8).contains(t));
        let mut reached = [false; N];
        reached[0] = true;
        // Flood from the Studio, never from an isolated cluster of allies.
        for _ in 1..N {
            let mut changed = false;
            for i in 1..N {
                if !reached[i]
                    && matches!(self.sites[i].holder, Ally | Relay)
                    && neighbours(i).any(|j| reached[j])
                {
                    reached[i] = true;
                    changed = true;
                }
            }
            if !changed {
                break;
            }
        }
        for i in 0..N {
            use Command::{Charter, Envoy, Exchange, Fortify, Settle, Strike, Survey};
            let surveyed = neighbours(i).any(|j| self.sites[j].charted);
            let links = neighbours(i).filter(|&j| reached[j]).count();
            let site = &mut self.sites[i];
            site.connected = reached[i];
            site.adjacent = links > 0;
            site.goods = match i {
                0 => Goods::None,
                2 | 6 | 8 => Goods::Supplies,
                3 | 5 | 9 => Goods::Bass,
                _ => Goods::Chorus,
            };
            site.offers.clear();
            let mut quote = |command, bass, supplies, memory| {
                site.offers.push(Offer {
                    command,
                    bass,
                    supplies,
                    memory,
                })
            };
            let id = i as u8;
            if !site.charted {
                if surveyed {
                    quote(Survey(id), 4, 0, 0)
                }
                continue;
            }
            if !self.founded || !site.adjacent {
                continue;
            }
            match site.holder {
                Free => quote(Settle(id), 0, 4, 0),
                Relay => {
                    if site.rank < 3 {
                        quote(Fortify(id), 0, 2 + site.rank, 0)
                    }
                    quote(Charter(id), 0, 0, 0);
                }
                Ally => quote(Exchange(id), 0, 3, if site.rank >= 3 { 2 } else { 1 }),
                Rebel => {
                    quote(Envoy(id), 0, 2, 0);
                    if self.policy == Policy::March {
                        quote(Strike(id), 0, 4, if links >= 2 { 3 } else { 2 })
                    }
                }
                Studio => {}
            }
        }
    }
}

// Council and town petitions create actual branches, not unrelated enemies.
pub fn fork(c: &mut Chapter, ally: bool) {
    let r = &mut c.region;
    // Prefer a new site on a live border. If the frontier is full a local
    // relay can ask for independence, but the Studio cannot change hands.
    let site = (1..N)
        .filter(|&i| matches!(r.sites[i].holder, Free | Relay))
        .min_by_key(|&i| (r.sites[i].holder == Relay, !r.sites[i].adjacent, i));
    if let Some(i) = site {
        let s = &mut r.sites[i];
        s.charted = true;
        s.holder = if ally { Ally } else { Rebel };
        s.rank = if ally { 1 } else { 2 };
        r.report(i, if ally { Event::Pact } else { Event::Mutiny });
        r.project();
    }
}

fn authorized(c: &Chapter, policy: Policy) -> bool {
    policy == Policy::Hold
        || (c.region.founded
            && c.decision.is_some()
            && c.automation
            && (policy != Policy::March || c.memory > 0))
}

pub fn sync(c: &mut Chapter) {
    // Restore only orders the player could issue now. Losing a requirement
    // revokes command, whereas Watch and Gather merely pause offline attacks.
    if !authorized(c, c.region.policy) {
        c.region.policy = Policy::Hold;
    }
    c.region.project();
    if let Some(decision) = c.decision.filter(|_| !c.region.founded) {
        c.region.founded = true;
        // One wagon at the vote, enough to seed a supply route or send two envoys.
        c.town.supplies = c.town.supplies.saturating_add(4).min(999);
        match decision {
            Action::Charter => fork(c, true),
            Action::Seize => fork(c, false),
            _ => c.region.project(),
        }
    }
}

pub fn retune(old: &Region) -> Region {
    let mut next = Region::default();
    for (site, former) in next.sites.iter_mut().zip(&old.sites) {
        site.charted |= former.charted;
    }
    next.project();
    next
}

fn transact(s: &mut GameState, c: &mut Chapter, offer: Offer, reserve: u8) -> bool {
    use Command::*;
    let cost = u32::from(offer.supplies);
    if c.town.supplies < cost + u32::from(reserve) || s.resources.bassline < f64::from(offer.bass) {
        return false;
    }
    let r = &mut c.region;
    let (i, event) = match offer.command {
        Survey(i) => {
            r.sites[i as usize].charted = true;
            (i, Event::Chart)
        }
        Settle(i) => {
            let site = &mut r.sites[i as usize];
            site.holder = Relay;
            site.rank = 1;
            (i, Event::Found)
        }
        Fortify(i) => {
            r.sites[i as usize].rank += 1;
            (i, Event::Guard)
        }
        Charter(i) => {
            let site = &mut r.sites[i as usize];
            site.holder = Ally;
            site.rank = site.rank.max(1);
            c.allies = c.allies.saturating_add(1);
            (i, Event::Pact)
        }
        Envoy(i) | Strike(i) => {
            let peace = matches!(offer.command, Envoy(_));
            let site = &mut r.sites[i as usize];
            site.rank = site.rank.saturating_sub(1);
            if site.rank > 0 {
                (i, if peace { Event::Parley } else { Event::Siege })
            } else {
                site.rank = 1;
                site.holder = if peace {
                    c.allies = c.allies.saturating_add(1);
                    Ally
                } else {
                    Relay
                };
                (i, if peace { Event::Truce } else { Event::Capture })
            }
        }
        Exchange(i) => {
            let site = &mut r.sites[i as usize];
            site.rank = site.rank.saturating_add(1).min(3);
            (i, Event::Deal)
        }
        _ => return false,
    };
    c.town.supplies -= cost;
    s.resources.bassline -= f64::from(offer.bass);
    s.resources.lifetime_spent += f64::from(offer.bass);
    c.memory = c.memory.saturating_add(u32::from(offer.memory));
    r.report(i as usize, event);
    r.project();
    true
}

pub fn apply(s: &mut GameState, c: &mut Chapter, command: Command) -> bool {
    sync(c);
    if let Command::Policy(p) = command {
        if !authorized(c, p) {
            return false;
        }
        c.region.policy = p;
        c.region.project();
        return true;
    }
    let r = &mut c.region;
    match command {
        Command::Target(t) if r.founded && t.is_none_or(|i| (1..N as u8).contains(&i)) => {
            r.target = t
        }
        Command::Budget(n) if r.founded && [1, 3, 10, 0].contains(&n) => r.budget = n,
        Command::Reserve(n) if r.founded && [0, 4, 12, 24].contains(&n) => r.reserve = n,
        _ => {
            let Some(offer) = r
                .sites
                .iter()
                .flat_map(|site| &site.offers)
                .find(|o| o.command == command)
                .copied()
            else {
                return false;
            };
            return transact(s, c, offer, 0);
        }
    }
    r.project();
    true
}

fn campaign(c: &mut Chapter) {
    let r = &mut c.region;
    r.pressure = r.pressure.saturating_add(1);
    if r.pressure < 3 {
        return;
    }
    r.pressure = 0;
    // Attacks dismantle one wall at a time. Only an unfortified relay defects.
    if let Some(i) = (1..N)
        .filter(|&i| r.sites[i].holder == Relay)
        .min_by_key(|&i| {
            (
                r.sites[i].rank,
                !neighbours(i).any(|j| r.sites[j].holder == Rebel),
                i,
            )
        })
    {
        let site = &mut r.sites[i];
        if site.rank > 1 {
            site.rank -= 1;
            r.report(i, Event::Breach);
        } else {
            site.holder = Rebel;
            site.rank = 2;
            c.rebellions = c.rebellions.saturating_add(1);
            r.report(i, Event::Mutiny);
        }
        r.project();
    }
}

fn advance(s: &mut GameState, c: &mut Chapter, offline: bool) {
    let r = &mut c.region;
    r.turn = r.turn.saturating_add(1);
    let res = &mut s.resources;
    for site in r.sites.iter().filter(|x| x.connected && x.holder == Relay) {
        let n = site.rank;
        match site.goods {
            Goods::Supplies => {
                c.town.supplies = c.town.supplies.saturating_add(u32::from(n)).min(999)
            }
            Goods::Bass => res.bassline = (res.bassline + f64::from(n) * 4.).min(res.bassline_cap),
            Goods::Chorus => res.chorus = (res.chorus + f64::from(n) * 2.).min(res.chorus_cap),
            Goods::None => {}
        }
    }
    let policy = r.policy;
    if !c.automation || policy == Policy::Hold || (offline && c.orders == Orders::Watch) {
        return;
    }
    if policy == Policy::March {
        if c.memory == 0 || (offline && c.orders != Orders::Patrol) {
            return;
        }
        let strike = offline && r.pressure >= 2;
        campaign(c);
        if strike {
            c.ledger.strikes = c.ledger.strikes.saturating_add(1);
            if c.region.budget > 0 && c.ledger.strikes >= c.region.budget {
                c.ledger.stood_down = true;
                c.region.policy = Policy::Hold;
                c.region.project();
                return;
            }
        }
    }
    let r = &c.region;
    let reserve = r.reserve;
    // Targeted orders never divert the player's budget to some other site.
    let offer = r
        .sites
        .iter()
        .enumerate()
        .filter(|(i, _)| r.target.is_none_or(|t| t as usize == *i))
        .flat_map(|(_, site)| &site.offers)
        .filter_map(|&offer| {
            let priority = match (policy, offer.command) {
                (Policy::Trade, Command::Exchange(_))
                | (Policy::Expand, Command::Settle(_))
                | (Policy::March, Command::Strike(_)) => 0,
                (Policy::Expand, Command::Fortify(_)) => 1,
                _ => return None,
            };
            Some((priority, offer))
        })
        .min_by_key(|x| x.0)
        .map(|x| x.1);
    if let Some(quote) = offer {
        transact(s, c, quote, reserve);
    } else if policy == Policy::March
        && r.target.is_none()
        && r.holdings() > 0
        && c.town.supplies >= u32::from(reserve) + 2
    {
        c.town.supplies -= 2;
        c.memory = c.memory.saturating_add(1);
        c.region.report(0, Event::Patrol);
    }
}

pub fn tick(s: &mut GameState, c: &mut Chapter, seconds: f64, offline: bool) {
    if !seconds.is_finite() || seconds <= 0. {
        return;
    }
    if !c.region.founded || !authorized(c, c.region.policy) {
        sync(c)
    }
    if !c.region.founded {
        return;
    }
    c.region.progress = c.region.progress.clamp(0., TURN) + seconds.min(28800.);
    if c.region.progress >= TURN {
        c.region.project()
    }
    while c.region.progress >= TURN {
        c.region.progress -= TURN;
        advance(s, c, offline);
    }
}

#[cfg(test)]
mod tests {
    use super::Command::{
        Charter, Envoy, Exchange, Fortify, Reserve, Settle, Strike, Survey, Target,
    };
    use super::*;

    fn world(vote: Action) -> (GameState, Chapter) {
        let mut s = GameState::new();
        s.resources.bassline = 90.;
        let mut c = Chapter {
            decision: Some(vote),
            automation: true,
            memory: 1,
            ..Default::default()
        };
        sync(&mut c);
        (s, c)
    }

    #[test]
    fn only_nearby_sites_are_surveyable_and_votes_gate_expansion() {
        let mut s = GameState::new();
        let mut c = Chapter::default();
        s.resources.bassline = 4.;
        assert!(!apply(&mut s, &mut c, Survey(7)));
        assert!(!apply(&mut s, &mut c, Survey(255)));
        assert!(apply(&mut s, &mut c, Survey(1)));
        assert_eq!(s.resources.bassline, 0.);
        assert!(!apply(&mut s, &mut c, Survey(2)));
        c.town.supplies = 20;
        assert!(!apply(&mut s, &mut c, Settle(1)));
        assert!(!apply(&mut s, &mut c, Command::Policy(Policy::March)));
        assert_eq!(c.town.supplies, 20);
    }

    #[test]
    fn council_branches_and_trades_are_real_transactions() {
        let (mut s, mut c) = world(Action::Charter);
        assert_eq!(c.region.sites[1].holder, Ally);
        sync(&mut c);
        assert_eq!(c.town.supplies, 4);
        assert!(apply(&mut s, &mut c, Exchange(1)));
        assert_eq!((c.town.supplies, c.memory), (1, 2));
        assert!(!apply(&mut s, &mut c, Exchange(1)));
        let (_, mut c) = world(Action::Seize);
        assert!(!apply(&mut s, &mut c, Strike(1)));
        assert!(apply(&mut s, &mut c, Envoy(1)));
        assert_eq!(c.region.sites[1].holder, Rebel);
        assert!(apply(&mut s, &mut c, Envoy(1)));
        assert_eq!(c.region.sites[1].holder, Ally);
        assert_eq!(c.town.supplies, 0);
    }

    #[test]
    fn trade_targets_and_supplies_survive_serialization() {
        let (mut s, mut c) = world(Action::Charter);
        c.orders = Orders::Gather;
        c.town.supplies = 21;
        assert!(apply(&mut s, &mut c, Command::Policy(Policy::Trade)));
        assert!(!apply(&mut s, &mut c, Target(Some(99))));
        assert!(apply(&mut s, &mut c, Target(Some(2))));
        assert!(apply(&mut s, &mut c, Reserve(12)));
        tick(&mut s, &mut c, 63., true);
        assert_eq!(c.town.supplies, 21);
        assert!(apply(&mut s, &mut c, Target(None)));
        let saved = serde_json::to_string(&c.region).unwrap();
        let mut other = c.clone();
        other.region = serde_json::from_str(&saved).unwrap();
        tick(&mut s, &mut c, 597., true);
        for _ in 0..199 {
            tick(&mut s, &mut other, 3., true)
        }
        assert_eq!(c.region, other.region);
        assert_eq!((c.town.supplies, c.memory), (12, 5));
        assert_eq!(c.region.sites[1].rank, 3);
    }

    #[test]
    fn offline_war_needs_both_march_and_patrol_and_never_takes_the_studio() {
        let (mut s, mut c) = world(Action::Stay);
        assert!(apply(&mut s, &mut c, Survey(1)));
        assert!(apply(&mut s, &mut c, Settle(1)));
        assert!(apply(&mut s, &mut c, Command::Policy(Policy::March)));
        for order in [Orders::Watch, Orders::Gather] {
            c.orders = order;
            tick(&mut s, &mut c, 180., true);
            assert_eq!(c.region.holdings(), 1);
            assert_eq!(c.region.pressure, 0);
        }
        c.orders = Orders::Patrol;
        tick(&mut s, &mut c, 180., true);
        assert_eq!(c.region.holdings(), 0);
        assert_eq!(c.region.sites[1].holder, Rebel);
        assert_eq!(c.region.sites[0].holder, Studio);
        assert!(c.ledger.stood_down);
        assert_eq!(c.ledger.strikes, 1);
        assert_eq!(c.region.policy, Policy::Hold);
        c.town.supplies = 8;
        assert!(!apply(&mut s, &mut c, Strike(1)));
        assert!(apply(&mut s, &mut c, Command::Policy(Policy::March)));
        assert!(apply(&mut s, &mut c, Strike(1)));
        assert!(apply(&mut s, &mut c, Strike(1)));
        assert_eq!((c.region.holdings(), c.memory), (1, 5));
    }

    #[test]
    fn lost_authority_stands_down_before_manual_or_automatic_siege() {
        for missing_memory in [false, true] {
            let (mut s, mut c) = world(Action::Seize);
            assert!(apply(&mut s, &mut c, Command::Policy(Policy::March)));
            c.orders = Orders::Patrol;
            c.region.pressure = 2;
            if missing_memory {
                c.memory = 0;
            } else {
                c.automation = false;
            }
            // An old save must not confer continuing command authority.
            c.region = serde_json::from_str(&serde_json::to_string(&c.region).unwrap()).unwrap();
            let mut away = c.clone();
            assert!(!apply(&mut s, &mut c, Strike(1)));
            assert_eq!(c.region.policy, Policy::Hold);
            assert_eq!((c.town.supplies, c.region.sites[1].rank), (4, 2));
            tick(&mut s, &mut away, 60., true);
            away.memory = 1;
            away.automation = true;
            tick(&mut s, &mut away, 60., true);
            assert_eq!(away.region.policy, Policy::Hold);
            assert_eq!((away.ledger.strikes, away.region.pressure), (0, 2));
            assert!(apply(&mut s, &mut away, Envoy(1)));
        }
    }

    #[test]
    fn automatic_stand_down_revokes_strike_quotes_immediately() {
        let (mut s, mut c) = world(Action::Stay);
        c.orders = Orders::Patrol;
        for cmd in [Survey(1), Settle(1), Command::Policy(Policy::March)] {
            assert!(apply(&mut s, &mut c, cmd));
        }
        tick(&mut s, &mut c, 179., true);
        assert_eq!((c.region.pressure, c.region.holdings()), (2, 1));
        tick(&mut s, &mut c, 1., true);
        assert_eq!(c.region.policy, Policy::Hold);
        let mut offers = c.region.sites[1].offers.iter().map(|o| o.command);
        assert_eq!(offers.next(), Some(Envoy(1)));
        assert_eq!(offers.next(), None);
    }

    #[test]
    fn temporary_absence_pauses_pressure_but_hold_prevents_the_return_hit() {
        for orders in [Orders::Watch, Orders::Gather] {
            let (mut s, mut c) = world(Action::Stay);
            c.orders = orders;
            for cmd in [Survey(1), Settle(1), Command::Policy(Policy::March)] {
                assert!(apply(&mut s, &mut c, cmd));
            }
            tick(&mut s, &mut c, 120., false);
            tick(&mut s, &mut c, 59., true);
            assert_eq!((c.region.pressure, c.region.holdings()), (2, 1));
            assert_eq!(c.region.until_turn(), 1.);
            let mut safer = c.clone();
            assert!(apply(&mut s, &mut safer, Command::Policy(Policy::Hold)));
            tick(&mut s, &mut safer, 1., false);
            tick(&mut s, &mut c, 1., false);
            assert_eq!((safer.region.pressure, safer.region.holdings()), (2, 1));
            assert_eq!((c.region.pressure, c.region.holdings()), (0, 0));
            assert_eq!(c.ledger.strikes, 0); // Online losses don't consume an offline cap.
        }
    }

    #[test]
    fn expansion_respects_the_stockpile_and_grants_no_remote_outposts() {
        let (mut s, mut c) = world(Action::Stay);
        c.orders = Orders::Gather;
        c.town.supplies = 20;
        for cmd in [
            Survey(1),
            Survey(3),
            Target(Some(3)),
            Reserve(12),
            Command::Policy(Policy::Expand),
        ] {
            assert!(apply(&mut s, &mut c, cmd))
        }
        tick(&mut s, &mut c, 60., true);
        assert_eq!(c.region.holdings(), 0);
        assert!(apply(&mut s, &mut c, Target(None)));
        tick(&mut s, &mut c, 180., true);
        assert_eq!(c.region.holdings(), 2);
        assert_eq!(c.town.supplies, 12);
        assert_eq!(c.region.sites[1].rank, 1);
        assert_eq!(c.region.sites[3].rank, 1);
        assert!(apply(&mut s, &mut c, Reserve(0)));
        assert!(apply(&mut s, &mut c, Target(Some(3))));
        tick(&mut s, &mut c, 120., true);
        assert_eq!(c.region.sites[1].rank, 1);
        assert_eq!(c.region.sites[3].rank, 3);
        assert_eq!(c.town.supplies, 5);
    }

    #[test]
    fn relay_yields_and_reach_depend_on_a_live_path() {
        let (mut s, mut c) = world(Action::Stay);
        c.town.supplies = 32;
        for cmd in [Survey(1), Survey(3), Settle(1), Settle(3), Fortify(3)] {
            assert!(apply(&mut s, &mut c, cmd))
        }
        s.resources.bassline = 0.;
        tick(&mut s, &mut c, 60., false);
        assert_eq!(s.resources.bassline, 8.);
        c.region.sites[1].holder = Rebel;
        tick(&mut s, &mut c, 60., false);
        assert!(!c.region.sites[3].connected);
        assert_eq!(s.resources.bassline, 8.);
        assert!(apply(&mut s, &mut c, Envoy(1)));
        assert!(apply(&mut s, &mut c, Charter(3)));
        assert_eq!(c.region.sites[3].holder, Ally);
        let next = retune(&c.region);
        assert!(next.sites[3].charted);
        assert_eq!(next.sites[3].holder, Free);
        assert_eq!(next.policy, Policy::Hold);
        assert!(!next.founded);
    }
}
