//! Contracts reserve a traveller and supplies against a protected corridor.
//! Topology and terms are rechecked at departure and at delivery.
use super::Entity;
use super::{Campaign, Event, Holder, N, Orders, Policy, Region, Site, TURN, branches, partners};
use serde::{Deserialize, Serialize};

mod tactics;
use tactics::Front;
pub use tactics::Order as Tactic;

const GATE: usize = 10;
const EPISODES: u8 = 6;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Action {
    Scout,
    Claim,
    Found,
    Treaty,
    Convoy,
    Research,
    Guard,
    Neutral,
    Allied,
    Federate,
    Support,
    Spy,
    Sanction,
    Lift,
}
use Action::*;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Start {
        site: u8,
        seal: u32,
        action: Action,
        member: [u32; 2],
        away: bool,
    },
    Order {
        site: u8,
        seal: u32,
        stance: Tactic,
    },
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
struct Local {
    seen: Option<u32>,
    claim: bool,
    blocked: bool,
    passage: u32,
    stores: u8,
    studied: bool,
    politics: u8,
    embargo: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Job {
    site: u8,
    dock: u8,
    seal: u32,
    action: Action,
    member: [u32; 2],
    price: u8,
    left: u8,
    expiry: u32,
    away: bool,
    holder: Holder,
    #[serde(skip_serializing_if = "Option::is_none")]
    front: Option<Front>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Quote {
    action: Action,
    price: u8,
    turns: u8,
}

#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub(super) struct Network {
    places: [Local; N],
    jobs: Vec<Job>,
    seal: u32,
    returned: u32,
    // Each episode remembers whose account was carried home.
    stations: Vec<Action>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    offers: Vec<Vec<Quote>>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    residents: Vec<[u32; 2]>,
}

impl Network {
    pub(super) fn hidden(&self) -> bool {
        self.offers.is_empty() && self.seal == 0
    }

    pub(super) fn boundary(&self) -> f64 {
        self.jobs
            .iter()
            .filter_map(|job| job.front.as_ref().map(Front::deadline))
            .fold(TURN, f64::min)
    }

    fn access(&self, r: &Region, i: usize) -> bool {
        i == 0
            || (r.sites[i].protected && self.places[i].passage > r.turn)
            || (r.sites[i].protected
                && !self.places[i].blocked
                && matches!(r.sites[i].holder, Holder::Ally | Holder::Relay))
    }

    // Mark the places that can currently carry supplies back to Studio.
    fn reach(&self, r: &Region, without: usize) -> [bool; N] {
        let mut reached = [false; N];
        reached[0] = true;
        for _ in 1..N {
            let mut changed = false;
            for i in 1..N {
                if i != without
                    && !reached[i]
                    && self.access(r, i)
                    && partners(i).any(|p| reached[p])
                {
                    reached[i] = true;
                    changed = true;
                }
            }
            if !changed {
                break;
            }
        }
        reached
    }

    fn dock(&self, r: &Region, i: usize) -> Option<u8> {
        if i == 0 || !r.sites.get(i)?.protected || !r.sites[i].charted {
            return None;
        }
        let reached = self.reach(r, i);
        partners(i).find(|&p| reached[p]).map(|p| p as u8)
    }

    fn open(&self, r: &Region, i: usize) -> bool {
        self.access(r, i) && self.dock(r, i).is_some()
    }

    pub(super) fn bonus(&self, i: usize) -> u8 {
        u8::from(self.places[i].studied)
    }

    pub(super) fn transit(&self, i: usize, turn: u32) -> bool {
        self.places[i].passage > turn
    }

    pub(super) fn expires(&self, turn: u32) -> bool {
        self.places
            .iter()
            .any(|local| local.passage == turn || local.embargo == turn)
    }

    pub(super) fn sanctioned(&self, i: usize, turn: u32) -> bool {
        self.places[i].embargo > turn
    }

    pub(super) fn project(&mut self, sites: &[Site; N]) {
        for (site, local) in sites.iter().zip(&mut self.places) {
            if site.holder != Holder::Ally && local.passage == u32::MAX {
                local.passage = 0;
            }
        }
    }

