//! An address is local to one 3 km tile. Routes use the same staggered 46
//! cells as Touraine, including its half-cell origin and wet-shore threshold.
use super::{Cell, Horizon, Record, Simulation};
use crate::simulation::campaign::roam::local_routes;
use serde::Serialize;
use std::sync::OnceLock;
type District = (Cell, [u8; 46], Vec<usize>);
fn districts() -> &'static [District] {
    static DATA: OnceLock<Vec<District>> = OnceLock::new();
    DATA.get_or_init(|| {
        let d: Vec<(Cell, Vec<u8>, Vec<usize>)> = serde_json::from_str(include_str!(
            "../../../../../../packages/add-content/src/content/expedition-wet.json"
        ))
        .expect("checked street surveys");
        d.into_iter()
            .map(|(i, w, p)| (i, w.try_into().expect("46 sections per survey"), p))
            .collect()
    })
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Walk {
    pub path: Vec<usize>,
    pub limit: bool,
    pub allowed: bool,
    pub seconds: f64,
    pub load: f64,
}
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DistrictMap {
    pub here: usize,
    pub water: Vec<u8>,
    pub sites: Vec<usize>,
    pub paths: Vec<Option<Walk>>,
}

impl Simulation {
    pub(super) fn district(&self, h: &Horizon, r: &Record, hour: f64) -> Option<DistrictMap> {
        let (_, water, sites) = districts().iter().find(|d| d.0 == r.cell)?;
        let mask = water
            .iter()
            .enumerate()
            .fold(0u64, |m, (i, &w)| m | (u64::from(w >= 50) << i));
        let (here, paths) = local_routes(mask, h.section);
        let price = hour / 6.;
        let mut routes = Vec::with_capacity(paths.len());
        let survival = &self.state.hero_survival;
        for path in paths {
            routes.push(path.map(|path| {
                let mut shield = survival.exposure.clone();
                let mut load = survival.viral_load_ratio;
                let legs = path.len() - 1;
                let mut limit = false;
                for _ in 0..legs {
                    load += price * (1. - self.hero_shelter_ratio())
                        / self.hero_endurance_with(&shield);
                    if crate::exposure::is_spent(load) {
                        crate::exposure::exhaust(&mut shield);
                        limit = true;
                        load = 0.;
                    }
                }
                Walk {
                    path,
                    limit,
                    allowed: !shield.fatal,
                    seconds: price * legs as f64,
                    load,
                }
            }));
        }
        Some(DistrictMap {
            here,
            water: water.to_vec(),
            sites: sites.clone(),
            paths: routes,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn address_book_cross_checks_all_dry_approaches() {
        let s = Simulation::new();
        assert_eq!(districts().len(), 37);
        let mut places = 0;
        for (cell, _, sites) in districts() {
            // Beauval's entrance lies across the edge of the Saint-Aignan approach.
            assert!(*cell == 25846 || super::super::site(*cell).is_some());
            let r = Record {
                cell: *cell,
                ..Record::default()
            };
            let map = s.district(&Horizon::default(), &r, 60.).unwrap();
            assert!(!sites.is_empty());
            for &place in sites {
                let route = map.paths[place].as_ref().unwrap();
                assert_eq!(route.path[0], map.here);
                assert_eq!(*route.path.last().unwrap(), place);
                assert!(route.path.iter().all(|&i| map.water[i] < 50));
                places += 1;
            }
        }
        assert_eq!(places, 519);
    }
}
