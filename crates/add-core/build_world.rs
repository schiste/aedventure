//! Compile immutable world packs into typed instructions. The browser never
//! evaluates authored code. A malformed pack fails both native and web builds.
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet},
    fs,
};
#[path = "build_population.rs"]
mod population;
#[path = "build_societies.rs"]
mod societies;
#[path = "build_vaults.rs"]
mod vaults;
const ROOT: &str = "../../packages/add-content/src/content";
fn read(name: &str) -> Value {
    let path = format!("{ROOT}/{name}");
    println!("cargo:rerun-if-changed={path}");
    serde_json::from_slice(&fs::read(&path).unwrap()).unwrap_or_else(|e| panic!("{path}: {e}"))
}
fn token(v: &Value) -> &str {
    let s = v.as_str().unwrap();
    assert!(
        !s.is_empty()
            && s.len() <= 96
            && s.bytes()
                .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c)),
        "invalid ID {s}"
    );
    s
}
fn ident(v: &Value) -> &str {
    let s = token(v);
    assert!(s.bytes().all(|c| c.is_ascii_alphanumeric()));
    s
}
fn text(v: &Value) -> String {
    let pair = v.as_array().unwrap();
    assert!(
        pair.len() == 2
            && pair.iter().all(|t| t
                .as_str()
                .is_some_and(|s| !s.trim().is_empty() && s.len() < 1024)),
        "missing bilingual text {v}"
    );
    format!(
        "[{:?},{:?}]",
        pair[0].as_str().unwrap(),
        pair[1].as_str().unwrap()
    )
}
fn fields(v: &Value, allowed: &[&str]) {
    for k in v.as_object().unwrap().keys() {
        assert!(allowed.contains(&k.as_str()), "unknown field {k}")
    }
}
fn number(v: &Value) -> i32 {
    i32::try_from(v.as_i64().unwrap()).unwrap()
}
fn key(s: &str) -> u32 {
    s.bytes()
        .fold(2166136261, |a, b| (a ^ u32::from(b)).wrapping_mul(16777619))
}
fn household(v: &Value) -> u8 {
    if v == "any" {
        return u8::MAX;
    }
    let i = number(v);
    assert!((0..8).contains(&i), "unknown household {v}");
    i as u8
}
fn offers() -> String {
    let mut out = String::from("const OFFERS:&[Price]=&[");
    let mut seen = BTreeSet::new();
    for row in read("world/offers.json").as_array().unwrap() {
        assert!((6..=7).contains(&row.as_array().unwrap().len()));
        let scene = ident(&row[0]);
        let action = ident(&row[1]);
        let gate = ident(&row[5]);
        assert!(seen.insert((scene, action)), "duplicate price {row}");
        let at = if scene == "Any" {
            "None".to_string()
        } else {
            format!("Some(Scene::{scene})")
        };
        let rings = if row[4] == "road" {
            "None".to_string()
        } else {
            format!("Some({})", number(&row[4]))
        };
        let extra = if row.get(6).is_some() {
            number(&row[6])
        } else {
            0
        };
        out += &format!(
            "Price({at},Action::{action},{},{},{rings},Gate::{gate},{extra}),\n",
            number(&row[2]),
            number(&row[3])
        );
    }
    out + "];\n"
}
#[derive(Default)]
struct Registry {
    facts: BTreeMap<String, String>,
    methods: BTreeMap<String, u64>,
    keys: BTreeMap<u32, String>,
}
impl Registry {
    fn claim(&mut self, s: &str) -> u32 {
        let k = key(s);
        assert!(
            self.keys.insert(k, s.into()).is_none(),
            "duplicate ID or stable key collision {s}"
        );
        k
    }
    fn method(&self, v: &Value) -> u64 {
        *self
            .methods
            .get(token(v))
            .unwrap_or_else(|| panic!("unknown practice {v}"))
    }
    fn fact(&self, v: &Value) -> String {
        let s = token(v);
        match s {
            "crew" | "trust" | "supplies" | "stone" | "memory" | "bass" | "chorus" | "reach"
            | "cycle" | "journeys" | "daylight" | "weather" | "season" | "allies"
            | "rebellions" | "automation" | "council" | "population" | "heroLevel" | "q" | "r"
            | "shifts" | "elapsed" | "studio" | "gather" | "patrol" | "exposure" => {
                format!("Fact::{}{}", s[..1].to_uppercase(), &s[1..])
            }
            _ => self
                .facts
                .get(s)
                .unwrap_or_else(|| panic!("unknown fact {s}"))
                .clone(),
        }
    }
    fn expr(&self, v: &Value, depth: usize) -> String {
        assert!(depth < 16, "expression depth");
        if v.is_i64() {
            return format!("Op::Number({}),", number(v));
        }
        if v.is_string() {
            return format!("Op::Read({}),", self.fact(v));
        }
        let a = v.as_array().unwrap();
        assert_eq!(a.len(), 3, "binary expression {v}");
        let name = token(&a[0]);
        if name == "knows" {
            return format!("Op::Knows({},{}),", household(&a[1]), self.method(&a[2]));
        }
        let op = match name {
            "draw" => "Draw",
            "divide" => "Divide",
            "plus" => "Plus",
            "minus" => "Minus",
            "times" => "Times",
            "min" => "Min",
            "max" => "Max",
            "eq" => "Eq",
            "ne" => "Ne",
            "lt" => "Lt",
            "gte" => "Gte",
            "and" => "And",
            "or" => "Or",
            _ => panic!("unknown operator {name}"),
        };
        format!(
            "{}{}Op::{op},",
            self.expr(&a[1], depth + 1),
            self.expr(&a[2], depth + 1)
        )
    }
    fn test(&self, v: &Value) -> String {
        if v.is_null() {
            return "&[]".into();
        }
        let mut out = String::from("&[");
        for expr in v.as_array().unwrap() {
            out += &format!("&[{}],", self.expr(expr, 0));
        }
        out + "]"
    }
    fn change(&self, v: &Value, teacher: u32) -> String {
        let a = v.as_array().unwrap();
        assert_eq!(a.len(), 3);
        let mode = token(&a[0]);
        if mode == "adapt" {
            return format!(
                "Change::Adapt({},{}),",
                household(&a[1]),
                self.method(&a[2])
            );
        }
        if mode == "teach" {
            return format!(
                "Change::Teach({},{},{teacher}),",
                household(&a[1]),
                self.method(&a[2])
            );
        }
        let field = self.fact(&a[1]);
        let local = field.starts_with("Fact::Local(");
        let expr = self.expr(&a[2], 0);
        match mode {
            "after" | "set" if local => format!(
                "Change::{}({field},&[{expr}]),",
                if mode == "after" { "After" } else { "Set" }
            ),
            "add"
                if local
                    || matches!(
                        token(&a[1]),
                        "memory" | "stone" | "supplies" | "trust" | "bass" | "chorus"
                    ) =>
            {
                format!("Change::Add({field},&[{expr}]),")
            }
            _ => panic!("read-only effect {v}"),
        }
    }
}
#[cfg(not(test))]
pub fn compile() {
    let out = compile_packs(&load_packs());
    let dir = std::path::PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
    fs::write(dir.join("world_rules.rs"), out).unwrap();
}

