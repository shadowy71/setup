// Capabilities are independent. Most are reserved until their feature exists.
export const EVENT_PERMISSIONS = [
  ['view_dashboard', 'View dashboard'], ['edit_event', 'Edit event details'],
  ['view_rsvps', 'View RSVPs'], ['manage_rsvps', 'Manage RSVPs'],
  ['manage_referrals', 'Manage referral codes'], ['view_payments', 'View payments'],
  ['manage_payments', 'Manage payment exceptions'], ['manage_checkin', 'Manage check-in'],
  ['export_registrations', 'Export registrations (also requires View RSVPs)'], ['manage_event_access', 'Event access (reserved)'],
];
