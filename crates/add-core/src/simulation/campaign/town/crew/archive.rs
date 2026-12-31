//! Legacy memorials stay readable. A planned Tuning no longer replaces living workers.
use super::*;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Entry {
    name: String,
    generation: u32,
    track: Track,
    level: u16,
    trips: u16,
    post: Post,
    away: bool,
}

#[derive(Debug, Default, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(in crate::simulation::campaign::town) struct Line {
    generation: u32,
    record: Option<Entry>,
}

pub(in crate::simulation::campaign::town) fn year(register: &[Line], id: u8) -> u32 {
    register
        .get(usize::from(id))
        .map_or(1, |r| r.generation.max(1))
}

pub(super) fn name(id: u8, year: u32) -> String {
    let identity = &cast()[id as usize];
    if year < 2 {
        return identity.name.clone();
    }
    let given = &identity.heirs[(year as usize - 2) % identity.heirs.len()];
    if year <= 3 {
        given.clone()
    } else {
        format!("{given} · {year}")
    }
}

impl Town {
    pub(in crate::simulation::campaign) fn loft_names(&self) -> [String; 2] {
        [2, 3].map(|id| name(id, year(&self.chair_lines, id)))
    }
}

#[cfg(test)]
mod tests {
    use super::super::tests::{act, check, order, person, ready, reload, tick};
    use super::*;
    use crate::simulation::campaign::{Action, tuning};
    use Command::*;

    #[test]
    fn a_recovered_town_keeps_workers_relationships_and_earned_lessons() {
        let mut sim = ready(Action::Stay);
        order(&mut sim, Pair { a: 0, b: 2 });
        order(&mut sim, Learn(0));
        order(
            &mut sim,
            Lead {
                member: 0,
                promise: Leadership::Protector,
            },
        );
        let before = sim.state.roster.total_crew;
        let lessons = person(&sim, 0).lessons;
        assert!(lessons > 0);
        for _ in 0..3 {
            act(&mut sim, Action::Mastering(tuning::Command::Shelter));
        }
        act(&mut sim, Action::Tune);
        let mut sim = reload(&sim);
        tick(&mut sim, 900.);
        let sim = reload(&sim);
        let c = sim.state.campaign.as_ref().unwrap();
        assert_eq!(c.cycle, 2);
        assert!(!c.tuning.busy());
        assert_eq!(sim.state.roster.total_crew, before);
        assert_eq!(c.town.loft_names(), ["Anouk", "Cyprien"]);
        assert_eq!(person(&sim, 0).voice.name, "Solène");
        assert_eq!(person(&sim, 0).partner, Some(2));
        assert_eq!(person(&sim, 0).lessons, lessons);
        assert!(c.town.band.promise.is_none());
        assert!(c.town.chair_lines.is_empty());
        check(&sim);
    }

    #[test]
    fn visitors_change_both_the_offer_and_the_price_paid_to_invite_a_neighbour() {
        use crate::simulation::campaign::town::{Command as Work, learning::Order};
        for (tested, food) in [(false, 7), (true, 5)] {
            let mut sim = ready(Action::Stay);
            act(&mut sim, Action::Town(Work::Festival));
            if tested {
                for brass in [false, true] {
                    act(
                        &mut sim,
                        Action::Town(Work::Rehearse(Order::Trial {
                            player: 1,
                            generation: 1,
                            red: true,
                            brass,
                        })),
                    );
                }
            }
            act(&mut sim, Action::Mastering(tuning::Command::Shelter));
            let plan = sim.tuning_offer().unwrap().plan;
            assert_eq!(plan.away, 4);
            act(&mut sim, Action::Tune);
            tick(&mut sim, plan.duration + 1.);
            let mut sim = reload(&sim);
            assert_eq!(sim.tuning_offer().unwrap().plan.food, food);
            sim.state.resources.chorus = 3.;
            sim.campaign_sync();
            let town = &sim.state.campaign.as_ref().unwrap().town;
            let stored = town.food;
            let quote = town
                .quotes
                .iter()
                .find(|q| q.command == Work::Invite)
                .unwrap();
            assert!(quote.affordable);
            assert_eq!(quote.cost.food, food);
            act(&mut sim, Action::Town(Work::Invite));
            let town = &sim.state.campaign.as_ref().unwrap().town;
            assert_eq!(town.food, stored - food);
            assert_eq!(town.methods_at(2) != 0, tested);
        }
    }

    #[test]
    fn every_new_holder_has_a_distinct_name_without_using_the_parents() {
        let mut names = std::collections::BTreeSet::new();
        for generation in 1..=8 {
            for id in 0..LIMIT {
                let name = name(id as u8, generation);
                assert!(!["Julien", "Marie"].contains(&name.as_str()));
                assert!(names.insert(format!("{} {}", name, cast()[id].family)));
            }
        }
    }
}
