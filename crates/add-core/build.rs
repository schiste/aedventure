// Compile the authored decision graph to a small rule table. Text stays in
// the browser content pack, and changing a translation cannot change a save.
use serde_json::Value;
use std::{collections::BTreeMap, env, fs, path::PathBuf};

#[path = "src/simulation/campaign/town/practices_build.rs"]
mod practices_build;
mod build_discovery;
mod build_frontier;
mod build_policy;
mod build_world;
fn main() {
    build_discovery::compile();
    build_world::compile();
    practices_build::compile();
    referrals();
    build_frontier::compile();
    build_policy::compile();
}

// A missing name means this person will not accept a cave pupil's referral.
// Resolve authored names once, without embedding a second cast in WASM.
fn referrals() {
    let cast = "../../packages/add-content/src/content/town-crew.json";
    let offers = "../../packages/add-content/src/content/town-referrals.json";
    println!("cargo:rerun-if-changed={cast}");
    println!("cargo:rerun-if-changed={offers}");
    let people: Vec<Value> = serde_json::from_slice(&fs::read(cast).unwrap()).unwrap();
    let mut weights = vec![0u8; people.len()];
    let rows: BTreeMap<String, u8> = serde_json::from_slice(&fs::read(offers).unwrap()).unwrap();
    for (name, weight) in rows {
        let mut ids = people
            .iter()
            .enumerate()
            .filter(|(_, p)| p["name"].as_str() == Some(name.as_str()));
        let (id, _) = ids
            .next()
            .unwrap_or_else(|| panic!("unknown cave referral {name}"));
        assert!(
            id >= 4 && ids.next().is_none() && weight > 0,
            "invalid referral {name}"
        );
        weights[id] = weight;
    }
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("referrals.rs"),
        format!("{weights:?}"),
    )
    .unwrap();
}
