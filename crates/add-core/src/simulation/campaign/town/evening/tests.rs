use super::super::{Action, Command, Orders, SHIFT, apply, tick};
use super::*;
use crate::{simulation::campaign::region, state::HexVisualState};
use Order::*;

fn village() -> (GameState, Campaign) {
    let mut s = GameState::new();
    s.bubble.reach_from_base = 2;
    s.hero_map = HexCoordState::base();
    s.roster.hero_assigned = true;
    let mut c = Campaign {
        decision: Some(Action::Stay),
        orders: Orders::Watch,
        ..Campaign::default()
    };
    tick(&mut s, &mut c, 0., false);
    (s, c)
}

fn send(s: &mut GameState, c: &mut Campaign, order: Order) {
    assert!(apply(s, c, Command::Evening(order)), "rejected {order:?}");
}
fn deny(s: &mut GameState, c: &mut Campaign, order: Order) {
    let before = (s.clone(), c.clone());
    assert!(!apply(s, c, Command::Evening(order)), "accepted {order:?}");
    assert_eq!((&*s, &*c), (&before.0, &before.1));
}

fn start(s: &mut GameState, c: &mut Campaign, project: Project) {
    let duo = c.town.evening.duo;
    send(s, c, Plan { project, duo });
    send(s, c, Start { project, duo });
}

fn finish(s: &mut GameState, c: &mut Campaign) {
    for _ in 0..100 {
        tick(s, c, SHIFT, false);
        if !c.town.evening.active {
            return;
        }
    }
    panic!("project never finished");
}

#[test]
fn no_gathering_before_council_or_without_real_seats_and_coverage() {
    let (mut s, mut c) = village();
    let duo = [0, 1];
    let begin = Start {
        project: Drill,
        duo,
    };
    deny(&mut s, &mut Campaign::default(), begin);
    for duo in [[1, 1], [0, 2], [0, 255]] {
        deny(
            &mut s,
            &mut c,
            Plan {
                project: Drill,
                duo,
            },
        );
    }
    send(
        &mut s,
        &mut c,
        Plan {
            project: Stylus,
            duo,
        },
    );
    deny(&mut s, &mut c, begin);
    deny(
        &mut s,
        &mut c,
        Start {
            project: Stylus,
            duo,
        },
    );
    assert_eq!(c.town.evening.hold, Some(Hold::Whistle));
    send(
        &mut s,
        &mut c,
        Plan {
            project: Drill,
            duo,
        },
    );
    s.bubble.reach_from_base = 0;
    deny(&mut s, &mut c, begin);
    s.bubble.reach_from_base = 1;
    c.town.food = 1;
    deny(&mut s, &mut c, begin);
    c.town.food = 2;
    send(&mut s, &mut c, begin);
    assert_eq!((c.town.food, c.town.scrap), (0, 18));
    deny(&mut s, &mut c, begin);
    deny(
        &mut s,
        &mut c,
        Plan {
            project: Ballot,
            duo,
        },
    );
    deny(&mut s, &mut c, Repeat(1));
}

#[test]
fn home_cue_beats_idle_and_is_once_per_paid_shift() {
    let (mut s, mut c) = village();
    start(&mut s, &mut c, Drill);
    let mut idle = c.clone();
    tick(&mut s, &mut idle, 2. * SHIFT, false);
    assert_eq!(idle.town.evening.work, 280);
    s.hero_map = HexCoordState::survivor_cave();
    deny(&mut s, &mut c, Cue);
    assert!(!apply(&mut s, &mut c, Command::Help(5)));
    s.hero_map = HexCoordState::base();
    send(&mut s, &mut c, Cue);
    deny(&mut s, &mut c, Cue);
    tick(&mut s, &mut c, SHIFT - 0.125, false);
    assert!(c.town.evening.cued);
    tick(&mut s, &mut c, 0.125, false);
    assert_eq!(c.town.evening.work, 165);
    send(&mut s, &mut c, Cue);
    tick(&mut s, &mut c, SHIFT, false);
    assert!(!c.town.evening.active);
    assert!(c.inventory.contains(WHISTLE));
    assert_eq!(c.town.evening.cue, 58);
    assert_eq!(c.town.supplies, 2);
    tick(&mut s, &mut idle, SHIFT, false);
    assert_eq!(c.inventory, idle.inventory);
    assert_eq!(c.town.supplies, idle.town.supplies);
}

