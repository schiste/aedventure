// Exercise the same compiler as build.rs without changing game files or saves.
#[path = "../build_world.rs"]
mod compiler;

use serde_json::{Value, json};

fn sample() -> Value {
    let guide = include_str!("../../../docs/world-authoring.md");
    let (_, block) = guide.split_once("```json").expect("authoring example");
    serde_json::from_str(block.split_once("```").unwrap().0).unwrap()
}

// Authors can keep a local copy of the exact example in the world folder.
fn catalog_without_sample() -> Vec<Value> {
    let example = sample();
    let mut packs = compiler::load_packs();
    packs.retain(|p| p["id"] != example["id"]);
    packs
}

#[test]
fn the_guide_adds_an_exchange_to_the_real_catalog() {
    let mut packs = catalog_without_sample();
    let original = compiler::compile_packs(&packs);
    packs.push(sample());
    let with_sample = compiler::compile_packs(&packs);
    assert!(!original.contains("sample.tuning_stone"));
    assert!(with_sample.contains("sample.tuning_stone"));
    assert!(with_sample.contains("La tailleuse de pierre"));
    assert!(with_sample.contains("seed.knock"));
}

#[test]
fn invalid_author_changes_fail_before_play() {
    let catalog = catalog_without_sample();
    for (field, bad, reason) in [
        ("actor", json!("unknown"), "local actor"),
        ("label", json!(["English only"]), "missing bilingual text"),
        ("effects", json!([["set", "crew", 100]]), "read-only effect"),
        ("id", json!("seed.knock"), "duplicate ID"),
        ("when", json!(["sample.cutter.absent"]), "unknown fact"),
    ] {
        let mut pack = sample();
        pack["rules"][0][field] = bad;
        let mut packs = catalog.clone();
        packs.push(pack);
        let err = std::panic::catch_unwind(|| compiler::compile_packs(&packs))
            .expect_err("malformed story compiled");
        let message = err
            .downcast_ref::<String>()
            .map(String::as_str)
            .or_else(|| err.downcast_ref::<&str>().copied())
            .unwrap_or_default();
        assert!(
            message.contains(reason),
            "{field} failed for the wrong reason: {message}"
        );
    }
}

fn cooperative() -> Value {
    let source = include_str!("../../../docs/settlement-authoring.md");
    let (_, example) = source.split_once("```json").unwrap();
    serde_json::from_str(example.split_once("```").unwrap().0).unwrap()
}

#[test]
fn independent_settlements_do_not_share_people_or_clocks() {
    let mut packs = compiler::load_packs();
    let extra = cooperative();
    packs.retain(|p| p["id"] != extra["id"]);
    packs.push(extra);
    let output = compiler::compile_packs(&packs);
    assert!(output.contains("copy.loan"));
    assert!(output.contains("river.filter"));
    assert!(output.contains("river.sluice.move.grate.duck"));
    assert_eq!(
        output.matches("Community{").count(),
        packs
            .iter()
            .filter(|p| p.get("settlement").is_some())
            .count()
    );
}

#[test]
fn reject_twin_addresses_unsafe_mandates_and_impossible_genealogies() {
    let mut packs = compiler::load_packs();
    let extra = cooperative();
    packs.retain(|p| p["id"] != extra["id"]);
    for (field, value) in [
        ("/settlement/location", json!([0, 4])),
        ("/settlement/period", json!(0)),
        ("/settlement/mandate", json!(1)),
        ("/settlement/practice", json!("method.missing")),
        ("/settlement/residents/0/genes", json!([1, 0, 3])),
        ("/settlement/residents/0/habitat", json!("garden.missing")),
        ("/settlement/habitats/0/population", json!(9999)),
    ] {
        let mut bad = extra.clone();
        *bad.pointer_mut(field).unwrap() = value;
        packs.push(bad);
        assert!(
            std::panic::catch_unwind(|| compiler::compile_packs(&packs)).is_err(),
            "{field}"
        );
        packs.pop();
    }
    let mut younger = extra;
    let elder = &mut younger["settlement"]["residents"][0];
    elder.as_object_mut().unwrap().remove("genes");
    elder["parents"] = json!(["copy.baker", "copy.mentor"]);
    packs.push(younger);
    assert!(std::panic::catch_unwind(|| compiler::compile_packs(&packs)).is_err());
}

#[test]
fn reserve_cities_founders_and_the_survey_before_admitting_new_homes() {
    let packs = compiler::load_packs();
    let mut example = cooperative();
    let compile = |example: Value| {
        let mut input = packs.clone();
        input.retain(|p| p["id"] != example["id"]);
        input.push(example);
        compiler::compile_packs(&input)
    };
    for (field, bad) in [
        ("location", json!([6, 0])),
        ("location", json!([0, 3])),
        ("headcount", json!(0)),
        ("headcount", json!(680000)),
        ("populationPool", json!("relay")),
    ] {
        let mut invalid = example.clone();
        invalid["settlement"][field] = bad;
        assert!(
            std::panic::catch_unwind(|| compile(invalid)).is_err(),
            "{field}"
        );
    }
    example["settlement"]["populationPool"] = json!("metropolis");
    example["settlement"]["headcount"] = json!(800000);
    assert!(compile(example.clone()).contains("SURVEY_CAPACITY:u32=524288;"));
    example["settlement"]["headcount"] = json!(800001);
    assert!(std::panic::catch_unwind(|| compile(example)).is_err());
}
