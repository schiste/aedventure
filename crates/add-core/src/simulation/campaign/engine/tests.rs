use super::*;
#[test]
fn old_saves_and_bounded_history_keep_live_evidence_separate() {
    let campaign: Campaign = serde_json::from_str("{}").unwrap();
    let mut w = campaign.world;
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
    let mut value = Modifiers::new(1);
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
    let c = Campaign {
        crew_arrival: 3.,
        ..Campaign::default()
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
fn relationships_survive_reload_until_the_owner_retires() {
    let mut w = World::default();
    let heir = Entity::Resident(1, 2);
    w.relate(heir.clone(), Role::Predecessor, Entity::Resident(1, 1));
    w.relate(Entity::Gear(0), Role::Origin, Entity::Cell(7));
    let restored: World = serde_json::from_slice(&serde_json::to_vec(&w).unwrap()).unwrap();
    assert_eq!(restored.links, w.links);
    let mut next = restored;
    next.retire(&heir);
    assert_eq!(next.links.len(), 1);
    assert_eq!(next.links[0].target, Entity::Cell(7));
}

#[test]
fn significant_causes_survive_rotation_and_reload() {
    let mut world = World::default();
    let first = world.record(
        Outcome::Hearing(45),
        vec![Entity::Council],
        vec![Entity::Hero],
        None,
    );
    for _ in 0..policy().history + 2 {
        world.record(Outcome::Patrol, vec![], vec![], None);
    }
    let mut saved: World = serde_json::from_slice(&serde_json::to_vec(&world).unwrap()).unwrap();
    assert_eq!(saved.archive.len(), 1);
    assert_eq!(
        saved.latest(|e| e.outcome == Outcome::Hearing(45)),
        Some(first)
    );
    let last = saved.record(Outcome::Hearing(46), vec![], vec![], Some(first));
    assert!(last > first);
    assert_eq!(saved.events.last().unwrap().cause, Some(first));
}

#[test]
fn modifiers_have_stable_phases_and_stacking() {
    use modifiers::{Effect::*, Stack::*};
    let mut price = Modifiers::new(10);
    price.apply(Source::Weather, Percent(-50), Strongest);
    price.apply(Source::Weather, Percent(10), Strongest);
    price.apply(Source::Regional, Add(4), Replace);
    price.apply(Source::Regional, Add(4), Diminishing);
    assert_eq!(price.clone().resolve(0, 40).result, 8);
    price.apply(Source::Guard, Override(99), Replace);
    assert_eq!(price.resolve(0, 40).result, 40);
}

#[test]
fn community_calendar_matches_weather_through_long_absences() {
    let w = World::default();
    for at in (0..=172800).step_by(60).chain([i32::MAX - 1]) {
        let date = w.forecast(0, f64::from(at));
        let season = World::season_at(at);
        assert_eq!(
            (date.year, date.season as u64),
            (season / 4 + 1, season % 4)
        );
    }
}

#[test]
fn regional_forecasts_repeat_across_saves_and_calendar_rolls() {
    use climate::Season;
    let mut world = World::seeded(901);
    let home = super::super::horizon::grid::id(crate::state::HexCoordState::base()).unwrap();
    let first = world.forecast(home, 0.);
    assert_eq!(first, world.forecast(home + 1, 0.));
    assert_eq!(
        first.weather,
        world.forecast(home, first.changes_in - 0.01).weather
    );
    assert_eq!(first.next, world.forecast(home, first.changes_in).weather);
    let span =
        f64::from(policy().climate.days_per_season) * 24. * crate::exposure::GAME_HOUR_SECONDS;
    assert_eq!(world.forecast(home, span).season, Season::Summer);
    assert_eq!(world.forecast(home, span * 2.).season, Season::Autumn);
    assert_eq!(world.forecast(home, span * 3.).season, Season::Winter);
    assert_eq!(world.forecast(home, span * 4.).year, 2);
    let mut regional = false;
    for i in 0..64 {
        let dt = f64::from(i) * first.changes_in;
        regional |= world.forecast(home, dt).weather != world.forecast(17, dt).weather;
    }
    assert!(regional);
    let preview = world.harvest(home, 0, false, true, first.changes_in);
    world.advance(first.changes_in / 2.);
    let mut saved: World = serde_json::from_slice(&serde_json::to_vec(&world).unwrap()).unwrap();
    saved.advance(first.changes_in / 2.);
    assert_eq!(preview, saved.harvest(home, 0, false, true, 0.));
}
#[test]
fn weather_rules_are_conditional_and_scoped() {
    use climate::Weather;
    let w = World::seeded(10);
    let mut facts = effects::Facts {
        forecast: w.forecast(11, 0.),
        specialist: false,
        regional: false,
        rich: true,
        reported: false,
    };
    facts.forecast.weather = Weather::Rain;
    assert_eq!(facts.evaluate(effects::Stat::Grade, 1, (1, 3)).result, 3);
    facts.forecast.daylight = false;
    assert_eq!(facts.evaluate(effects::Stat::Grade, 1, (1, 3)).result, 2);
    facts.forecast.daylight = true;
    facts.forecast.weather = Weather::Storm;
    assert_eq!(facts.evaluate(effects::Stat::Grade, 1, (1, 3)).result, 1);
    facts.specialist = true;
    assert_eq!(facts.evaluate(effects::Stat::Grade, 1, (1, 3)).result, 3);
    facts.forecast.weather = Weather::Clear;
    assert_eq!(
        facts
            .evaluate(effects::Stat::HarvestTime, 7000, (1, 10000))
            .result,
        6300
    );
}
#[test]
fn task_commit_is_exclusive_and_settlement_consumes_the_slot() {
    struct Mock(f64);
    impl tasks::Timed for Mock {
        const EPS: f64 = 1e-8;
        fn remaining(&mut self) -> &mut f64 {
            &mut self.0
        }
    }
    let mut slot: Option<Mock> = None;
    assert!(!tasks::schedule(&mut slot, false, 2., || panic!()));
    assert!(tasks::schedule(&mut slot, true, 2., || Mock(0.)));
    assert!(!tasks::schedule(&mut slot, true, 2., || panic!()));
    assert!(tasks::advance(&mut slot, 1.).is_none());
    assert!(!tasks::cancel(&mut slot, false));
    assert!(tasks::advance(&mut slot, 1.).is_some());
    assert!(tasks::advance(&mut slot, 1.).is_none());
    assert!(!tasks::Permission::Active.allowed(true, Orders::Patrol));
    assert!(!tasks::Permission::Delegated.allowed(true, Orders::Watch));
}
