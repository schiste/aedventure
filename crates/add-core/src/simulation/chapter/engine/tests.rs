use super::*;
#[test]
fn old_saves_and_bounded_history_keep_live_evidence_separate() {
    let chapter: Chapter = serde_json::from_str("{}").unwrap();
    let mut w = chapter.world;
    let trip = w.record(
        Outcome::Return(0),
        vec![Entity::Expedition(1, 1)],
        vec![Entity::Studio],
        None,
    );
    w.report(17, trip);
    assert_eq!(
        w.known(&Entity::Hero, &Entity::Cell(17), 0.)
            .unwrap()
            .evidence
            .hops,
        1
    );
    assert!(w.known(&Entity::Council, &Entity::Cell(17), 0.).is_none());
    assert_eq!(w.harvest(18, 0, false, false, 0.).1, None);
    let expected = w.harvest(17, 0, false, false, 0.);
    assert_eq!(expected.0.result, 2);
    for _ in 0..policy().history {
        w.record(Outcome::Patrol, vec![], vec![], None);
    }
    assert_eq!(w.events.len(), policy().history);
    let mut w: World = serde_json::from_slice(&serde_json::to_vec(&w).unwrap()).unwrap();
    assert_eq!(w.harvest(17, 0, false, false, 0.), expected);
    let deadline = policy().report_seconds;
    assert_eq!(w.harvest(17, 0, false, false, deadline).1, None);
    w.advance(deadline);
    assert_eq!(w.harvest(17, 0, false, false, 0.).0.result, 1);
    assert!(w.memories.is_empty());
}
#[test]
fn modifiers_replace_stack_and_cap_after_penalties() {
    let mut value = Calculation::new(1);
    value.set(Source::Regional, 10);
    value.set(Source::Regional, 3);
    value.set(Source::Terrain, -2);
    assert_eq!(value.resolve(1, 3).result, 2);
    let mut w = World::default();
    w.survey(2);
    assert_eq!(w.harvest(2, 1, true, true, 0.).0.result, 3);
    assert_eq!(w.harvest(2, 0, false, false, 0.).1, None);
}
#[test]
fn recovery_and_deadlines_are_partition_independent() {
    let c = Chapter {
        crew_arrival: 3.,
        ..Chapter::default()
    };
    assert_eq!(next_step(&c, 60., false, 5., Some(2.), Some(1.), None), 1.);
    assert_eq!(next_step(&c, 60., false, 5., None, None, None), 3.);
    let recover = |parts: &[f64]| {
        let (mut exposure, mut wait, mut rest) = (5, 3., 0.);
        for dt in parts {
            rules().recover(&mut exposure, &mut wait, &mut rest, *dt)
        }
        (exposure, wait, rest)
    };
    assert_eq!(recover(&[2., 2., 4.]), recover(&[8.]));
    assert_eq!(recover(&[8.]), (3, 0., 1.));
}

#[test]
fn relationships_follow_their_owners_through_a_retune() {
    let mut w = World::default();
    let heir = Entity::Resident(1, 2);
    w.relate(heir.clone(), Role::Predecessor, Entity::Resident(1, 1));
    w.relate(Entity::Gear(0), Role::Origin, Entity::Cell(7));
    let restored: World = serde_json::from_slice(&serde_json::to_vec(&w).unwrap()).unwrap();
    assert_eq!(restored.links, w.links);
    let next = restored.retune();
    assert_eq!(next.links.len(), 1);
    assert_eq!(next.links[0].target, Entity::Cell(7));
}
