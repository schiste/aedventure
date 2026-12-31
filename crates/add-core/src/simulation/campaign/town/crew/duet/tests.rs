use super::super::tests::{act, band, order, person, ready, rejected, reload, tick};
use super::*;
use crate::{command::GameCommand, simulation::campaign::Action};
use Command::*;
use Ending::*;

fn paired() -> Simulation {
    let mut sim = ready(Action::Stay);
    order(&mut sim, Pair { a: 0, b: 2 });
    sim
}
fn scene(s: &Simulation) -> Scene {
    band(s).scenes[0]
}
fn select(d: Scene, ending: Ending) -> Command {
    Respond(Answer {
        a: d.a,
        b: d.b,
        story: d.story,
        ending,
    })
}
fn stores(s: &mut Simulation, food: u32, notes: u32) {
    let t = &mut s.state.campaign.as_mut().unwrap().town;
    t.food = food;
    t.notes = notes;
    s.campaign_sync();
}
fn away(s: &mut Simulation, elapsed_seconds: f64) {
    s.apply(GameCommand::RunOfflineCatchup { elapsed_seconds });
}

#[test]
fn three_shifts_start_a_story_but_never_spend_the_reading_cost() {
    let mut s = paired();
    assert_eq!(scene(&s).story, Story::Wristband);
    let response = select(scene(&s), Meal);
    rejected(&mut s, response);
    away(&mut s, 3600.);
    assert_eq!(scene(&s).played, 0);
    act(&mut s, Action::Flywheel);
    act(&mut s, Action::Gather);
    away(&mut s, 3600.);
    assert!(scene(&s).open());
    let mut s = reload(&s);
    stores(&mut s, 0, 0);
    rejected(&mut s, response);
    let class = select(scene(&s), Lesson);
    rejected(&mut s, class);
    stores(&mut s, 10, 10);
    rejected(
        &mut s,
        Respond(Answer {
            a: 0,
            b: 1,
            story: Story::Wristband,
            ending: Meal,
        }),
    );
    rejected(
        &mut s,
        Respond(Answer {
            a: 0,
            b: 2,
            story: Story::Needle,
            ending: Meal,
        }),
    );
    assert_eq!(person(&s, 0).bond, 20);
    order(&mut s, response);
    rejected(&mut s, response);
    assert_eq!(s.state.campaign.as_ref().unwrap().town.food, 6);
    assert_eq!(person(&s, 0).bond, 30);
    assert_eq!(person(&s, 2).bond, 30);
    assert_eq!(scene(&s).left, LENGTH);
    let mut split = reload(&s);
    away(&mut s, 120.);
    for _ in 0..4 {
        away(&mut split, 30.)
    }
    assert_eq!(scene(&s), scene(&split));
    tick(&mut s, 200.);
    assert_eq!(scene(&s).left, 0);
    assert_eq!(person(&s, 0).bond, 20);
    assert_eq!(
        person(&s, 2).story.as_ref().unwrap().partner,
        "Solène Lindquist"
    );
    order(&mut s, Unpair(2));
    order(&mut s, Pair { a: 2, b: 0 });
    assert!(band(&s).scenes.is_empty());
    rejected(&mut s, response);
}

#[test]
fn learning_is_only_for_stored_band_work_and_waits_for_both_musicians() {
    let mut s = paired();
    tick(&mut s, 75.);
    stores(&mut s, 4, 10);
    let study = select(scene(&s), Lesson);
    let mut plain = reload(&s);
    order(&mut s, study);
    let before = person(&s, 0).earned;
    assert_eq!(person(&s, 0).practice, PRACTICE);
    assert_eq!(person(&s, 0).factor, person(&plain, 0).factor);
    assert_eq!(s.state.campaign.as_ref().unwrap().town.notes, 7);
    s.crew_xp([10., 0., 0.]);
    plain.crew_xp([10., 0., 0.]);
    assert!((person(&s, 0).earned - before - 12.5).abs() < 0.00001);
    assert!((person(&plain, 0).earned - before - 10.).abs() < 0.00001);
    order(&mut s, Learn(0));
    assert!((person(&s, 0).earned - before - 37.5).abs() < 0.00001);
    order(
        &mut s,
        Seat {
            member: 0,
            post: Post::Reserve,
        },
    );
    assert_eq!(person(&s, 2).practice, 0);
    tick(&mut s, 240.);
    assert_eq!(scene(&s).left, LENGTH);
    order(
        &mut s,
        Seat {
            member: 0,
            post: Post::Crystal,
        },
    );
    away(&mut s, 3600.);
    assert_eq!(scene(&s).left, LENGTH);
    tick(&mut s, 24. * f64::from(LENGTH));
    assert_eq!(person(&s, 2).practice, 0);
    assert_eq!(scene(&s).left, 0);
    assert_eq!(person(&s, 2).story.as_ref().unwrap().ending, Lesson);
    let town = &mut s.state.campaign.as_mut().unwrap().town;
    let memory = town.band.heard;
    let scenes = town.band.scenes.clone();
    town.close_season();
    assert_eq!(town.band.scenes, scenes);
    assert_eq!(town.band.heard, memory);
}

