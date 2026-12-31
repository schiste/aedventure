//! Sparse state shared with the authored rule VM. A local day is settled in
//! calendar order even when a single credit crosses several work boundaries.
use super::super::town::traditions::{custom_after, resonance};
use super::*;

pub(super) fn draw(mut x: u32) -> u32 {
    x = x.wrapping_add(0x9e3779b9);
    x = (x ^ (x >> 16)).wrapping_mul(0x7feb352d);
    x = (x ^ (x >> 15)).wrapping_mul(0x846ca68b);
    x ^ (x >> 16)
}

#[derive(Clone, Copy)]
pub(super) struct Slot(pub u32, pub i32);
impl Slot {
    fn read(self, r: &Record) -> i32 {
        r.get(self.0, self.1)
    }
    fn write(self, r: &mut Record, n: i32) {
        if self.read(r) != n {
            r.put(self.0, n)
        }
    }
    fn add(self, r: &mut Record, delta: i32, cap: i32) {
        self.write(r, self.read(r).saturating_add(delta).clamp(0, cap.max(0)))
    }
}
macro_rules! layout {
    ($name:ident {$($field:ident:$ty:ty),*}; $($slot:ident),*)=>{
        pub(super) struct $name {$(pub $field:$ty,)* $(pub $slot:Slot,)*}
    }
}
layout!(Community{id:&'static str,name:Words,intro:Words,culture:Words,at:(i16,i16),period:i32,threshold:i32,pressure:i32,method:u32,habitats:&'static [Habitat],people:&'static [Person],vaults:&'static [Delve]};
    met,stock,custom,mandate,dissent,reputation,cycles,ballot,research,innovation,festival,speaker,last,direction,edition,author,discovered);
layout!(Habitat{name:Words,nursery:Option<usize>,growth:i32,seasons:[i32;4]}; population,capacity);
layout!(Person{name:Words,land:usize,seed:u32}; age,ambition,loyalty,skill,knows,work,task,experience,teacher,forage,curiosity,social,copy);
layout!(Delve{name:Words}; active,vigor,depth,health,runs,clears);

#[derive(Serialize)]
pub struct Report {
    id: &'static str,
    name: Words,
    intro: Words,
    culture: Words,
    at: (i16, i16),
    met: bool,
    status: [i32; 12],
    school: [i32; 4],
    people: Vec<(Words, [i32; 10])>,
    habitats: Vec<(Words, i32, i32)>,
    vaults: Vec<(Words, [i32; 6])>,
}

impl Campaign {
    /// Travel, ordinary play, credited absence and Tuning all enter here.
    pub(in crate::simulation::campaign) fn known_assignments(&mut self) {
        use super::super::engine::{Entity, Role};
        for site in COMMUNITIES {
            if site.met.read(&self.authored) <= 0 {
                continue;
            }
            let (q, r) = site.at;
            let cell = horizon::grid::id(crate::state::HexCoordState { q, r }).unwrap();
            for p in site.people {
                self.world.assign(
                    Entity::Inhabitant(cell, p.seed),
                    Role::Employer,
                    Entity::Cell(cell),
                );
            }
        }
    }

