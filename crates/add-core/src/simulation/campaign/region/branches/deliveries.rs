use super::*;

pub(super) fn stand_down(r: &mut Region, reason: End) {
    if let Some(job) = r.delegation.as_mut().filter(|j| j.active()) {
        job.stop = Some(reason);
        job.last = r.turn;
        r.policy = Policy::Hold;
        r.project();
    }
}

pub(super) fn check(c: &mut Campaign) {
    let r = &c.region;
    let Some(job) = r.delegation.as_ref().filter(|j| j.active()) else {
        return;
    };
    let i = usize::from(job.seal.site);
    let loss = if !road(r, i) {
        Some(End::Road)
    } else if r.policy != Policy::Trade
        || !authorized(c, Policy::Trade)
        || r.target.is_some_and(|target| target != job.seal.site)
        || job.total == 0
        || job.sent >= job.total
        || job.total > 3
        || seal(r, i) != Some(job.seal)
    {
        Some(End::Changed)
    } else {
        None
    };
    if let Some(reason) = loss {
        stand_down(&mut c.region, reason)
    }
}

// Keep each transfer atomic. Only a paid courier can move the response
// clock or win a truce. The numbered letter is consumed exactly once.
fn deliver(c: &mut Campaign, i: usize, p: Parcel) -> bool {
    let affinity = super::diplomatic_affinity(&c.region, &c.town, i);
    p.pay(&mut c.town);
    let r = &mut c.region;
    let s = &mut r.sites[i];
    let b = s.branch.as_mut().unwrap();
    b.credit = b.credit.saturating_add(1).min(3);
    b.delivered = b.delivered.saturating_add(1);
    let mut event = Event::Parcel;
    if s.holder == Rebel {
        s.rank = s.rank.saturating_sub(1 + u8::from(affinity));
        b.talks = b.talks.saturating_add(1);
        if s.rank == 0 {
            s.rank = 1;
            s.transfer(Ally);
            event = Event::Truce;
            c.allies = c.allies.saturating_add(1);
        }
    }
    r.report(i, event);
    r.project();
    event == Event::Truce
}

pub(super) fn tick(c: &mut Campaign, offline: bool) {
    check(c);
    let Some(job) = c.region.delegation.as_ref().filter(|j| j.active()) else {
        return;
    };
    if offline && (!job.away || c.orders == Orders::Watch) {
        return;
    }
    let i = job.seal.site as usize;
    let b = c.region.sites[i].branch.as_ref().unwrap();
    let p = b.request(i, 0).price();
    if let Some(reason) = p.hold(&c.town, c.region.reserve) {
        stand_down(
            &mut c.region,
            match reason {
                Hold::Reserve | Hold::Packs => End::Reserves,
                _ => End::Stores,
            },
        );
        return;
    }
    let mut charged = job.paid;
    charged.add(p);
    if b.credit >= 3
        || charged.supplies > job.limit.supplies
        || charged.food > job.limit.food
        || charged.scrap > job.limit.scrap
        || charged.notes > job.limit.notes
    {
        stand_down(&mut c.region, End::Changed);
        return;
    }
    let truce = deliver(c, i, p);
    let next = seal(&c.region, i).unwrap();
    let job = c.region.delegation.as_mut().unwrap();
    job.truce |= truce;
    job.seal = next;
    job.paid = charged;
    job.sent += 1;
    job.offline += u8::from(offline);
    job.last = c.region.turn;
    if job.sent == job.total || next.credit >= 3 {
        stand_down(&mut c.region, End::Done)
    }
}

pub(super) fn apply(c: &mut Campaign, order: Command) -> bool {
    use Command::*;
    let id = match order {
        Help(mark) | Archive(mark) | Resettle(mark, _) => mark,
        Delegate { seal, .. } | Reinforce { seal, .. } | Sponsor { seal, .. } => seal,
    };
    let i = usize::from(id.site);
    let Some(note) = letter(c, i).filter(|note| note.seal == id) else {
        return false;
    };
    match order {
        Resettle(_, key) if note.applicant == Some(key) => {
            use super::super::super::engine::{Entity, Outcome};
            let r = &mut c.region;
            let Some(teacher) = c.town.move_teacher(key, r.turn, id.holder == Rebel) else {
                return false;
            };
            let b = r.sites[i].branch.as_mut().unwrap();
            b.methods |= teacher.methods();
            b.teacher = Some(teacher);
            c.town.supplies -= 1; // One pack, checked against the live reserve by letter().
            r.report(i, Event::Resettle);
            let host = r.identity(id.site);
            c.world.record(
                Outcome::Region(Event::Resettle, 1),
                vec![Entity::Resident(key.0, key.1), host.clone()],
                vec![Entity::Studio, host],
                None,
            );
            true
        }
        Help(_) if note.hold.is_none() => {
            deliver(c, i, note.price);
            true
        }
        Delegate { away, .. } if note.blocked.is_none() && (!away || c.orders != Orders::Watch) => {
            // A finite commission replaces ordinary trade until it ends.
            // No packs are charged in advance. The cap and reserve reapply
            // after every prior yard shift and any change to the network.
            let r = &mut c.region;
            r.policy = Policy::Trade;
            r.delegation = Some(Delegation {
                seal: id,
                away,
                total: 3 - id.credit,
                sent: 0,
                offline: 0,
                began: r.turn,
                last: r.turn,
                paid: Parcel::default(),
                limit: note.total,
                truce: false,
                stop: None,
            });
            r.project();
            true
        }
        Archive(_) | Reinforce { .. } | Sponsor { .. }
            if note.hold == Some(Hold::Full) && id.holder == Ally =>
        {
            let r = &mut c.region;
            let source = r.sites[i].branch.as_mut().unwrap();
            match order {
                Archive(_) => {
                    source.credit = 0;
                    source.records = source.records.saturating_add(1);
                    c.memory = c.memory.saturating_add(2);
                    c.town.trust = c.town.trust.saturating_add(3).min(100);
                    r.report(i, Event::Archive);
                }
                Reinforce { neighbour, .. } if note.reinforce.contains(&neighbour) => {
                    let j = usize::from(neighbour.site);
                    source.credit = 0;
                    source.labour = source.labour.saturating_add(1);
                    r.sites[j].rank += 1;
                    r.report(j, Event::Guard);
                }
                Sponsor { neighbour, .. } if note.sponsor.contains(&neighbour) => {
                    let j = usize::from(neighbour.site);
                    let mut line = source.lineage.clone();
                    let methods = source.methods;
                    line.push(i as u8);
                    source.credit = 0;
                    source.daughters = source.daughters.saturating_add(1);
                    let signer = Some(c.town.witness(j + line.len()));
                    place(
                        r,
                        j,
                        Founding {
                            ally: true,
                            cause: Cause::Daughter,
                            methods,
                            signer,
                            duo: None,
                        }
                        .carry(&c.town),
                    );
                    let site = &mut r.sites[j];
                    site.transfer(Ally);
                    let branch = site.branch.as_mut().unwrap();
                    branch.lineage = line;
                    branch.credit = 1;
                    c.allies = c.allies.saturating_add(1);
                    c.memory = c.memory.saturating_add(2);
                    r.report(j, Event::Daughter)
                }
                _ => return false,
            }
            r.project();
            true
        }
        _ => false,
    }
}
