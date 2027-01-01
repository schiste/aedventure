//! Expand an authored community into the exact same slots used by story rules.
//! Defaults stay in the immutable pack. Only changed traits go to a save.
#[path = "src/simulation/campaign/town/inheritance.rs"]
mod inheritance;
use super::{Registry, fields, key, number, text, token};
use serde_json::{Value, json};
use std::collections::BTreeSet;

fn range(v: &Value, lo: i32, hi: i32) -> i32 {
    let n = number(v);
    assert!((lo..=hi).contains(&n), "expected {lo}..{hi}, got {v}");
    n
}
fn add(entities: &mut Vec<Value>, row: &Value, kind: &str, traits: Value) {
    entities.push(json!({"id":row["id"],"name":row["name"],"kind":kind,"traits":traits}));
}
fn bounded_list<'a>(v: &'a Value, name: &str, limit: usize) -> &'a [Value] {
    let list = v[name].as_array().expect(name);
    assert!((1..=limit).contains(&list.len()), "invalid {name} count");
    list
}
fn genes(row: &Value, residents: &[Value]) -> [[u8; 3]; 2] {
    if let Some(parents) = row.get("parents") {
        assert!(row.get("genes").is_none(), "declare genes or parents");
        let p = parents.as_array().unwrap();
        assert!(p.len() == 2 && p[0] != p[1], "expected two parents");
        let inherited: Vec<_> = p
            .iter()
            .map(|id| {
                let other = residents
                    .iter()
                    .find(|r| r["id"] == *id)
                    .expect("absent parent");
                assert!(
                    number(&other["age"]) >= number(&row["age"]) + 15,
                    "invalid parent age"
                );
                genes(other, residents)
            })
            .collect();
        let seed = key(token(&row["id"]));
        let pair = inheritance::contributions([inherited[0], inherited[1]], seed);
        [
            inheritance::inherit(pair, seed, 1, 10),
            inheritance::carried(pair, seed),
        ]
    } else {
        assert_eq!(row["genes"].as_array().expect("resident genes").len(), 3);
        [std::array::from_fn(|i| range(&row["genes"][i], 1, 10) as u8); 2]
    }
}
pub(super) fn teacher_key(person: &Value) -> u32 {
    key(token(&person["id"])) & 0x7fff_ffff
}
pub(super) fn expand(packs: &mut [Value]) {
    let mut places = BTreeSet::from([(0, 3), (6, 0)]);
    // A copy carried back to Studio credits the teacher independently of
    // the issuing village. Zero is reserved for an untaught founder.
    let mut teachers = BTreeSet::from([0]);
    for p in packs {
        let Some(s) = p.get("settlement").cloned() else {
            continue;
        };
        fields(
            &s,
            &[
                "id",
                "location",
                "name",
                "intro",
                "period",
                "culture",
                "stock",
                "custom",
                "mandate",
                "practice",
                "habitats",
                "residents",
                "threshold",
                "pressure",
                "motto",
                "headcount",
                "populationPool",
            ],
        );
        let loc = &s["location"];
        assert_eq!(loc.as_array().unwrap().len(), 2);
        let q = number(&loc[0]);
        let r = number(&loc[1]);
        assert!(
            (-96..64).contains(&r) && (-144..96).contains(&(q + r.div_euclid(2))),
            "outside atlas"
        );
        assert!(places.insert((q, r)), "two communities at one location");
        assert_eq!(
            range(&s["mandate"], 0, 0),
            0,
            "only a player may grant autonomy"
        );
        let e = p["entities"].as_array_mut().expect("entities");
        add(
            e,
            &s,
            "settlement",
            json!({
                "met":0,"stock":range(&s["stock"],0,240),"custom":range(&s["custom"],0,100),
                "mandate":0,"dissent":0,"reputation":0,"cycles":0,"ballot":0,
                "research":0,"innovation":0,"direction":0,"edition":0,"author":0,"discovered":0,"festival":0,"speaker":0,"last":0
            }),
        );
        let habitats = bounded_list(&s, "habitats", 32);
        for h in habitats {
            fields(
                h,
                &[
                    "id",
                    "name",
                    "population",
                    "capacity",
                    "growth",
                    "seasonality",
                    "nursery",
                ],
            );
            let cap = range(&h["capacity"], 1, 10000);
            add(
                e,
                h,
                "habitat",
                json!({"capacity":cap,"population":range(&h["population"],0,cap)}),
            );
        }
        let residents = bounded_list(&s, "residents", 64);
        for person in residents {
            fields(
                person,
                &[
                    "id", "name", "age", "genes", "parents", "ambition", "loyalty", "skill",
                    "knows", "habitat",
                ],
            );
            assert!(
                teachers.insert(teacher_key(person)),
                "ambiguous teacher key for {}",
                person["id"]
            );
            let age = range(&person["age"], 0, 110);
            let g = genes(person, residents)[0];
            add(
                e,
                person,
                "resident",
                json!({
                    "age":age,"ambition":range(&person["ambition"],0,100),
                    "loyalty":range(&person["loyalty"],0,100),"skill":range(&person["skill"],1,10),
                    "knows":i32::from(person["knows"].as_bool().expect("knows")),
                    "copy":0,"work":0,"task":0,"experience":0,"teacher":0,
                    "forage":g[0],"curiosity":g[1],"social":g[2]
                }),
            );
        }
        for r in p["rules"].as_array_mut().unwrap() {
            if r.get("location").is_none() {
                r["location"] = loc.clone();
            }
        }
    }
}
fn slots(reg: &Registry, row: &Value, keys: &str) -> String {
    let id = token(&row["id"]);
    keys.split_whitespace()
        .map(|s| {
            let k = format!("{id}.{s}");
            let v = reg
                .facts
                .get(&k)
                .unwrap_or_else(|| panic!("missing community fact {k}"));
            format!("{s}:{},", v.replace("Fact::Local", "Slot"))
        })
        .collect()
}
pub(super) fn definitions(reg: &Registry, packs: &[Value]) -> String {
    let mut out = String::from("const COMMUNITIES:&[Community]=&[");
    for p in packs {
        let Some(s) = p.get("settlement") else {
            continue;
        };
        let location = &s["location"];
        let method = reg.method(&s["practice"]);
        let pressure = s.get("pressure").map_or(5, |v| range(v, 1, 20));
        let threshold = s.get("threshold").map_or(80, |v| range(v, 10, 10000));
        let period = range(&s["period"], 10, 86400);
        let id = token(&s["id"]);
        out+=&format!("Community{{id:{id:?},name:{},intro:{},culture:{},at:({},{}),method:{method},period:{period},pressure:{pressure},threshold:{threshold},{}
            habitats:&[",text(&s["name"]),text(&s["intro"]),text(&s["culture"]),number(&location[0]),number(&location[1]),
            slots(reg,s,"met stock custom mandate dissent reputation cycles ballot research innovation festival speaker last direction edition author discovered"));
        let habitats = s["habitats"].as_array().unwrap();
        for h in habitats {
            let seasons = h.get("seasonality").map_or([0; 4], |a| {
                assert_eq!(a.as_array().unwrap().len(), 4);
                std::array::from_fn(|i| range(&a[i], -100, 100))
            });
            let nursery = h.get("nursery").map(|id| {
                assert_ne!(id, &h["id"], "a habitat cannot shelter itself");
                habitats
                    .iter()
                    .position(|v| v["id"] == *id)
                    .expect("unknown nursery")
            });
            out += &format!(
                "Habitat{{nursery:{nursery:?},name:{},growth:{},seasons:{seasons:?},{}}},",
                text(&h["name"]),
                range(&h["growth"], 0, 10000),
                slots(reg, h, "population capacity")
            );
        }
        out += "],people:&[";
        for r in s["residents"].as_array().unwrap() {
            let land = habitats
                .iter()
                .position(|h| h["id"] == r["habitat"])
                .expect("unknown habitat");
            let seed = teacher_key(r);
            out += &format!(
                "Person{{name:{},land:{land},seed:{seed},{}}},",
                text(&r["name"]),
                slots(
                    reg,
                    r,
                    "age ambition loyalty skill knows work task experience teacher forage curiosity social copy"
                )
            );
        }
        out += "],vaults:&[";
        // Discover the compiler's generated entrance entities by their traits.
        for e in p["entities"].as_array().unwrap() {
            if e["kind"] == "vault"
                && ["active", "vigor", "depth", "health", "runs", "clears"]
                    .iter()
                    .all(|k| e["traits"].get(k).is_some())
            {
                out += &format!(
                    "Delve{{name:{},{}}},",
                    text(&e["name"]),
                    slots(reg, e, "active vigor depth health runs clears")
                );
            }
        }
        out += "]},";
    }
    out + "];\n"
}

#[cfg(test)]
#[test]
#[should_panic(expected = "ambiguous teacher key")]
fn reject_ambiguous_teachers_before_a_copy_can_travel() {
    let source = include_str!("../../docs/settlement-authoring.md");
    let (_, block) = source.split_once("```json").unwrap();
    let village: Value = serde_json::from_str(block.split_once("```").unwrap().0).unwrap();
    let mut other = village.clone();
    other["settlement"]["location"] = json!([2, 3]);
    expand(&mut [village, other]);
}
