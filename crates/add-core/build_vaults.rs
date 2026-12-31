//! Lower authored expeditions into ordinary spatial offers and saved facts.
//! The live interpreter therefore uses the same quote, retry and save paths
//! for an attack, a conversation, and a settlement delivery.
use super::{fields, key, number, text, token};
use serde_json::{Value, json};
use std::collections::{BTreeMap, BTreeSet};

type Pool = BTreeMap<String, Value>;

fn list(v: &Value, k: &str) -> Vec<Value> {
    v.get(k).map_or_else(Vec::new, |xs| {
        xs.as_array()
            .unwrap_or_else(|| panic!("{k} must be an array"))
            .clone()
    })
}

fn integer(v: &Value, k: &str, low: i32, high: i32) -> i32 {
    let n = number(&v[k]);
    assert!((low..=high).contains(&n), "{k} outside {low}..={high}");
    n
}

fn part(v: &Value) -> &str {
    let id = token(&v["id"]);
    assert!(!id.contains('.'), "local tile or move ID contains a dot");
    id
}

fn localized(v: &Value, key: &str, default: [&str; 2]) -> Value {
    v.get(key).cloned().unwrap_or_else(|| json!(default))
}

struct Vault<'a> {
    data: &'a Value,
    id: &'a str,
    rules: Vec<Value>,
}

