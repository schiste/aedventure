//! A family may answer the next call. The same musician cannot. Preserve
//! the last person lost from each post, not a second copy of their powers.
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
pub(in crate::simulation::chapter::town) struct Line {
    generation: u32,
    record: Option<Entry>,
}

pub(super) fn year(register: &[Line], id: u8) -> u32 {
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

pub(in crate::simulation::chapter::town) fn collect(old: &Town) -> Vec<Line> {
    let mut next = old.chair_lines.clone();
    let called = usize::from(old.band.next).min(LIMIT);
    if next.len() < called {
        next.resize(called, Line::default());
    }
    for (i, line) in next.iter_mut().take(called).enumerate() {
        let generation = line.generation.max(1);
        line.generation = generation.saturating_add(1);
        // A founder of another settlement, a dismissed worker or an
        // unanswered invitation never appears among the Studio's dead.
        if let Some(p) = old.band.person(i as u8) {
            line.record = Some(Entry {
                name: format!("{} {}", p.voice.name, p.voice.family),
                generation,
                track: p.track,
                level: p.levels[p.track as usize],
                trips: p.trips,
                post: p.post,
                away: p.trip.is_some(),
            });
        }
    }
    next
}
impl Town {
    pub(in crate::simulation::chapter) fn loft_names(&self) -> [String; 2] {
        [2, 3].map(|id| name(id, year(&self.chair_lines, id)))
    }
}

#[cfg(test)]
mod tests {
    use super::super::tests::{act, order, person, ready, reload, tick};
    use super::*;
    use crate::simulation::chapter::{Action, town};
    use Command::*;

    #[test]
    fn only_a_person_lost_at_the_crystal_is_remembered_there() {
        let mut sim = ready(Action::Charter);
        order(&mut sim, Learn(0));
        order(&mut sim, Invite { over: false });
        tick(&mut sim, 1.);
        assert_eq!(person(&sim, 4).voice.name, "Olympe");
        order(
            &mut sim,
            Lead {
                member: 4,
                promise: Leadership::Pragmatist,
            },
        );
        let c = sim.state.chapter.as_mut().unwrap();
        assert_eq!(c.town.loft_names(), ["Anouk", "Cyprien"]);
        c.town.band.members[0].trip = Some(8);
        let fresh = town::retune(&c.town);
        assert!(fresh.band.members.is_empty());
        assert_eq!(fresh.chair_lines.len(), 5);
        let lead = fresh.chair_lines[0].record.as_ref().unwrap();
        assert_eq!(lead.name, "Solène Lindquist");
        assert!(lead.away);
        assert_eq!(
            fresh.chair_lines[1].record.as_ref().unwrap().name,
            "Basile Lindquist"
        );
        assert!(fresh.chair_lines[2..].iter().all(|x| x.record.is_none()));
        assert_eq!(fresh.loft_names(), ["Iris", "Noé"]);
        let next = town::retune(&fresh);
        assert_eq!(next.chair_lines, fresh.chair_lines);
        let future = Person::new(0, Track::Drummer, Post::Crystal, &next.chair_lines);
        assert_eq!(future.voice.name, "Anaïs");
        assert_eq!(future.earned, 0.);
        assert_eq!(future.lessons, 0);
        assert_eq!(future.partner, None);
        assert_eq!(future.trip, None);
    }

    #[test]
    fn a_real_second_council_sends_the_new_loft_duo_and_never_credits_the_dead() {
        use Action::*;
        let mut sim = ready(Stay);
        order(&mut sim, Pair { a: 0, b: 2 });
        order(&mut sim, Learn(0));
        act(&mut sim, Tune);
        let mut sim = reload(&sim);
        assert!(
            sim.state
                .chapter
                .as_ref()
                .unwrap()
                .town
                .band
                .members
                .is_empty()
        );
        assert_eq!(
            sim.state.chapter.as_ref().unwrap().town.loft_names(),
            ["Iris", "Noé"]
        );
        act(&mut sim, Play);
        act(&mut sim, Restore);
        tick(&mut sim, 560.);
        act(&mut sim, Recruit);
        tick(&mut sim, 340.);
        for action in [Travel, Cross, Listen, Share, Loft, Seize] {
            act(&mut sim, action);
        }
        let sim = reload(&sim);
        assert_eq!(person(&sim, 0).voice.name, "Anaïs");
        assert_eq!(person(&sim, 1).voice.name, "Martin");
        assert_eq!(person(&sim, 0).partner, None);
        assert_eq!(person(&sim, 0).lessons, 0);
        let c = sim.state.chapter.as_ref().unwrap();
        assert_eq!(c.town.band.members.len(), 2);
        let graph = serde_json::to_value(&c.region).unwrap();
        assert!(
            graph["sites"]
                .as_array()
                .unwrap()
                .iter()
                .any(|site| site["branch"]["origin"]["duo"] == serde_json::json!(["Iris", "Noé"]))
        );
        assert_eq!(
            c.town.chair_lines[2].record.as_ref().unwrap().name,
            "Anouk Lindquist"
        );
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
