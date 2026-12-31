//! Campaign offline policy for jobs using the shared simulation lifecycle.
use super::Orders;
pub(in crate::simulation::campaign) use crate::simulation::tasks::*;
pub(crate) enum Permission {
    Active,
    Delegated,
}
impl Permission {
    pub(crate) fn allowed(self, offline: bool, orders: Orders) -> bool {
        !offline || matches!(self, Self::Delegated) && orders != Orders::Watch
    }
}