    pub(in crate::simulation::campaign) fn advance_world(&mut self, dt: f64) {
        self.world.advance(dt);
        let now = self.world.elapsed.floor() as i32;
        for site in COMMUNITIES {
            let r = &mut self.authored;
            // Work is anchored to the local calendar. Contact only opens
            // communication. Bound a corrupt or missing cursor to this span.
            let mut last = site.last.read(r);
            let start = (self.world.elapsed - dt).floor().max(0.) as i32;
            if last < 0 || last > now || start.saturating_sub(last) >= site.period {
                last = start - start % site.period;
            }
            if now.saturating_sub(last) < site.period {
                continue;
            }
            let mut year = engine::World::season_at(last) / 4;
            let known = site.met.read(r) > 0
                && (0..self.town.population()).any(|i| self.town.methods_at(i) & site.method != 0);
            while now.saturating_sub(last) >= site.period {
                last += site.period;
                let season = engine::World::season_at(last);
                let current = season / 4;
                site.settle(r, (season % 4) as usize, (current - year) as i32, known);
                year = current;
            }
            site.last.write(r, last);
        }
    }
}
impl Community {
    // Only the holder of a local edition may demonstrate it. A visitor
    // must have already practised the base method. Their first source survives.
    pub(super) fn exchange(&self, c: &mut Campaign, target: u8) -> Option<()> {
        let r = &c.authored;
        let version = self.edition.read(r);
        if self.met.read(r) == 0 || version <= 0 {
            return None;
        }
        let teacher = self
            .people
            .iter()
            .find(|p| p.knows.read(r) > 0 && p.copy.read(r) == version)?;
        c.town
            .adapt_copy(
                target,
                self.method,
                teacher.seed,
                self.discovered.read(r) as u32,
            )
            .then_some(())
    }
    fn settle(&self, r: &mut Record, season: usize, birthdays: i32, exchange: bool) {
        self.cycles.add(r, 1, i32::MAX);
        let cycle = self.cycles.read(r);
        let group = self.people.len() as i32;
        let shortage = self.stock.read(r) < group;
        let mut candidate = (i32::MIN, 0);
        let mut notes = 0;
        let mut strongest = 0;
        let mut weakest = 10;
        let mut peers = 0;
        let mut council = 0;
        // Measure nursery cover before any patch grows, independent of file order.
        let mut growth = [0; 32];
        for (i, h) in self.habitats.iter().enumerate() {
            let healthy = h.nursery.is_none_or(|j| {
                let nursery = &self.habitats[j];
                nursery.population.read(r) > nursery.capacity.read(r) / 4
            });
            growth[i] = if !healthy {
                -1
            } else {
                (h.growth + h.seasons[season]).max(0)
            };
        }
        for (h, delta) in self.habitats.iter().zip(growth) {
            if h.population.read(r) > 0 {
                h.population.add(r, delta, h.capacity.read(r));
            }
        }
        let pupil = self
            .people
            .iter()
            .filter(|p| p.knows.read(r) == 0)
            .max_by_key(|p| p.curiosity.read(r) * 10 - p.age.read(r));
        let teacher = self
            .people
            .iter()
            .filter(|p| p.knows.read(r) > 0)
            .max_by_key(|p| {
                p.skill.read(r) + p.social.read(r) + i32::from(p.age.read(r) >= 60) * 4
            });
        for (i, p) in self.people.iter().enumerate() {
            if birthdays > 0 {
                p.age.add(r, birthdays, 120)
            }
            let senior = p.age.read(r) >= 65;
            let roll = (draw(p.seed ^ (cycle as u32)) % 100) as i32;
            let drive = p.ambition.read(r);
            let social = p.social.read(r);
            let skill = p.skill.read(r);
            let loyal = p.loyalty.read(r);
            let land = &self.habitats[p.land];
            let has = p.knows.read(r) > 0;
            let vote = drive + social * 3 + skill + loyal / 2;
            if vote > candidate.0 {
                candidate = (vote, i as i32 + 1)
            }
            let order = p.work.read(r);
            let follows = roll < (loyal + 25 - drive / 3).clamp(0, 100);
            let task = if (1..=4).contains(&order)
                && follows
                && !(senior && order == 1)
                && (order != 3 || has)
            {
                order
            } else if has
                && pupil.is_some()
                && teacher.is_some_and(|t| t.seed == p.seed)
                && !shortage
            {
                3
            } else if senior {
                if has { 3 } else { 4 }
            } else if land.population.read(r) <= land.capacity.read(r) / 4 {
                2
            } else if shortage || self.stock.read(r) < group * 3 || roll < p.forage.read(r) * 4 {
                1
            } else if self.mandate.read(r) > 0 && roll < drive {
                4
            } else if has && roll < social * 7 {
                3
            } else {
                2
            };
            p.task.write(r, task);
            match task {
                1 => {
                    let amount = (1 + (skill + p.forage.read(r)) / 6).min(land.population.read(r));
                    land.population.add(r, -amount, land.capacity.read(r));
                    self.stock
                        .add(r, amount + i32::from(has && amount > 0), 240);
                }
                2 => land.population.add(
                    r,
                    1 + skill / 4 + i32::from(has) + p.copy.read(r).min(2),
                    land.capacity.read(r),
                ),
                3 => {
                    if let Some(student) = pupil
                        && student.knows.read(r) == 0
                        && roll
                            < skill * 5
                                + social * 3
                                + student.curiosity.read(r) * 4
                                + self.custom.read(r) / 4
                    {
                        student.knows.write(r, 1);
                        student.copy.write(r, p.copy.read(r));
                        student.teacher.write(r, p.seed as i32);
                        self.custom.add(r, 2, 100);
                    }
                }
                _ => council += 1,
            }
            if !shortage {
                p.experience
                    .add(r, p.curiosity.read(r) + i32::from(has), 100);
                if p.experience.read(r) >= 40 {
                    p.skill.add(r, 1, 10);
                    p.experience.write(r, 0)
                }
                if has {
                    peers += 1;
                    notes += skill / 3;
                    strongest = strongest.max(p.curiosity.read(r));
                    weakest = weakest.min(p.curiosity.read(r));
                }
            }
            p.loyalty.add(
                r,
                if shortage {
                    -4
                } else if order > 0 && !follows {
                    -2
                } else {
                    1
                },
                100,
            );
        }
        self.stock.add(r, -group, 240);
        let stable = self.stock.read(r) >= group;
        if stable && !shortage && peers >= 2 {
            let mixed = strongest - weakest >= 3;
            let custom = self.direction.read(r) as i8;
            let bonus = i32::from(resonance(custom, mixed));
            // Specialists refine an existing technique. Dissimilar teachers
            // also gain from comparing unlike ways to do it.
            self.research.add(
                r,
                notes + strongest - weakest
                    + i32::from(exchange) * 2
                    + self.custom.read(r) / 25
                    + bonus,
                self.threshold,
            );
            if self.research.read(r) >= self.threshold {
                self.innovation.add(r, 1, i32::MAX);
                self.direction
                    .write(r, i32::from(custom_after(custom, mixed)));
                if self.edition.read(r) < 3 {
                    // In a mixed school, the most curious pupil experiments.
                    // In a specialist school, the most practised hand refines.
                    if let Some((i, author)) = self
                        .people
                        .iter()
                        .enumerate()
                        .filter(|(_, p)| p.knows.read(r) > 0)
                        .max_by_key(|(_, p)| {
                            if mixed {
                                p.curiosity.read(r)
                            } else {
                                p.skill.read(r)
                            }
                        })
                    {
                        self.edition.add(r, 1, 3);
                        self.author.write(r, i as i32 + 1);
                        self.discovered.write(r, cycle);
                        author.copy.write(r, self.edition.read(r));
                    }
                }
                self.research.write(r, 0);
                self.custom.add(r, 4, 100);
            }
        }
        // An established technique travels with a demonstration. Survival
        // pauses elective study. An elder can still be the demonstrator.
        if stable
            && !shortage
            && self.edition.read(r) > 0
            && cycle % 3 == 0
            && let Some(master) = self
                .people
                .iter()
                .find(|p| p.copy.read(r) == self.edition.read(r))
            && let Some(pupil) = self
                .people
                .iter()
                .find(|p| p.knows.read(r) > 0 && p.copy.read(r) < master.copy.read(r))
        {
            pupil.copy.write(r, master.copy.read(r));
        }
        self.custom.add(
            r,
            if shortage {
                -2
            } else {
                i32::from(council > 0 || exchange)
            },
            100,
        );
        if self.mandate.read(r) > 0 {
            self.speaker.write(r, candidate.1);
            let speaker = &self.people[(candidate.1 - 1) as usize];
            self.dissent.add(
                r,
                self.pressure + council + speaker.ambition.read(r) / 20
                    - speaker.loyalty.read(r) / 25
                    + i32::from(shortage) * 5,
                100,
            );
            let d = self.dissent.read(r);
            // At least three distinct stages. A celebration can be a warning.
            if d >= 30 && self.festival.read(r) == 0 {
                self.festival.write(r, 1)
            } else if d >= 60 && self.ballot.read(r) == 0 {
                self.ballot.write(r, 1)
            } else if d >= 85 && self.ballot.read(r) == 1 {
                self.ballot.write(r, 2)
            }
        } else {
            self.dissent.add(r, -2, 100);
            if self.dissent.read(r) < 30 {
                self.festival.write(r, 0);
            }
        }
        // Unseen work cannot invalidate an unrelated player choice.
        if self.met.read(r) > 0 {
            r.revision = r.revision.saturating_add(1);
        }
    }
    fn report(&self, r: &Record, here: bool) -> Report {
        let met = self.met.read(r) > 0;
        let show = met && here;
        Report {
            id: self.id,
            name: self.name,
            intro: self.intro,
            culture: self.culture,
            at: self.at,
            met,
            status: if show {
                [
                    self.stock.read(r),
                    self.custom.read(r),
                    self.mandate.read(r),
                    self.dissent.read(r),
                    self.ballot.read(r),
                    self.cycles.read(r),
                    self.research.read(r),
                    self.threshold,
                    self.innovation.read(r),
                    self.festival.read(r),
                    self.speaker.read(r),
                    self.reputation.read(r),
                ]
            } else {
                [0; 12]
            },
            school: if show {
                [
                    self.direction.read(r),
                    self.edition.read(r),
                    self.author.read(r),
                    self.discovered.read(r),
                ]
            } else {
                [0; 4]
            },
            people: if show {
                self.people
                    .iter()
                    .map(|p| {
                        let teacher = self
                            .people
                            .iter()
                            .position(|t| t.seed as i32 == p.teacher.read(r))
                            .map_or(0, |i| i + 1);
                        (
                            p.name,
                            [
                                p.age.read(r),
                                p.task.read(r),
                                p.work.read(r),
                                p.skill.read(r),
                                p.loyalty.read(r),
                                p.ambition.read(r),
                                p.knows.read(r),
                                teacher as i32,
                                p.land as i32,
                                p.copy.read(r),
                            ],
                        )
                    })
                    .collect()
            } else {
                vec![]
            },
            habitats: if show {
                self.habitats
                    .iter()
                    .map(|h| (h.name, h.population.read(r), h.capacity.read(r)))
                    .collect()
            } else {
                vec![]
            },
            vaults: if show {
                self.vaults
                    .iter()
                    .map(|v| {
                        (
                            v.name,
                            [
                                v.active.read(r),
                                v.depth.read(r),
                                v.vigor.read(r),
                                v.health.read(r),
                                v.runs.read(r),
                                v.clears.read(r),
                            ],
                        )
                    })
                    .collect()
            } else {
                vec![]
            },
        }
    }
}
impl Simulation {
    pub fn communities(&self) -> Vec<Report> {
        let Some(c) = self.state.campaign.as_ref() else {
            return vec![];
        };
        let s = &self.state;
        if self.crossing_active() || s.roster.total_crew == 0 {
            return vec![];
        }
        COMMUNITIES
            .iter()
            .filter_map(|site| {
                let here = site.at == (s.hero_map.q, s.hero_map.r);
                let (q, r) = site.at;
                let seen = s
                    .discovered_cells
                    .contains(&crate::state::HexCoordState { q, r });
                (here || seen || site.met.read(&c.authored) > 0)
                    .then(|| site.report(&c.authored, here))
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hardship_stops_research_but_a_fed_school_passes_on_a_specific_copy() {
        let site = &COMMUNITIES[0];
        let mut r = Record::default();
        for p in site.people {
            p.knows.write(&mut r, 1);
        }
        site.stock.write(&mut r, 0);
        site.research.write(&mut r, site.threshold - 1);
        site.settle(&mut r, 0, 0, false);
        assert_eq!(site.edition.read(&r), 0);
        assert_eq!(site.research.read(&r), site.threshold - 1);
        site.stock.write(&mut r, 120);
        site.settle(&mut r, 0, 0, false);
        assert_eq!(site.edition.read(&r), 1);
        assert_eq!(site.discovered.read(&r), 2);
        let holders = |r: &Record| site.people.iter().filter(|p| p.copy.read(r) > 0).count();
        assert_eq!(holders(&r), 1);
        site.settle(&mut r, 0, 0, false);
        assert_eq!(holders(&r), 2);
        assert_eq!(site.report(&r, true).school, [0; 4]);
        site.met.write(&mut r, 1);
        assert_eq!(site.report(&r, false).school, [0; 4]);
        assert_eq!(site.report(&r, true).school[1], 1);
        let mut c = Campaign {
            authored: r,
            ..Campaign::default()
        };
        assert!(site.exchange(&mut c, 0).is_none());
    }

    #[test]
    fn long_local_periods_keep_all_birthdays() {
        let site = &COMMUNITIES[0];
        let mut r = Record::default();
        let initial = site.people[0].age.read(&r);
        site.settle(&mut r, 0, 2, false);
        assert_eq!(site.people[0].age.read(&r), (initial + 2).min(120));
    }

    #[test]
    fn hidden_communities_work_before_contact_and_keep_their_phase() {
        let mut whole = Campaign::default();
        let mut split = whole.clone();
        let site = &COMMUNITIES[0];
        let period = f64::from(site.period);
        whole.advance_world(period * 3.5);
        for _ in 0..7 {
            split.advance_world(period / 2.);
        }
        assert_eq!(whole.authored, split.authored);
        assert_eq!(site.cycles.read(&whole.authored), 3);
        assert_eq!(whole.authored.revision, 0);
        let hidden = site.report(&whole.authored, true);
        assert!(!hidden.met && hidden.people.is_empty() && hidden.habitats.is_empty());
        assert_eq!(hidden.status, [0; 12]);
        whole.known_assignments();
        let participants = |c: &Campaign| {
            serde_json::to_value(&c.world).unwrap()["links"]
                .as_array()
                .unwrap()
                .iter()
                .filter(|l| l["subject"].get("inhabitant").is_some())
                .count()
        };
        assert_eq!(participants(&whole), 0);
        site.met.write(&mut whole.authored, 1);
        whole.known_assignments();
        assert_eq!(participants(&whole), site.people.len());
        assert_eq!(site.report(&whole.authored, true).status[5], 3);
        whole.advance_world(period / 2.);
        assert_eq!(site.cycles.read(&whole.authored), 4);
    }
}
