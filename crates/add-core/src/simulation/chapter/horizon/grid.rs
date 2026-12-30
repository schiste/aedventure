//! The compiled map has 240 columns of odd-row offset coordinates. Travel,
//! sight, the road budget and all interfaces use the original axial basis.
//! The Studio disk is always read first, so clipping the Atlantic shoreline
//! cannot turn a cliff into a road or move a crossing stop.
use super::{GameState, HexCoordState};
use crate::game_data::tile_def;

pub type Cell = u16;
pub const COUNT: usize = 240 * 160;
pub const DIRECTIONS: [(i16, i16); 6] = [(1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)];

static TILE: &[u8; COUNT * 4] =
    include_bytes!("../../../../../../packages/add-content/src/content/expedition-grid.bin");

pub fn id(at: HexCoordState) -> Option<Cell> {
    let x = i32::from(at.q) + i32::from(at.r).div_euclid(2) + 144;
    let y = i32::from(at.r) + 96;
    ((0..240).contains(&x) && (0..160).contains(&y)).then_some((y * 240 + x) as Cell)
}
pub fn xy(i: Cell) -> HexCoordState {
    let r = (i / 240) as i16 - 96;
    HexCoordState {
        q: (i % 240) as i16 - 144 - r.div_euclid(2),
        r,
    }
}
pub fn adjacent(at: Cell, n: usize) -> Option<Cell> {
    let (a, b) = DIRECTIONS.get(n)?;
    let HexCoordState { q, r } = xy(at);
    id(HexCoordState { q: q + a, r: r + b })
}
pub fn distance(a: Cell, b: Cell) -> u16 {
    let (a, b) = (xy(a), xy(b));
    let x = (a.q - b.q).abs();
    let y = (a.r - b.r).abs();
    let z = (a.q - b.q + a.r - b.r).abs();
    x.max(y).max(z) as u16
}
pub fn local(s: &GameState, at: Cell) -> Option<usize> {
    let (q, r) = xy(at).local()?;
    if q.unsigned_abs() > 6 || r.unsigned_abs() > 6 {
        return None;
    }
    s.hexes.iter().position(|h| (h.q, h.r) == (q, r))
}
pub fn data(i: Cell) -> [u8; 4] {
    let j = usize::from(i) * 4;
    TILE.get(j..j + 4)
        .and_then(|b| b.try_into().ok())
        .unwrap_or_default()
}
pub fn walkable(s: &GameState, i: Cell) -> bool {
    if usize::from(i) >= COUNT {
        return false;
    }
    if let Some(h) = local(s, i) {
        return tile_def(&s.hexes[h].tile_id).is_some_and(|t| !t.is_blocker);
    }
    data(i)[0] != 0
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn full_atlas_has_reversible_ids_and_no_wrapping_edges() {
        let s = GameState::new();
        let mut inner = 0;
        for i in 0..COUNT as Cell {
            assert_eq!(id(xy(i)), Some(i));
            let [terrain, roads, waters, pop] = data(i);
            assert!(terrain <= 7 && roads <= 63 && waters <= 63 && pop <= 4);
            if local(&s, i).is_some() {
                inner += 1;
            }
            for face in 0..6 {
                if let Some(to) = adjacent(i, face) {
                    assert_eq!(distance(i, to), 1);
                    assert_eq!(adjacent(to, (face + 3) % 6), Some(i));
                }
            }
        }
        assert_eq!(inner, 127);
        assert!(
            id(HexCoordState {
                q: i16::MIN,
                r: i16::MAX
            })
            .is_none()
        );
        assert_eq!(id(HexCoordState::base()), Some(23905));
        assert_eq!(xy(24390), HexCoordState::new(4, 5));
        assert_eq!(xy(9312), HexCoordState::new(77, -58));
        assert_eq!(adjacent(239, 0), None);
        assert_eq!(adjacent(240, 3), None);
        assert!(!walkable(&s, u16::MAX));
    }
}
