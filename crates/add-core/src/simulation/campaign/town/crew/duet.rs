//! A pair has one unsigned story per cycle. Keep only the last inscription
//! per musician and one bit per completed pair. No offline story choices.
use super::*;
#[cfg(test)]
mod tests;

const START: u8 = 3;
const LENGTH: u8 = 8;
const MEAL: u32 = 4;
const SHEETS: u32 = 3;
const BOND: i16 = 10;
const PRACTICE: u8 = 25;

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Story {
    Wristband,
    Needle,
    Spoons,
    Spare,
    SixHours,
    Rock,
    Archive,
    Light,
    Copy,
    Loaf,
    Rota,
    Double,
    School,
    Debate,
    Garden,
}

fn story(a: &Identity, b: &Identity) -> Story {
    use Story::*;
    let family = |name: &str| a.family == name || b.family == name;
    if family("Perez") && family("Lindquist") {
        SixHours
    } else if family("Lefebvre") && family("Ferrand") {
        Rock
    } else if family("Delacroix") && family("Rousseau") {
        Double
    } else if family("Girard") {
        Archive
    } else if family("Bouche") {
        Spare
    } else if family("Martinet") {
        Spoons
    } else if family("Moreau") {
        Rota
    } else if family("Vidal") {
        Copy
    } else if family("Beaumont") {
        School
    } else if family("Brenner") {
        Light
    } else if family("Duval") {
        Loaf
    } else if a.creed.echo(b.creed) == -15 {
        Needle
    } else if a.politics.friction(b.politics) < 0 {
        Debate
    } else if a.family == b.family {
        Wristband
    } else {
        Garden
    }
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum Ending {
    Meal,
    Lesson,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Answer {
    a: u8,
    b: u8,
    story: Story,
    ending: Ending,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Inscription {
    story: Story,
    ending: Ending,
    partner: String,
}

#[derive(Debug, Copy, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Scene {
    a: u8,
    b: u8,
    story: Story,
    played: u8,
    required: u8,
    ending: Option<Ending>,
    left: u8,
    length: u8,
    food: u32,
    notes: u32,
    now: i16,
    repaired: i16,
    practice: u8,
}
impl Scene {
    fn open(&self) -> bool {
        self.played >= START && self.ending.is_none()
    }
    fn contains(&self, x: u8) -> bool {
        self.a == x || self.b == x
    }
}

impl Band {
    pub(super) fn listen(&mut self, i: usize, j: usize) {
        let a = &self.members[i];
        let b = &self.members[j];
        if self.heard[a.id as usize] & (1u32 << b.id) != 0 {
            return;
        }
        let base = a.cooperation(b);
        self.scenes.push(Scene {
            a: a.id,
            b: b.id,
            story: story(a.side(), b.side()),
            played: 0,
            required: START,
            ending: None,
            left: 0,
            length: LENGTH,
            food: MEAL,
            notes: SHEETS,
            now: base,
            repaired: base.max(0) + BOND,
            practice: PRACTICE,
        })
    }

    pub(super) fn forget_duet(&mut self, id: u8) {
        self.scenes.retain(|d| !d.contains(id));
    }

    pub(in crate::simulation::campaign::town) fn rehearse(&mut self, journey: Option<u32>) {
        if self.scenes.is_empty() {
            return;
        }
        let musician = |id| self.members.iter().find(|p| p.id == id);
        for d in &mut self.scenes {
            let (Some(a), Some(b)) = (musician(d.a), musician(d.b)) else {
                continue;
            };
            if a.partner != Some(d.b) || b.partner != Some(d.a) {
                continue;
            }
            if let Some(job) = journey {
                // A joint full return can start their conversation. A
                // callback never does. Their promised shifts stay intact.
                if a.trip == Some(job) && b.trip == Some(job) {
                    d.played = START;
                }
                continue;
            }
            if !a.free() || !b.free() || a.post != b.post || a.post == Post::Reserve {
                continue;
            }
            match d.ending {
                None => d.played = d.played.saturating_add(1).min(START),
                Some(Ending::Lesson) if a.post != Post::Crystal => {}
                _ => d.left = d.left.saturating_sub(1),
            }
        }
    }

    pub(super) fn improved(&self, p: &Person, partner: Option<&Person>) -> (i16, u8) {
        let Some(q) = partner else { return (0, 0) };
        let norm = p.cooperation(q);
        let Some(d) = self
            .scenes
            .iter()
            .find(|d| d.left > 0 && d.contains(p.id) && d.contains(q.id))
        else {
            return (norm, 0);
        };
        match d.ending {
            Some(Ending::Meal) => (d.repaired, 0),
            Some(Ending::Lesson) if p.post == Post::Crystal => (norm, PRACTICE),
            _ => (norm, 0),
        }
    }
}

pub(super) fn answer(t: &mut Town, decision: Answer) -> bool {
    let band = &mut t.band;
    let (Some(a), Some(b)) = (band.free(decision.a), band.free(decision.b)) else {
        return false;
    };
    if band.members[a].partner != Some(decision.b)
        || band.members[b].partner != Some(decision.a)
        || a == b
    {
        return false;
    }
    let Some(d) = band
        .scenes
        .iter_mut()
        .find(|d| d.a == decision.a && d.b == decision.b && d.story == decision.story && d.open())
    else {
        return false;
    };
    match decision.ending {
        Ending::Meal if t.food >= MEAL => t.food -= MEAL,
        Ending::Lesson if t.notes >= SHEETS => t.notes -= SHEETS,
        _ => return false,
    }
    d.ending = Some(decision.ending);
    d.left = LENGTH;
    for (i, j) in [(a, b), (b, a)] {
        let id = band.members[i].id;
        let other = &band.members[j];
        band.heard[id as usize] |= 1u32 << other.id;
        band.members[i].story = Some(Inscription {
            story: decision.story,
            ending: decision.ending,
            partner: format!("{} {}", other.voice.name, other.voice.family),
        });
    }
    true
}
