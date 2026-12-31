//! Compile references once. The browser keeps translations and the simulation
//! only needs masks, small integers and the order of the recipes.
use serde_json::Value;
use std::{collections::BTreeMap, env, fs, path::PathBuf};

fn fields(v: &Value, allowed: &[&str]) {
    for name in v.as_object().unwrap().keys() {
        assert!(
            allowed.contains(&name.as_str()),
            "Unknown practice field {name}"
        );
    }
}
fn number(v: &Value, min: u8, max: u8) -> u8 {
    let n = u8::try_from(v.as_u64().expect("expected nonnegative integer")).unwrap();
    assert!((min..=max).contains(&n), "{v} outside {min}..{max}");
    n
}

pub fn compile() {
    let path = "../../packages/add-content/src/content/practices.json";
    println!("cargo:rerun-if-changed={path}");
    let data: Value = serde_json::from_slice(&fs::read(path).unwrap()).unwrap();
    let result = table(&data);
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("practices.rs"),
        result,
    )
    .unwrap();
}

pub fn table(data: &Value) -> String {
    fields(
        data,
        &[
            "inheritance",
            "culture",
            "lessons",
            "methods",
            "combinations",
        ],
    );
    let mut ids = BTreeMap::new();
    let mut performance = 0u32;
    let mut all = 0u32;
    let jobs = [
        "garden", "yard", "forge", "depot", "school", "loft", "belfry",
    ];
    let methods = data["methods"].as_array().unwrap();
    assert!(
        methods.len() <= u32::BITS as usize,
        "The campaign and browser share a 32-bit practice register"
    );
    let mut work = vec![[0u8; 7]; methods.len()];
    let mut quarry = vec![0u8; methods.len()];
    for (i, m) in methods.iter().enumerate() {
        fields(m, &["id", "bit", "title", "work", "performance", "quarry"]);
        let id = m["id"].as_str().unwrap();
        let bit = u32::try_from(m["bit"].as_u64().unwrap()).expect("invalid practice bit");
        assert!(id.starts_with("method.") && id.len() > 7 && ids.insert(id, bit).is_none());
        assert_eq!(bit, 1 << i, "{id} must retain its source slot");
        all |= bit;
        let names = m["title"].as_array().unwrap();
        assert!(
            names.len() == 2 && names.iter().all(|v| !v.as_str().unwrap().trim().is_empty()),
            "{id} needs both titles"
        );
        for (job, n) in m["work"].as_object().unwrap() {
            let slot = jobs
                .iter()
                .position(|&s| s == job)
                .expect("unknown production job");
            assert!(job != "loft", "housing never pays a work shift");
            work[i][slot] = number(n, 1, 16);
        }
        if let Some(q) = m.get("quarry") {
            quarry[i] = number(q, 1, 3)
        }
        if m.get("performance").is_some_and(|p| p.as_bool().unwrap()) {
            performance |= bit;
        }
    }
    let bit = |v: &Value| {
        *ids.get(v.as_str().unwrap())
            .unwrap_or_else(|| panic!("unknown practice {v}"))
    };
    let mut recipes = String::new();
    for r in data["combinations"].as_array().unwrap() {
        fields(r, &["requires", "channels", "diversity", "result"]);
        let mut requires = 0u32;
        for v in r["requires"].as_array().unwrap() {
            assert_eq!(bit(v) & requires, 0, "Repeated prerequisite");
            requires |= bit(v);
        }
        let result = bit(&r["result"]);
        assert!(requires.count_ones() >= 2 && result & requires == 0);
        let mixed = match r["diversity"].as_str().unwrap() {
            "mixed" => true,
            "shared" => false,
            _ => panic!("invalid diversity"),
        };
        let mut channels = 0u8;
        for v in r["channels"].as_array().unwrap() {
            channels |= match v.as_str().unwrap() {
                "archive" => 1,
                "gathering" => 2,
                "ensemble" => 4,
                _ => panic!("invalid practice channel"),
            };
        }
        assert!(channels != 0);
        recipes.push_str(&format!(
            "Recipe{{channels:{channels},requires:{requires},mixed:{mixed},result:{result}}},"
        ));
    }
    let genes = &data["inheritance"];
    fields(
        genes,
        &["founders", "variation", "adultAfter", "rationEvery"],
    );
    let variation = number(&genes["variation"], 2, 16);
    let adults = number(&genes["adultAfter"], 1, 255);
    let ration = number(&genes["rationEvery"], 1, adults);
    let founders = genes["founders"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| {
            assert_eq!(p.as_array().unwrap().len(), 2);
            [
                number(&p[0], 0, variation - 1),
                number(&p[1], 0, variation - 1),
            ]
        })
        .collect::<Vec<_>>();
    assert!(!founders.is_empty());
    let culture = &data["culture"];
    fields(
        culture,
        &[
            "minimumTrust",
            "reservePerPerson",
            "idleShifts",
            "mixedReliability",
            "sharedReliability",
            "takes",
        ],
    );
    let trust = number(&culture["minimumTrust"], 0, 100);
    let reserve = number(&culture["reservePerPerson"], 1, 20);
    let idle = number(&culture["idleShifts"], 1, 255);
    let mixed = number(&culture["mixedReliability"], 1, 5);
    let shared = number(&culture["sharedReliability"], mixed, 5);
    let takes = number(&culture["takes"], 1, 255);
    let lesson = &data["lessons"];
    fields(
        lesson,
        &[
            "training",
            "evidence",
            "pupil",
            "outbound",
            "correspondence",
            "exchange",
        ],
    );
    let training = bit(&lesson["training"]);
    let evidence = bit(&lesson["evidence"]);
    let pupil = bit(&lesson["pupil"]);
    assert_ne!(training, pupil);
    let outbound = bit(&lesson["outbound"]);
    assert!(
        quarry[outbound.trailing_zeros() as usize] > 0,
        "The quarry requires a useful outbound practice"
    );
    let exchange = bit(&lesson["exchange"]);
    assert!(exchange & performance != 0 && exchange != pupil && exchange != training);
    let correspondence = bit(&lesson["correspondence"]);
    format!(
        "Traditions{{ all:{all}, performance:{performance}, work:&{work:?}, quarry:&{quarry:?}, recipes:&[{recipes}], founders:&{founders:?}, variation:{variation}, adults:{adults}, ration:{ration}, trust:{trust}, reserve:{reserve}, idle:{idle}, mixed:{mixed}, shared:{shared}, takes:{takes}, training:{training}, evidence:{evidence}, pupil:{pupil}, outbound:{outbound}, correspondence:{correspondence}, exchange:{exchange} }}"
    )
}
