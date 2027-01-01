//! Birth is the only sampling point. The pack compiler and runtime call the
//! same rule with the identity fixed before play. Only dispositions fit here,
//! never a habit, a belief, a teacher or an acquired occupational skill.
pub(super) fn inherit<const N: usize>(
    parents: [[u8; N]; 2],
    seed: u32,
    min: u8,
    max: u8,
) -> [u8; N] {
    std::array::from_fn(|i| {
        let draw = seed.rotate_left((i * 9) as u32) as u8;
        let x = parents[(draw & 1) as usize][i];
        match draw >> 4 {
            0 => x.saturating_sub(1).max(min),
            15 => x.saturating_add(1).min(max),
            _ => x,
        }
    })
}

// Founders pass the same value either way. Later generations can carry a
// second value that had no effect on their own work. Recombine once, using
// different bits for each parent and for the expressed disposition.
pub(super) fn contributions<const N: usize>(parents: [[[u8; N]; 2]; 2], seed: u32) -> [[u8; N]; 2] {
    std::array::from_fn(|p| {
        std::array::from_fn(|i| {
            let draw = seed.rotate_left((i * 9) as u32);
            parents[p][((draw >> (1 + p)) & 1) as usize][i]
        })
    })
}

pub(super) fn carried<const N: usize>(pair: [[u8; N]; 2], seed: u32) -> [u8; N] {
    std::array::from_fn(|i| pair[1 - (seed.rotate_left((i * 9) as u32) & 1) as usize][i])
}