#[test]
fn watch_and_contraction_hold_progress_through_a_reload() {
    let (mut s, mut c) = village();
    start(&mut s, &mut c, Drill);
    send(&mut s, &mut c, Cue);
    tick(&mut s, &mut c, SHIFT * 10., true);
    assert!(c.town.evening.cued);
    assert_eq!(c.town.evening.work, 0);
    c.orders = Orders::Gather;
    tick(&mut s, &mut c, SHIFT, true);
    let mut restored: Campaign = serde_json::from_slice(&serde_json::to_vec(&c).unwrap()).unwrap();
    s.bubble.reach_from_base = 0;
    tick(&mut s, &mut restored, SHIFT * 6., true);
    assert_eq!(restored.town.evening.work, 165);
    assert_eq!(restored.town.evening.hold, Some(Hold::Cover));
    deny(&mut s, &mut restored, Cue);
    assert!(!restored.inventory.contains(WHISTLE));
    s.bubble.reach_from_base = 2;
    tick(&mut s, &mut restored, SHIFT * 2., true);
    assert_eq!(restored.town.evening.completed, [1, 0, 0]);
    assert!(restored.inventory.contains(WHISTLE));
}

#[test]
fn each_pair_has_a_real_preview_and_behavioural_traits_have_to_be_seen() {
    let (mut s, mut c) = village();
    for _ in 2..HOUSEHOLDS {
        c.town.welcome(None);
    }
    c.inventory.extend([GAUGE.into(), WHISTLE.into()]);
    c.town.notes = 20;
    tick(&mut s, &mut c, SHIFT * 2., false);
    let first = &c.town.evening.voices[0];
    assert_eq!(first.traits, [Some(Trait::Selection), None, None]);
    let mut low = u16::MAX;
    let mut high = 0;
    for i in 0..HOUSEHOLDS as u8 {
        for j in i + 1..HOUSEHOLDS as u8 {
            for project in [Drill, Stylus, Ballot] {
                let mut a = c.clone();
                send(
                    &mut s,
                    &mut a,
                    Plan {
                        project,
                        duo: [i, j],
                    },
                );
                let rate = a.town.evening.pace.rate;
                low = low.min(rate);
                high = high.max(rate);
                start(&mut s, &mut a, project);
                tick(&mut s, &mut a, SHIFT, false);
                assert_eq!(a.town.evening.work, rate);
                let voice = &a.town.evening.voices[0];
                assert_eq!(voice.traits[1], Some(Trait::Johnny));
                assert_eq!(voice.traits[2].is_some(), i == 0 && project == Stylus);
            }
        }
    }
    eprintln!("84 pairing previews matched the next shift. Work range {low}–{high}.");
    assert!(low < 100 && high > 120);
    assert_eq!(Creed::Piaf.echo(Creed::Lectromusic), -15);
    assert_eq!(Creed::Trenet.echo(Creed::Lectromusic), 5);
    assert_eq!(Politics::Democrat.friction(Politics::Traditionalist), -5);
}

#[test]
fn keepsakes_unlock_repeats_and_repeats_obey_reserves_caps_and_cancel() {
    let (mut s, mut c) = village();
    start(&mut s, &mut c, Drill);
    finish(&mut s, &mut c);
    start(&mut s, &mut c, Stylus);
    deny(&mut s, &mut c, Repeat(1));
    finish(&mut s, &mut c);
    assert!(c.inventory.contains(GAUGE));
    assert_eq!((c.town.notes, c.town.gears), (3, 3));
    c.orders = Orders::Gather;
    start(&mut s, &mut c, Drill);
    deny(&mut s, &mut c, Repeat(3));
    c.town.tech.push(Clockwork);
    deny(&mut s, &mut c, Repeat(4));
    send(&mut s, &mut c, Repeat(3));
    finish(&mut s, &mut c);
    c.town.food = 0;
    c.town.sites[5].paused = true;
    tick(&mut s, &mut c, SHIFT, true);
    assert_eq!(c.town.evening.hold, Some(Hold::Materials));
    // Deliberately leave only three units available *after* supper.
    c.town.food = if (c.town.shifts + 1) % 3 == 0 { 5 } else { 3 };
    tick(&mut s, &mut c, SHIFT, true);
    assert_eq!(c.town.evening.hold, Some(Hold::Reserves));
    c.town.food = 100;
    c.town.supplies = 998;
    tick(&mut s, &mut c, SHIFT, true);
    assert_eq!(c.town.evening.hold, Some(Hold::Full));
    assert_eq!(c.town.evening.repeats, 3);
    send(&mut s, &mut c, Repeat(0));
    c.town.supplies = 0;
    tick(&mut s, &mut c, SHIFT * 3., true);
    assert!(!c.town.evening.active);
    start(&mut s, &mut c, Drill);
    send(&mut s, &mut c, Repeat(3));
    let mut split = c.clone();
    tick(&mut s, &mut c, SHIFT * 24., true);
    for _ in 0..48 {
        tick(&mut s, &mut split, SHIFT * 0.5, true);
    }
    assert_eq!(c, split);
    assert_eq!(c.town.evening.completed, [6, 1, 0]);
    assert_eq!(c.town.supplies, 8);
    assert_eq!(c.town.evening.repeats, 0);
    assert!(!c.town.evening.latest.as_ref().unwrap().first);
}

