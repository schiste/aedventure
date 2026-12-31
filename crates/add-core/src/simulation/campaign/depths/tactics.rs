//! Surface equipment and interior tracks use the same contact outcomes.
//! Their existing clocks, seeded dice and armour slots remain local.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(in crate::simulation::campaign) enum Contact {
    Miss,
    Plate(u16),
    Wound(u16),
}
pub(in crate::simulation::campaign) fn contact(
    hit: bool,
    critical: bool,
    payload: u16,
    plate_left: u16,
    wear: u16,
) -> Contact {
    if !hit {
        Contact::Miss
    } else if plate_left > 0 && !critical {
        Contact::Plate(wear.min(plate_left))
    } else {
        Contact::Wound(payload.saturating_add(u16::from(critical)))
    }
}

#[cfg(test)]
mod tests {
    use super::{Contact::*, contact};
    #[test]
    fn both_tracks_spend_only_remaining_plate_and_a_critical_ignores_it() {
        assert_eq!(contact(false, false, 6, 2, 3), Miss);
        assert_eq!(contact(true, false, 6, 2, 3), Plate(2));
        assert_eq!(contact(true, false, 6, 0, 3), Wound(6));
        assert_eq!(contact(true, true, 6, 2, 3), Wound(7));
    }
}
