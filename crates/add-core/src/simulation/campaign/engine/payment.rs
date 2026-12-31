//! A ticket borrows one stock balance for a single action. It cannot be
//! cloned, serialized, reused or held across a tick. Dropping it cancels
//! the reservation without compensation. Check revisions before reserving.
#[must_use]
pub(in crate::simulation::campaign) struct Charge<'a> {
    account: &'a mut u32,
    after: u32,
}
impl<'a> Charge<'a> {
    pub(in crate::simulation::campaign) fn balance(
        stock: u32,
        price: u32,
        floor: u8,
    ) -> Option<u32> {
        stock.checked_sub(price).filter(|n| *n >= u32::from(floor))
    }
    pub(in crate::simulation::campaign) fn reserve(
        account: &'a mut u32,
        price: u32,
        floor: u8,
    ) -> Option<Self> {
        let after = Self::balance(*account, price, floor)?;
        Some(Self { account, after })
    }
    pub(in crate::simulation::campaign) fn settle(self) {
        *self.account = self.after;
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cancellation_and_repricing_leave_no_payment() {
        let mut stock = 8;
        {
            let _pending = Charge::reserve(&mut stock, 4, 4).unwrap();
        }
        assert_eq!(stock, 8);
        assert!(Charge::reserve(&mut stock, 5, 4).is_none());
        assert!(Charge::reserve(&mut stock, u32::MAX, 1).is_none());
        Charge::reserve(&mut stock, 4, 4).unwrap().settle();
        assert!(Charge::reserve(&mut stock, 4, 4).is_none());
        assert_eq!(stock, 4);
    }
}