#[test]
fn a_box_is_not_a_vote_and_a_vote_needs_a_real_border() {
    for ally in [true, false] {
        let (mut s, mut c) = village();
        c.orders = Orders::Gather;
        region::sync(&s, &mut c);
        deny(&mut s, &mut c, Branch(ally));
        for project in [Drill, Stylus, Ballot] {
            start(&mut s, &mut c, project);
            finish(&mut s, &mut c);
        }
        assert!(c.inventory.contains(BOX));
        assert_eq!(c.memory, 1);
        assert!(c.town.evening.voices[1].traits[2].is_some());
        deny(&mut s, &mut c, Branch(ally));
        c.town.votes = vec![true; 3];
        tick(&mut s, &mut c, SHIFT * 12., true);
        assert!(c.town.evening.branch.is_none());
        for h in &mut s.hexes {
            if h.distance > 0 && h.state != HexVisualState::Blocked {
                h.state = HexVisualState::Inactive;
            }
        }
        if ally {
            c.town.supplies = 5;
            deny(&mut s, &mut c, Branch(true));
            c.town.supplies = 6;
        }
        send(&mut s, &mut c, Branch(ally));
        deny(&mut s, &mut c, Branch(!ally));
        assert_eq!(c.town.evening.pace.branch, if ally { 0 } else { 25 });
        assert_eq!(c.town.supplies, if ally { 0 } else { 6 });
        region::sync(&s, &mut c);
        let sites = |c: &Campaign| {
            serde_json::to_value(&c.region).unwrap()["sites"]
                .as_array()
                .unwrap()
                .iter()
                .filter(|v| v["holder"] == if ally { "ally" } else { "rebel" })
                .count()
        };
        assert_eq!(sites(&c), 0);
        for h in &mut s.hexes {
            if h.distance <= 2 && h.state != HexVisualState::Blocked {
                h.state = HexVisualState::Stabilized;
            }
        }
        region::sync(&s, &mut c);
        assert_eq!(sites(&c), 1);
        let before = c.town.evening.clone();
        c.town.close_season();
        tick(&mut s, &mut c, 0., false);
        assert!(c.town.evening.branch.is_none());
        assert_eq!(c.town.evening.found, [true, true, true]);
        assert_eq!(c.town.evening.completed, before.completed);
        assert_eq!(c.town.evening.voices, before.voices);
    }
}

#[test]
fn succession_keeps_authorship_but_not_undiscovered_traits() {
    let (mut s, mut c) = village();
    for project in [Drill, Stylus] {
        start(&mut s, &mut c, project);
        finish(&mut s, &mut c);
    }
    let prior = c.town.evening.latest.clone().unwrap();
    assert_eq!(prior.generation, [1, 1]);
    assert!(c.town.evening.voices[0].traits.iter().all(Option::is_some));
    c.town.residents[0].skill = 75;
    c.town.tech.push(super::super::Apprenticeship);
    c.town.notes = 10;
    assert!(apply(&mut s, &mut c, Command::Succeed(0)));
    let next = &c.town.evening.voices[0];
    assert_eq!(next.kin, Kin::Lindquist);
    assert_eq!(next.traits, [Some(Trait::Selection), None, None]);
    assert_eq!(c.town.evening.latest, Some(prior));
    start(&mut s, &mut c, Drill);
    finish(&mut s, &mut c);
    assert_eq!(c.town.evening.latest.as_ref().unwrap().generation, [2, 1]);
    assert_eq!(c.town.evening.completed, [2, 1, 0]);
}

#[test]
fn a_forged_quote_does_not_change_the_price_or_pace() {
    let (mut s, mut c) = village();
    let duo = c.town.evening.duo;
    c.town.evening.cost = Cost::default();
    c.town.evening.found = [true; 3];
    c.town.evening.can_repeat = true;
    send(
        &mut s,
        &mut c,
        Start {
            project: Drill,
            duo,
        },
    );
    assert_eq!((c.town.food, c.town.scrap), (12, 18));
    assert_eq!(c.town.evening.found, [false; 3]);
    deny(&mut s, &mut c, Repeat(3));
    c.town.evening.pace.rate = u16::MAX;
    c.town.evening.target = 1;
    tick(&mut s, &mut c, SHIFT, false);
    assert_eq!(c.town.evening.work, 140);
    assert!(c.town.evening.active);
}
