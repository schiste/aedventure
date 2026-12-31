// The renderer needs OSM IDs. The simulation only needs the address and
// kind. Compile those once, without shipping a second atlas or a JSON parser.
use std::{
    collections::{BTreeMap, BTreeSet},
    env, fs,
    path::PathBuf,
};
pub fn compile() {
    let path = "../../packages/add-content/src/content/discovery-sites.json";
    let rules = "../../packages/add-content/src/content/discovery-leads.json";
    println!("cargo:rerun-if-changed={path}");
    println!("cargo:rerun-if-changed={rules}");
    let rows: Vec<(i8, i8, u8, String, String)> =
        serde_json::from_slice(&fs::read(path).unwrap()).unwrap();
    let leads: BTreeMap<String, String> =
        serde_json::from_slice(&fs::read(rules).unwrap()).unwrap();
    let mut addresses = BTreeSet::new();
    let mut data = String::from("const SITES: &[(i8,i8,u8,&str)] = &[\n");
    for (q, r, k, kind, _) in &rows {
        assert!(
            *k <= 46 && addresses.insert((q, r, k)),
            "invalid site {q},{r},{k}"
        );
        data.push_str(&format!("({q},{r},{k},{kind:?}),\n"));
    }
    data.push_str("];\nconst LEADS: &[(Source,&str)] = &[\n");
    for (key, kind) in leads {
        assert!(!key.is_empty() && key.bytes().all(|b| b.is_ascii_lowercase()) && key != "walk");
        assert!(
            rows.iter().any(|r| r.2 < 46 && r.3 == kind),
            "no local site of kind {kind}"
        );
        let mut name = key;
        name[..1].make_ascii_uppercase();
        data.push_str(&format!("(Source::{name},{kind:?}),\n"));
    }
    data.push_str("];");
    fs::write(
        PathBuf::from(env::var_os("OUT_DIR").unwrap()).join("discovery.rs"),
        data,
    )
    .unwrap();
}
