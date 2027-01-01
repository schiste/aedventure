//! A delegate signs from the Studio. The branch takes the road only when it
//! exists as a protected link. Site names always stay on their original hex.
use super::super::town::{Town, Witness, learning::resettlement::Teacher, people::Key};
use super::{Campaign, Event, Holder, N, Orders, Policy, Region, authorized, partners};
use Holder::{Ally, Rebel, Relay};
use serde::{Deserialize, Serialize};
mod deliveries;
#[cfg(test)]
mod tests;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Help(Seal),
    Resettle(Seal, Key),
    Delegate { seal: Seal, away: bool },
    Archive(Seal),
    Reinforce { seal: Seal, neighbour: Neighbour },
    Sponsor { seal: Seal, neighbour: Neighbour },
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Cause {
    Loft,
    Bell,
    Ballot,
    Charter,
    Mutiny,
    Governor,
    Daughter,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Founding {
    pub(super) ally: bool,
    cause: Cause,
    signer: Option<Witness>,
    #[serde(default)]
    methods: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    duo: Option<[String; 2]>,
}
impl Founding {
    pub(super) fn carry(mut self, t: &Town) -> Self {
        if let Some(person) = self.signer {
            self.methods |= t.methods_at(person.household as usize);
        }
        self
    }
    pub(super) fn loft(ally: bool, t: &Town) -> Self {
        Self {
            ally,
            cause: Cause::Loft,
            signer: None,
            methods: t.methods_at(0) | t.methods_at(1),
            duo: Some(t.loft_names()),
        }
    }
    pub(super) fn bell(ally: bool, w: Witness) -> Self {
        Self {
            ally,
            cause: Cause::Bell,
            signer: Some(w),
            methods: 0,
            duo: None,
        }
    }
    pub(super) fn ballot(ally: bool, w: Witness) -> Self {
        Self {
            ally,
            cause: Cause::Ballot,
            signer: Some(w),
            methods: 0,
            duo: None,
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
struct Parcel {
    supplies: u32,
    food: u32,
    scrap: u32,
    notes: u32,
}
impl Parcel {
    fn add(&mut self, other: Self) {
        self.supplies = self.supplies.saturating_add(other.supplies);
        self.food = self.food.saturating_add(other.food);
        self.scrap = self.scrap.saturating_add(other.scrap);
        self.notes = self.notes.saturating_add(other.notes);
    }
    fn hold(&self, t: &Town, reserve: u8) -> Option<Hold> {
        if self.supplies > t.supplies {
            Some(Hold::Packs)
        } else if super::Charge::balance(t.supplies, self.supplies, reserve).is_none() {
            Some(Hold::Reserve)
        } else if self.food > t.food || self.scrap > t.scrap || self.notes > t.notes {
            Some(Hold::Stores)
        } else {
            None
        }
    }
    fn pay(self, t: &mut Town) {
        t.supplies -= self.supplies;
        t.food -= self.food;
        t.scrap -= self.scrap;
        t.notes -= self.notes;
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Need {
    Bread,
    Roof,
    Letter,
}
impl Need {
    fn price(self) -> Parcel {
        let mut p = Parcel {
            supplies: 1,
            ..Default::default()
        };
        match self {
            Self::Bread => p.food = 3,
            Self::Roof => p.scrap = 2,
            Self::Letter => p.notes = 1,
        }
        p
    }
}

// A stale choice cannot accidentally pay for a neighbour's next request.
#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Seal {
    site: u8,
    serial: u32,
    delivered: u32,
    credit: u8,
    holder: Holder,
    rank: u8,
    reserve: u8,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Neighbour {
    site: u8,
    rank: u8,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Hold {
    Road,
    Full,
    Packs,
    Reserve,
    Stores,
    Trade,
    Target,
    March,
    Busy,
    Occupation,
    Envoy,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Letter {
    seal: Seal,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    applicant: Option<Key>,
    need: Need,
    price: Parcel,
    hold: Option<Hold>,
    total: Parcel,
    blocked: Option<Hold>,
    reinforce: Vec<Neighbour>,
    sponsor: Vec<Neighbour>,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum End {
    Done,
    Cancel,
    Road,
    Reserves,
    Stores,
    Changed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Delegation {
    seal: Seal,
    away: bool,
    total: u8,
    sent: u8,
    offline: u8,
    began: u32,
    last: u32,
    paid: Parcel,
    limit: Parcel,
    truce: bool,
    stop: Option<End>,
}
impl Delegation {
    pub(super) fn active(&self) -> bool {
        self.stop.is_none()
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Branch {
    origin: Founding,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    teacher: Option<Teacher>,
    // A later petition may arrive at an already occupied branch if every
    // frontier relay has changed hands. Never erase that family's history.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    arrivals: Vec<(u32, Founding)>,
    // Stable political ancestry, not a way to bypass physical coverage.
    lineage: Vec<u8>,
    formed: u32,
    serial: u32,
    rebellions: u32,
    deals: u32,
    talks: u32,
    raids: u32,
    delivered: u32,
    credit: u8,
    records: u32,
    #[serde(default)]
    methods: u32,
    labour: u32,
    daughters: u8,
    letter: Option<Letter>,
}
impl Branch {
    // Residents put their first recording to work once a separate household
    // has traded with them. No action may bypass a broken supply route.
    pub(super) fn reading_room(&self) -> bool {
        self.records > 0 && self.deals >= 2
    }
    fn request(&self, i: usize, offset: usize) -> Need {
        let kin = self.origin.signer.map_or(0, |p| usize::from(p.household));
        let phase = (self.delivered % 3) as usize;
        [Need::Bread, Need::Roof, Need::Letter][(i + kin + phase + offset) % 3]
    }
}

pub(super) fn place(r: &mut Region, i: usize, f: Founding) {
    r.sequence = r.sequence.saturating_add(1);
    let rebel = u32::from(!f.ally);
    if let Some(b) = r.sites[i].branch.as_mut() {
        b.methods |= f.methods;
        b.arrivals.push((r.turn, f));
        b.rebellions = b.rebellions.saturating_add(rebel);
        b.serial = r.sequence;
        return;
    }
    r.sites[i].branch = Some(Branch {
        methods: f.methods,
        origin: f,
        teacher: None,
        arrivals: Vec::new(),
        lineage: vec![0],
        formed: r.turn,
        serial: r.sequence,
        rebellions: rebel,
        deals: 0,
        talks: 0,
        raids: 0,
        delivered: 0,
        credit: 0,
        records: 0,
        labour: 0,
        daughters: 0,
        letter: None,
    });
}
pub(super) fn independence(r: &mut Region, t: &Town, i: usize, ally: bool) {
    if let Some(b) = &mut r.sites[i].branch {
        // A captured colony remembers its own signers after a later mutiny.
        if !ally {
            b.rebellions = b.rebellions.saturating_add(1)
        }
        return;
    }
    let cause = if ally { Cause::Charter } else { Cause::Mutiny };
    let signer = t.witness(i);
    place(
        r,
        i,
        Founding {
            ally,
            cause,
            signer: Some(signer),
            methods: t.methods_at(signer.household as usize),
            duo: None,
        },
    )
}
pub(super) fn charter(r: &mut Region, t: &Town, i: usize, signer: Witness, ally: bool) {
    place(
        r,
        i,
        Founding {
            ally,
            cause: Cause::Governor,
            signer: Some(signer),
            methods: t.methods_at(signer.household as usize),
            duo: None,
        },
    )
}

/// Each exchange carries one visitor and one lesson in each direction.
/// A reading room lets the branch combine two imported techniques locally.
pub(super) fn teach(r: &mut Region, t: &mut Town, i: usize) {
    let Some(b) = r.sites[i].branch.as_mut() else {
        return;
    };
    let n = t.population();
    if n == 0 {
        return;
    }
    let pupil = b.deals.saturating_sub(1) as usize % n;
    // The same person travels both ways. A household on convoy duty
    // cannot also export a technique during this trade.
    let key = (pupil as u8, t.fair_generation(pupil));
    if t.person(key, super::super::town::people::Duty::Passage)
        .is_none()
    {
        return;
    }
    let known = b.methods;
    let incoming = t.methods_at(pupil) & !known;
    b.methods |= incoming & incoming.wrapping_neg();
    if b.reading_room() {
        b.methods = super::super::town::learning::reading_room(b.methods);
    }
    // The reading room sends one edition in the ordinary exchange slot.
    // Access to this path always goes through a paid, peaceful exchange.
    let revised = b.reading_room()
        && b.teacher
            .as_mut()
            .is_some_and(|elder| elder.send_edition(t, pupil, r.turn, i as u8));
    if revised || t.share_method(pupil, b.methods) || b.methods != known {
        r.report(i, Event::Lesson);
    }
}

pub(super) fn visit(r: &mut Region, i: usize, peace: bool) {
    if let Some(b) = &mut r.sites[i].branch {
        if peace {
            b.talks = b.talks.saturating_add(1)
        } else {
            b.raids = b.raids.saturating_add(1)
        }
    }
}

/// A branch's founding witness shapes its first peaceful negotiations. This
/// derives from the existing creed and politics compatibility tables.
pub(super) fn diplomatic_affinity(r: &Region, t: &Town, i: usize) -> bool {
    r.sites
        .get(i)
        .and_then(|site| site.branch.as_ref())
        .and_then(|branch| branch.origin.signer)
        .is_some_and(|signer| signer.diplomatic_affinity(t.witness(i)))
}
pub(super) fn dealt(r: &mut Region, i: usize) {
    if let Some(b) = &mut r.sites[i].branch {
        b.deals = b.deals.saturating_add(1)
    }
}

fn seal(r: &Region, i: usize) -> Option<Seal> {
    let s = r.sites.get(i)?;
    let b = s.branch.as_ref()?;
    Some(Seal {
        site: i as u8,
        serial: b.serial,
        delivered: b.delivered,
        credit: b.credit,
        holder: s.holder,
        rank: s.rank,
        reserve: r.reserve,
    })
}

fn road(r: &Region, i: usize) -> bool {
    i > 0
        && r.founded
        && r.sites.get(i).is_some_and(|s| {
            s.branch.is_some()
                && s.adjacent
                && s.protected
                && s.charted
                && matches!(s.holder, Ally | Rebel)
                && (s.connected || s.holder == Rebel)
        })
}

fn letter(c: &Campaign, i: usize) -> Option<Letter> {
    let r = &c.region;
    let s = r.sites.get(i)?;
    let b = s.branch.as_ref()?;
    let seal = seal(r, i)?;
    let need = b.request(i, 0);
    let price = need.price();
    let mut total = Parcel::default();
    for offset in 0..usize::from(3u8.saturating_sub(b.credit)) {
        total.add(b.request(i, offset).price())
    }
    let hold = if s.holder == Relay {
        Some(Hold::Occupation)
    } else if !road(r, i) {
        Some(Hold::Road)
    } else if r.policy == Policy::March {
        Some(Hold::March)
    } else if r.delegation.as_ref().is_some_and(Delegation::active) {
        Some(Hold::Busy)
    } else if b.credit >= 3 {
        Some(if s.holder == Rebel {
            Hold::Envoy
        } else {
            Hold::Full
        })
    } else {
        price.hold(&c.town, r.reserve)
    };
    let blocked = hold.or_else(|| {
        if !authorized(c, Policy::Trade) || !matches!(r.policy, Policy::Hold | Policy::Trade) {
            Some(Hold::Trade)
        } else if r.target.is_some_and(|target| target as usize != i) {
            Some(Hold::Target)
        } else {
            total.hold(&c.town, r.reserve)
        }
    });

    let mut reinforce = Vec::new();
    let mut sponsor = Vec::new();
    if hold == Some(Hold::Full) && s.holder == Ally {
        for j in partners(i) {
            let next = &r.sites[j];
            if !(next.connected
                && next.protected
                && next.holder == Relay
                && next.obeys(&super::Entity::Hero))
            {
                continue;
            }
            let n = Neighbour {
                site: j as u8,
                rank: next.rank,
            };
            if next.rank < 3 {
                reinforce.push(n)
            }
            if next.rank >= 2 && next.branch.is_none() && !b.lineage.contains(&(j as u8)) {
                sponsor.push(n)
            }
        }
    }
    // This is a new home, not a courier job. No policy can agree for the player.
    let applicant = if b.teacher.is_none()
        && r.policy == Policy::Hold
        && r.sites[0].obeys(&super::Entity::Hero)
        && !r.delegation.as_ref().is_some_and(Delegation::active)
        && road(r, i)
        && !r.network.sanctioned(i, r.turn)
        && super::Charge::balance(c.town.supplies, 1, r.reserve).is_some()
    {
        c.town.applicant()
    } else {
        None
    };
    Some(Letter {
        seal,
        applicant,
        need,
        price,
        hold,
        total,
        blocked,
        reinforce,
        sponsor,
    })
}

pub(super) fn refresh(c: &mut Campaign) {
    // Expired authority and a broken road must not leave the ordinary Trade
    // policy running accidentally after its specific assignment disappears.
    deliveries::check(c);
    for i in 1..N {
        if c.region.sites[i].branch.is_none() {
            continue;
        }
        let current = letter(c, i);
        c.region.sites[i].branch.as_mut().unwrap().letter = current;
    }
}
pub(super) fn cancel(r: &mut Region) {
    deliveries::stand_down(r, End::Cancel)
}
pub(super) fn step(c: &mut Campaign, offline: bool) {
    deliveries::tick(c, offline)
}
pub(super) fn issue(c: &mut Campaign, command: Command) -> bool {
    let ok = deliveries::apply(c, command);
    if ok {
        refresh(c)
    }
    ok
}
