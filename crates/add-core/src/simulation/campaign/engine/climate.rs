//! Pure time + region lookup. No per-cell timers, random stream consumption
//! or iteration through missed seasons on a long absence.
use super::super::horizon::grid;
use super::{Deserialize, Serialize, World, policy};
use crate::exposure::GAME_HOUR_SECONDS;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Season {
    Spring,
    Summer,
    Autumn,
    Winter,
}
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Weather {
    Clear,
    Rain,
    Downpour,
    Fog,
    Wind,
    Heat,
    Frost,
    Snow,
    Storm,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(super) struct Climate {
    pub days_per_season: u16,
    pub window_hours: u8,
    pub region_width: u8,
    pub start_hour: u8,
    pub daylight: [[u8; 2]; 4],
    pub weights: [Vec<(Weather, u16)>; 4],
}
impl Climate {
    pub(super) fn validate(&self) {
        assert!(self.days_per_season > 0 && self.region_width > 0 && self.start_hour < 24);
        assert!(self.window_hours > 0 && 24u8.is_multiple_of(self.window_hours));
        for [rise, set] in self.daylight {
            assert!(rise < set && set <= 24)
        }
        for pool in &self.weights {
            assert!(!pool.is_empty() && pool.iter().all(|(_, w)| *w > 0))
        }
    }
    fn weather(&self, seed: u32, region: u32, epoch: u64, season: usize) -> Weather {
        let mut x =
            (u64::from(seed) << 32 | u64::from(region)) ^ epoch.wrapping_mul(0x9E3779B97F4A7C15);
        x = (x ^ (x >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        x = (x ^ (x >> 27)).wrapping_mul(0x94D049BB133111EB);
        let weights = &self.weights[season];
        let mut pick = (x ^ (x >> 31)) % weights.iter().map(|(_, w)| u64::from(*w)).sum::<u64>();
        for &(weather, w) in weights {
            if pick < u64::from(w) {
                return weather;
            }
            pick -= u64::from(w);
        }
        unreachable!("validated weather weights")
    }
}
#[derive(Debug, Clone, Copy, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Forecast {
    pub year: u64,
    pub season: Season,
    pub day: u16,
    pub hour: u8,
    pub daylight: bool,
    pub weather: Weather,
    pub next: Weather,
    pub changes_in: f64,
}
impl Climate {
    fn calendar(&self, at: f64) -> (f64, u64, u64) {
        let seconds = at + f64::from(self.start_hour) * GAME_HOUR_SECONDS;
        let hours = (seconds / GAME_HOUR_SECONDS).floor() as u64;
        (seconds, hours, hours / 24 / u64::from(self.days_per_season))
    }
}
impl World {
    /// Local periods need the season and number of birthdays, never the
    /// weather at two different dates for every resident shift.
    pub(in crate::simulation::campaign) fn season_at(at: i32) -> u64 {
        policy().climate.calendar(f64::from(at)).2
    }

    pub(in crate::simulation::campaign) fn forecast(&self, cell: u16, after: f64) -> Forecast {
        let p = &policy().climate;
        let at = grid::xy(cell);
        let width = i32::from(p.region_width);
        // Centre the Studio and its immediate surroundings in one climate zone.
        let zone = |v: i16| ((i32::from(v) + width / 2).div_euclid(width) + 32768) as u32;
        let region = zone(at.q) << 16 | zone(at.r - 3);
        let (seconds, hours, season) = p.calendar(self.elapsed + after);
        let day = hours / 24;
        let span = u64::from(p.days_per_season);
        let index = (season % 4) as usize;
        let hour = (hours % 24) as u8;
        let [rise, set] = p.daylight[index];
        let interval = u64::from(p.window_hours);
        let epoch = hours / interval;
        let next_index = ((hours.saturating_add(interval) / 24 / span) % 4) as usize;
        let window = f64::from(p.window_hours) * GAME_HOUR_SECONDS;
        Forecast {
            year: season / 4 + 1,
            season: [
                Season::Spring,
                Season::Summer,
                Season::Autumn,
                Season::Winter,
            ][index],
            day: (day % span) as u16 + 1,
            hour,
            daylight: (rise..set).contains(&hour),
            weather: p.weather(self.climate_seed, region, epoch, index),
            next: p.weather(
                self.climate_seed,
                region,
                epoch.saturating_add(1),
                next_index,
            ),
            changes_in: window - seconds.rem_euclid(window),
        }
    }
}
