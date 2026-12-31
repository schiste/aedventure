// Standalone, dependency-free scale experiment. No production code or save data.
// rustc --edition 2021 --target wasm32-unknown-unknown -C opt-level=3 -C panic=abort --crate-type cdylib experiment.rs -o experiment.wasm
use std::{cell::RefCell, mem::size_of};
const TEAM: usize = 20;
const SHIFTS: u32 = 1020;
#[repr(C)]
#[derive(Default, Clone, Copy)]
struct Person {
    id: u32,
    aptitude: u32,
    tradition: u32,
    technique: u32,
    belief: u32,
    teacher: u32,
    exchanges: u32,
    first_source: u32,
}
impl Person {
    fn rate(&self) -> u32 {
        // Belief about a red hat does not enter the actual production model.
        3 + self.aptitude
            + self.technique.count_ones()
            + ((self.technique & self.tradition) != 0) as u32
    }
}
#[repr(C)]
#[derive(Default, Clone, Copy)]
struct Crew {
    output: u64,
    rate: u32,
    last: u32,
}
impl Crew {
    fn settle(&mut self, through: u32) {
        self.output += self.rate as u64 * (through - self.last) as u64;
        self.last = through;
    }
}
// Small repeatable mixer for workload selection, not a statistical model.
fn choice(mut x: u32) -> u32 {
    x ^= x >> 16;
    x = x.wrapping_mul(0x7feb352d);
    x ^= x >> 15;
    x = x.wrapping_mul(0x846ca68b);
    x ^ (x >> 16)
}
#[derive(Default)]
struct World {
    people: Vec<Person>,
    teams: Vec<Crew>,
    now: u32,
    contacts: u32,
}
impl World {
    fn setup(&mut self, n: usize) {
        assert!(n >= 2 * TEAM && n % TEAM == 0);
        self.now = 0;
        self.contacts = 0;
        self.teams.resize(n / TEAM, Crew::default());
        self.teams.fill(Crew::default());
        self.people.resize(n, Person::default());
        for (i, p) in self.people.iter_mut().enumerate() {
            let x = choice(i as u32 ^ 312876);
            *p = Person {
                id: i as u32,
                aptitude: x % 7,
                tradition: 1 << ((i / TEAM) % 16),
                technique: 1 << ((x >> 8) % 16),
                belief: (x >> 25) & 1,
                first_source: i as u32,
                teacher: u32::MAX,
                exchanges: 0,
            };
            self.teams[i / TEAM].rate += p.rate();
        }
    }
    fn contact(&mut self, g: usize, t: u32) {
        let x = choice((g as u32).wrapping_mul(680719) ^ t.wrapping_mul(0x1f123bb5));
        let a = g * TEAM + (x as usize % TEAM);
        // One encounter in eight draws the mentor from a neighbouring team.
        let other = if x & 4096 != 0 || x & 0x6000 != 0 {
            g
        } else {
            (g + 1) % self.teams.len()
        };
        let b = other * TEAM + (a % TEAM + 1 + ((x >> 8) as usize % (TEAM - 1))) % TEAM;
        let m = self.people[b];
        let p = &mut self.people[a];
        let old = p.rate();
        p.teacher = m.id;
        p.exchanges += 1;
        let bit = 1u32 << ((x >> 18) % 16);
        // Copy one method component; a rare trial can toggle it independently.
        p.technique |= m.technique & bit;
        if x >> 26 == 0 {
            p.technique ^= bit
        }
        if x & 0x800000 != 0 {
            p.belief = m.belief;
            p.first_source = m.first_source
        }
        // An occasional local test corrects the spurious claim.
        if x & 0x0f000000 == 0 {
            p.belief = 0;
            p.first_source = p.id
        }
        self.teams[g].rate = self.teams[g].rate - old + p.rate();
        self.contacts += 1;
    }
    fn advance(&mut self, to: u32, period: u32, fast: bool) {
        assert!(to >= self.now && to <= SHIFTS && period >= 1);
        let count = self.teams.len();
        for t in self.now + 1..=to {
            // At shift end, settle output before the exchange changes a member's rate.
            // Contacts happen in (shift, group ID) order in both implementations.
            let first = (t % period) as usize;
            if fast {
                for g in (first..count).step_by(period as usize) {
                    self.teams[g].settle(t);
                    self.contact(g, t);
                }
            } else {
                for (team, people) in self.teams.iter_mut().zip(self.people.chunks_exact(TEAM)) {
                    team.output += people.iter().map(|p| p.rate() as u64).sum::<u64>();
                    team.last = t;
                }
                for g in (first..count).step_by(period as usize) {
                    self.contact(g, t);
                }
            }
        }
        if fast {
            for group in &mut self.teams {
                group.settle(to)
            }
        }
        self.now = to;
    }
}
thread_local! { static W:RefCell<World> = RefCell::new(World::default()); }
#[no_mangle]
pub extern "C" fn init(n: usize) {
    W.with(|w| w.borrow_mut().setup(n))
}
#[no_mangle]
pub extern "C" fn advance(to: u32, period: u32, fast: u32) {
    W.with(|w| w.borrow_mut().advance(to, period, fast != 0))
}
#[no_mangle]
pub extern "C" fn people() -> usize {
    W.with(|w| w.borrow().people.as_ptr() as usize)
}
#[no_mangle]
pub extern "C" fn teams() -> usize {
    W.with(|w| w.borrow().teams.as_ptr() as usize)
}
#[no_mangle]
pub extern "C" fn person_size() -> usize {
    size_of::<Person>()
}
#[no_mangle]
pub extern "C" fn team_size() -> usize {
    size_of::<Crew>()
}
#[no_mangle]
pub extern "C" fn contacts() -> u32 {
    W.with(|w| w.borrow().contacts)
}
