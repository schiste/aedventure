//! Allocate existing people once per authored home. Surveying never creates a
//! new population, settlement, entrance, faction or political entitlement.
use super::{fields, number, read};
use serde_json::Value;

pub(super) fn capacity(packs: &[Value]) -> u32 {
    let model: Value = serde_json::from_str(include_str!("../../lore/data/population_model.json"))
        .expect("population checkpoints");
    let present = &model["baseline"]["present_as"];
    let total = model["checkpoints"]
        .as_array()
        .unwrap()
        .iter()
        .find(|row| row["as_year"] == *present)
        .expect("present population");
    let policy = read("population.json");
    fields(&policy, &["metropolisPercent", "bresme", "surveyCapacity"]);
    let percent = number(&policy["metropolisPercent"]);
    let survey = number(&policy["surveyCapacity"]);
    let bresme = number(&policy["bresme"]);
    assert!((0..=100).contains(&percent) && bresme > 0 && survey >= 128);
    let world = i64::from(number(&total["population"]));
    let mut city = world * i64::from(percent) / 100;
    let mut other = world - city - i64::from(bresme) - i64::from(survey);
    for home in packs.iter().filter_map(|p| p.get("settlement")) {
        let n = home["residents"].as_array().expect("residents").len() as i32;
        let size = home.get("headcount").map_or(n, number);
        assert!(size >= n, "headcount below named residents");
        let account = match home
            .get("populationPool")
            .map(|v| v.as_str().expect("population pool"))
        {
            Some("metropolis") => &mut city,
            None | Some("other") => &mut other,
            _ => panic!("unknown population pool"),
        };
        *account -= i64::from(size);
        assert!(*account >= 0, "population exhausted by {}", home["id"]);
    }
    assert!(other >= 0, "insufficient population for the survey");
    survey as u32
}
