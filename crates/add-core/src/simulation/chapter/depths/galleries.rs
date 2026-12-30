//! The Marchand galleries are detours under the existing Bresme entrance.
//! Objects can be used once or packed for the next expedition. No extra
//! delivery channel can bypass the return journey or the loss rules.
use super::{Command, Depths, Fight, Find, Gear, Note, Route, Run, Tile};

impl Route {
    pub(super) fn gallery(self) -> bool {
        !matches!(self, Self::Drift | Self::Bells | Self::Well)
    }

    pub(super) fn open(self, d: &Depths) -> bool {
        let minimum = match self {
            Self::Drift => 0,
            Self::Bells | Self::Cellar => 1,
            Self::Well | Self::Garden => 2,
            Self::Piaf => 3,
            Self::Refuge => 4,
            Self::Echo if d.relics.chalk == 0 => return false,
            Self::Echo => 5,
            // Surface discoveries gate these routes, not the Bresme wins.
            Self::Faluns | Self::Beauval | Self::Quay => 0,
        };
        d.clears >= minimum
    }

    pub(super) fn gear(self) -> Gear {
        match self {
            Self::Drift => Gear::Mallet,
            Self::Bells => Gear::Cloak,
            Self::Well => Gear::Flask,
            Self::Cellar => Gear::Cork,
            Self::Garden => Gear::Spore,
            Self::Piaf => Gear::Needle,
            Self::Refuge => Gear::Chalk,
            Self::Echo => Gear::Muffler,
            Self::Faluns => Gear::Shell,
            Self::Beauval => Gear::Whistle,
            Self::Quay => Gear::Ticket,
        }
    }
}

impl Fight {
    /// Each gallery has a different warning rhythm. The intent in the
    /// snapshot already includes the Echo Room's optional dampening.
    pub(super) fn guardian(&mut self, route: Route, depth: u32, find: Find) {
        if find == Find::Spent && route == Route::Beauval && self.round == 0 {
            self.incoming = 0;
            return;
        }
        if self.kind != Tile::Gate {
            return;
        }
        let rhythm = match route {
            Route::Cellar => [8, 3, 6],
            Route::Garden => [2, 6, 10],
            Route::Piaf => [4, 4, 11],
            Route::Refuge => [9, 2, 9],
            Route::Echo => [3, 12, 8],
            Route::Faluns => [11, 3, 8],
            Route::Beauval => [8, 6, 12],
            Route::Quay => [5, 13, 7],
            _ => return,
        };
        self.incoming = rhythm[(self.round % 3) as usize] + 2 * (depth - 1);
        if find == Find::Spent && route == Route::Echo {
            self.incoming = self.incoming.div_ceil(2);
        }
    }
}

impl Run {
    pub(super) fn hazard(&mut self, tile: Tile) -> Note {
        let (note, loss) = match tile {
            Tile::Glass => (Note::Glass, 3 + self.depth),
            Tile::Spores => (Note::Spores, 1 + self.depth),
            Tile::Rubble => (Note::Rubble, 5 + self.depth),
            _ => (Note::Trap, 2 + self.depth),
        };
        self.taken = loss.saturating_sub(self.guard_bonus);
        self.hp = self.hp.saturating_sub(self.taken);
        if self.taken > 0 && tile == Tile::Spores {
            self.focus = 0;
        }
        note
    }

    pub(super) fn choose_find(&mut self, action: Command) -> bool {
        match action {
            Command::Pack => {
                if self.wild.as_ref().is_some_and(|w| w.site.spare) {
                    self.haul = self.haul.saturating_add(2);
                }
                self.find = Find::Packed;
                self.note = Note::Packed;
            }
            Command::Use => {
                match self.route {
                    Route::Drift if self.wild.is_some() => self.wild_find(),
                    Route::Cellar => self.tonics = self.tonics.saturating_add(2),
                    Route::Garden => {
                        for tile in &mut self.board {
                            if *tile == Tile::Ratroach {
                                *tile = Tile::Floor;
                            }
                        }
                    }
                    Route::Refuge => {
                        for tile in &mut self.board {
                            if tile.hazard() {
                                *tile = Tile::Floor;
                            }
                        }
                        self.seen.fill(true);
                    }
                    // Piaf is a voucher paid on banking, Echo affects the
                    // warden's intent on this and every subsequent floor.
                    Route::Faluns => self.decoy = true,
                    Route::Piaf | Route::Echo | Route::Beauval | Route::Quay => {}
                    _ => return false,
                }
                self.find = Find::Spent;
                self.note = Note::Spent;
            }
            _ => return false,
        }
        true
    }
}