#[test]
fn a_shared_full_tour_opens_their_scene_only_when_they_can_meet() {
    let mut s = paired();
    let mut group = s.state.campaign.as_mut().unwrap().town.band.clone();
    group.out([Some(0), Some(2), None], 84);
    group.rehearse(None);
    assert_eq!(group.scenes[0].played, 0);
    group.back(84);
    assert_eq!(group.scenes[0].played, 0);
    group.out([Some(0), Some(2), None], 85);
    group.credit(&s, 85);
    assert!(group.scenes[0].open());
    let answer = Answer {
        a: 0,
        b: 2,
        story: Story::Wristband,
        ending: Meal,
    };
    let town = &mut s.state.campaign.as_mut().unwrap().town;
    town.food = MEAL;
    town.band = group;
    assert!(!super::answer(town, answer));
    town.band.back(85);
    assert!(super::answer(town, answer));
}

#[test]
fn conflicting_creeds_can_repair_a_bond_and_every_scene_is_reachable() {
    let mut b = Band::default();
    for id in [0, 8] {
        b.members
            .push(Person::new(id, Track::Drummer, Post::Crystal, &[]));
    }
    b.members[0].partner = Some(8);
    b.members[1].partner = Some(0);
    b.listen(0, 1);
    let d = b.scenes[0];
    assert_eq!(d.story, Story::Needle);
    assert_eq!((d.now, d.repaired), (-15, 10));
    let mut stories = std::collections::BTreeSet::new();
    for (i, p) in cast().iter().enumerate() {
        for q in &cast()[i + 1..] {
            let topic = story(p, q);
            assert_eq!(topic, story(q, p));
            stories.insert(format!("{topic:?}"));
        }
    }
    assert_eq!(stories.len(), 15, "{stories:?}");
}

#[test]
fn all_435_relationships_have_a_bounded_save_and_restore() {
    // At most 15 live cards and one memory per seat, even after every
    // possible pairing has been tried in a single generation.
    let mut t = Town::default();
    for i in 0..LIMIT {
        t.band
            .members
            .push(Person::new(i as u8, Track::Drummer, Post::Crystal, &[]));
    }
    let baseline = serde_json::to_string(&t.band).unwrap().len();
    let mut parallel = t.clone();
    for i in (0..LIMIT).step_by(2) {
        parallel.band.members[i].partner = Some((i + 1) as u8);
        parallel.band.members[i + 1].partner = Some(i as u8);
        parallel.band.listen(i, i + 1);
    }
    for _ in 0..START {
        parallel.band.rehearse(None);
    }
    assert_eq!(parallel.band.scenes.len(), 15);
    assert!(parallel.band.scenes.iter().all(Scene::open));
    for d in parallel.band.scenes.clone() {
        parallel.notes = SHEETS;
        assert!(super::answer(
            &mut parallel,
            Answer {
                a: d.a,
                b: d.b,
                story: d.story,
                ending: Lesson
            }
        ));
    }
    let live = serde_json::to_string(&parallel.band).unwrap();
    assert!(
        live.len() - baseline < 6400,
        "extra active bytes {}",
        live.len() - baseline
    );
    let restored: Band = serde_json::from_str(&live).unwrap();
    assert_eq!(restored, parallel.band);
    let mut count = 0;
    for i in 0..LIMIT {
        for j in i + 1..LIMIT {
            t.band.members[i].partner = Some(j as u8);
            t.band.members[j].partner = Some(i as u8);
            t.band.listen(i, j);
            for _ in 0..START {
                t.band.rehearse(None);
            }
            let d = t.band.scenes[0];
            t.food = MEAL;
            assert!(super::answer(
                &mut t,
                Answer {
                    a: d.a,
                    b: d.b,
                    story: d.story,
                    ending: Meal
                }
            ));
            t.band.unlink(i);
            assert!(t.band.scenes.is_empty());
            count += 1;
        }
    }
    assert_eq!(count, 435);
    let save = serde_json::to_string(&t.band).unwrap();
    assert!(
        save.len() - baseline < 3600,
        "extra bytes {}",
        save.len() - baseline
    );
    let mut restored: Band = serde_json::from_str(&save).unwrap();
    assert_eq!(restored, t.band);
    assert!(restored.heard.iter().all(|n| n.count_ones() == 29));
    assert!(serde_json::to_vec(&restored.heard).unwrap().len() <= 340);
    for i in (0..LIMIT).step_by(2) {
        restored.listen(i, i + 1);
    }
    assert!(restored.scenes.is_empty());
    assert!(restored.members.iter().all(|p| p.story.is_some()));
}