pub fn load_packs() -> Vec<Value> {
    println!("cargo:rerun-if-changed={ROOT}/world");
    let mut files = fs::read_dir(format!("{ROOT}/world"))
        .unwrap()
        .map(|f| f.unwrap().file_name().to_str().unwrap().to_owned())
        .filter(|s| s.ends_with(".pack.json"))
        .collect::<Vec<_>>();
    files.sort();
    files.iter().map(|f| read(&format!("world/{f}"))).collect()
}

pub fn compile_packs(inputs: &[Value]) -> String {
    let mut expanded = inputs.to_vec();
    societies::expand(&mut expanded);
    vaults::expand(&mut expanded);
    let packs = expanded.as_slice();
    let mut reg = Registry::default();
    for row in read("practices.json")["methods"].as_array().unwrap() {
        reg.methods
            .insert(token(&row["id"]).into(), row["bit"].as_u64().unwrap());
    }
    for p in packs {
        fields(
            p,
            &["id", "source", "entities", "rules", "observe", "settlement"],
        );
        reg.claim(token(&p["id"]));
        assert!(!p["source"].as_str().unwrap().is_empty());
        for e in p["entities"].as_array().unwrap() {
            fields(e, &["id", "kind", "name", "traits", "links"]);
            let id = token(&e["id"]);
            reg.claim(id);
            token(&e["kind"]);
            text(&e["name"]);
            for (name, value) in e["traits"].as_object().unwrap() {
                assert!(name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_'));
                let tag = format!("{id}.{name}");
                let k = reg.claim(&tag);
                reg.facts
                    .insert(tag, format!("Fact::Local({k},{})", number(value)));
            }
        }
    }
    // A reference such as workshop.owner.trust resolves to the same storage
    // slot as the holder's own trait. Resolve only declared one-hop edges.
    let entities: BTreeMap<_, _> = packs
        .iter()
        .flat_map(|p| p["entities"].as_array().unwrap())
        .map(|e| (token(&e["id"]), e))
        .collect();
    for (&id, entity) in &entities {
        if let Some(links) = entity.get("links") {
            for (relation, dst) in links.as_object().unwrap() {
                let target = token(dst);
                let other = entities
                    .get(target)
                    .unwrap_or_else(|| panic!("dangling link {target}"));
                for name in other["traits"].as_object().unwrap().keys() {
                    let field = reg.facts[&format!("{target}.{name}")].clone();
                    let alias = format!("{id}.{relation}.{name}");
                    assert!(
                        reg.facts.insert(alias.clone(), field).is_none(),
                        "ambiguous link {alias}"
                    );
                }
            }
        }
    }
    let capacity = population::capacity(packs);
    let mut out = format!("pub(super) const SURVEY_CAPACITY:u32={capacity};")
        + &offers()
        + &societies::definitions(&reg, packs)
        + "const OBSERVERS:&[(&str,Fact,&[Expr])]=&[";
    for p in packs {
        if let Some(observe) = p.get("observe") {
            for o in observe.as_array().unwrap() {
                fields(o, &["command", "count", "when"]);
                let target = reg.fact(&o["count"]);
                assert!(
                    target.starts_with("Fact::Local("),
                    "observers cannot spend or grant resources"
                );
                let when = reg.test(&o["when"]);
                let cmd = o["command"].to_string();
                out += &format!("({cmd:?},{target},{when}),");
            }
        }
    }
    out += "];\nconst RULES:&[Rule]=&[\n";
    for p in packs {
        for r in p["rules"].as_array().unwrap() {
            fields(
                r,
                &[
                    "id", "actor", "when", "requires", "effects", "command", "label", "story",
                    "locked", "repeat", "location",
                ],
            );
            let id = token(&r["id"]);
            let k = reg.claim(id);
            let owner = token(&r["actor"]);
            let actor = p["entities"]
                .as_array()
                .unwrap()
                .iter()
                .find(|e| e["id"] == owner)
                .expect("local actor");
            let title = text(&actor["name"]);
            let label = text(&r["label"]);
            let story = text(&r["story"]);
            let locked = if r["locked"].is_null() {
                label.clone()
            } else {
                text(&r["locked"])
            };
            let when = reg.test(&r["when"]);
            let needs = reg.test(&r["requires"]);
            let teacher = if actor["kind"] == "resident" && p.get("settlement").is_some() {
                societies::teacher_key(actor)
            } else {
                0
            };
            let changes = r["effects"]
                .as_array()
                .unwrap()
                .iter()
                .map(|x| reg.change(x, teacher))
                .collect::<String>();
            let command = if r["command"].is_null() {
                String::new()
            } else {
                let cmd = &r["command"];
                assert!(
                    cmd.is_string()
                        || cmd
                            .as_object()
                            .is_some_and(|m| m.len() == 1 && !m.contains_key("compose"))
                );
                cmd.to_string()
            };
            assert!(!changes.is_empty() || !command.is_empty());
            let repeat = r.get("repeat").is_some_and(|v| v.as_bool().unwrap());
            let location = match r.get("location") {
                None => String::from("None"),
                Some(a) => {
                    assert_eq!(a.as_array().unwrap().len(), 2);
                    format!("Some(({},{}))", number(&a[0]), number(&a[1]))
                }
            };
            out += &format!(
                "Rule{{id:{id:?},key:{k},title:{title},label:{label},story:{story},locked:{locked},when:{when},needs:{needs},changes:&[{changes}],command:{command:?},repeat:{repeat},location:{location}}},\n"
            );
        }
    }
    out += "];";
    out
}
