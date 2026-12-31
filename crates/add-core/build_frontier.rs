//! Lower JSON to compact typed tables at build time. Any identifier inserted
//! into generated Rust comes from a closed vocabulary or a quoted string.
use serde_json::Value as V;
use std::{collections::BTreeMap, env, fs, path::PathBuf};
const ROOT: &str = "../../packages/add-content/src/content/";
fn read(file: &str) -> Vec<u8> {
    let path = format!("{ROOT}{file}");
    println!("cargo:rerun-if-changed={path}");
    fs::read(path).unwrap()
}
fn data(file: &str) -> V {
    serde_json::from_slice(&read(file)).unwrap()
}
fn save(name: &str, value: String) {
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join(name),
        value,
    )
    .unwrap();
}
fn number(x: &V, lo: u64, hi: u64) -> u64 {
    x.as_u64()
        .filter(|n| (lo..=hi).contains(n))
        .unwrap_or_else(|| panic!("expected {lo}..={hi}, got {x}"))
}
fn string(x: &V) -> &str {
    x.as_str()
        .filter(|s| !s.trim().is_empty())
        .expect("non-empty string")
}
fn pair(x: &V) {
    let p = x.as_array().unwrap();
    assert_eq!(p.len(), 2);
    string(&p[0]);
    string(&p[1]);
}
fn known<'a>(s: &'a str, values: &[&str]) -> &'a str {
    assert!(
        values.contains(&s),
        "Unknown rule {s}, expected one of {values:?}"
    );
    s
}
fn checked(obj: &V, fields: &[&str]) {
    for key in obj.as_object().expect("expected object").keys() {
        known(key, fields);
    }
}
fn list(x: &V, lo: u64, hi: u64, count: usize) -> Vec<u64> {
    let values = x.as_array().unwrap();
    assert_eq!(values.len(), count);
    values.iter().map(|n| number(n, lo, hi)).collect()
}
const FACTS: &[&str] = &[
    "home",
    "cave",
    "scout",
    "returned",
    "threshold",
    "archive",
    "alpha",
    "tour",
    "disc",
    "needle",
    "premiere",
    "guardian",
    "rehearsed",
];
fn conditions(x: &V, sites: &V) -> String {
    let groups = x.as_array().unwrap();
    assert!(!groups.is_empty());
    let mut out = String::from("&[");
    for clause in groups {
        let mut mask = 0u32;
        let mut address = None;
        let mut local = false;
        for term in clause.as_array().unwrap() {
            let fact = string(term);
            if let Some((kind, site)) = fact.split_once(':') {
                assert!(address.is_none());
                local = known(kind, &["local", "survey"]) == "local";
                address = Some(number(&sites[site], 0, 38399));
            } else {
                mask |= 1
                    << FACTS
                        .iter()
                        .position(|&s| s == fact)
                        .unwrap_or_else(|| panic!("unknown condition {fact}"));
            }
        }
        assert!(mask != 0 || address.is_some());
        assert_ne!(mask & 3, 3, "cannot be both home and in the cave");
        out.push_str(&format!(
            "Clause{{ facts:{mask}, at:{address:?}, local:{local} }},"
        ));
    }
    out.push(']');
    out
}
fn grants(x: &V) -> String {
    checked(x, &["notes", "supplies", "memory", "record", "gift"]);
    let amount = |k: &str| x.get(k).map_or(0, |v| number(v, 1, 255));
    let enabled = |k: &str| {
        x.get(k)
            .is_some_and(|v| v.as_bool().expect("expected bool"))
    };
    assert!(!enabled("record") || !enabled("gift"));
    format!(
        "Grant{{notes:{},supplies:{},memory:{},record:{},gift:{}}}",
        amount("notes"),
        amount("supplies"),
        amount("memory"),
        enabled("record"),
        enabled("gift")
    )
}
pub fn compile() {
    let world = data("frontier-world.json");
    let rows = data("frontier-accounts.json");
    let rows = rows.as_array().unwrap();
    assert!(rows.len() <= 32);
    let mut ids = BTreeMap::new();
    let mut rules = String::from("&[\n");
    for (index, row) in rows.iter().enumerate() {
        let id = string(&row["id"]);
        checked(
            row,
            &[
                "id", "slot", "requires", "group", "title", "account", "action", "when", "grant",
                "source", "cost",
            ],
        );
        assert_eq!(row["slot"].as_u64(), Some(index as u64), "{id}: save slot");
        assert!(!ids.contains_key(id));
        let requires = row["requires"]
            .as_array()
            .unwrap()
            .iter()
            .fold(0u32, |acc, dep| {
                let key = string(dep);
                acc | 1u32
                    << ids
                        .get(key)
                        .unwrap_or_else(|| panic!("{id}: unknown or forward reference {key}"))
            });
        let group = row["group"].as_str().map_or(0, |name| {
            rows.iter()
                .enumerate()
                .filter(|(_, r)| r["group"].as_str() == Some(name))
                .fold(0u32, |bits, (i, _)| bits | (1 << i))
        });
        assert_eq!(
            group & requires,
            0,
            "mutually exclusive prerequisite in {id}"
        );
        for key in ["title", "account", "action"] {
            pair(&row[key]);
        }
        let source = string(&row["source"]);
        assert!(
            source.starts_with("lore/")
                && !source.contains("..")
                && std::path::Path::new("../..").join(source).is_file(),
            "{id}: invalid source"
        );
        let when = conditions(&row["when"], &world["sites"]);
        let grant = grants(&row["grant"]);
        let cost = number(&row["cost"], 0, 255);
        rules.push_str(&format!(
            "Rule{{requires:{requires},group:{group},when:{when},grant:{grant},cost:{cost}}},\n"
        ));
        ids.insert(id, index);
    }
    rules.push(']');
    save("frontier_rules.rs", rules);
    let mut lines = String::new();
    for (i, key) in FACTS.iter().enumerate() {
        lines += &format!("const FACT_{}:u32=1<<{i};\n", key.to_uppercase());
    }
    let atlas = read("expedition-grid.bin");
    let dry = |cell: &V| {
        let at = number(cell, 0, 38399);
        assert_ne!(atlas[4 * at as usize], 0, "underwater cell {at}");
        at
    };
    for at in world["sites"].as_object().unwrap().values() {
        dry(at);
    }
    let site = |key: &str| dry(&world["sites"][key]);
    for key in ["approach", "keeper", "heel"] {
        lines += &format!(
            "pub(crate) const {}:u16={};\n",
            key.to_uppercase(),
            site(key)
        );
    }
    let axial = |id: u64| {
        let row = (id / 240) as i32;
        (id as i32 % 240 - row / 2, row)
    };
    let (x, y) = axial(site("approach"));
    let (a, b) = axial(site("keeper"));
    assert_eq!(
        (x - a).abs() + (y - b).abs() + (x + y - a - b).abs(),
        2,
        "habitat sites must be adjacent"
    );
    let h = &world["habitat"];
    checked(
        h,
        &[
            "survey",
            "periodHours",
            "animals",
            "capacity",
            "fedCapacity",
            "riverRadius",
            "openPage",
            "title",
            "stations",
        ],
    );
    pair(&h["title"]);
    pair(&h["stations"][0]);
    pair(&h["stations"][1]);
    let cap = number(&h["capacity"], 1, 32);
    let fed = number(&h["fedCapacity"], cap, 32);
    let animals = list(&h["animals"], 0, fed, 2);
    lines += &format!(
        "const HABITAT:Habitat=Habitat{{ initial:{animals:?}, capacity:{cap}, fed:{fed} }};
 const PERIOD:f64={}. * crate::exposure::GAME_HOUR_SECONDS;
 pub(crate) const SECTION:usize={};
 pub(crate) const RIVER_RADIUS:u16={};
 const OPEN_PAGE:u32=1<<{};\n",
        number(&h["periodHours"], 1, 255),
        number(&h["survey"], 0, 255),
        number(&h["riverRadius"], 0, 300),
        ids[string(&h["openPage"])]
    );
    let incidents = world["incidents"].as_array().unwrap();
    assert!((1..=8).contains(&incidents.len()));
    lines += "const INCIDENTS:&[Incident]=&[";
    for row in incidents {
        checked(row, &["text", "action", "cost", "assist", "decline"]);
        pair(&row["text"]);
        pair(&row["action"]);
        let action = |key: &str| match string(&row[key]) {
            "feed" => "Feed",
            "migrate" => "Migrate",
            "note" => "Note",
            "repair" => "Repair",
            "ignore" => "Ignore",
            other => panic!("invalid response {other}"),
        };
        lines += &format!(
            "Incident{{cost:{}, help:Response::{},leave:Response::{}}},",
            number(&row["cost"], 0, 255),
            action("assist"),
            action("decline")
        );
    }
    lines += "];\n";
    let v = &world["archive"];
    checked(
        v,
        &[
            "item",
            "durability",
            "copy",
            "recut",
            "copyDiscount",
            "recutDiscount",
            "election",
            "alpha",
        ],
    );
    let item = string(&v["item"]);
    assert!(item.starts_with("item."));
    lines += &format!("const DISC:&str={item:?};\n");
    for key in ["durability", "copy", "recut", "alpha"] {
        lines += &format!(
            "const {}:u8={};\n",
            key.to_uppercase(),
            number(&v[key], 1, 255)
        );
    }
    for key in ["copyDiscount", "recutDiscount", "election"] {
        lines += &format!(
            "const {}:u32=1<<{};\n",
            key.to_uppercase(),
            ids[string(&v[key])]
        );
    }
    let sites = data("horizon-sites.json");
    let known_site = |n: u64, item: &str| {
        sites
            .as_array()
            .unwrap()
            .iter()
            .any(|e| e[0] == n && e[1] == item)
    };
    for name in ["faluns", "beauval", "quay"] {
        let route = &world["outposts"][name];
        let at = dry(&route["cell"]);
        let key = string(&route["key"]);
        assert!(known_site(at, key), "unreachable outpost {name}");
        if name == "beauval" {
            assert_eq!(at, site("keeper"));
        }
        lines += &format!(
            "pub(crate) const {}:(u16,&str)=({at},{key:?});\n",
            name.to_uppercase()
        );
    }
    wilderness(&sites, &mut lines);
    save("frontier_world.rs", lines);
}

