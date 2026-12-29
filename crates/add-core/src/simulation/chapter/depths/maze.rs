use super::{Find, Route, Run, Tile};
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
            if steps < 3 + run.light_bonus && !matches!(run.board[j], Tile::Wall | Tile::Gate) {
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

fn choose(seed: &mut u32, length: usize) -> usize {
    *seed = next(*seed);
    *seed as usize % length
}

fn dangerous(tile: Tile) -> bool {
    tile.enemy() || tile.hazard() || tile == Tile::Gate
}

fn generated(mut seed: u32) -> (Vec<Tile>, usize) {
    // A few layouts (e.g. original seed 229) put all five loops off the
    // main route. Retry deterministically, bounded even on a slow phone.
    for attempt in 0..=2 {
        let (board, start, paired) = carve(seed);
        if paired || attempt == 2 {
            return (board, start);
        }
        seed = next(seed ^ 0x7a3d8b63);
    }
    unreachable!()
}

fn carve(mut seed: u32) -> (Vec<Tile>, usize, bool) {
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
    // Place on the route actually used by auto, including its tie breaks.
    // Revisited stones only trigger once. Keep the two opening moves quiet.
    let mut walk = shortest(&board, start, fork, None).unwrap();
    walk.extend(shortest(&board, fork, gate, None).unwrap());
    floors.retain(|&i| board[i] == Tile::Floor && from_start[i] > 2);
    for i in (1..floors.len()).rev() {
        let j = choose(&mut seed, i + 1);
        floors.swap(i, j);
    }
    // Make a shortcut and its alternative as a pair. The tonic is on
    // a stone auto skips, reachable with the snare completely blocked.
    let mut bypass = vec![];
    for &snare in &floors {
        if !walk.contains(&snare) || adjacent(snare, 1).any(|i| i == gate) {
            continue;
        }
        board[snare] = Tile::Wall;
        let alternate = shortest(&board, start, fork, None).and_then(|mut route| {
            route.extend(shortest(&board, fork, gate, None)?);
            Some(route)
        });
        board[snare] = Tile::Floor;
        if let Some(route) = alternate.filter(|r| r.len() <= walk.len() + 8) {
            if let Some(&cache) = route
                .iter()
                .find(|i| floors.contains(i) && !walk.contains(i))
            {
                board[snare] = Tile::Trap;
                board[cache] = Tile::Cache;
                bypass = route;
                break;
            }
        }
    }
    floors.retain(|&i| board[i] == Tile::Floor);

    // Vary the middle while preserving elbow room around the guardian.
    // The fallback still leaves a cache off the main route for a detour.
    let first = 3 + choose(&mut seed, 4);
    let late = walk.len() * 3 / 4;
    let middle = walk.len() / 2;
    let recovery = choose(&mut seed, 3);
    let mut events = vec![
        (Tile::Rat, Some(first)),
        (Tile::Bat, Some(late)),
        (Tile::Spring, (recovery == 0).then_some(middle)),
        (Tile::Rat, (recovery == 1).then_some(middle)),
        (Tile::Bat, None),
        (Tile::Cache, (recovery == 2).then_some(middle)),
        (Tile::Trap, None),
    ];
    if bypass.is_empty() {
        events.extend([(Tile::Cache, None), (Tile::Trap, None)]);
    }
    for (tile, target) in events {
        let at = floors
            .iter()
            .copied()
            .min_by_key(|&i| {
                let when = walk.iter().position(|&cell| cell == i);
                let crowded = dangerous(tile) && adjacent(i, 1).any(|j| dangerous(board[j]));
                let wrong_route = target.is_some() != when.is_some();
                let gap = match (target, when) {
                    (Some(t), Some(p)) => t.abs_diff(p),
                    _ => 0,
                };
                // Keep the side trip free of extra compulsory fights.
                let detour = dangerous(tile) && when.is_none() && bypass.contains(&i);
                (crowded, wrong_route, detour, gap)
            })
            .unwrap();
        board[at] = tile;
        floors.retain(|&i| i != at);
    }
    (board, start, !bypass.is_empty())
}

/// Keep the geography of later floors procedural. An object missed on the
/// authored plan can appear in the next cache. Once claimed or used it can
/// never be generated again in this descent.
pub(super) fn continuation(route: Route, seed: u32, find: Find) -> (Vec<Tile>, usize) {
    let (mut board, start) = generated(seed);
    if !route.gallery() {
        return (board, start);
    }
    if find == Find::Hidden
        && let Some(cache) = board.iter_mut().find(|t| **t == Tile::Cache)
    {
        *cache = Tile::Niche;
    }
    for tile in &mut board {
        *tile = match (route, *tile) {
            (Route::Faluns, Tile::Rat | Tile::Bat) => Tile::Lemur,
            (Route::Faluns, Tile::Trap) => Tile::Rubble,
            (Route::Beauval, Tile::Rat | Tile::Bat) => Tile::Panda,
            (Route::Quay, Tile::Rat | Tile::Bat) => Tile::Audit,
            (Route::Quay, Tile::Trap) => Tile::Cache,
            (Route::Cellar, Tile::Trap) => Tile::Glass,
            (Route::Garden, Tile::Rat) => Tile::Ratroach,
            (Route::Garden, Tile::Trap) => Tile::Spores,
            (Route::Refuge, Tile::Trap) => Tile::Rubble,
            (Route::Piaf | Route::Echo, Tile::Bat) => Tile::Reverb,
            _ => continue,
        };
    }
    (board, start)
}

pub(super) fn layout(route: Route, seed: u32) -> (Vec<Tile>, usize) {
    let key = match route {
        Route::Drift => return generated(seed),
        Route::Bells => "bells",
        Route::Well => "well",
        Route::Cellar => "cellar",
        Route::Garden => "garden",
        Route::Piaf => "piaf",
        Route::Refuge => "refuge",
        Route::Echo => "echo",
        Route::Faluns => "faluns",
        Route::Beauval => "beauval",
        Route::Quay => "quay",
    };
    let rooms: serde_json::Value = serde_json::from_str(ROOMS).expect("Bresme room definitions");
    let mut start = 0;
    let mut board = Vec::with_capacity(CELLS);
    for row in rooms[key].as_array().expect("Bresme room") {
        for ch in row.as_str().unwrap().chars() {
            board.push(match ch {
                'M' => Tile::Lemur,
                'V' => Tile::Panda,
                'Q' => Tile::Audit,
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
                'N' => Tile::Niche,
                'R' => Tile::Ratroach,
                'E' => Tile::Reverb,
                'L' => Tile::Glass,
                'P' => Tile::Spores,
                'D' => Tile::Rubble,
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
    let direct = shortest(
        &run.board,
        run.position,
        goal,
        (!run.auto).then_some(&run.seen),
    )?;
    // A selected snare is an explicit choice. For a distant destination,
    // use a known short bypass if it adds no new fight. No hidden knowledge.
    if !run.auto && !run.board[goal].hazard() && direct.iter().any(|&i| run.board[i].hazard()) {
        let safe: Vec<_> = run
            .seen
            .iter()
            .enumerate()
            .map(|(i, &seen)| {
                seen && !run.board[i].hazard() && (!run.board[i].enemy() || direct.contains(&i))
            })
            .collect();
        if let Some(other) = shortest(&run.board, run.position, goal, Some(&safe))
            .filter(|path| path.len() <= direct.len() + 8)
        {
            return Some(other);
        }
    }
    Some(direct)
}

fn shortest(
    board: &[Tile],
    start: usize,
    goal: usize,
    seen: Option<&[bool]>,
) -> Option<Vec<usize>> {
    if goal >= CELLS || goal == start {
        return None;
    }
    let mut prev = [usize::MAX; CELLS];
    let mut todo = VecDeque::from([start]);
    prev[start] = start;
    while let Some(i) = todo.pop_front() {
        for j in adjacent(i, 1) {
            if prev[j] != usize::MAX
                || seen.is_some_and(|mask| !mask[j])
                || board[j] == Tile::Wall
                || (board[j] == Tile::Gate && j != goal)
            {
                continue;
            }
            prev[j] = i;
            if j == goal {
                let mut path = vec![goal];
                let mut at = i;
                while at != start {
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
    fn most_shortcuts_have_a_rewarding_bypass() {
        let mut pairs = 0;
        let mut first_miss = None;
        for seed in 0..1000 {
            let (mut board, start) = generated(seed);
            let fork = board.iter().position(|&t| t == Tile::Fork).unwrap();
            let gate = board.iter().position(|&t| t == Tile::Gate).unwrap();
            let trip = |board: &[Tile]| {
                let mut route = shortest(board, start, fork, None)?;
                route.extend(shortest(board, fork, gate, None)?);
                Some(route)
            };
            let direct = trip(&board).unwrap();
            let paired = direct.iter().any(|&i| {
                if board[i] != Tile::Trap {
                    return false;
                }
                board[i] = Tile::Wall;
                let other = trip(&board);
                board[i] = Tile::Trap;
                other.is_some_and(|route| {
                    route.len() <= direct.len() + 8
                        && route
                            .iter()
                            .any(|&j| !direct.contains(&j) && board[j] == Tile::Cache)
                })
            });
            if paired {
                pairs += 1;
            } else {
                first_miss.get_or_insert(seed);
            }
        }
        println!("Seeded snare/tonic bypasses {pairs} of 1000, first miss {first_miss:?}");
        assert!(pairs >= 990);
    }

    #[test]
    fn seeded_and_authored_routes_have_no_soft_locks() {
        let mut layouts = std::collections::HashSet::new();
        for (route, seed) in [
            (Route::Bells, 1),
            (Route::Well, 1),
            (Route::Cellar, 1),
            (Route::Garden, 1),
            (Route::Piaf, 1),
            (Route::Refuge, 1),
            (Route::Echo, 1),
            (Route::Faluns, 1),
            (Route::Beauval, 1),
            (Route::Quay, 1),
        ]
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
                    .all(|(i, t)| *t == Tile::Wall || dist[i] < usize::MAX),
                "Unreachable stone in {route:?}, seed {seed}"
            );
            board[gate] = Tile::Wall;
            assert_ne!(distances(&board, start)[fork], usize::MAX);
        }
        assert!(layouts.len() >= 995);
    }
}
