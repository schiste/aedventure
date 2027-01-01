use super::super::{Action, Campaign, Command::*, Orders, SHIFT, Tech, apply, evening, tick};
use super::*;

fn studio() -> (GameState, Campaign) {
    let mut s = GameState::new();
    s.bubble.reach_from_base = 2;
    let mut c = Campaign {
        decision: Some(Action::Stay),
        orders: Orders::Gather,
        ..Default::default()
    };
    tick(&mut s, &mut c, 0., false);
    c.town.food = 72;
    c.town.notes = 72;
    c.town.tech.push(Tech::Apprenticeship);
    for p in &mut c.town.residents {
        p.skill = 75;
    }
    (s, c)
}

fn reload(c: &mut Campaign) {
    c.town = serde_json::from_slice(&serde_json::to_vec(&c.town).unwrap()).unwrap();
}

#[test]
fn a_person_keeps_their_pending_project_and_exposure() {
    let (mut s, mut c) = studio();
    c.town.residents[0].exposure = 1;
    let project = evening::Project::Drill;
    let duo = [0, 1];
    for cmd in [
        evening::Order::Plan { project, duo },
        evening::Order::Start { project, duo },
    ] {
        assert!(apply(&mut s, &mut c, Evening(cmd)));
    }
    reload(&mut c);
    let before = c.town.clone();
    assert!(!apply(&mut s, &mut c, Succeed(0)));
    assert_eq!(before, c.town);
    tick(&mut s, &mut c, SHIFT * 6., false);
    c.town.residents[0].exposure = 2;
    assert!(apply(&mut s, &mut c, Succeed(0)));
    assert_eq!(c.town.residents[0].exposure, 0);
}

#[test]
fn apprentices_share_a_taught_edition_without_inheriting_a_belief_or_future_updates() {
    let (mut s, mut c) = studio();
    for carer in &mut c.town.residents {
        carer.practice.aptitudes = [1, 1];
    }
    let mut reversed = c.clone();
    let begin = Rehearse(Order::Foster((0, 1), (1, 1)));
    assert!(apply(&mut s, &mut c, begin));
    assert!(apply(
        &mut s,
        &mut reversed,
        Rehearse(Order::Foster((1, 1), (0, 1)))
    ));
    let family = c.town.notebook.family.unwrap();
    assert_eq!(reversed.town.notebook.family.unwrap(), family);
    assert_eq!(family.study, [[0; 2]; 2]);
    // The carers learn after birth. The apprentice can only see the first edition.
    c.town.residents[0]
        .practice
        .study(TURNS, 1, Source::Rehearsal);
    c.town.residents[1]
        .practice
        .study(BRASS, 0, Source::Rehearsal);
    let half = BOOK.adults.div_ceil(2);
    for _ in 1..half {
        c.town.care_shift();
    }
    assert_eq!(c.town.notebook.family.unwrap().study, [[0; 2]; 2]);
    c.town.residents[0].escort = true;
    c.town.care_shift();
    c.town.residents[0].escort = false;
    c.town.residents[1].hunger = 1;
    c.town.care_shift();
    assert_eq!(c.town.notebook.family.unwrap().growth, half - 1);
    c.town.residents[1].hunger = 0;
    // With nearly identical dispositions, a lone trade supports refinement.
    // The carers' other shared trade makes the same lessons contrasting,
    // without the children learning that shared trade.
    let mut narrow = c.town.clone();
    narrow.care_shift();
    assert_eq!(narrow.custom(), -2);
    for carer in &mut c.town.residents {
        assert!(carer.practice.learn(REST, Source::Rehearsal));
    }
    c.town.care_shift();
    assert_eq!(narrow.notebook.family, c.town.notebook.family);
    assert_eq!(
        c.town.notebook.family.unwrap().study,
        [[TURNS, 1], [BRASS, 0]]
    );
    assert_eq!(c.town.custom(), 2);
    reload(&mut c);
    c.town.residents[0]
        .practice
        .study(TURNS, 2, Source::Rehearsal);
    for _ in half..BOOK.adults {
        c.town.care_shift();
    }
    assert_eq!(c.town.custom(), 2);
    for i in [1, 0] {
        assert!(apply(&mut s, &mut c, Succeed(i)));
        reload(&mut c);
        let child = c.town.residents[i as usize].practice;
        assert_eq!(child.aptitudes, family.traits[i as usize]);
        assert_eq!(child.kin, Some(family.carers));
        assert_eq!(child.methods, [TURNS, BRASS][i as usize]);
        assert_eq!(child.sources[i as usize], Some(Source::Teacher(i, 1)));
        assert_eq!(child.claim, Theory::Unsure);
        assert_eq!(child.recordings, [0; 4]);
    }
    assert_eq!(c.town.residents[0].practice.version(TURNS), 1);
    assert!(!apply(&mut s, &mut c, begin));
    assert!(apply(
        &mut s,
        &mut c,
        Rehearse(Order::Foster((0, 2), (1, 2)))
    ));
    assert_eq!(c.town.notebook.family.unwrap().study, [[0; 2]; 2]);
    for _ in 0..BOOK.adults {
        c.town.care_shift();
    }
    for i in [0, 1] {
        c.town.residents[i as usize].skill = 75;
        assert!(apply(&mut s, &mut c, Succeed(i)));
        assert_eq!(
            c.town.residents[i as usize].practice.kin,
            Some([(0, 2), (1, 2)])
        );
    }
    let lesson = Rehearse(Order::Teach {
        teacher: 0,
        year: 1,
        pupil: 0,
        generation: 3,
        method: TURNS,
    });
    reload(&mut c);
    let mut moved = c.clone();
    assert!(apply(&mut s, &mut c, lesson));
    let child = c.town.residents[0].practice;
    assert_eq!(child.version(TURNS), 2);
    assert_eq!(child.sources[0], Some(Source::Teacher(0, 2)));
    while let Some(key) = moved.town.applicant() {
        assert!(moved.town.move_teacher(key, 1, false).is_some());
        if key == (0, 1) {
            break;
        }
    }
    reload(&mut moved);
    let old = moved.town.clone();
    assert!(!apply(&mut s, &mut moved, lesson));
    assert_eq!(moved.town, old);
}

#[test]
fn learning_in_paid_care_matches_the_same_shifts_with_a_reload() {
    let (mut s, mut c) = studio();
    c.town.train_player(0);
    assert!(apply(
        &mut s,
        &mut c,
        Rehearse(Order::Foster((0, 1), (1, 1)))
    ));
    let mut split = c.clone();
    let mut s2 = s.clone();
    tick(&mut s, &mut c, SHIFT * f64::from(BOOK.adults), true);
    for _ in 0..BOOK.adults {
        tick(&mut s2, &mut split, SHIFT, true);
        reload(&mut split);
    }
    assert_eq!(c.town.notebook.family, split.town.notebook.family);
    assert_eq!(c.town.notebook.family.unwrap().study[0], [TURNS, 0]);
    assert_eq!(c.town.custom(), split.town.custom());
}

#[test]
fn arriving_chairs_draw_from_a_line_without_an_older_holders_learning() {
    let n = Notebook::default();
    let founder = n.arrival(HOUSEHOLDS, 1);
    let mut varied = false;
    for generation in 2..40 {
        let p = n.arrival(HOUSEHOLDS, generation);
        assert_eq!(p, n.arrival(HOUSEHOLDS, generation));
        assert_eq!(p.methods, 0);
        assert_eq!(p.aptitudes[0], founder.aptitudes[0]);
        varied |= p.aptitudes != founder.aptitudes;
    }
    assert!(varied);
}