    pub(super) fn escorting(&self, slot: u8, generation: u32) -> bool {
        self.jobs
            .iter()
            .any(|job| job.member == [u32::from(slot), generation])
    }
}

fn available(c: &Campaign, i: usize) -> Option<u8> {
    let r = &c.region;
    let net = &r.network;
    if !r.founded
        || !c.automation
        || net.jobs.len() >= 2
        || net.jobs.iter().any(|j| j.site as usize == i)
    {
        return None;
    }
    net.dock(r, i)
}

fn quote(c: &Campaign, i: usize, action: Action) -> Option<Quote> {
    let r = &c.region;
    let net = &r.network;
    let local = net.places[i];
    let site = &r.sites[i];
    let fresh = local
        .seen
        .is_some_and(|seen| r.turn.saturating_sub(seen) <= 6);
    let branch = matches!(site.holder, Holder::Ally | Holder::Rebel);
    // Both callers establish the route before quoting its local terms.
    let open = net.access(r, i);
    let price = match action {
        Scout if !fresh => 1,
        Claim if fresh && !local.claim && site.holder == Holder::Free => 0,
        Found if fresh && local.claim && site.holder == Holder::Free => 4,
        Treaty if fresh && branch && local.passage <= r.turn.saturating_add(2) => {
            if local.politics != 0 { 1 } else { 2 }
        }
        Convoy if branch && open && local.stores >= 3 && !net.sanctioned(i, r.turn) => 2,
        Research if open && fresh && !local.studied => 2,
        Guard if fresh && site.holder == Holder::Rebel && !open && r.policy != Policy::March => 3,
        Federate
            if fresh
                && site.holder == Holder::Ally
                && site.rank >= 2
                && net.transit(i, r.turn)
                && local.passage != u32::MAX =>
        {
            3
        }
        Support if fresh && site.holder == Holder::Rebel && local.politics & 1 == 0 => 2,
        Spy if fresh && site.holder == Holder::Rebel && !open && local.politics & 2 == 0 => 1,
        Sanction if fresh && branch && !net.sanctioned(i, r.turn) => 0,
        Lift if net.sanctioned(i, r.turn) => 0,
        Neutral | Allied
            if i == GATE
                && open
                && c.depths.has_ticket()
                && net.stations.len() < usize::from(EPISODES)
                && (action == Neutral || local.passage > r.turn.saturating_add(2)) =>
        {
            if action == Neutral { 1 } else { 2 }
        }
        _ => return None,
    };
    let turns = match action {
        Claim | Guard | Sanction | Lift => 0,
        _ => 1 + u8::from(site.path.len() > 5),
    };
    Some(Quote {
        action,
        price,
        turns,
    })
}

pub(super) fn refresh(c: &mut Campaign) {
    if !c.region.founded || !c.automation {
        c.region.network.offers.clear();
        c.region.network.residents.clear();
        return;
    }
    let actions = [
        Scout, Claim, Found, Treaty, Convoy, Research, Guard, Neutral, Allied, Federate, Support,
        Spy, Sanction, Lift,
    ];
    c.region.network.offers = (0..N)
        .map(|i| {
            if available(c, i).is_none() {
                return Vec::new();
            }
            actions
                .iter()
                .filter_map(|&action| quote(c, i, action))
                .collect()
        })
        .collect();
    c.region.network.residents = (0..c.town.population())
        .map(|i| [i as u32, c.town.fair_generation(i)])
        .filter(|&[slot, generation]| {
            c.town.escort_available(slot as u8, generation)
                && !c
                    .region
                    .governor
                    .is_some_and(|g| u32::from(g.signer.household) == slot)
        })
        .collect();
}

fn report(c: &mut Campaign, site: u8, member: Option<[u32; 2]>, event: Event, price: u32) {
    use super::super::engine::{Entity, Outcome};
    c.region.report(usize::from(site), event);
    let destination = c.region.identity(site);
    let actor = member.map_or(Entity::Studio, |[slot, generation]| {
        Entity::Resident(slot as u8, generation)
    });
    c.world.record(
        Outcome::Region(event, price),
        vec![actor, destination.clone()],
        vec![destination],
        None,
    );
}

fn credit(c: &mut Campaign) {
    let owed = &mut c.region.network.returned;
    let payable = (*owed).min(999_u32.saturating_sub(c.town.supplies));
    c.town.supplies += payable;
    *owed -= payable;
}

pub(super) fn issue(c: &mut Campaign, command: Command) -> bool {
    match command {
        Command::Start {
            site,
            seal,
            action,
            member,
            away,
        } => {
            let i = usize::from(site);
            let Some(dock) = available(c, i) else {
                return false;
            };
            let Some(offer) = quote(c, i, action) else {
                return false;
            };
            let r = &mut c.region;
            let floor = if offer.price == 0 { 0 } else { r.reserve };
            let Some(after) =
                super::Charge::balance(c.town.supplies, u32::from(offer.price), floor)
            else {
                return false;
            };
            if seal != r.network.seal || (away && (action != Guard || c.orders != Orders::Patrol)) {
                return false;
            }
            if matches!(action, Claim | Sanction | Lift) {
                r.network.seal += 1;
                let local = &mut r.network.places[i];
                let event = if action == Claim {
                    local.claim = true;
                    Event::Claim
                } else {
                    local.embargo = if action == Sanction {
                        r.turn.saturating_add(4)
                    } else {
                        0
                    };
                    Event::Embargo
                };
                r.project();
                report(c, site, None, event, 0);
                refresh(c);
                return true;
            }
            if member[0] >= 8
                || r.governor
                    .is_some_and(|g| u32::from(g.signer.household) == member[0])
            {
                return false;
            }
            if !c.town.reserve_escort(member[0] as u8, member[1]) {
                return false;
            }
            c.town.supplies = after;
            r.network.seal += 1;
            r.network.jobs.push(Job {
                site,
                dock,
                seal: r.network.seal,
                holder: r.sites[i].holder,
                member,
                action,
                price: offer.price,
                left: offer.turns,
                expiry: r.turn.saturating_add(5),
                away,
                front: (action == Guard)
                    .then(|| Front::new(r.sites[i].rank, r.sites[dock as usize].rank >= 2)),
            });
        }
        Command::Order { site, seal, stance } => {
            let network = &mut c.region.network;
            let jobs = &mut network.jobs;
            let Some(i) = jobs.iter().position(|j| j.site == site && j.seal == seal) else {
                return false;
            };
            if stance == Tactic::Retreat {
                settle(c, i, false, false);
            } else {
                let Some(front) = jobs[i].front.as_mut() else {
                    return false;
                };
                if !front.issue(stance) {
                    return false;
                }
                network.seal += 1;
                jobs[i].seal = network.seal;
                if stance == Tactic::Take {
                    for (j, other) in jobs.iter_mut().enumerate() {
                        if j != i
                            && let Some(f) = other.front.as_mut().filter(|front| front.live)
                        {
                            f.delegate();
                            other.seal = network.seal;
                        }
                    }
                }
            }
        }
    }
    refresh(c);
    true
}

pub(super) fn assignments(r: &Region, world: &mut super::super::engine::World) {
    for job in &r.network.jobs {
        world.assign(
            Entity::Resident(job.member[0] as u8, job.member[1]),
            super::super::engine::Role::AssignedTo,
            r.identity(job.site),
        );
    }
}

fn reachable(r: &Region, job: &Job) -> bool {
    let i = usize::from(job.site);
    r.sites[0].obeys(&Entity::Hero)
        && r.sites
            .get(i)
            .is_some_and(|s| s.protected && s.holder == job.holder)
        && job.dock < N as u8
        && partners(i).any(|p| p == usize::from(job.dock))
        && r.network.reach(r, i)[usize::from(job.dock)]
        && (!matches!(job.action, Convoy | Research | Neutral | Allied) || r.network.open(r, i))
}

fn settle(c: &mut Campaign, index: usize, delivered: bool, spent_guard: bool) {
    let r = &mut c.region;
    let job = r.network.jobs.remove(index);
    let i = usize::from(job.site);
    let [member, generation] = job.member;
    let present = c.town.release_escort(member as u8, generation);
    let delivered = delivered && present && reachable(r, &job);
    let local = &mut r.network.places[i];
    let event = if delivered {
        match job.action {
            Scout => {
                local.seen = Some(r.turn);
                local.blocked |= job.holder == Holder::Rebel && local.passage <= r.turn;
                Event::Scout
            }
            Found => {
                local.claim = false;
                r.sites[i].transfer(Holder::Relay);
                r.sites[i].rank = 1;
                Event::Found
            }
            Treaty | Guard => {
                local.blocked = false;
                local.passage = r
                    .turn
                    .saturating_add(if job.action == Treaty { 8 } else { 3 });
                branches::visit(r, i, job.action == Treaty);
                Event::Corridor
            }
            Convoy if local.stores >= 3 && local.embargo <= r.turn => {
                let delivered = local.stores.min(5);
                local.stores -= delivered;
                r.network.returned += u32::from(delivered);
                c.memory = c.memory.saturating_add(1);
                branches::dealt(r, i);
                Event::Convoy
            }
            Research => {
                local.studied = true;
                branches::dealt(r, i);
                branches::teach(r, &mut c.town, i);
                c.memory = c.memory.saturating_add(1);
                Event::Lesson
            }
            Federate if local.passage > r.turn => {
                local.passage = u32::MAX;
                Event::Federation
            }
            Support => {
                local.politics |= 1;
                branches::visit(r, i, true);
                Event::Hearing
            }
            Spy => {
                local.politics |= 2;
                local.seen = Some(r.turn);
                if !branches::diplomatic_affinity(r, &c.town, i) {
                    c.town.trust = c.town.trust.saturating_sub(1);
                }
                Event::Scout
            }
            Neutral | Allied => {
                r.network.stations.push(job.action);
                if job.action == Neutral {
                    c.town.trust = c.town.trust.saturating_add(1).min(100);
                } else {
                    local.passage = local.passage.max(r.turn.saturating_add(4));
                    local.stores = local.stores.saturating_add(2).min(12);
                }
                c.memory = c.memory.saturating_add(1);
                Event::Station
            }
            _ => Event::Withdraw,
        }
    } else {
        Event::Withdraw
    };
    let price = if event == Event::Withdraw && !spent_guard {
        r.network.returned += u32::from(job.price);
        0
    } else {
        u32::from(job.price)
    };
    r.network.seal += 1;
    r.project();
    credit(c);
    report(c, job.site, Some(job.member), event, price);
}

pub(super) fn turn(c: &mut Campaign, offline: bool) {
    if c.region.network.seal == 0 {
        return;
    }
    for (site, local) in c.region.sites.iter().zip(&mut c.region.network.places) {
        if local.seen.is_some() && matches!(site.holder, Holder::Ally | Holder::Rebel) {
            local.stores = (local.stores + 1).min(12);
            local.blocked = site.holder == Holder::Rebel && local.passage <= c.region.turn;
        }
    }
    for i in (0..c.region.network.jobs.len()).rev() {
        let job = &c.region.network.jobs[i];
        if job.front.is_some() {
            continue;
        }
        if !reachable(&c.region, job) || c.region.turn >= job.expiry {
            settle(c, i, false, false);
        } else if !offline || (c.orders != Orders::Watch && job.action != Spy) {
            let left = &mut c.region.network.jobs[i].left;
            *left -= 1;
            if *left == 0 {
                settle(c, i, true, false);
            }
        }
    }
    credit(c);
}

pub(super) fn tick(c: &mut Campaign, seconds: f64, offline: bool) {
    let before = c.region.network.jobs.len();
    for i in (0..c.region.network.jobs.len()).rev() {
        let job = &c.region.network.jobs[i];
        if job.front.is_none() {
            continue;
        }
        if !reachable(&c.region, job)
            || c.region.policy == Policy::March
            || (offline && (!job.away || c.orders != Orders::Patrol))
        {
            settle(c, i, false, false);
            continue;
        }
        let front = c.region.network.jobs[i].front.as_mut().unwrap();
        if offline {
            front.delegate();
        }
        if let Some(success) = front.advance(seconds) {
            settle(c, i, success, true);
        }
    }
    if c.region.network.jobs.len() != before {
        refresh(c);
    }
}

#[cfg(test)]
mod tests;
