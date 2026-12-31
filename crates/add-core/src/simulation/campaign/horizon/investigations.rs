//! A solved site gives an object, whose inspection reveals a fragment.
//! These accounts can be read in any order. The original items and linked
//! field records remain the only source of evidence through retuning.
use super::{Cell, Campaign, Horizon, site};
use serde::{Deserialize, Serialize};
use std::sync::OnceLock;

const COUNT: usize = 6;
const PER_CASE: usize = 6;

#[derive(Debug, Deserialize)]
struct Rule {
    cells: [Cell; PER_CASE],
    answer: u8,
}

fn cases() -> &'static [Rule; COUNT] {
    static ALL: OnceLock<[Rule; COUNT]> = OnceLock::new();
    ALL.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/horizon-investigations.json"
        ))
        .expect("checked case sheets")
    })
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Command {
    Compare { file: u8, choice: u8 },
    Sign { reading: Reading, parts: u8 },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Reading {
    Share,
    Seal,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
struct Guess {
    choice: u8,
    linked: bool,
}

#[derive(Debug, Default, PartialEq, Clone, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Dossier {
    guesses: [Option<Guess>; COUNT],
    reading: Option<Reading>,
    /// Each linked case contributes once, each complete set once more.
    paid: u8,
}

impl Dossier {
    pub(in crate::simulation::campaign) fn signed(&self) -> bool {
        self.reading.is_some()
    }
    pub(super) fn empty(&self) -> bool {
        self == &Self::default()
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Offer {
    home: bool,
    parts: u8,
    share: u8,
    seal: u8,
}

fn count(c: &Campaign, rule: &Rule) -> usize {
    rule.cells
        .iter()
        .filter(|&&id| {
            site(id).is_some_and(|(_, item, ..)| c.inventory.contains(item))
                && c.horizon.records.iter().any(|r| r.cell == id && r.solved)
        })
        .count()
}

fn free(h: &Horizon) -> bool {
    !h.busy() && !h.diverted
}

pub(super) fn offer(c: &Campaign, home: bool) -> Option<Offer> {
    let h = &c.horizon;
    let book = &h.dossier;
    if !free(h) || book.guesses.iter().flatten().filter(|g| g.linked).count() < 3 {
        return None;
    }
    let mut total = 0u8;
    let mut solved = 0;
    for (guess, rule) in book.guesses.iter().zip(cases()) {
        if guess.is_some_and(|g| g.linked && g.choice == rule.answer) {
            let clues = count(c, rule);
            if clues >= 2 {
                total += 1 + u8::from(clues == PER_CASE);
                solved += 1;
            }
        }
    }
    if solved < 3 || total <= book.paid {
        return None;
    }
    let parts = total - book.paid;
    // Leave the entire claim pending when the target balance is too full.
    let share = if book.reading != Some(Reading::Seal)
        && c.memory.checked_add(u32::from(parts)).is_some()
    {
        parts
    } else {
        0
    };
    let seal = if book.reading != Some(Reading::Share)
        && h.notes.checked_add(u16::from(2 * parts)).is_some()
    {
        2 * parts
    } else {
        0
    };
    Some(Offer {
        home: home && !h.outside(),
        parts,
        share,
        seal,
    })
}

pub(super) fn act(c: &mut Campaign, offer: Option<Offer>, action: Command) -> bool {
    if !free(&c.horizon) {
        return false;
    }
    match action {
        Command::Compare { file, choice } => {
            let Some(rule) = cases().get(usize::from(file)) else {
                return false;
            };
            if choice >= 3 || count(c, rule) < 2 {
                return false;
            }
            let guess = &mut c.horizon.dossier.guesses[usize::from(file)];
            if guess.is_some_and(|g| g.linked || g.choice == choice) {
                return false;
            }
            *guess = Some(Guess {
                choice,
                linked: choice == rule.answer,
            });
        }
        Command::Sign { reading, parts } => {
            let Some(o) = offer else {
                return false;
            };
            if !o.home || o.parts != parts {
                return false;
            }
            match reading {
                Reading::Share if o.share > 0 => c.memory += u32::from(o.share),
                Reading::Seal if o.seal > 0 => c.horizon.notes += u16::from(o.seal),
                _ => return false,
            }
            c.horizon.dossier.reading = Some(reading);
            c.horizon.dossier.paid += parts;
        }
    }
    true
}

#[cfg(test)]
mod tests {
    use super::super::{Command as Trip, grid, sites};
    use super::*;
    use crate::{
        GameCommand,
        simulation::campaign::{Action, Simulation, crossing, roam},
    };

    fn base() -> Simulation {
        crossing::arrive(crossing::Command::Start)
    }
    fn reload(s: &Simulation) -> Simulation {
        Simulation::from_state(crate::import_save(&crate::export_save(&s.state).unwrap()).unwrap())
    }
    fn h(s: &Simulation) -> &Horizon {
        &s.state.campaign.as_ref().unwrap().horizon
    }
    fn apply(s: &mut Simulation, cmd: Trip) -> bool {
        s.apply(GameCommand::Campaign {
            action: Action::Horizon(cmd),
        })
        .accepted
    }
    fn infer(s: &mut Simulation, file: u8, choice: u8) -> bool {
        apply(s, Trip::Inquiry(Command::Compare { file, choice }))
    }
    fn sign(s: &mut Simulation, reading: Reading, parts: u8) -> bool {
        apply(s, Trip::Inquiry(Command::Sign { reading, parts }))
    }
    fn solve(s: &mut Simulation, file: usize, count: usize) {
        let c = s.state.campaign.as_mut().unwrap();
        for &at in &cases()[file].cells[..count] {
            c.inventory.insert(site(at).unwrap().1.clone());
            c.horizon.at(at).solved = true;
        }
    }

    #[test]
    fn one_case_per_souvenir_and_any_two_fragments_work() {
        let mut assigned = std::collections::BTreeSet::new();
        for (file, rule) in cases().iter().enumerate() {
            assert!(rule.answer < 3);
            for &at in &rule.cells {
                assert!(assigned.insert(at));
                assert!(site(at).is_some());
            }
            for i in 0..PER_CASE {
                for j in i + 1..PER_CASE {
                    let mut c = Campaign::default();
                    for k in [j, i] {
                        let at = rule.cells[k];
                        c.inventory.insert(site(at).unwrap().1.clone());
                        c.horizon.at(at).solved = true;
                    }
                    assert!(act(
                        &mut c,
                        None,
                        Command::Compare {
                            file: file as u8,
                            choice: rule.answer
                        }
                    ));
                    assert!(c.horizon.dossier.guesses[file].unwrap().linked);
                }
            }
        }
        assert_eq!(assigned.len(), sites().len());
    }

    #[test]
    fn two_nearest_sites_from_the_grotto_with_no_save_edits() {
        let mut s = base();
        let now = s.foot_routes().unwrap();
        let edge = s
            .state
            .hexes
            .iter()
            .position(|v| (v.q, v.r) == (2, 4))
            .unwrap();
        let r = now.routes[edge].as_ref().unwrap();
        assert!(
            s.apply(GameCommand::Campaign {
                action: Action::Foot(roam::Command::Move {
                    from: now.from,
                    cell: edge,
                    exposed: r.exposed,
                    limit: r.limit,
                    rescue: r.rescue
                })
            })
            .accepted
        );
        for at in [24388, 24389] {
            let from = grid::id(s.state.hero_map).unwrap();
            let limit = s
                .horizon_offer()
                .unwrap()
                .steps
                .iter()
                .find(|step| step.to == at)
                .unwrap()
                .limit;
            assert!(apply(
                &mut s,
                Trip::Step {
                    from,
                    to: at,
                    limit
                }
            ));
            for (work, seconds) in [
                (super::super::Work::Investigate, 5.),
                (super::super::Work::Explore, 10.),
            ] {
                assert!(apply(&mut s, Trip::Start { at, work }));
                assert!(!infer(&mut s, 0, 2));
                assert!(s.apply(GameCommand::Tick { seconds }).accepted);
            }
            let choice = super::super::answer(site(at).unwrap().2);
            assert!(!infer(&mut s, 0, 2));
            assert!(apply(&mut s, Trip::Answer { at, choice }));
            s = reload(&s);
        }
        let before = (
            s.state.clock_seconds,
            h(&s).notes,
            h(&s).packs,
            s.state.hero_map,
        );
        assert!(infer(&mut s, 0, 0));
        assert!(!infer(&mut s, 0, 0));
        assert!(!h(&s).dossier.guesses[0].unwrap().linked);
        assert_eq!(
            before,
            (
                s.state.clock_seconds,
                h(&s).notes,
                h(&s).packs,
                s.state.hero_map
            )
        );
        assert!(infer(&mut s, 0, 2));
        assert!(!infer(&mut s, 0, 2));
        assert!(!infer(&mut s, 0, 1));
        assert!(!sign(&mut s, Reading::Share, 1));
        let mut s = reload(&s);
        let old = h(&s).clone();
        assert!(
            s.apply(GameCommand::RunOfflineCatchup {
                elapsed_seconds: 7200.
            })
            .accepted
        );
        assert_eq!(h(&s), &old);
        assert_eq!(s.state.hero_map, grid::xy(24389));
        assert!(h(&s).dossier.guesses[0].unwrap().linked);
    }

    #[test]
    fn evidence_requires_the_match_and_valid_case() {
        let mut s = base();
        solve(&mut s, 0, 2);
        let c = s.state.campaign.as_mut().unwrap();
        let at = cases()[0].cells[0];
        let r = c.horizon.reading(at);
        c.horizon.records.push(r);
        c.inventory.remove(&site(at).unwrap().1);
        assert!(!infer(&mut s, 0, 2));
        solve(&mut s, 0, 2);
        assert!(!infer(&mut s, 0, 3));
        assert!(!infer(&mut s, 6, 0));
        s.state.campaign.as_mut().unwrap().horizon.encounter = Some(1);
        assert!(!infer(&mut s, 0, 2));
        let mut bad = h(&s).clone();
        bad.encounter = None;
        bad.diverted = true;
        s.state.campaign.as_mut().unwrap().horizon = bad;
        assert!(!infer(&mut s, 0, 2));
        assert!(h(&s).dossier.empty());
    }

    #[test]
    fn one_signature_only_at_the_studio_no_stale_or_partial_payouts() {
        for reading in [Reading::Share, Reading::Seal] {
            let mut s = base();
            for file in 0..3 {
                solve(&mut s, file, 2);
                assert!(infer(&mut s, file as u8, cases()[file].answer));
            }
            let mut away = reload(&s);
            let stop = away
                .state
                .hexes
                .iter()
                .position(|v| (v.q, v.r) == (2, 4))
                .unwrap();
            let now = away.foot_routes().unwrap();
            let r = now.routes[stop].as_ref().unwrap();
            assert!(
                away.apply(GameCommand::Campaign {
                    action: Action::Foot(roam::Command::Move {
                        from: now.from,
                        cell: stop,
                        exposed: r.exposed,
                        limit: r.limit,
                        rescue: r.rescue
                    })
                })
                .accepted
            );
            assert!(!sign(&mut away, reading, 3));
            let original = h(&s).notes;
            let memory = s.state.campaign.as_ref().unwrap().memory;
            solve(&mut s, 0, 6);
            assert!(!sign(&mut s, reading, 3));
            assert!(sign(&mut s, reading, 4));
            assert!(!sign(&mut s, reading, 4));
            let mut s = reload(&s);
            assert_eq!(h(&s).dossier.paid, 4);
            for file in 1..COUNT {
                solve(&mut s, file, 6);
                if file >= 3 {
                    assert!(infer(&mut s, file as u8, cases()[file].answer));
                }
            }
            let other = if reading == Reading::Seal {
                Reading::Share
            } else {
                Reading::Seal
            };
            assert!(!sign(&mut s, other, 8));
            let mut capped = reload(&s);
            let c = capped.state.campaign.as_mut().unwrap();
            c.horizon.notes = u16::MAX - 1;
            c.memory = u32::MAX - 1;
            assert!(!sign(&mut capped, reading, 8));
            assert_eq!(h(&capped).dossier.paid, 4);
            assert!(sign(&mut s, reading, 8));
            let book = h(&s).dossier.clone();
            assert_eq!(book.reading, Some(reading));
            assert_eq!(book.paid, 12);
            assert_eq!(
                h(&s).notes,
                original + if reading == Reading::Seal { 24 } else { 0 }
            );
            assert_eq!(
                s.state.campaign.as_ref().unwrap().memory,
                memory + if reading == Reading::Share { 12 } else { 0 }
            );
            assert_eq!(h(&s).clone().retune().dossier, book);
            assert!(!sign(&mut s, reading, 8));
        }
    }
}