impl Tile {
    pub(super) fn hazard(self) -> bool {
        matches!(self, Self::Glass | Self::Spores | Self::Rubble | Self::Trap)
    }

    pub(super) fn enemy(self) -> bool {
        matches!(
            self,
            Self::Rat
                | Self::Bat
                | Self::Ratroach
                | Self::Reverb
                | Self::Lemur
                | Self::Panda
                | Self::Audit
        )
    }
}

#[cfg(test)]
mod tests {
    use super::super::{Chapter, GameState, Scene, apply, retune, tick};
    use super::*;
    use Command::*;
    use Route::*;

    const GALLERIES: [Route; 5] = [Cellar, Garden, Piaf, Refuge, Echo];

    fn ready() -> (GameState, Chapter) {
        let mut s = GameState::new();
        s.objectives.recruitment_enabled = true;
        s.roster.hero_assigned = true;
        s.resources.chorus = 12.;
        let c = Chapter {
            scene: Scene::Departure,
            ..Chapter::default()
        };
        (s, c)
    }

    fn pause(s: &mut GameState, c: &mut Chapter, route: Route) {
        assert!(apply(s, c, Enter(route)));
        assert!(apply(s, c, Seek));
        tick(s, c, 120., false);
        let run = c.depths.run.as_ref().unwrap();
        assert_eq!(run.find, Find::Decide);
        assert!(run.fight.is_none() && !run.auto && !run.seeking);
    }

    #[test]
    fn memory_alone_cannot_open_an_unmarked_approach_or_grant_an_item() {
        let (mut s, mut c) = ready();
        for (i, route) in GALLERIES.into_iter().enumerate() {
            c.depths.clears = i as u32;
            assert!(!apply(&mut s, &mut c, Enter(route)));
            assert!(!apply(&mut s, &mut c, Equip(route.gear())));
        }
        c.depths.clears = 50;
        assert!(!apply(&mut s, &mut c, Enter(Echo)));
        assert!(apply(&mut s, &mut c, Enter(Refuge)));
        let before = c.depths.clone();
        for cmd in [Pack, Use, Bank, Deeper] {
            assert!(!apply(&mut s, &mut c, cmd));
        }
        assert_eq!(before, c.depths);
        assert!(apply(&mut s, &mut c, Seek));
        tick(&mut s, &mut c, 120., false);
        assert!(apply(&mut s, &mut c, Pack));
        assert!(apply(&mut s, &mut c, Withdraw));
        assert_eq!(c.depths.relics.chalk, 0);
        assert!(!apply(&mut s, &mut c, Enter(Echo)));
    }

    #[test]
    fn earned_relic_route_pauses_for_a_choice_and_keeps_banked_ranks() {
        let (mut s, mut c) = ready();
        c.depths.clears = 1;
        for route in GALLERIES {
            let item = route.gear();
            pause(&mut s, &mut c, route);
            let held = c.depths.clone();
            c.depths = serde_json::from_str(&serde_json::to_string(&held).unwrap()).unwrap();
            tick(&mut s, &mut c, 86400., true);
            tick(&mut s, &mut c, 600., false);
            for cmd in [
                Sound,
                Auto,
                Seek,
                Move(1),
                Strike,
                Guard,
                Burst,
                Heal,
                Deeper,
                Bank,
                Equip(item),
            ] {
                assert!(!apply(&mut s, &mut c, cmd));
            }
            assert_eq!(held, c.depths);
            assert_eq!(s.resources.chorus, 12.);
            assert!(apply(&mut s, &mut c, Pack));
            assert!(!apply(&mut s, &mut c, Pack));
            assert!(!apply(&mut s, &mut c, Use));
            assert_eq!(*c.depths.relics.rank(item), 0);
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            let run = c
                .depths
                .run
                .as_ref()
                .unwrap_or_else(|| panic!("{route:?} lost first floor"));
            assert!(run.cleared());
            println!(
                "{route:?} auto after packing, hp {} of {}, tonics {}, haul {}",
                run.hp, run.max_hp, run.tonics, run.haul
            );
            let expected = c.memory + run.haul;
            assert!(apply(&mut s, &mut c, Bank));
            assert_eq!(c.memory, expected);
            assert_eq!(c.depths.last_prize, Some(item));
            assert_eq!(*c.depths.relics.rank(item), 1);
            assert!(apply(&mut s, &mut c, Equip(item)));
            c.depths = retune(&c.depths);
            assert_eq!(c.depths.equipped, Some(item));
            assert_eq!(*c.depths.relics.rank(item), 1);
        }
    }

