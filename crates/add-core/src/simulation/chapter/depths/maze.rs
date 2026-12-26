use super::{Route, Run, Tile};
use std::collections::VecDeque;

pub(super) const WIDTH: usize = 9;
pub(super) const CELLS: usize = WIDTH * 7;

const ROOMS: &str =
    include_str!("../../../../../../packages/add-content/src/content/depths-rooms.json");

// Xorshift32 keeps the dungeon stream independent of the settlement and
// identical across WASM32 and the native test host.
pub(super) fn next(mut x: u32) -> u32 {
    if x == 0 {
        x = 0x7f4a7c15;
    }
    x ^= x << 13;
    x ^= x >> 17;
    x ^ (x << 5)
}

fn adjacent(i: usize, stride: usize) -> impl Iterator<Item = usize> {
    [
        (i % WIDTH >= stride).then(|| i - stride),
        (i % WIDTH + stride < WIDTH).then_some(i + stride),
        (i >= WIDTH * stride).then(|| i - WIDTH * stride),
        (i + WIDTH * stride < CELLS).then_some(i + WIDTH * stride),
    ]
    .into_iter()
    .flatten()
}

/// Illuminate only connected rooms, so every lit floor accepts a walk.
/// Reaching a corner reveals its wall but never a dead end behind it.
pub(super) fn light(run: &mut Run) {
    let mut todo = VecDeque::from([(run.position, 0)]);
    let mut scanned = [false; CELLS];
    scanned[run.position] = true;
    run.seen[run.position] = true;
    while let Some((i, steps)) = todo.pop_front() {
        for j in adjacent(i, 1) {
            if scanned[j] {
                continue;
            }
            scanned[j] = true;
            run.seen[j] = true;
            if steps < 3 && !matches!(run.board[j], Tile::Wall | Tile::Gate) {
                todo.push_back((j, steps + 1));
            }
        }
    }
}

fn distances(board: &[Tile], start: usize) -> [usize; CELLS] {
    let mut distance = [usize::MAX; CELLS];
    distance[start] = 0;
    let mut todo = VecDeque::from([start]);
    while let Some(i) = todo.pop_front() {
        for j in adjacent(i, 1) {
            if board[j] != Tile::Wall && distance[j] == usize::MAX {
                distance[j] = distance[i] + 1;
                todo.push_back(j);
            }
        }
    }
    distance
}

fn generated(mut seed: u32) -> (Vec<Tile>, usize) {
    let choose = |seed: &mut u32, length: usize| {
        *seed = next(*seed);
        *seed as usize % length
    };
    let start = CELLS - WIDTH;
    let mut board = vec![Tile::Wall; CELLS];
    let mut stack = vec![start];
    board[start] = Tile::Floor;
    // Carve a spanning tree over even intersections, then cut extra links
    // through single walls. Every detour remains reachable.
    while let Some(&i) = stack.last() {
        let options: Vec<_> = adjacent(i, 2).filter(|&j| board[j] == Tile::Wall).collect();
        if options.is_empty() {
            stack.pop();
        } else {
            let j = options[choose(&mut seed, options.len())];
            board[(i + j) / 2] = Tile::Floor;
            board[j] = Tile::Floor;
            stack.push(j);
        }
    }
    let mut links: Vec<_> = (0..CELLS)
        .filter(|&i| board[i] == Tile::Wall && (i % WIDTH + i / WIDTH) % 2 == 1)
        .collect();
    for _ in 0..5 {
        let i = links.swap_remove(choose(&mut seed, links.len()));
        board[i] = Tile::Floor;
    }
    // A farthest node cannot be an articulation point: its removal never
    // disrupts any shortest path from the start to another node.
    let from_start = distances(&board, start);
    let mut floors: Vec<_> = (0..CELLS)
        .filter(|&i| board[i] == Tile::Floor && from_start[i] > 1)
        .collect();
    let gate = *floors.iter().max_by_key(|&&i| from_start[i]).unwrap();
    let from_gate = distances(&board, gate);
    let fork = *floors
        .iter()
        .max_by_key(|&&i| from_start[i].min(from_gate[i]) * 2 + from_start[i] + from_gate[i])
        .unwrap();
    board[gate] = Tile::Gate;
    board[fork] = Tile::Fork;
    floors.retain(|&i| board[i] == Tile::Floor);
    for tile in [
        Tile::Cache,
        Tile::Cache,
        Tile::Spring,
        Tile::Trap,
        Tile::Trap,
        Tile::Rat,
        Tile::Rat,
        Tile::Bat,
        Tile::Bat,
    ] {
        let i = floors.swap_remove(choose(&mut seed, floors.len()));
        board[i] = tile;
    }
    (board, start)
}

