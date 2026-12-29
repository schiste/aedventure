//! A named party has a guide, an optional trained trade and a rehearsed
//! partner. Autopick remains a standard expedition. A draft grants no XP,
//! spends no materials and holds no seats until the order is committed.
use super::super::crew::Trade;
use super::*;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Brief {
    target: Target,
    pub(super) extra: bool,
    pub(super) team: Team,
    pub(super) craft: Option<Trade>,
    pub(super) duet: u8,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(super) carriers: Option<company::Carriers>,
    // Quote integer milliseconds to avoid comparing floating point values
    // through the JavaScript worker boundary.
    pub(super) millis: u32,
}

impl Brief {
    pub(super) fn clock(self, route: &Route, normal: f64) -> f64 {
        // A faster search can never shorten the walk to the camp.
        let walk = 2. * f64::from(route.steps) * HOUR;
        let guide = if self.craft == Some(Trade::Guard) {
            15
        } else {
            0
        };
        let search = self.carriers.map_or(0, |c| c.search);
        walk + (normal - walk).max(0.) * (1. - f64::from(self.duet + guide + search) / 100.)
    }

    pub(super) fn apply(self, route: &Route, plan: &mut Offer) {
        plan.duration = self.clock(route, plan.duration);
        plan.team = self.team;
        if let Some(carriers) = self.carriers {
            plan.supplies = carriers.packs;
            plan.count = self.team.size();
        }
    }

    pub(super) fn recovery(self) -> f64 {
        if self.craft == Some(Trade::Healer) {
            30.
        } else {
            60.
        }
    }

    pub(super) fn reward(self, def: &mut ExpeditionTargetDef) {
        use Trade::*;
        let q = &mut def.expected_loot;
        match self.craft {
            Some(Digger) => q.stone *= 1.25,
            Some(Farmer) => q.water += 1.,
            Some(Builder) => q.echo_shards += 1,
            Some(Engineer) => q.signal_scrap += 1,
            Some(Teacher) => q.clues += 1,
            Some(Cartographer) => {
                q.clues += 1;
                q.dungeon_leads += 1;
            }
            Some(Midwife) => q.vibes += 10.,
            // A guard helps the search. A medic halves the infirmary time.
            _ => {}
        }
        if let Some(carriers) = self.carriers {
            carriers.reward(def);
        }
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Draft {
    pub(super) brief: Brief,
    pub(super) hold: Option<Lock>,
}

pub(super) fn compose(
    s: &GameState,
    t: &Town,
    route: &Route,
    extra: bool,
    members: [Option<u8>; 3],
    roster: Option<u32>,
) -> Option<Draft> {
    let count = usize::from(route.target.def().required_crew) + usize::from(extra);
    let mut team = Team {
        members,
        ..Team::default()
    };
    if route.job.is_some() || count > members.len() || members[count..].iter().any(Option::is_some)
    {
        return None;
    }
    let mut craft = None;
    let mut duet = 0;
    for (i, pick) in members[..count].iter().enumerate() {
        let id = (*pick)?;
        if members[..i].contains(pick) {
            return None;
        }
        let scout = t.band.scout(id)?;
        team.include(&scout);
        if i == 0 {
            craft = scout.craft;
            if let Some((partner, strength)) = scout.duet {
                if members[1..].contains(&Some(partner))
                    || roster.is_some_and(|ids| company::contains(ids, partner))
                {
                    duet = strength;
                }
            }
        }
    }
    let standard = route.offers[usize::from(extra)];
    let carriers = match roster {
        Some(ids) if extra => Some(company::Carriers::assemble(t, &mut team, ids, standard)?),
        Some(_) => return None,
        None => None,
    };
    // A named worker cannot occupy a seat held by an existing classic job.
    let pool = available(s, t);
    if team.bass > pool.bass
        || team.chorus > pool.chorus
        || team.harmonics > pool.harmonics
        || team.free > pool.free
    {
        return None;
    }
    let mut brief = Brief {
        target: route.target,
        extra,
        team,
        craft,
        duet,
        carriers,
        millis: 0,
    };
    let duration = brief.clock(route, standard.duration);
    brief.millis = (duration * 1000.).ceil() as u32;
    // compose has already validated each member, including the carrying
    // party. The fixed scout slots must still be filled.
    let packs = carriers.map_or(standard.supplies, |c| c.packs);
    let hold = terms(t, route, team, standard.count, packs, duration);
    Some(Draft { brief, hold })
}

pub(super) fn prepare(
    s: &GameState,
    t: &mut Town,
    target: Target,
    extra: bool,
    members: [Option<u8>; 3],
    roster: Option<u32>,
) -> bool {
    let route = &t.dispatch.routes[target as usize];
    let Some(draft) = compose(s, t, route, extra, members, roster) else {
        return false;
    };
    t.dispatch.routes[target as usize].draft = Some(draft);
    true
}

pub(super) fn commit(s: &mut GameState, t: &mut Town, seal: Brief) -> bool {
    let r = &mut t.dispatch.routes[seal.target as usize];
    // issue() recomputes every projection. Honor exactly the people, job,
    // search cost and route last seen by this player.
    if r.draft
        != Some(Draft {
            brief: seal,
            hold: None,
        })
    {
        return false;
    }
    let mut plan = r.offers[usize::from(seal.extra)];
    seal.apply(r, &mut plan);
    t.supplies -= plan.supplies;
    plan.team.staff(s, false);
    let mut job = new_job(s, plan, seal.extra, 0);
    job.brief = Some(seal);
    job.depart(&mut t.band);
    r.draft = None;
    r.job = Some(job);
    true
}
