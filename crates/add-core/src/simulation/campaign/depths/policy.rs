//! Balance shared by encounter setup, the manual resolver, and delegation.
use super::{Route, Tile};

#[derive(Clone, Copy)]
pub(super) struct EnemyProfile {
    pub(super) hp: u32,
    pub(super) pattern: [u32; 3],
}

#[derive(Clone, Copy)]
pub(super) struct GuardianProfile {
    pub(super) extra_hp: u32,
    pub(super) pattern: [u32; 3],
}

#[derive(Clone, Copy)]
struct Enemies {
    rat: EnemyProfile,
    bat: EnemyProfile,
    ratroach: EnemyProfile,
    reverb: EnemyProfile,
    lemur: EnemyProfile,
    panda: EnemyProfile,
    audit: EnemyProfile,
    gate: EnemyProfile,
}

#[derive(Clone, Copy)]
struct Guardians {
    cellar: GuardianProfile,
    garden: GuardianProfile,
    piaf: GuardianProfile,
    refuge: GuardianProfile,
    echo: GuardianProfile,
    faluns: GuardianProfile,
    beauval: GuardianProfile,
    quay: GuardianProfile,
}

#[derive(Clone, Copy)]
pub(super) struct CombatRules {
    pub(super) hp_depth_divisor: u32,
    pub(super) damage_per_depth: u32,
    pub(super) wilderness_gate_hp_per_risk: u32,
    pub(super) strike_focus: u8,
    pub(super) guard_focus: u8,
    pub(super) guard_damage: u32,
    pub(super) guard_block: u32,
    pub(super) burst_multiplier: u32,
    pub(super) burst_damage: u32,
    pub(super) tonic_healing: u32,
    pub(super) auto_heal_divisor: u32,
    pub(super) auto_guard_incoming: u32,
    enemies: Enemies,
    guardians: Guardians,
}

pub(super) const RULES: CombatRules = include!(concat!(env!("OUT_DIR"), "/depths_policy.rs"));

impl CombatRules {
    pub(super) fn enemy(&self, tile: Tile) -> EnemyProfile {
        match tile {
            Tile::Rat => self.enemies.rat,
            Tile::Bat => self.enemies.bat,
            Tile::Ratroach => self.enemies.ratroach,
            Tile::Reverb => self.enemies.reverb,
            Tile::Lemur => self.enemies.lemur,
            Tile::Panda => self.enemies.panda,
            Tile::Audit => self.enemies.audit,
            _ => self.enemies.gate,
        }
    }

    pub(super) fn guardian(&self, route: Route) -> Option<GuardianProfile> {
        Some(match route {
            Route::Cellar => self.guardians.cellar,
            Route::Garden => self.guardians.garden,
            Route::Piaf => self.guardians.piaf,
            Route::Refuge => self.guardians.refuge,
            Route::Echo => self.guardians.echo,
            Route::Faluns => self.guardians.faluns,
            Route::Beauval => self.guardians.beauval,
            Route::Quay => self.guardians.quay,
            Route::Drift | Route::Bells | Route::Well => return None,
        })
    }

    pub(super) fn incoming(&self, pattern: [u32; 3], round: u32, depth: u32) -> u32 {
        pattern[(round % 3) as usize] + self.damage_per_depth * (depth - 1)
    }
}

#[cfg(test)]
mod tests {
    use super::{super::Fight, *};

    #[test]
    fn authored_encounter_changes_opening_health_and_next_warning() {
        let mut rules = RULES;
        rules.enemies.rat = EnemyProfile {
            hp: 20,
            pattern: [4, 9, 1],
        };
        rules.hp_depth_divisor = 5;
        rules.damage_per_depth = 3;
        let mut fight = Fight::with_rules(Tile::Rat, 2, &rules);
        assert_eq!((fight.hp, fight.max_hp, fight.incoming), (24, 24, 7));
        fight.round += 1;
        fight.intent(2, &rules);
        assert_eq!(fight.incoming, 12);
    }
}