pub(super) fn layout(route: Route, seed: u32) -> (Vec<Tile>, usize) {
    let key = match route {
        Route::Drift => return generated(seed),
        Route::Bells => "bells",
        Route::Well => "well",
    };
    let rooms: serde_json::Value = serde_json::from_str(ROOMS).expect("Bresme room definitions");
    let mut start = 0;
    let mut board = Vec::with_capacity(CELLS);
    for row in rooms[key].as_array().expect("Bresme room") {
        for ch in row.as_str().unwrap().chars() {
            board.push(match ch {
                'S' => {
                    start = board.len();
                    Tile::Floor
                }
                '.' => Tile::Floor,
                '#' => Tile::Wall,
                'C' => Tile::Cache,
                'H' => Tile::Spring,
                'T' => Tile::Trap,
                'B' => Tile::Bat,
                'W' => Tile::Rat,
                'K' => Tile::Fork,
                'G' => Tile::Gate,
                _ => panic!("Unknown Bresme tile {ch}"),
            });
        }
    }
    assert_eq!(board.len(), CELLS);
    (board, start)
}

/// Manual input can select any reachable surveyed cell. Stop walking at the
/// first encounter. Delegated movement follows the fork's tone one beat at
/// a time and still triggers traps and fights.
pub(super) fn path(run: &Run, goal: usize) -> Option<Vec<usize>> {
    if goal >= CELLS || goal == run.position {
        return None;
    }
    let mut prev = [usize::MAX; CELLS];
    let mut todo = VecDeque::from([run.position]);
    prev[run.position] = run.position;
    while let Some(i) = todo.pop_front() {
        for j in adjacent(i, 1) {
            if prev[j] != usize::MAX
                || (!run.auto && !run.seen[j])
                || run.board[j] == Tile::Wall
                || (run.board[j] == Tile::Gate && j != goal)
            {
                continue;
            }
            prev[j] = i;
            if j == goal {
                let mut path = vec![goal];
                let mut at = i;
                while at != run.position {
                    path.push(at);
                    at = prev[at];
                }
                path.reverse();
                return Some(path);
            }
            todo.push_back(j);
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn seeded_and_authored_routes_have_no_soft_locks() {
        let mut layouts = std::collections::HashSet::new();
        for (route, seed) in [(Route::Bells, 1), (Route::Well, 1)]
            .into_iter()
            .chain((0..1000).map(|s| (Route::Drift, s)))
        {
            let (mut board, start) = layout(route, seed);
            assert_eq!(layout(route, seed), (board.clone(), start));
            if route == Route::Drift {
                layouts.insert(format!("{board:?}"));
            }
            assert_eq!(board[start], Tile::Floor);
            for tile in [Tile::Gate, Tile::Fork] {
                assert_eq!(board.iter().filter(|&&t| t == tile).count(), 1);
            }
            let gate = board.iter().position(|t| *t == Tile::Gate).unwrap();
            let fork = board.iter().position(|t| *t == Tile::Fork).unwrap();
            let dist = distances(&board, start);
            assert!(
                board
                    .iter()
                    .enumerate()
                    .all(|(i, t)| *t == Tile::Wall || dist[i] < usize::MAX)
            );
            board[gate] = Tile::Wall;
            assert_ne!(distances(&board, start)[fork], usize::MAX);
        }
        assert!(layouts.len() >= 995);
    }
}
