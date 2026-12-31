//! Validate campaign balance at build time and share it with native and WASM.
use serde_json::Value;
use std::{env, fs, path::PathBuf};

fn integer(value: &Value, path: &str, min: u64, max: u64) -> u64 {
    value
        .as_u64()
        .filter(|number| (min..=max).contains(number))
        .unwrap_or_else(|| {
            panic!("campaign-policy.json: {path} must be an integer in {min}..={max}")
        })
}

fn fields(value: &Value, path: &str, keys: &[&str]) {
    let object = value
        .as_object()
        .unwrap_or_else(|| panic!("campaign-policy.json: {path} must be an object"));
    for key in object.keys() {
        assert!(
            keys.contains(&key.as_str()),
            "campaign-policy.json: unknown {path}.{key}"
        );
    }
    for key in keys {
        assert!(
            object.contains_key(*key),
            "campaign-policy.json: missing {path}.{key}"
        );
    }
}

fn numbers(value: &Value, path: &str, spec: &[(&str, &str, u64, u64)]) -> String {
    spec.iter()
        .map(|(key, field, min, max)| {
            let number = integer(&value[key], &format!("{path}.{key}"), *min, *max);
            format!("{field}: {number},\n")
        })
        .collect()
}

fn encounters(value: &Value, path: &str, keys: &[&str], hp: &str, min: u64, kind: &str) -> String {
    fields(value, path, keys);
    keys.iter()
        .map(|key| {
            let row = &value[key];
            let path = format!("{path}.{key}");
            fields(row, &path, &[hp, "pattern"]);
            let hit_points = integer(&row[hp], &format!("{path}.{hp}"), min, 1000);
            let pattern = row["pattern"]
                .as_array()
                .filter(|values| values.len() == 3)
                .unwrap_or_else(|| {
                    panic!("campaign-policy.json: {path}.pattern must have three beats")
                });
            let pattern = pattern
                .iter()
                .map(|value| integer(value, &format!("{path}.pattern"), 0, 1000))
                .collect::<Vec<_>>();
            let field = if hp == "extraHp" { "extra_hp" } else { "hp" };
            format!("{key}: {kind} {{ {field}: {hit_points}, pattern: {pattern:?} }},\n")
        })
        .collect()
}

pub fn compile() {
    let source = "../../packages/add-content/src/content/campaign-policy.json";
    println!("cargo:rerun-if-changed={source}");
    let policy: Value =
        serde_json::from_slice(&fs::read(source).unwrap()).expect("campaign-policy.json");
    fields(&policy, "policy", &["governor", "depths"]);
    let destination = PathBuf::from(env::var_os("OUT_DIR").unwrap());

    let governor = &policy["governor"];
    let max_ambition = integer(&governor["ambitionMax"], "governor.ambitionMax", 0, 100);
    let governor_spec = [
        ("ambitionMin", "ambition_min", 0, max_ambition),
        ("ambitionMax", "ambition_max", 0, 100),
        ("affinityBonus", "affinity_bonus", 0, 100),
        ("supervisedYield", "supervised_yield", 0, 100),
        ("independentYield", "independent_yield", 0, 100),
        ("skillPerYield", "skill_per_yield", 1, 100),
        ("supervisedTurns", "supervised_turns", 1, 255),
        ("freeTurns", "free_turns", 1, 255),
        ("danceTurns", "dance_turns", 1, 255),
        ("voteTurns", "vote_turns", 1, 255),
        ("loyaltyLoss", "loyalty_loss", 0, 100),
        ("hearingCost", "hearing_cost", 0, 999),
        ("hearingGain", "hearing_gain", 1, 100),
        ("renewalTrust", "renewal_trust", 0, 100),
        ("rebelRank", "rebel_rank", 1, 3),
    ];
    let keys: Vec<_> = governor_spec.iter().map(|line| line.0).collect();
    fields(governor, "governor", &keys);
    let numbers_for_governor = numbers(governor, "governor", &governor_spec);
    fs::write(
        destination.join("governor_policy.rs"),
        format!("GovernorRules {{ {numbers_for_governor} }}"),
    )
    .unwrap();

    let depths = &policy["depths"];
    let combat_spec = [
        ("hpDepthDivisor", "hp_depth_divisor", 1, 255),
        ("damagePerDepth", "damage_per_depth", 0, 255),
        (
            "wildernessGateHpPerRisk",
            "wilderness_gate_hp_per_risk",
            0,
            255,
        ),
        ("strikeFocus", "strike_focus", 1, 3),
        ("guardFocus", "guard_focus", 1, 3),
        ("guardDamage", "guard_damage", 0, 255),
        ("guardBlock", "guard_block", 0, 255),
        ("burstMultiplier", "burst_multiplier", 1, 20),
        ("burstDamage", "burst_damage", 0, 255),
        ("tonicHealing", "tonic_healing", 1, 255),
        ("autoHealDivisor", "auto_heal_divisor", 2, 255),
        ("autoGuardIncoming", "auto_guard_incoming", 0, 255),
    ];
    let mut keys: Vec<_> = combat_spec.iter().map(|line| line.0).collect();
    keys.extend(["enemies", "guardians"]);
    fields(depths, "depths", &keys);
    let numbers_for_depths = numbers(depths, "depths", &combat_spec);
    let enemies = encounters(
        &depths["enemies"],
        "depths.enemies",
        &[
            "rat", "bat", "ratroach", "reverb", "lemur", "panda", "audit", "gate",
        ],
        "hp",
        1,
        "EnemyProfile",
    );
    let guardians = encounters(
        &depths["guardians"],
        "depths.guardians",
        &[
            "cellar", "garden", "piaf", "refuge", "echo", "faluns", "beauval", "quay",
        ],
        "extraHp",
        0,
        "GuardianProfile",
    );
    fs::write(destination.join("depths_policy.rs"), format!("CombatRules {{ {numbers_for_depths} enemies: Enemies {{ {enemies} }}, guardians: Guardians {{ {guardians} }} }}")).unwrap();
}
