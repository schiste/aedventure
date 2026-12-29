//! The guide and scouts hold their existing seats. With the second
//! dormitory open they may bring a named carrying party. A seat bitmap
//! preserves exact membership through approval, repeats and the infirmary.
//! Staff and packs change hands only after the quote is sealed.
use super::super::crew::{Scout, Track};
use super::*;

pub(super) const SEATS: u8 = 16;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Carriers {
    pub(super) roster: u32,
    pub(super) packs: u32,
    pub(super) search: u8,
    stone: u8,
    wire: u8,
    residue: u8,
}

pub(super) fn contains(roster: u32, id: u8) -> bool {
    id < 32 && roster & (1u32 << id) != 0
}

impl Team {
    pub(super) fn include(&mut self, scout: &Scout) {
        match scout.duty {
            None => self.free += 1,
            Some(Track::Drummer) => self.bass += 1,
            Some(Track::Vocalist) => self.chorus += 1,
            Some(Track::Synth) => self.harmonics += 1,
        }
    }
}

impl Carriers {
    pub(super) fn assemble(t: &Town, team: &mut Team, roster: u32, offer: Offer) -> Option<Self> {
        let n = roster.count_ones() as u8;
        if n == 0 || u16::from(n) + offer.count > u16::from(t.dispatch.company_seats) {
            return None;
        }
        let mut classes = [0u8; 3];
        let mut trained = 0;
        for id in 0..32_u8 {
            if !contains(roster, id) {
                continue;
            }
            if team.members.contains(&Some(id)) {
                return None;
            }
            let scout = t.band.scout(id)?;
            team.include(&scout);
            classes[scout.track as usize] += 1;
            trained += u8::from(scout.craft.is_some());
        }
        Some(Self {
            roster,
            packs: offer.supplies + u32::from(n.div_ceil(2)),
            search: n,
            stone: n * 4,
            wire: trained / 2,
            residue: classes.into_iter().min().unwrap_or_default(),
        })
    }

    pub(super) fn reward(self, def: &mut ExpeditionTargetDef) {
        let cargo = &mut def.expected_loot;
        cargo.stone *= 1. + f64::from(self.stone) / 100.;
        cargo.signal_scrap += u16::from(self.wire);
        cargo.harmonic_residue += u16::from(self.residue);
    }
}

impl Job {
    /// Called once both on departure and between consecutive runs. The
    /// return path clears every matching job id together, including porters.
    pub(super) fn depart(&self, band: &mut super::super::crew::Band) {
        band.out(self.team.members, self.id);
        if let Some(extra) = self.brief.and_then(|b| b.carriers) {
            band.out(
                (0..32_u8)
                    .filter(|&id| contains(extra.roster, id))
                    .map(Some),
                self.id,
            );
        }
    }
}
