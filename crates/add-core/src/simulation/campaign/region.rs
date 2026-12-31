//! The Loire relay network. A route is live only while every stop on a path
//! home is friendly. Town, map and expedition share the one resource ledger.
use super::{Action, Campaign, GameState, Orders, field::Routes};
use crate::state::{BASE_Q, BASE_R, SURVIVOR_CAVE_Q, SURVIVOR_CAVE_R};
use serde::{Deserialize, Serialize};

use super::engine::{Charge, Entity};

mod branches;
mod governor;
mod network;

const N: usize = 11;
const TURN: f64 = 60.;
// IDs are stable across saves. OSM place names are provenance, not a second map.
// Only Studio and Bresme are canonical assignments. Other authored settlements
// use the nearest open 3 km hex to their commune's offset from Pernay.
// The Dead City lies outside this campaign and has no tile or political offers.
pub(super) const ANCHORS: [Option<(i8, i8)>; N] = [
    Some((BASE_Q, BASE_R)),
    Some((SURVIVOR_CAVE_Q, SURVIVOR_CAVE_R)),
    Some((-1, 3)), // Ambillou
    Some((-2, 6)), // Cinq-Mars
    Some((0, 6)),  // Luynes
    Some((2, 4)),  // Fondettes
    Some((3, 3)),  // La Membrolle
    None,          // Tours
    Some((-1, 6)), // Savonnières
    Some((2, 3)),  // Saint-Roch
    Some((5, 1)),  // Notre-Dame
];