    #[test]
    fn expenditure_is_exclusive_and_the_needle_bounty_requires_return() {
        for route in GALLERIES {
            let (mut s, mut c) = ready();
            c.depths.clears = 5;
            c.depths.relics.chalk = 1;
            pause(&mut s, &mut c, route);
            let tonics = c.depths.run.as_ref().unwrap().tonics;
            let supplies = c.town.supplies;
            assert!(apply(&mut s, &mut c, Use));
            assert!(!apply(&mut s, &mut c, Pack));
            let run = c.depths.run.as_ref().unwrap();
            match route {
                Cellar => assert_eq!(run.tonics, tonics + 2),
                Garden => assert!(!run.board.contains(&Tile::Ratroach)),
                Refuge => {
                    assert!(run.board.iter().all(|t| !t.hazard()) && run.seen.iter().all(|&b| b))
                }
                Piaf => {
                    assert!(apply(&mut s, &mut c, Withdraw));
                    assert_eq!(c.town.supplies, supplies);
                    pause(&mut s, &mut c, Piaf);
                    assert!(apply(&mut s, &mut c, Use));
                }
                Echo => {
                    let mut guardian = Fight::new(Tile::Gate, 1);
                    guardian.guardian(Echo, 1, run.find);
                    assert_eq!(guardian.incoming, 2);
                    guardian.round = 1;
                    guardian.guardian(Echo, 1, run.find);
                    assert_eq!(guardian.incoming, 6);
                }
                _ => unreachable!(),
            }
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            assert_eq!(c.town.supplies, supplies);
            assert!(
                apply(&mut s, &mut c, Bank),
                "{route:?} lost the first floor"
            );
            assert!(!apply(&mut s, &mut c, Bank));
            assert_eq!(c.depths.last_prize, None);
            assert_eq!(
                c.town.supplies,
                supplies + if route == Piaf { 7 } else { 0 }
            );
        }
    }

    #[test]
    fn a_rushed_pass_can_search_below_but_a_claimed_find_never_reappears() {
        for route in GALLERIES {
            let (mut s, mut c) = ready();
            c.depths.clears = 5;
            c.depths.relics.chalk = 1;
            assert!(apply(&mut s, &mut c, Enter(route)));
            assert!(apply(&mut s, &mut c, Auto));
            tick(&mut s, &mut c, 120., false);
            let run = c
                .depths
                .run
                .as_ref()
                .unwrap_or_else(|| panic!("{route:?} blocked"));
            assert!(
                run.cleared() && run.find == Find::Hidden,
                "the optional alcove blocks the main route for {route:?}"
            );
            assert!(apply(&mut s, &mut c, Deeper));
            let run = c.depths.run.as_mut().unwrap();
            assert_eq!(run.route, route);
            assert_eq!(run.depth, 2);
            assert_eq!(run.board.iter().filter(|&&b| b == Tile::Niche).count(), 1);
            run.find = Find::Packed;
            run.deeper();
            assert!(!run.board.contains(&Tile::Niche));
            assert_eq!(run.prize, route.gear());
        }
    }

    #[test]
    fn matched_items_change_the_next_decision() {
        let (mut s, mut c) = ready();
        c.depths.clears = 1;
        for item in GALLERIES.map(|route| route.gear()) {
            *c.depths.relics.rank(item) = 2;
            assert!(apply(&mut s, &mut c, Equip(item)));
            assert!(apply(&mut s, &mut c, Enter(Bells)));
            let r = c.depths.run.as_mut().unwrap();
            assert_eq!(r.max_hp, if item == Gear::Cork { 44 } else { 34 });
            match item {
                Gear::Spore => {
                    r.arrive(30);
                    assert!(r.fight.is_some());
                    assert_eq!(r.focus, 2);
                }
                Gear::Needle => {
                    r.arrive(30);
                    r.focus = 3;
                    assert_eq!(r.technique(Burst).unwrap().0, 3 * r.attack + 10);
                }
                Gear::Chalk => assert!(r.seen[45]),
                Gear::Muffler => {
                    r.focus = 2;
                    r.hazard(Tile::Spores);
                    assert_eq!(r.focus, 2);
                    assert_eq!(r.taken, 0);
                    assert_eq!(r.technique(Guard).unwrap().1, 12);
                }
                _ => {}
            }
            assert!(apply(&mut s, &mut c, Withdraw));
        }
    }
}
