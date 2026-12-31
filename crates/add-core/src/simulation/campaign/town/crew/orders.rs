use super::*;

fn move_station(s: &mut GameState, old: Option<&'static str>, new: Option<&'static str>) {
    let roster = &mut s.roster.crew_by_role;
    if let Some(role) = old {
        let n = roster.entry(role.into()).or_default();
        *n = n.saturating_sub(1);
    }
    if let Some(role) = new {
        let n = roster.entry(role.into()).or_default();
        *n = n.saturating_add(1);
    }
}

fn review(s: &mut GameState, t: &mut Town, id: u8, promise: Leadership) -> bool {
    let b = &mut t.band;
    let Some(i) = b.free(id) else { return false };
    if b.members.len() <= 2 {
        return false;
    }
    let p = &mut b.members[i];
    match promise {
        Leadership::Protector => return b.promise.is_none(),
        Leadership::Pragmatist => {
            // This is how a crowded studio can recover even in debt.
            s.resources.vibes = (s.resources.vibes - 10.).max(-1000.);
            t.trust = t.trust.saturating_sub(2);
        }
        Leadership::Judge | Leadership::Manipulator => {
            if p.reconciled {
                return false;
            }
            if p.trial.is_none() {
                p.trial = Some(TRIAL);
                if promise == Leadership::Manipulator {
                    let old = p.role();
                    p.post = Post::Reserve;
                    move_station(s, old, None);
                    b.manual = true;
                }
                return true;
            }
            if p.trial != Some(0.) {
                return false;
            }
            if promise == Leadership::Manipulator {
                if p.post != Post::Reserve {
                    return false;
                }
                t.trust = t.trust.saturating_sub(6);
            }
        }
    }
    b.unlink(i);
    let leaving = b.members.remove(i);
    move_station(s, leaving.role(), None);
    s.roster.total_crew = s.roster.total_crew.saturating_sub(1);
    b.departed = b.departed.saturating_add(1);
    b.manual = true;
    true
}

impl Simulation {
    pub(in crate::simulation::campaign) fn crew_order(
        &mut self,
        c: &mut Campaign,
        order: Command,
    ) -> bool {
        if c.decision.is_none() || c.town.band.members.is_empty() {
            return false;
        }
        let t = &mut c.town;
        let b = &mut t.band;
        use Command::*;
        match order {
            Light => {
                // The normal opening builds it in person. The short campaign
                // has only the council hearth and must restore its own pit.
                if c.opening.is_some()
                    || self.state.base.fire_pit_built
                    || self.state.resources.stone < LIGHT
                {
                    return false;
                }
                self.state.resources.stone -= LIGHT;
                self.state.base.fire_pit_built = true;
            }
            Floor => {
                if b.floors >= 2 || self.state.resources.stone < FLOOR {
                    return false;
                }
                self.state.resources.stone -= FLOOR;
                self.state.base.bunks_capacity = b.rooms();
                b.floors += 1;
                let crystal = &mut self.state.crystal_circle;
                crystal.slot_capacity_level = crystal.slot_capacity_level.saturating_add(4);
                self.state.resources.vibes_cap = t.vibes_room();
            }
            Enroll(plan) => return self.enroll(c, plan),
            CloseBook(serial) => return self.close_book(b, serial),
            Meet(terms) => return stoppage::accept(t, &mut self.state, terms),
            Respond(answer) => return duet::answer(t, answer),
            Invite { .. } | Referral(_) => {
                let (over, guest) = match order {
                    Invite { over } => (over, None),
                    Referral(id) if b.recommend(t.notebook.referral_seed()) == Some(id) => {
                        (false, Some(id))
                    }
                    _ => return false,
                };
                if usize::from(b.next) >= LIMIT
                    || b.ticket.is_some()
                    || b.booked()
                    || !self.state.recruitment.pending_recruits.is_empty()
                    || !self.state.base.fire_pit_built
                    || !self.state.base.studio_restored
                    || !self.state.objectives.recruitment_enabled
                    || self.state.resources.vibes < self.next_recruit_cost()
                    || over
                        != (u16::from(self.state.roster.total_crew) + 2
                            > self.state.base.bunks_capacity)
                {
                    return false;
                }
                self.recruit_from_survivor_cave();
                if self.state.recruitment.pending_recruits.is_empty() {
                    return false;
                }
                if let Some(id) = guest {
                    b.guest = Some((b.next, id));
                }
                b.ticket = Some(b.next);
                b.next += 1;
            }
            Learn(id) => {
                let Some(i) = b.free(id) else { return false };
                if t.gears < GEARS || t.notes < NOTES {
                    return false;
                }
                let p = &mut b.members[i];
                if p.trial.is_some() && b.promise == Some(Leadership::Manipulator) {
                    return false;
                }
                t.gears -= GEARS;
                t.notes -= NOTES;
                p.lessons = p.lessons.saturating_add(1);
                p.gain(self, LESSON);
            }
            Focus { member, track } => {
                let Some(i) = b.free(member) else {
                    return false;
                };
                let p = &mut b.members[i];
                if p.track == track || (p.cooldown > 0. && p.grace <= 0.) {
                    return false;
                }
                let old = p.role();
                p.change_focus(track);
                b.manual = true;
                move_station(&mut self.state, old, p.role());
            }
            Seat { member, post } => {
                let Some(i) = b.free(member) else {
                    return false;
                };
                if b.size(post) >= b.seats(post) {
                    return false;
                }
                let p = &mut b.members[i];
                if p.post == post {
                    return false;
                }
                let old = p.role();
                p.post = post;
                if b.promise == Some(Leadership::Manipulator) {
                    p.trial = None;
                }
                b.manual = true;
                move_station(&mut self.state, old, p.role());
            }
            Pair { a, b: other } => {
                let (Some(i), Some(j)) = (b.free(a), b.free(other)) else {
                    return false;
                };
                if i == j || b.members[i].partner.is_some() || b.members[j].partner.is_some() {
                    return false;
                }
                b.members[i].partner = Some(other);
                b.members[j].partner = Some(a);
                b.listen(i, j);
            }
            Unpair(id) => {
                let Some(i) = b.free(id) else { return false };
                if b.members[i].partner.and_then(|id| b.free(id)).is_none() {
                    return false;
                }
                b.unlink(i)
            }
            Lead { member, promise } => {
                if b.promise.is_some() || !review(&mut self.state, t, member, promise) {
                    return false;
                }
                t.band.promise = Some(promise);
            }
            Review(id) => {
                let Some(promise) = b.promise else {
                    return false;
                };
                if !review(&mut self.state, t, id, promise) {
                    return false;
                }
            }
        }
        true
    }
}