// Trade agreements only. They never convey movement, vision, or coverage.
const PARTNERS: [[u8; 2]; 19] = [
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
    Branch(branches::Command),
    Governor(governor::Command),
    Network(network::Command),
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
    // Allegiance determines routes. An office determines who can give
    // orders. Neither a founder nor an ally has an implicit appointment.
    // A vacant office must remain distinguishable from a pre-office save.
    authority: Option<Entity>,
    rank: u8,
    // Snapshot projections. Neither commands nor production trust saved quotes.
    cell: Option<usize>,
    protected: bool,
    path: Vec<usize>,
    connected: bool,
    adjacent: bool,
    goods: Goods,
    offers: Vec<Offer>,
    #[serde(skip_serializing_if = "Option::is_none")]
    branch: Option<branches::Branch>,
    // Signed precedent, adoption turn and completed allocations. Survives
    // a change of government. Backdated benefits are never reconstructed.
    #[serde(skip_serializing_if = "Option::is_none")]
    statute: Option<(i8, u32, u32)>,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Event {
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
    Parcel,
    Archive,
    Daughter,
    Appointed,
    Empowered,
    Limited,
    AwayBallot,
    Assembly,
    AwayAssembly,
    Dance,
    Petition,
    Ballot,
    Renewed,
    Kitchen,
    School,
    Resettle,
    Hearing,
    Recall,
    Secession,
    Lesson,
    Scout,
    Claim,
    Corridor,
    Convoy,
    Withdraw,
    Station,
    Embargo,
    Federation,
}

impl Event {
    pub(super) fn governance(self) -> bool {
        matches!(
            self,
            Self::Appointed
                | Self::Empowered
                | Self::Limited
                | Self::Dance
                | Self::Petition
                | Self::Ballot
                | Self::AwayBallot
                | Self::Assembly
                | Self::AwayAssembly
                | Self::Renewed
                | Self::Kitchen
                | Self::School
                | Self::Hearing
                | Self::Recall
                | Self::Secession
        )
    }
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
    routes: Vec<[u8; 2]>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pending: Vec<branches::Founding>,
    sequence: u32,
    foundation: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    governor: Option<governor::Office>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    candidates: Vec<governor::Candidate>,
    #[serde(skip_serializing_if = "Option::is_none")]
    delegation: Option<branches::Delegation>,
    #[serde(skip_serializing_if = "network::Network::hidden")]
    network: network::Network,
    founded: bool,
    #[serde(default)]
    mandate: bool,
    pub(super) policy: Policy,
    target: Option<u8>,
    reserve: u8,
    pub(super) turn: u32,
    progress: f64,
    budget: u16,
    pressure: u8,
    dispatches: Vec<Dispatch>,
}

impl Site {
    fn transfer(&mut self, holder: Holder) {
        self.holder = holder;
        self.authority = match holder {
            Free => None,
            Studio | Relay => Some(Entity::Hero),
            Ally | Rebel => Some(Entity::Council),
        };
    }

    fn obeys(&self, actor: &Entity) -> bool {
        self.authority.as_ref() == Some(actor)
    }
}

impl Default for Region {
    fn default() -> Self {
        let mut r = Self {
            sites: Default::default(),
            routes: Vec::new(),
            pending: Vec::new(),
            sequence: 0,
            foundation: None,
            governor: None,
            candidates: vec![],
            delegation: None,
            network: Default::default(),
            founded: false,
            mandate: false,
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
            authority: Some(Entity::Hero),
            ..Site::default()
        };
        r.project();
        r
    }
}

fn partners(i: usize) -> impl Iterator<Item = usize> {
    PARTNERS.iter().filter_map(move |&[a, b]| {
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
    fn identity(&self, site: u8) -> super::engine::Entity {
        super::engine::Entity::Settlement(self.foundation.unwrap_or_default(), site)
    }
    pub(super) fn until_turn(&self) -> f64 {
        (TURN - self.progress)
            .clamp(0.001, TURN)
            .min(self.network.boundary())
    }
    pub fn holdings(&self) -> u32 {
        self.sites.iter().filter(|s| s.holder == Relay).count() as u32
    }
    #[cfg(not(target_arch = "wasm32"))]
    pub(super) fn marching(&self) -> bool {
        self.policy == Policy::March
    }
    pub(super) fn commands_studio(&self) -> bool {
        self.sites[0].obeys(&Entity::Hero)
    }
    pub(super) fn linked_relays(&self) -> u32 {
        if !self.commands_studio() {
            return 0;
        }
        self.sites
            .iter()
            .filter(|s| s.connected && s.holder == Relay && s.obeys(&Entity::Hero))
            .count() as u32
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
    // Use the very same safe-route search as a walking Hero. A disconnected
    // patch of light, a previous survey or a similar ring elsewhere cannot
    // supply a settlement. Reloaded projections are always recomputed.
    fn paths(&mut self, s: &GameState) {
        let routes = Routes::from_base(&s.hexes, false);
        for (i, site) in self.sites.iter_mut().enumerate() {
            site.cell =
                ANCHORS[i].and_then(|(q, r)| s.hexes.iter().position(|h| (h.q, h.r) == (q, r)));
            site.path = match site.cell {
                Some(index) if i == 0 => vec![index],
                Some(index) => routes
                    .as_ref()
                    .and_then(|r| r.path(index))
                    .unwrap_or_default(),
                None => Vec::new(),
            };
            site.protected = !site.path.is_empty();
        }
    }

    fn project(&mut self) {
        self.network.project(&self.sites);
        self.routes = PARTNERS
            .into_iter()
            .filter(|&[a, b]| {
                self.sites[a as usize].cell.is_some() && self.sites[b as usize].cell.is_some()
            })
            .collect();
        self.target = self.target.filter(|t| (1..N as u8).contains(t));
        // Never redirect a standing order when its issuer loses office.
        // Leave the target selected so that a later order is explicit.
        if !self.sites[0].obeys(&Entity::Hero)
            || (self.policy == Policy::Expand
                && self.target.is_some_and(|id| {
                    let site = &self.sites[id as usize];
                    site.holder != Free && !site.obeys(&Entity::Hero)
                }))
        {
            self.policy = Policy::Hold;
        }
        let governing = self.sites[0].obeys(&Entity::Hero);
        let mut reached = [false; N];
        reached[0] = true;
        // Flood from the Studio, never from an isolated cluster of allies.
        for _ in 1..N {
            let mut changed = false;
            for i in 1..N {
                if !reached[i]
                    && self.sites[i].protected
                    && (matches!(self.sites[i].holder, Ally | Relay)
                        || self.network.transit(i, self.turn))
                    && partners(i).any(|j| reached[j])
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
            let links = partners(i).filter(|&j| reached[j]).count();
            let site = &mut self.sites[i];
            site.connected = reached[i];
            site.adjacent = links > 0 && site.protected;
            site.goods = match i {
                0 => Goods::None,
                2 | 6 | 8 => Goods::Supplies,
                3 | 5 | 9 => Goods::Bass,
                _ => Goods::Chorus,
            };
            site.offers.clear();
            let commands_here = site.obeys(&Entity::Hero);
            let mut quote = |command, bass, supplies, memory| {
                site.offers.push(Offer {
                    command,
                    bass,
                    supplies,
                    memory,
                })
            };
            let id = i as u8;
            if !site.protected {
                continue;
            }
            if !site.charted {
                quote(Survey(id), 4, 0, 0);
                continue;
            }
            if !governing || !self.founded || !site.adjacent {
                continue;
            }
            match site.holder {
                Free => quote(Settle(id), 0, 4, 0),
                Relay => {
                    if !commands_here {
                        continue;
                    }
                    if site.rank < 3 {
                        quote(Fortify(id), 0, 2 + site.rank, 0)
                    }
                    quote(Charter(id), 0, 0, 0);
                }
                Ally if !self.network.sanctioned(i, self.turn) => quote(
                    Exchange(id),
                    0,
                    if self.mandate { 2 } else { 3 },
                    if site
                        .branch
                        .as_ref()
                        .is_some_and(branches::Branch::reading_room)
                    {
                        3
                    } else if site.rank >= 3 {
                        2
                    } else {
                        1
                    },
                ),
                Rebel => {
                    quote(Envoy(id), 0, if self.mandate { 1 } else { 2 }, 0);
                    if self.policy == Policy::March {
                        quote(Strike(id), 0, 4, if links >= 2 { 3 } else { 2 })
                    }
                }
                Studio | Ally => {}
            }
        }
    }
}

// Council and town petitions create actual branches, not unrelated enemies.
pub(super) fn bell(c: &mut Campaign, ally: bool, signer: super::town::Witness) {
    c.region
        .pending
        .push(branches::Founding::bell(ally, signer).carry(&c.town));
}
pub(super) fn ballot(c: &mut Campaign, ally: bool, signer: super::town::Witness) {
    c.region
        .pending
        .push(branches::Founding::ballot(ally, signer).carry(&c.town));
}

fn place_branches(r: &mut Region) {
    // A branch waiting in the village cannot found an unprotected outpost.
    while let Some(founding) = r.pending.first() {
        let ally = founding.ally;
        // Prefer a new site on a live border. If the frontier is full a local
        // relay can ask for independence, but the Studio cannot change hands.
        let site = (1..N)
            .filter(|&i| {
                r.sites[i].adjacent
                    && matches!(r.sites[i].holder, Free | Relay)
                    && r.governor.as_ref().is_none_or(|g| g.site as usize != i)
            })
            .min_by_key(|&i| {
                (
                    r.sites[i].holder == Relay,
                    r.sites[i].branch.is_some(),
                    r.sites[i].charted,
                    i,
                )
            });
        let Some(i) = site else { break };
        let founding = r.pending.remove(0);
        branches::place(r, i, founding);
        let s = &mut r.sites[i];
        s.charted = true;
        s.transfer(if ally { Ally } else { Rebel });
        s.rank = if ally { 1 } else { 2 };
        r.report(i, if ally { Event::Pact } else { Event::Mutiny });
        r.project();
    }
}

fn authorized(c: &Campaign, policy: Policy) -> bool {
    policy == Policy::Hold
        || (c.region.sites[0].obeys(&Entity::Hero)
            && c.region.founded
            && c.decision.is_some()
            && c.automation
            && (policy != Policy::March || c.memory > 0))
}

pub(super) fn assignments(r: &Region, world: &mut super::engine::World) {
    governor::assignments(r, world);
    network::assignments(r, world);
}
pub fn sync(s: &GameState, c: &mut Campaign) {
    c.region.mandate = c.hearings.mandate();
    c.region.paths(s);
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
            Action::Charter | Action::Seize => c.region.pending.push(branches::Founding::loft(
                decision == Action::Charter,
                &c.town,
            )),
            _ => c.region.project(),
        }
    }
    if c.region.founded {
        c.region.foundation.get_or_insert(c.cycle);
    }
    governor::sync(c);
    place_branches(&mut c.region);
    branches::refresh(c);
    network::refresh(c);
}

/// A shutdown never signs a political contract. Dangerous permission expires.
pub(super) fn stand_down(r: &mut Region) {
    branches::cancel(r);
    governor::limit(r);
    r.policy = Policy::Hold;
    r.project();
}

fn transact(s: &mut GameState, c: &mut Campaign, offer: Offer, reserve: u8) -> bool {
    use Command::*;
    // Manual and automated execution recheck current rights before payment.
    if !matches!(offer.command, Survey(_)) && !c.region.sites[0].obeys(&Entity::Hero) {
        return false;
    }
    if let Fortify(id) | Charter(id) = offer.command {
        if !c
            .region
            .sites
            .get(id as usize)
            .is_some_and(|site| site.holder == Relay && site.obeys(&Entity::Hero))
        {
            return false;
        }
    }
    let cost = u32::from(offer.supplies);
    let Some(after) = Charge::balance(c.town.supplies, cost, reserve) else {
        return false;
    };
    if s.resources.bassline < f64::from(offer.bass) {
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
            site.transfer(Relay);
            site.rank = 1;
            (i, Event::Found)
        }
        Fortify(i) => {
            r.sites[i as usize].rank += 1;
            (i, Event::Guard)
        }
        Charter(i) => {
            if let Some(g) = r.governor.take_if(|g| g.site == i) {
                branches::charter(r, &c.town, i as usize, g.signer, true);
            } else {
                branches::independence(r, &c.town, i as usize, true);
            }
            let site = &mut r.sites[i as usize];
            site.transfer(Ally);
            site.rank = site.rank.max(1);
            c.allies = c.allies.saturating_add(1);
            (i, Event::Pact)
        }
        Envoy(i) | Strike(i) => {
            let peace = matches!(offer.command, Envoy(_));
            branches::visit(r, i as usize, peace);
            let site = &mut r.sites[i as usize];
            site.rank = site.rank.saturating_sub(1);
            if site.rank > 0 {
                (i, if peace { Event::Parley } else { Event::Siege })
            } else {
                site.rank = 1;
                site.transfer(if peace {
                    c.allies = c.allies.saturating_add(1);
                    Ally
                } else {
                    Relay
                });
                (i, if peace { Event::Truce } else { Event::Capture })
            }
        }
        Exchange(i) => {
            branches::dealt(r, i as usize);
            branches::teach(r, &mut c.town, i as usize);
            let site = &mut r.sites[i as usize];
            site.rank = site.rank.saturating_add(1).min(3);
            (i, Event::Deal)
        }
        _ => return false,
    };
    c.town.supplies = after;
    s.resources.bassline -= f64::from(offer.bass);
    s.resources.lifetime_spent += f64::from(offer.bass);
    c.memory = c.memory.saturating_add(u32::from(offer.memory));
    r.report(i as usize, event);
    use super::engine::Outcome;
    let site = r.identity(i);
    if matches!(event, Event::Truce | Event::Pact) {
        c.world
            .relate(site.clone(), super::engine::Role::Ally, Entity::Studio);
    }
    c.world.record(
        Outcome::Region(event, cost),
        vec![Entity::Studio, site.clone()],
        vec![Entity::Studio, site],
        None,
    );
    r.project();
    true
}

pub fn apply(s: &mut GameState, c: &mut Campaign, command: Command) -> bool {
    sync(s, c);
    if !c.region.sites[0].obeys(&Entity::Hero) && !matches!(command, Command::Survey(_)) {
        return false;
    }
    if let Command::Branch(order) = command {
        let accepted = branches::issue(c, order);
        if accepted {
            governor::sync(c);
        }
        return accepted;
    }
    if let Command::Governor(order) = command {
        return governor::issue(c, order);
    }
    if let Command::Network(order) = command {
        return network::issue(c, order);
    }
    if c.region.delegation.as_ref().is_some_and(|job| job.active()) {
        match command {
            Command::Policy(Policy::Hold) => branches::cancel(&mut c.region),
            Command::Policy(_) | Command::Target(_) | Command::Reserve(_) => return false,
            _ => {}
        }
    }
    if let Command::Policy(p) = command {
        if !authorized(c, p) {
            return false;
        }
        if matches!(p, Policy::Hold | Policy::March) {
            governor::limit(&mut c.region);
        }
        c.region.policy = p;
        c.region.project();
        return true;
    }
    let r = &mut c.region;
    match command {
        Command::Target(t)
            if r.founded
                && t.is_none_or(|i| {
                    i > 0 && r.sites.get(i as usize).is_some_and(|x| x.cell.is_some())
                }) =>
        {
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

fn campaign(c: &mut Campaign) {
    let r = &mut c.region;
    r.pressure = r.pressure.saturating_add(1);
    if r.pressure < 3 {
        return;
    }
    r.pressure = 0;
    // Attacks dismantle one wall at a time. Only an unfortified relay defects.
    if let Some(i) = (1..N)
        .filter(|&i| r.sites[i].connected && r.sites[i].holder == Relay)
        .min_by_key(|&i| {
            (
                r.sites[i].rank,
                !partners(i).any(|j| r.sites[j].holder == Rebel),
                i,
            )
        })
    {
        let site = &mut r.sites[i];
        if site.rank > 1 {
            site.rank -= 1;
            r.report(i, Event::Breach);
        } else {
            site.transfer(Rebel);
            site.rank = 2;
            r.governor.take_if(|g| g.site as usize == i);
            branches::independence(r, &c.town, i, false);
            c.rebellions = c.rebellions.saturating_add(1);
            r.report(i, Event::Mutiny);
        }
        r.project();
    }
}

fn advance(s: &mut GameState, c: &mut Campaign, offline: bool) {
    let r = &mut c.region;
    r.turn = r.turn.saturating_add(1);
    if r.network.expires(r.turn) {
        r.project();
    }
    let res = &mut s.resources;
    let (office, bonus) = governor::collect(r, &mut c.town, offline.then_some(c.orders));
    for (i, site) in r
        .sites
        .iter()
        .enumerate()
        .filter(|(_, x)| x.connected && x.holder == Relay)
    {
        let n = site
            .rank
            .saturating_add(r.network.bonus(i))
            .saturating_add(if i == office { bonus } else { 0 });
        match site.goods {
            Goods::Supplies => {
                c.town.supplies = c.town.supplies.saturating_add(u32::from(n)).min(999)
            }
            Goods::Bass => res.bassline = (res.bassline + f64::from(n) * 4.).min(res.bassline_cap),
            Goods::Chorus => res.chorus = (res.chorus + f64::from(n) * 2.).min(res.chorus_cap),
            Goods::None => {}
        }
    }
    // The mandate in effect at the start of the turn determines its yield.
    // A petition, vote or breakaway changes the next shipment.
    governor::advance(c, offline);
    network::turn(c, offline);
    let r = &mut c.region;
    if !r.sites[0].obeys(&Entity::Hero) {
        return;
    }
    // A named delegation replaces the usual Trade action for this turn.
    // Even when paused it can never fall through into an unrelated exchange.
    if r.delegation.as_ref().is_some_and(|job| job.active()) {
        branches::step(c, offline);
        return;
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
        && r.sites
            .iter()
            .any(|site| site.holder == Relay && site.connected)
        && r.sites[0].obeys(&Entity::Hero)
        && let Some(ticket) = Charge::reserve(&mut c.town.supplies, 2, reserve)
    {
        ticket.settle();
        c.memory = c.memory.saturating_add(1);
        c.region.report(0, Event::Patrol);
    }
}

pub fn tick(s: &mut GameState, c: &mut Campaign, seconds: f64, offline: bool) {
    if !seconds.is_finite() || seconds <= 0. {
        return;
    }
    if !c.region.founded {
        if c.decision.is_none() {
            return;
        }
        sync(s, c);
    }
    if !c.region.founded {
        return;
    }
    c.region.progress = c.region.progress.clamp(0., TURN) + seconds.min(28800.);
    if c.region.progress >= TURN || seconds + 1e-7 >= c.region.network.boundary() {
        sync(s, c)
    }
    network::tick(c, seconds, offline);
    while c.region.progress >= TURN {
        c.region.progress -= TURN;
        advance(s, c, offline);
        branches::refresh(c);
        network::refresh(c);
    }
}

#[cfg(test)]
mod tests {
    use super::Command::{
        Charter, Envoy, Exchange, Fortify, Reserve, Settle, Strike, Survey, Target,
    };
    use super::*;

    fn cover(s: &mut GameState, ring: u8) {
        use crate::state::HexVisualState::*;
        for hex in &mut s.hexes {
            if hex.state != Blocked {
                hex.state = if hex.distance <= ring {
                    Stabilized
                } else {
                    Inactive
                };
            }
        }
    }

    fn world(vote: Action) -> (GameState, Campaign) {
        let mut s = GameState::new();
        s.resources.bassline = 90.;
        cover(&mut s, 6);
        let mut c = Campaign {
            decision: Some(vote),
            automation: true,
            memory: 1,
            ..Default::default()
        };
        sync(&s, &mut c);
        (s, c)
    }

    #[test]
    fn the_actual_safe_route_gates_regional_access() {
        let mut s = GameState::new();
        let mut c = Campaign::default();
        s.resources.bassline = 4.;
        assert!(!apply(&mut s, &mut c, Survey(7)));
        assert!(!apply(&mut s, &mut c, Survey(255)));
        assert!(!apply(&mut s, &mut c, Survey(1)));
        assert!(!apply(&mut s, &mut c, Survey(2)));
        cover(&mut s, 5);
        assert!(apply(&mut s, &mut c, Survey(2)));
        assert_eq!(s.resources.bassline, 0.);
        s.resources.bassline = 4.;
        assert!(!apply(&mut s, &mut c, Survey(1)));
        cover(&mut s, 6);
        assert!(apply(&mut s, &mut c, Survey(1)));
        assert_eq!(s.resources.bassline, 0.);
        assert_eq!(c.region.sites[1].path.len(), 7);
        assert_eq!(c.region.sites[7].cell, None);
        assert_eq!(
            c.region.sites.iter().filter(|site| site.protected).count(),
            10
        );
        assert!(!apply(&mut s, &mut c, Survey(2)));
        c.town.supplies = 20;
        assert!(!apply(&mut s, &mut c, Settle(1)));
        assert!(!apply(&mut s, &mut c, Command::Policy(Policy::March)));
        assert_eq!(c.town.supplies, 20);
    }

    #[test]
    fn coverage_contraction_freezes_old_surveys_and_offline_income() {
        let (mut s, mut c) = world(Action::Stay);
        c.orders = Orders::Gather;
        c.town.supplies = 24;
        for cmd in [
            Survey(1),
            Settle(1),
            Survey(2),
            Target(Some(2)),
            Command::Policy(Policy::Expand),
        ] {
            assert!(apply(&mut s, &mut c, cmd));
        }
        let stock = c.town.supplies;
        // A lit endpoint beyond a gap is also inaccessible.
        cover(&mut s, 0);
        let cave = c.region.sites[1].cell.unwrap();
        s.hexes[cave].state = crate::state::HexVisualState::Stabilized;
        c.region = serde_json::from_str(&serde_json::to_string(&c.region).unwrap()).unwrap();
        assert!(!apply(&mut s, &mut c, Fortify(1)));
        assert!(!apply(&mut s, &mut c, Settle(2)));
        assert!(!apply(&mut s, &mut c, Target(Some(7))));
        let chorus = s.resources.chorus;
        tick(&mut s, &mut c, 120., true);
        assert_eq!(c.town.supplies, stock);
        assert_eq!(s.resources.chorus, chorus);
        assert!(c.region.sites[1].charted);
        assert!(!c.region.sites[1].protected);
        assert!(!c.region.sites[1].connected);
        cover(&mut s, 1);
        tick(&mut s, &mut c, 60., true);
        assert_eq!(c.region.sites[2].holder, Relay);
        assert_eq!(c.town.supplies, stock - 4);
    }

    #[test]
    fn a_new_branch_cannot_teleport_to_a_silent_site() {
        let mut s = GameState::new();
        let mut c = Campaign {
            decision: Some(Action::Charter),
            ..Default::default()
        };
        sync(&s, &mut c);
        assert!(c.region.sites.iter().all(|site| site.holder != Ally));
        cover(&mut s, 1);
        sync(&s, &mut c);
        assert_eq!(c.region.sites[2].holder, Ally);
        assert_eq!(c.region.sites[1].holder, Free);
        assert_eq!(c.town.supplies, 4);
    }

    #[test]
    fn early_vote_keeps_the_players_survey_available_for_supply() {
        let mut s = GameState::new();
        s.resources.bassline = 86.;
        let mut c = Campaign::default();
        cover(&mut s, 3);
        assert!(apply(&mut s, &mut c, Survey(2)));
        c.decision = Some(Action::Charter);
        sync(&s, &mut c);
        assert_eq!(c.region.sites[9].holder, Ally);
        assert_eq!(c.region.sites[1].holder, Free);
        assert!(apply(&mut s, &mut c, Settle(2)));
    }

    #[test]
    fn council_branches_and_trades_are_real_transactions() {
        let (mut s, mut c) = world(Action::Charter);
        assert_eq!(c.region.sites[1].holder, Ally);
        sync(&s, &mut c);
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
        let founded = c.region.founded;
        stand_down(&mut c.region);
        assert!(c.region.sites[3].charted);
        assert_eq!(c.region.sites[3].holder, Ally);
        assert_eq!(c.region.policy, Policy::Hold);
        assert_eq!(c.region.founded, founded);
    }
}