impl Vault<'_> {
    fn fact(&self, name: &str) -> String {
        format!("{}.{name}", self.id)
    }

    fn eq(&self, name: &str, n: i32) -> Value {
        json!(["eq", self.fact(name), n])
    }

    fn set(&self, name: &str, value: impl Into<Value>) -> Value {
        json!(["set", self.fact(name), value.into()])
    }

    fn add(&self, name: &str, value: impl Into<Value>) -> Value {
        json!(["add", self.fact(name), value.into()])
    }

    fn rule(
        &mut self,
        suffix: &str,
        label: &Value,
        story: &Value,
        when: Vec<Value>,
        effects: Vec<Value>,
    ) -> &mut Value {
        self.rules.push(json!({
            "id":self.fact(suffix), "actor":self.id, "location":self.data["location"],
            "story":story, "label":label, "when":when, "effects":effects, "repeat":true
        }));
        self.rules.last_mut().unwrap()
    }

    // Draw without replacement. The second sample indexes a pool with the
    // left tile removed. All operands remain within i32 across expeditions.
    fn fork(&self, seed: Value, size: usize) -> Vec<Value> {
        vec![
            self.set("seed", json!(["draw", seed, 1_000_000])),
            self.set("left", json!(["draw", self.fact("seed"), size])),
            self.set(
                "right",
                json!(["draw", ["plus", self.fact("seed"), 1], size - 1]),
            ),
            self.add(
                "right",
                json!(["gte", self.fact("right"), self.fact("left")]),
            ),
        ]
    }

    fn room(&mut self, tile: &Value, ordinal: usize, room: i32, size: usize, depth: i32) {
        fields(tile, &["id", "name", "story", "enemy", "moves"]);
        let id = part(tile);
        let enemy = tile.get("enemy");
        let (health, attack) = enemy.map_or((0, 0), |e| {
            fields(e, &["health", "attack"]);
            (
                integer(e, "health", 1, 10000),
                integer(e, "attack", 0, 10000),
            )
        });
        let name = &tile["name"];
        let story = &tile["story"];
        for side in ["left", "right"] {
            let when = vec![
                self.eq("active", 1),
                self.eq("room", 0),
                self.eq(side, ordinal as i32),
                json!(["lt", self.fact("depth"), depth]),
                json!(["gte", self.fact("vigor"), 1]),
            ];
            let mut effects = vec![self.set("room", room), self.set("health", health)];
            // Commit the next fork now. Its seed depends on the chosen room
            // and stays fixed throughout the encounter and any save/reload.
            effects.extend(self.fork(json!(["plus", self.fact("seed"), room % 1_000_000]), size));
            self.rule(&format!("{side}.{id}"), name, story, when, effects);
        }
        let moves = list(tile, "moves");
        assert!(!moves.is_empty(), "tile {id} needs a move");
        for m in moves {
            fields(
                &m,
                &[
                    "id", "label", "when", "requires", "locked", "effects", "damage", "guard",
                    "risk",
                ],
            );
            let risk = if m.get("risk").is_some() {
                integer(&m, "risk", 0, 10000)
            } else {
                0
            };
            let mut when = vec![
                self.eq("active", 1),
                self.eq("room", room),
                json!(["gte", self.fact("vigor"), 1]),
            ];
            when.extend(list(&m, "when"));
            let mut effects = list(&m, "effects");
            let mut loss = json!(risk);
            let mut label = m["label"].clone();
            text(&label);
            let mut forecast = [String::new(), String::new()];
            if enemy.is_some() {
                let damage = integer(&m, "damage", 1, 10000);
                let guard = if m.get("guard").is_some() {
                    integer(&m, "guard", 0, 10000)
                } else {
                    0
                };
                let reply = (attack - guard).max(0);
                effects.push(self.set(
                    "health",
                    json!(["max", 0, ["minus", self.fact("health"), damage]]),
                ));
                loss = json!([
                    "plus",
                    risk,
                    ["times", reply, ["ne", self.fact("health"), 0]]
                ]);
                forecast = [
                    format!("{damage} damage, {reply} counter"),
                    format!("{damage} dégâts, {reply} en riposte"),
                ];
            } else {
                assert!(
                    m.get("damage").is_none() && m.get("guard").is_none(),
                    "combat move on peaceful tile {id}"
                );
            }
            if risk > 0 {
                for (line, word) in forecast.iter_mut().zip(["vigor", "vigueur"]) {
                    if !line.is_empty() {
                        line.push_str(", ");
                    }
                    line.push_str(&format!("−{risk} {word}"));
                }
            }
            for (i, suffix) in forecast.iter().enumerate() {
                if !suffix.is_empty() {
                    label[i] = json!(format!("{} · {suffix}", label[i].as_str().unwrap()));
                }
            }
            effects.push(self.set(
                "vigor",
                json!(["max", 0, ["minus", self.fact("vigor"), loss]]),
            ));
            let finished = json!(["eq", self.fact("health"), 0]);
            effects.push(self.add("depth", finished));
            effects.push(self.set(
                "room",
                json!(["times", room, ["ne", self.fact("health"), 0]]),
            ));
            let rule = self.rule(
                &format!("move.{id}.{}", part(&m)),
                &label,
                story,
                when,
                effects,
            );
            for k in ["requires", "locked"] {
                if let Some(value) = m.get(k) {
                    rule[k] = value.clone();
                }
            }
        }
    }

    fn build(mut self, pool: &Pool, entrances: &[Value]) -> (Value, Vec<Value>) {
        let v = self.data;
        fields(
            v,
            &[
                "id", "name", "location", "when", "story", "enter", "depth", "vigor", "tiles",
                "reward", "claim", "retreat", "links",
            ],
        );
        let coord = v["location"]
            .as_array()
            .expect("vault location must be [q,r]");
        assert!(
            coord.len() == 2 && coord.iter().all(|n| i16::try_from(number(n)).is_ok()),
            "invalid vault location"
        );
        let depth = integer(v, "depth", 2, 128);
        let vigor = integer(v, "vigor", 1, 10000);
        let mut tiles = list(v, "tiles")
            .into_iter()
            .map(|t| {
                if let Some(id) = t.as_str() {
                    pool.get(id)
                        .unwrap_or_else(|| panic!("unknown vault tile {id}"))
                        .clone()
                } else {
                    t
                }
            })
            .collect::<Vec<_>>();
        tiles.sort_by(|a, b| part(a).cmp(part(b)));
        let size = tiles.len();
        assert!((2..=128).contains(&size), "vault needs 2..128 tiles");
        let mut entity = json!({"id":self.id,"name":v["name"],"kind":"vault","traits":{
            "active":0,"runs":0,"clears":0,"room":0,"seed":0,"left":0,"right":0,"vigor":0,"health":0,"depth":0
        }});
        if let Some(links) = v.get("links") {
            entity["links"] = links.clone();
        }
        let mut when = list(v, "when");
        when.extend_from_slice(entrances);
        let mut start = vec![
            self.add("runs", 1),
            self.set("active", 1),
            self.set("vigor", vigor),
            self.set("depth", 0),
            self.set("room", 0),
            self.set("health", 0),
        ];
        let salt = key(self.id) % 1_000_000;
        start.extend(self.fork(
            json!(["plus", ["draw", self.fact("runs"), 1_000_000], salt]),
            size,
        ));
        self.rule("enter", &v["enter"], &v["story"], when, start);

        let mut rooms = BTreeSet::new();
        for (i, tile) in tiles.iter().enumerate() {
            let room = (key(part(tile)) & i32::MAX as u32) as i32;
            assert!(
                room != 0 && rooms.insert(room),
                "duplicate tile or tile key collision"
            );
            self.room(tile, i, room, size, depth);
        }
        let finish = vec![
            self.eq("active", 1),
            self.eq("depth", depth),
            json!(["gte", self.fact("vigor"), 1]),
        ];
        let mut effects = list(v, "reward");
        effects.extend([self.add("clears", 1), self.set("active", 0)]);
        self.rule(
            "claim",
            &localized(v, "claim", ["Collect and return", "Récupérer et rentrer"]),
            &v["story"],
            finish,
            effects,
        );
        self.rule(
            "exit",
            &localized(v, "retreat", ["Leave the vault", "Quitter le souterrain"]),
            &v["story"],
            vec![self.eq("active", 1), json!(["gte", self.fact("vigor"), 1])],
            vec![self.set("active", 0)],
        );
        self.rule(
            "recover",
            &json!(["Return to the entrance", "Revenir à l’entrée"]),
            &json!([
                "Exhausted. The prize stays below.",
                "À bout de forces. Le butin reste en bas."
            ]),
            vec![self.eq("active", 1), self.eq("vigor", 0)],
            vec![self.set("active", 0)],
        );
        (entity, self.rules)
    }
}