fn wilderness(sites: &V, lines: &mut String) {
    let world = data("wild-rules.json");
    checked(&world, &["formation", "combat", "families"]);
    let combat = &world["combat"];
    checked(
        combat,
        &[
            "warren",
            "nest",
            "nestTerrain",
            "frequency",
            "offset",
            "maxColony",
            "baseRating",
            "advantage",
            "cooldown",
            "tempo",
            "minCooldown",
        ],
    );
    let freq = number(&combat["frequency"], 1, 38399);
    let offset = number(&combat["offset"], 0, freq - 1);
    let terrain = combat["nestTerrain"]
        .as_array()
        .unwrap()
        .iter()
        .fold(0u8, |bits, x| bits | (1 << number(x, 1, 7)));
    *lines += &format!(
        "pub(crate) const INTERVAL:u16={freq};
 pub(crate) const OFFSET:u16={offset};
 pub(crate) const NEST_TERRAIN:u8={terrain};
 pub(crate) const MAX_COLONY:u8={};\n",
        number(&combat["maxColony"], 1, 16)
    );
    for key in ["warren", "nest"] {
        let stats = list(&combat[key], 1, 255, 2);
        *lines += &format!(
            "pub(crate) const {}:[u8;2]={stats:?};\n",
            key.to_uppercase()
        );
    }
    for key in [
        "baseRating",
        "advantage",
        "cooldown",
        "tempo",
        "minCooldown",
    ] {
        let value = combat[key].as_f64().unwrap();
        assert!(value > 0. && value <= 255.);
        *lines += &format!("pub(crate) const {}:f64={value:?};\n", key.to_uppercase());
    }
    let mut out = String::new();
    let f = &world["formation"];
    checked(
        f,
        &[
            "threshold",
            "terrainBonus",
            "roadOrRiver",
            "both",
            "terrain",
            "road",
            "river",
            "bothFamily",
        ],
    );
    let threshold = number(&f["threshold"], 0, 9999);
    let bonus = list(&f["terrainBonus"], 0, 9999, 8);
    out += &format!("const THRESHOLD:u32={threshold};const BONUS:[u32;8]={bonus:?};");
    for key in ["roadOrRiver", "both"] {
        out += &format!(
            "const {}:u32={};",
            key.to_uppercase(),
            number(&f[key], 0, 9999)
        );
    }
    let families = world["families"].as_array().unwrap();
    let names = [
        "Burrow", "Roots", "Pipes", "Quarry", "Reed", "Cove", "Press", "Ferry", "Span", "Relay",
    ];
    let mut defs = String::from("impl Family {fn rules(self)->&'static Profile {match self {");
    assert_eq!(families.len(), names.len());
    for row in families {
        checked(
            row,
            &[
                "family",
                "skill",
                "rank",
                "item",
                "risk",
                "subject",
                "pattern",
                "deep",
                "transform",
            ],
        );
        let name = known(string(&row["family"]), &names);
        let item = string(&row["item"]);
        assert!(
            sites.as_array().unwrap().iter().any(|e| e[1] == item),
            "key {item} has no expedition address"
        );
        let rank = number(&row["rank"], 1, 255);
        let risk = number(&row["risk"], 1, 3);
        let skill = known(string(&row["skill"]), &["Theory", "Tempo", "Stamina"]);
        let subject = known(
            string(&row["subject"]),
            &["Hare", "Chitin", "Vulture", "River", "Road"],
        );
        let pattern = list(&row["pattern"], 1, 255, 3);
        let deep = known(
            string(&row["deep"]),
            &[
                "sealed", "normal", "exposed", "surge", "loud", "alert", "shortcut",
            ],
        );
        let deep = format!("{}{}", &deep[0..1].to_uppercase(), &deep[1..]);
        let mut transforms = String::new();
        for (from, to) in row["transform"].as_object().unwrap() {
            let tile = known(
                from.trim_end_matches(".deep"),
                &["Trap", "Bat", "Spring", "Rat"],
            );
            let target = known(
                string(to),
                &["Reverb", "Spores", "Rubble", "Glass", "Cache", "Ratroach"],
            );
            transforms += &format!("(Tile::{tile},Tile::{target},{}),", from.ends_with(".deep"));
        }
        defs += &format!(
            "Family::{name}=> &Profile{{skill:Skill::{skill},item:{item:?},rank:{rank},risk:{risk},subject:Population::{subject},pattern:{pattern:?},deep:Deep::{deep},transform:&[{transforms}]}},\n"
        );
    }
    defs += "}}}";
    let terrain = f["terrain"].as_array().unwrap();
    assert_eq!(terrain.len(), 7);
    out += "const TERRAIN:[Family;7]=[";
    for n in terrain {
        out += &format!("Family::{},", known(string(n), &names));
    }
    out += "];";
    for key in ["road", "river", "bothFamily"] {
        out += &format!(
            "const {}:Family=Family::{};",
            key.to_uppercase(),
            known(string(&f[key]), &names)
        );
    }
    save("wild_rules.rs", out + &defs);
}