pub fn expand(packs: &mut [Value]) {
    let mut pool = Pool::new();
    let mut sites: BTreeMap<String, Vec<Value>> = BTreeMap::new();
    for p in packs.iter() {
        for v in list(p, "vaults") {
            let id = token(&v["id"]);
            sites
                .entry(v["location"].to_string())
                .or_default()
                .push(json!(["eq", format!("{id}.active"), 0]));
            for tile in list(&v, "tiles").iter().filter(|t| t.is_object()) {
                let k = format!("{id}.{}", part(tile));
                assert!(
                    pool.insert(k.clone(), tile.clone()).is_none(),
                    "duplicate tile {k}"
                );
            }
        }
    }
    for p in packs {
        for r in p["rules"].as_array_mut().expect("pack rules") {
            let location = r
                .get("location")
                .map_or_else(|| "[0,3]".to_string(), Value::to_string);
            if let Some(gate) = sites.get(&location) {
                let mut when = list(r, "when");
                when.extend_from_slice(gate);
                r["when"] = json!(when);
            }
        }
        if let Some(vaults) = p.as_object_mut().unwrap().remove("vaults") {
            for v in vaults.as_array().unwrap() {
                let vault = Vault {
                    data: v,
                    id: token(&v["id"]),
                    rules: Vec::new(),
                };
                let (entity, rules) = vault.build(&pool, &sites[&v["location"].to_string()]);
                p["entities"]
                    .as_array_mut()
                    .expect("pack entities")
                    .push(entity);
                p["rules"].as_array_mut().unwrap().extend(rules);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_vault() -> Value {
        let doc = include_str!("../../docs/vault-authoring.md");
        let body = doc
            .split_once("```json\n")
            .unwrap()
            .1
            .split_once("```")
            .unwrap()
            .0;
        serde_json::from_str(body).unwrap()
    }

    fn pack(vaults: Vec<Value>) -> Value {
        json!({"id":"example.pack","source":"authoring test","entities":[],"rules":[],"vaults":vaults})
    }

    #[test]
    fn templates_gates_and_published_ids_survive_declaration_reordering() {
        let first = test_vault();
        let mut second = first.clone();
        second["id"] = json!("example.other");
        second["location"] = json!([0, 3]);
        second["tiles"] = json!(["example.well.bridge", "example.well.winch"]);
        let mut packs = vec![pack(vec![first, second])];
        packs[0]["rules"] = json!([{"id":"local","when":[1]},{"id":"elsewhere","location":[1,1]}]);
        let mut reordered = packs.clone();
        reordered[0]["vaults"][0]["tiles"]
            .as_array_mut()
            .unwrap()
            .reverse();
        expand(&mut packs);
        expand(&mut reordered);
        assert_eq!(packs, reordered);
        assert!(packs[0].get("vaults").is_none());
        let rules = packs[0]["rules"].as_array().unwrap();
        let by_id = |id: &str| rules.iter().find(|r| r["id"] == id).unwrap();
        assert_eq!(
            by_id("local")["when"],
            json!([1, ["eq", "example.other.active", 0]])
        );
        assert!(by_id("elsewhere").get("when").is_none());
        assert_eq!(
            by_id("example.other.move.winch.strike")["location"],
            json!([0, 3])
        );
        assert_eq!(
            by_id("example.well.enter")["when"][0],
            json!(["gte", "crew", 1])
        );
        assert_eq!(
            by_id("example.well.claim")["effects"][0],
            json!(["add", "memory", 1])
        );
        assert_eq!(
            by_id("example.other.recover")["when"][1],
            json!(["eq", "example.other.vigor", 0])
        );
    }

    #[test]
    fn published_example_compiles_through_the_live_registry() {
        let mut catalog = super::super::load_packs();
        catalog.push(pack(vec![test_vault()]));
        let compiled = super::super::compile_packs(&catalog);
        assert!(compiled.contains("example.well.move.winch.brace"));
        assert!(compiled.contains("Op::Draw"));
        assert!(compiled.contains("example.well.claim"));
    }

    #[test]
    fn rejects_dangling_tiles_and_unresolvable_combat() {
        for (field, bad) in [
            (
                "tiles",
                json!(["absent.vault.winch", "example.well.bridge"]),
            ),
            ("depth", json!(0)),
            ("vigor", json!(0)),
        ] {
            let mut v = test_vault();
            v[field] = bad;
            assert!(std::panic::catch_unwind(|| expand(&mut [pack(vec![v])])).is_err());
        }
        let mut v = test_vault();
        v["tiles"][1]["moves"][0]["damage"] = json!(0);
        assert!(std::panic::catch_unwind(|| expand(&mut [pack(vec![v])])).is_err());
    }
}
