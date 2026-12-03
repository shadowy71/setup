/**
 * Campus+ — central configuration.
 *
 * Every shared limit, enum and controlled vocabulary lives here so components,
 * server actions and database defaults never drift apart. Values whose operative
 * enforcement lives in the database (e.g. text lengths) are documented next to
 * the SQL that mirrors them (see database/migrations/100_platform_settings.sql).
 *
 * @see docs/ARCHITECTURE.md
 */

/* -------------------------------------------------------------------------- */
/* Platform                                                                    */
/* -------------------------------------------------------------------------- */

export const PLATFORM = {
  name: process.env.NEXT_PUBLIC_PLATFORM_NAME || 'Campus+',
  collegeName: process.env.NEXT_PUBLIC_COLLEGE_NAME || 'PCCOE',
  tagline: 'An unofficial digital layer for campus life.',
};

/** Institutional domains. Server-side env override, database is the authority. */
export const DEFAULT_ALLOWED_EMAIL_DOMAINS = (
  process.env.CAMPUS_ALLOWED_EMAIL_DOMAINS || 'pccoepune.org'
)
  .split(',')
  .map((d) => d.trim().toLowerCase())
  .filter(Boolean);

/* -------------------------------------------------------------------------- */
/* Text limits (mirrored by CHECK constraints in migration 100)                */
/* -------------------------------------------------------------------------- */

export const LIMITS = {
  username: { min: 3, max: 24 },
  displayName: { min: 2, max: 60 },
  bio: { max: 280 },

  /* An external account's own institution, typed by hand: there is no list to
   * pick from, because the visitor is not at the college this platform serves. */
  collegeName: { min: 2, max: 120 },

  post: { min: 1, max: 2000 },
  comment: { min: 1, max: 1000 },
  message: { min: 1, max: 2000 },
  mentionNote: { max: 500 },

  community: { name: { min: 3, max: 60 }, description: { max: 500 } },
  club: { name: { min: 3, max: 80 }, description: { max: 1000 }, category: { max: 40 } },
  studyGroup: { name: { min: 3, max: 80 }, description: { max: 600 } },

  listing: {
    title: { min: 3, max: 120 },
    description: { max: 1500 },
    location: { max: 120 },
  },
  gig: {
    title: { min: 3, max: 120 },
    description: { max: 1500 },
    skill: { max: 40 },
    maxSkills: 12,
    compensation: { max: 120 },
    availability: { max: 200 },
    contact: { max: 300 },
    deadlineDays: 180,
  },
  deal: { title: { min: 3, max: 120 }, description: { max: 1000 } },

  event: { title: { min: 3, max: 140 }, description: { max: 2000 }, location: { max: 140 } },
  notice: { title: { min: 3, max: 140 }, body: { max: 4000 } },

  resource: { title: { min: 3, max: 140 }, description: { max: 1000 } },
  opportunity: { title: { min: 3, max: 140 }, description: { max: 2000 } },
  project: { title: { min: 3, max: 140 }, description: { max: 2000 } },

  lostFound: { title: { min: 3, max: 140 }, description: { max: 1000 } },
  housing: { title: { min: 3, max: 140 }, description: { max: 1000 } },
  ride: { description: { max: 800 } },

  poll: { question: { min: 5, max: 240 }, option: { min: 1, max: 120 }, minOptions: 2, maxOptions: 10 },

  studyPost: {
    title: { min: 3, max: 140 },
    description: { min: 10, max: 1500 },
    subject: { min: 2, max: 120 },
    context: { max: 200 },
  },

  report: { details: { max: 1000 } },
  moderationNote: { max: 1000 },

  campusContent: { title: { min: 3, max: 140 }, body: { max: 4000 } },
};

/** Query / pagination limits — the UI never loads a whole table. */
export const PAGE_SIZE = {
  default: 20,
  feed: 20,
  comments: 30,
  messages: 40,
  notifications: 30,
  search: 20,
  admin: 50,
  max: 100,
};

/**
 * Home's feed page size — a *page*, not a window.
 *
 * Home used to stop at ten entries, enforced twice: the request asked for ten, and the browser
 * cache re-truncated whatever came back. That truncation is gone; ten is what remains of the old
 * number, now as the size of a *request* rather than a limit on what may be seen. A page is a
 * screenful, so the first paint costs exactly what it used to and "Show more" adds another ten to
 * what is already on screen — nothing slices the list afterwards, and the reader can keep tapping.
 *
 * `campus_feed()` clamps `p_limit` to at most 50 (`least(greatest(coalesce(p_limit, 20), 1), 50)`),
 * so ten sits well inside what the database is willing to answer. `tests/home-feed-pages.test.js`
 * pins the constant against that clamp on purpose: a page size the SQL rounds down would make Home
 * look like a feed that ended early rather than one being paged, so raising this past the clamp
 * without a migration fails there.
 */
export const HOME_FEED_PAGE_SIZE = 10;
/**
 * How deep one reader may page before Home stops offering more.
 *
 * A bound on `offset`, not on what is visible: an offset costs the database the same walk either
 * way, and fifty pages of ten is far past anything a student scrolls through on a phone. Past it
 * the control disappears rather than claiming there is nothing older.
 */
export const HOME_FEED_MAX_OFFSET = 500;
/**
 * Maximum loaded post IDs checked in one feed reconciliation. This covers the
 * supported paging depth plus one page of accepted writes; no feed bodies or
 * other cached payload fields are sent back to the server.
 */
export const HOME_FEED_RECONCILE_LIMIT = HOME_FEED_MAX_OFFSET + HOME_FEED_PAGE_SIZE;

/* -------------------------------------------------------------------------- */
/* Username                                                                    */
/* -------------------------------------------------------------------------- */

export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

/** Names that cannot be claimed: platform identity, roles and reserved paths. */
export const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'superadmin', 'super_admin', 'moderator', 'mod', 'staff',
  'root', 'system', 'support', 'help', 'campus', 'campusplus', 'campus_plus', 'official',
  'pccoe', 'college', 'security', 'billing', 'null', 'undefined', 'anonymous', 'anon',
  'you', 'me', 'everyone', 'here', 'random', 'bot', 'api', 'www', 'mail', 'smtp',
  'login', 'signup', 'signin', 'logout', 'register', 'settings', 'account', 'profile',
  'home', 'explore', 'market', 'communities', 'chat', 'admin_panel', 'moderator_panel',
]);

/* -------------------------------------------------------------------------- */
/* Roles & permissions                                                         */
/* -------------------------------------------------------------------------- */

export const ROLES = {
  visitor: 'visitor',
  external_contributor: 'external_contributor',
  student: 'student',
  moderator: 'moderator',
  admin: 'admin',
  super_admin: 'super_admin',
};

/**
 * Ascending authority. `visitor` sits below `student` because an external
 * account that has been granted publishing rights is still not an
 * institutional member — and because `grant_role()` refuses to hand out a role
 * ranked at or above the granter's own rank, so an ordinary administrator can
 * grant Visitor/External Contributor without any special case.
 */
export const ROLE_ORDER = ['visitor', 'external_contributor', 'student', 'moderator', 'admin', 'super_admin'];

/** Roles that represent institutional membership rather than added authority. */
export const BASELINE_ROLES = ['visitor', 'student'];

/** Roles an administrator may grant to an *external* account. */
export const EXTERNAL_GRANTABLE_ROLES = ['external_contributor'];

/**
 * How an external account's standing is described.
 *
 * `visitor` and `external_contributor` are not two grades of the same thing:
 *
 *   - `visitor` is the *account type's* baseline. Every external account holds
 *     it from the signup trigger, it is read-only plus profile and reporting,
 *     and it is never granted or revoked by a human.
 *   - `external_contributor` is an *entitlement* a person decides to give one
 *     account, telling the product "this outside person may publish". It is
 *     independent of `visitor_permission_grants`, which is the per-capability
 *     mechanism; the two are both gated on the account being external.
 *
 * The database is the authority (`external_standing()`); these strings mirror it
 * so components do not re-derive the rule from a role array.
 */
export const EXTERNAL_STANDINGS = {
  read_only_visitor: {
    key: 'read_only_visitor',
    label: 'Visitor',
    description: 'Read-only. No publishing rights have been given to this account.',
  },
  permitted_visitor: {
    key: 'permitted_visitor',
    label: 'Permitted visitor',
    description: 'Read-only baseline, plus specific publishing permissions granted to this account.',
  },
  contributor: {
    key: 'contributor',
    label: 'External Contributor',
    description: 'An outside person an administrator has allowed to publish Campus+ content.',
  },
  institutional: {
    key: 'institutional',
    label: 'Institutional',
    description: 'A member of the college this platform serves.',
  },
};

/** Standings that describe an external account. */
export const EXTERNAL_STANDING_KEYS = ['read_only_visitor', 'permitted_visitor', 'contributor'];

export const ROLE_LABELS = {
  visitor: 'Visitor',
  external_contributor: 'External Contributor',
  student: 'Student',
  moderator: 'Moderator',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

/**
 * Account classification — which institution, if any, an account belongs to.
 *
 * Deliberately separate from roles: roles decide what an account may do,
 * `accountType` records what it is. Granting a visitor permission to publish
 * never changes this, and it is never derived from anything the browser sends.
 */
export const ACCOUNT_TYPES = {
  student: 'student',
  visitor: 'visitor',
};

export const ACCOUNT_TYPE_LABELS = {
  student: 'Student',
  visitor: 'Visitor',
};

/**
 * The permission catalogue. This is the single source of truth for the
 * *shape* of authorization; the database owns the *assignment*
 * (roles → role_permissions → user_roles). Seeded into migration 002 and kept
 * in sync by migration 100's `sync_permission_catalog()`.
 */
export const PERMISSIONS = [
  // --- student baseline -----------------------------------------------------
  { key: 'create_posts', label: 'Create posts', group: 'Social', description: 'Publish text posts and discussions.' },
  { key: 'create_comments', label: 'Create comments', group: 'Social', description: 'Comment on posts and listings.' },
  { key: 'react_content', label: 'React to content', group: 'Social', description: 'React to posts, comments and replies.' },
  { key: 'create_polls', label: 'Create polls', group: 'Social', description: 'Publish text polls.' },
  { key: 'send_messages', label: 'Send messages', group: 'Messaging', description: 'Start and reply to direct conversations.' },
  { key: 'use_random_chat', label: 'Use Random', group: 'Messaging', description: 'Join the anonymous Random queue.' },
  { key: 'use_gifs', label: 'Use GIFs', group: 'Content', description: 'Attach KLIPY GIFs to allowed surfaces.' },
  { key: 'create_communities', label: 'Create communities', group: 'Communities', description: 'Create ordinary communities and study groups; official clubs require review.' },
  { key: 'create_marketplace_listing', label: 'Create marketplace listings', group: 'Marketplace', description: 'Publish listings, gigs and free items.' },
  { key: 'create_gigs', label: 'Create gigs', group: 'Marketplace', description: 'Publish student service gigs.' },
  { key: 'create_housing_post', label: 'Create housing posts', group: 'Marketplace', description: 'Publish roommate/housing posts.' },
  { key: 'create_ride_post', label: 'Create ride posts', group: 'Marketplace', description: 'Publish ride/carpool posts.' },
  { key: 'submit_resources', label: 'Submit resources', group: 'Campus', description: 'Submit academic resource links and notes.' },
  { key: 'submit_opportunities', label: 'Submit opportunities', group: 'Campus', description: 'Submit community opportunities (clearly marked as community-submitted).' },
  { key: 'create_projects', label: 'Create projects', group: 'Campus', description: 'Publish project showcase entries.' },
  { key: 'create_lost_found', label: 'Create lost & found posts', group: 'Campus', description: 'Report lost or found items.' },
  { key: 'create_team_posts', label: 'Create team posts', group: 'Campus', description: 'Post team-finder requests.' },
  { key: 'create_study_posts', label: 'Create study partner posts', group: 'Campus', description: 'Publish opt-in study partner requests.' },
  { key: 'submit_events', label: 'Submit events', group: 'Campus', description: 'Submit community events for staff review (never published as official).' },
  { key: 'rsvp_events', label: 'RSVP to events', group: 'Campus', description: 'Register for campus events.' },
  { key: 'join_clubs', label: 'Join clubs', group: 'Campus', description: 'Join club pages.' },
  { key: 'report_content', label: 'Report content', group: 'Safety', description: 'Report users and content for review.' },
  { key: 'block_users', label: 'Block users', group: 'Safety', description: 'Block other students.' },
  { key: 'rate_users', label: 'Rate marketplace interactions', group: 'Marketplace', description: 'Leave buyer/seller ratings.' },
  { key: 'manage_own_profile', label: 'Manage own profile', group: 'Account', description: 'Edit profile, username and settings.' },
  { key: 'manage_own_content', label: 'Manage own content', group: 'Account', description: 'Edit or delete content they authored.' },

  // --- moderator ------------------------------------------------------------
  { key: 'review_reports', label: 'Review reports', group: 'Moderation', description: 'Open and triage the report queue.' },
  { key: 'remove_posts', label: 'Moderate posts', group: 'Moderation', description: 'Hide or remove posts and discussions.' },
  { key: 'remove_comments', label: 'Moderate comments', group: 'Moderation', description: 'Hide or remove comments.' },
  { key: 'moderate_marketplace', label: 'Moderate marketplace', group: 'Moderation', description: 'Hide, remove or flag marketplace listings and gigs.' },
  { key: 'moderate_communities', label: 'Moderate communities', group: 'Moderation', description: 'Moderate community content and membership.' },
  { key: 'moderate_random', label: 'Moderate Random reports', group: 'Moderation', description: 'Review reported anonymous sessions.' },
  { key: 'view_random_sessions', label: 'View Random session identities', group: 'Moderation', description: 'Sensitive: unmask participants of a reported Random session. Every access is audited.' },
  { key: 'suspend_users', label: 'Suspend users', group: 'Moderation', description: 'Temporarily suspend or ban accounts.' },
  { key: 'warn_users', label: 'Warn users', group: 'Moderation', description: 'Issue recorded warnings.' },
  { key: 'create_moderation_notes', label: 'Create moderation notes', group: 'Moderation', description: 'Attach internal notes to reports and users.' },
  { key: 'manage_events', label: 'Manage official events', group: 'Official Content', description: 'Create, edit and publish official campus events.' },
  { key: 'manage_notices', label: 'Manage noticeboard', group: 'Official Content', description: 'Publish and edit official notices.' },
  { key: 'manage_official_content', label: 'Manage official campus content', group: 'Official Content', description: 'Directory, services, calendar, transport, cafeteria, forms, help hub, locations.' },
  { key: 'manage_clubs', label: 'Manage clubs', group: 'Official Content', description: 'Create and configure club pages.' },
  { key: 'manage_deals', label: 'Manage campus deals', group: 'Official Content', description: 'Publish official campus deals.' },
  { key: 'view_moderation_logs', label: 'View moderation history', group: 'Moderation', description: 'Read moderation actions and their outcomes.' },
  { key: 'approve_marketplace', label: 'Approve marketplace listings', group: 'Moderation', description: 'Approve listings when pre-publication moderation is enabled.' },

  // --- admin ----------------------------------------------------------------
  { key: 'manage_users', label: 'Manage users', group: 'Administration', description: 'Inspect and manage student accounts.' },
  { key: 'manage_roles', label: 'Manage roles', group: 'Administration', description: 'Create roles and change role definitions.' },
  { key: 'manage_permissions', label: 'Manage permissions', group: 'Administration', description: 'Assign permissions to roles.' },
  { key: 'assign_roles', label: 'Assign roles to users', group: 'Administration', description: 'Grant or revoke moderator/admin roles.' },
  { key: 'manage_categories', label: 'Manage categories', group: 'Administration', description: 'Edit marketplace and content categories.' },
  { key: 'manage_platform_settings', label: 'Manage platform settings', group: 'Administration', description: 'Change platform-wide configuration values.' },
  { key: 'manage_feature_flags', label: 'Manage feature flags', group: 'Administration', description: 'Enable or disable product modules.' },
  { key: 'view_audit_logs', label: 'View audit logs', group: 'Administration', description: 'Read the administrative audit trail.' },
  { key: 'moderate_all', label: 'Full moderation authority', group: 'Administration', description: 'Act on any content regardless of module.' },

  // --- super admin ----------------------------------------------------------
  { key: 'manage_colleges', label: 'Manage colleges', group: 'Platform', description: 'Configure institutions and their email domains.' },
  { key: 'manage_role_authority', label: 'Configure role authority', group: 'Platform', description: 'Grant administrative permissions to other roles.' },
  { key: 'view_admin_overview', label: 'View admin overview', group: 'Platform', description: 'Read operational counters in the admin dashboard.' },
  { key: 'manage_backups', label: 'Manage encrypted Drive backups', group: 'Platform', description: 'Connect the admin-only Drive account, view backup health and authorize manual runs or retries.' },
];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);
export const PERMISSION_KEY_SET = new Set(PERMISSION_KEYS);
export const PERMISSION_GROUPS = [...new Set(PERMISSIONS.map((p) => p.group))];

/**
 * Permissions held by the baseline Student role. Kept explicit (not "all of
 * group Social") so a future role can be composed without surprises.
 */
/**
 * Everything a Visitor may do by default: read publicly-visible content (which
 * needs no permission — it is the RLS baseline for any signed-in account), look
 * after its own profile, and report abuse.
 *
 * This is an allow-list on purpose. Every content-creation permission is absent,
 * so a permission added to the catalogue in future is NOT granted to visitors
 * by accident. Database migration 080 seeds the same list and then deletes
 * anything outside it, so the two cannot drift.
 */
export const DEFAULT_VISITOR_PERMISSIONS = ['manage_own_profile', 'report_content'];

/**
 * External Contributor starts with nothing: an administrator grants exactly
 * the capabilities one external account needs (post but not comment, and so
 * on). It exists so that can be done without ever granting the Student role.
 */
export const DEFAULT_EXTERNAL_CONTRIBUTOR_PERMISSIONS = [];

export const DEFAULT_STUDENT_PERMISSIONS = [
  'create_posts', 'create_comments', 'react_content', 'create_polls',
  'send_messages', 'use_random_chat', 'use_gifs',
  'create_communities', 'create_marketplace_listing', 'create_gigs',
  'create_housing_post', 'create_ride_post',
  'submit_resources', 'submit_opportunities', 'create_projects',
  'create_lost_found', 'create_team_posts', 'create_study_posts', 'submit_events',
  'rsvp_events', 'join_clubs',
  'report_content', 'block_users', 'rate_users',
  'manage_own_profile', 'manage_own_content',
];

export const DEFAULT_MODERATOR_PERMISSIONS = [
  ...DEFAULT_STUDENT_PERMISSIONS,
  'review_reports', 'remove_posts', 'remove_comments', 'moderate_marketplace',
  'moderate_communities', 'moderate_random', 'suspend_users', 'warn_users',
  'create_moderation_notes', 'manage_events', 'manage_notices',
  'view_moderation_logs', 'approve_marketplace',
];

export const DEFAULT_ADMIN_PERMISSIONS = [
  ...DEFAULT_MODERATOR_PERMISSIONS,
  'view_random_sessions', 'manage_official_content', 'manage_clubs', 'manage_deals',
  'manage_users', 'manage_roles', 'manage_permissions', 'assign_roles',
  'manage_categories', 'manage_platform_settings', 'manage_feature_flags',
  'view_audit_logs', 'moderate_all', 'view_admin_overview',
];

export const DEFAULT_SUPER_ADMIN_PERMISSIONS = [
  ...DEFAULT_ADMIN_PERMISSIONS,
  'manage_colleges', 'manage_role_authority', 'manage_backups',
];

/* -------------------------------------------------------------------------- */
/* Controlled vocabularies                                                     */
/* -------------------------------------------------------------------------- */

export const ACCOUNT_STATUS = ['active', 'suspended', 'banned', 'deactivated', 'deleted', 'pending'];

export const CONTENT_STATUS = ['published', 'hidden', 'removed', 'pending', 'draft', 'archived', 'deleted'];

export const VISIBILITY = ['public', 'campus', 'community', 'private'];

export const REPORT_STATUS = ['pending', 'reviewing', 'resolved', 'dismissed'];

export const REPORT_TARGET_TYPES = [
  'user', 'post', 'comment', 'message', 'conversation', 'community',
  'marketplace_listing', 'gig', 'deal', 'event', 'club', 'resource',
  'opportunity', 'project', 'lost_found', 'housing_post', 'ride_post',
  'random_session', 'poll',
];

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or advertising' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'hate', label: 'Hate speech' },
  { value: 'nudity', label: 'Sexual or nude content' },
  { value: 'violence', label: 'Violence or threats' },
  { value: 'scam', label: 'Scam or fraud' },
  { value: 'misinformation', label: 'Misinformation' },
  { value: 'impersonation', label: 'Impersonation' },
  { value: 'academic_dishonesty', label: 'Academic dishonesty' },
  { value: 'privacy', label: 'Privacy violation' },
  { value: 'other', label: 'Something else' },
];

export const MODERATION_ACTIONS = [
  'dismiss_report', 'note', 'warn', 'hide_content', 'remove_content',
  'restore_content', 'approve_content', 'suspend_user', 'unsuspend_user',
  'ban_user', 'unban_user', 'resolve_report', 'reassign_report',
  'lock_thread', 'unlock_thread', 'remove_message', 'end_random_session',
];

export const MODERATION_TARGET_TYPES = [
  'post', 'comment', 'marketplace_listing', 'gig', 'community', 'club',
  'project', 'lost_found', 'housing_post', 'ride_post',
];

/** Verbs understood by `moderate_content()` / `resolve_report()`. */
export const MODERATION_VERBS = ['hide', 'remove', 'restore', 'approve', 'reject', 'pin', 'unpin'];

export const NOTIFICATION_TYPES = [
  'dm_new', 'mention', 'comment', 'reply', 'reaction',
  'marketplace_message', 'marketplace_status', 'marketplace_rating',
  'event_update', 'event_reminder', 'community_activity', 'club_activity',
  'moderation_notice', 'report_result', 'system',
];

export const MARKETPLACE_CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like_new', label: 'Like new' },
  { value: 'good', label: 'Good' },
  { value: 'fair', label: 'Fair' },
  { value: 'used', label: 'Used' },
  { value: 'for_parts', label: 'For parts' },
  { value: 'not_applicable', label: 'Not applicable' },
];

export const LISTING_STATUS = ['pending', 'active', 'reserved', 'sold', 'hidden', 'removed', 'rejected', 'expired'];

export const NOTICE_CATEGORIES = [
  { value: 'important', label: 'Important' },
  { value: 'academic', label: 'Academic' },
  { value: 'event', label: 'Event' },
  { value: 'opportunity', label: 'Opportunity' },
  { value: 'general', label: 'General' },
];

export const SOURCE_KIND = {
  official: 'official',
  community: 'community',
};

export const BRANCHES = [
  'Computer Engineering',
  'Information Technology',
  'Electronics & Telecommunication',
  'Mechanical Engineering',
  'Civil Engineering',
  'AI & ML',
  'Electrical Engineering',
  'Other',
];

export const YEARS = ['First Year', 'Second Year', 'Third Year', 'Final Year'];

/* Study years an *external* account may claim. Same list, but the meaning is
 * different: a visitor is telling us what year they are in at their own
 * institution, which is why the onboarding question asks for year and college
 * name together. Kept as a separate export so the visitor form never silently
 * inherits a change meant for students. */
export const VISITOR_YEARS = YEARS;

/* Student divisions, stored as the single letter. Optional everywhere it is
 * used: forms offer an empty "not specified" choice and validation allows it
 * (required: false). The database column is plain text with no CHECK list, so
 * widening this constant is the whole change — existing rows keep working. */
export const DIVISIONS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I',
  'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R',
];

export const RESOURCE_TYPES = [
  { value: 'notes', label: 'Notes' },
  { value: 'reference', label: 'Reference / textbook link' },
  { value: 'video', label: 'Video lectures (external)' },
  { value: 'paper', label: 'Previous papers' },
  { value: 'tool', label: 'Tool / practice site' },
  { value: 'other', label: 'Other' },
];

export const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];

/* Study Partner Finder: explicit opt-in requests, coarse availability only. No
 * personal calendars, exact schedules, locations or presence — ever. */
export const STUDY_PURPOSES = [
  { value: 'subject_study', label: 'Subject study' },
  { value: 'exam_prep', label: 'Exam preparation' },
  { value: 'collaboration', label: 'Academic / project collaboration' },
];

export const STUDY_MODES = [
  { value: 'oncampus', label: 'On-campus' },
  { value: 'online', label: 'Online' },
  { value: 'either', label: 'Either' },
];

export const STUDY_AVAILABILITY = [
  { value: 'weekday_morning', label: 'Weekday mornings' },
  { value: 'weekday_afternoon', label: 'Weekday afternoons' },
  { value: 'weekday_evening', label: 'Weekday evenings' },
  { value: 'weekend', label: 'Weekends' },
  { value: 'flexible', label: 'Flexible' },
];

/* Campus activity calendar: additive event categories (column is nullable). */
export const EVENT_CATEGORIES = [
  { value: 'academic', label: 'Academic' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'sports', label: 'Sports' },
  { value: 'technical', label: 'Technical' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'club', label: 'Club activity' },
  { value: 'placement', label: 'Placements & careers' },
  { value: 'other', label: 'Other' },
];

/* Opportunity board: discovery categories (column is nullable). Team formation,
 * club recruitment and gigs link to their authoritative surfaces instead of
 * duplicating data. */
export const OPPORTUNITY_CATEGORIES = [
  { value: 'internship', label: 'Internship' },
  { value: 'program', label: 'Program' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'competition', label: 'Competition' },
  { value: 'scholarship', label: 'Scholarship' },
  { value: 'collaboration', label: 'Project collaboration' },
  { value: 'club_recruitment', label: 'Club recruitment' },
  { value: 'gig', label: 'Student gig' },
  { value: 'other', label: 'Other' },
];

/* Gigs: the poster controls the lifecycle; moderators control `status`. */
export const GIG_STATES = [
  { value: 'open', label: 'Open', tone: 'success', description: 'Accepting applications' },
  { value: 'closed', label: 'Closed', tone: 'warning', description: 'No longer accepting applications' },
  { value: 'completed', label: 'Completed', tone: 'neutral', description: 'Work finished' },
];

export const GIG_STATE_LABELS = Object.fromEntries(GIG_STATES.map((state) => [state.value, state.label]));

export const GIG_PAYMENT_TYPES = [
  { value: 'paid', label: 'Paid' },
  { value: 'unpaid', label: 'Unpaid' },
];

export const GIG_SORTS = [
  { value: 'newest', label: 'Newest' },
  { value: 'deadline', label: 'Closing soon' },
  { value: 'payment', label: 'Paid first' },
];

/* Club discovery categories — the six the campus actually runs. */
export const CLUB_CATEGORIES = [
  { value: 'Technical', label: 'Technical', icon: 'sparkle' },
  { value: 'Cultural', label: 'Cultural', icon: 'star' },
  { value: 'Sports', label: 'Sports', icon: 'trend' },
  { value: 'Arts', label: 'Arts', icon: 'image' },
  { value: 'Entrepreneurship', label: 'Entrepreneurship', icon: 'briefcase' },
  { value: 'Social', label: 'Social', icon: 'users' },
];

export const CLUB_CATEGORY_VALUES = CLUB_CATEGORIES.map((category) => category.value);

/** Organization type describes the organization; the six categories drive discovery. */
export const CLUB_ORGANIZATION_TYPES = [
  { value: 'collegiate_team', label: 'Collegiate team' },
  { value: 'technical_club', label: 'Technical club' },
  { value: 'computing_community', label: 'Computing community' },
  { value: 'department_association', label: 'Department association' },
  { value: 'professional_chapter', label: 'Professional chapter' },
  { value: 'creative_group', label: 'Creative or cultural group' },
  { value: 'service_organization', label: 'Service organization' },
  { value: 'sports_group', label: 'Games and sports group' },
  { value: 'platform_community', label: 'Campus+ community' },
];
export const CLUB_ORGANIZATION_TYPE_VALUES = CLUB_ORGANIZATION_TYPES.map((type) => type.value);
export const CLUB_ORGANIZATION_TYPE_LABELS = Object.fromEntries(
  CLUB_ORGANIZATION_TYPES.map((type) => [type.value, type.label]),
);

export const CLUB_REQUEST_STATUSES = ['pending', 'approved', 'rejected', 'withdrawn'];
export const CLUB_MANAGE_VIEWS = [
  { value: 'overview', label: 'Dashboard', icon: 'home' },
  { value: 'feed', label: 'Posts & feed', icon: 'megaphone' },
  { value: 'members', label: 'Members & requests', icon: 'users' },
  { value: 'analytics', label: 'Analytics', icon: 'trend' },
  { value: 'activity', label: 'Activity', icon: 'history' },
  { value: 'inbox', label: 'Inbox', icon: 'inbox' },
  { value: 'events', label: 'Events', icon: 'calendar' },
  { value: 'opportunities', label: 'Opportunities', icon: 'briefcase' },
  { value: 'settings', label: 'Settings', icon: 'settings' },
];
export const CLUB_DIRECTORY_STATES = [
  { value: 'all', label: 'All membership states' },
  { value: 'joined', label: 'My clubs' },
  { value: 'pending', label: 'Join requested' },
  { value: 'recruiting', label: 'Recruiting' },
  { value: 'unassigned', label: 'Admin assignment needed' },
];

export const CLUB_SORTS = [
  { value: 'members', label: 'Most members' },
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'A–Z' },
  { value: 'attention', label: 'Admin assignment needed' },
];

export const EVENT_STATUS = ['draft', 'published', 'cancelled', 'completed', 'archived'];
export const RSVP_STATUS = ['going', 'interested', 'not_going', 'waitlist'];

export const ACHIEVEMENTS = [
  { key: 'early_contributor', label: 'Early Contributor', description: 'Published one of the first posts on Campus+.', rule: 'posts_count >= 1 (first 100 members)' },
  { key: 'community_builder', label: 'Community Builder', description: 'Created a community that has members.', rule: 'communities_created >= 1' },
  { key: 'helpful_member', label: 'Helpful Member', description: 'Received 10 reactions on comments.', rule: 'comment_reactions_received >= 10' },
  { key: 'event_participant', label: 'Event Participant', description: 'RSVPed to a campus event.', rule: 'event_rsvps >= 1' },
  { key: 'marketplace_seller', label: 'Marketplace Seller', description: 'Completed a marketplace listing as seller.', rule: 'listings_sold >= 1' },
  { key: 'project_showcase_contributor', label: 'Project Showcase Contributor', description: 'Published a project to the showcase.', rule: 'projects_published >= 1' },
];

/* -------------------------------------------------------------------------- */
/* Feature flags — defaults, mirrored by the feature_flags table               */
/* -------------------------------------------------------------------------- */

export const FEATURE_FLAGS = [
  { key: 'feed', label: 'Campus feed', description: 'Home timeline, posts, comments and reactions.', group: 'social', enabled: true },
  { key: 'discussions', label: 'Discussions', description: 'Question/answer style text discussions.', group: 'social', enabled: true },
  { key: 'polls', label: 'Polls', description: 'Text polls with single-choice voting.', group: 'social', enabled: true },
  { key: 'communities', label: 'Communities', description: 'Communities, membership and group discussions.', group: 'social', enabled: true },
  { key: 'group_chat', label: 'Group chat', description: 'Community/study-group chat rooms.', group: 'social', enabled: true },
  { key: 'direct_messages', label: 'Direct messages', description: 'One-to-one conversations.', group: 'messaging', enabled: true },
  { key: 'gifs', label: 'GIFs', description: 'KLIPY-backed GIF search inside text surfaces.', group: 'messaging', enabled: true },
  // Random Chat has been withdrawn from the product: no nav link, no /random
  // route, no composer. The row stays in the admin flags list for historical
  // accuracy, but nothing currently reads it to gate anything (the feature's
  // real gate was always the `use_random_chat` permission and the page itself —
  // the page no longer exists). The tables, RPCs, RLS policies and the
  // moderator "Random reports" queue are all intentionally kept: existing data
  // is preserved and staff can still review and resolve reports already filed
  // against past sessions.
  { key: 'random_chat', label: 'Random (retired — no UI entry point)', description: 'Anonymous paired conversations between verified students. Removed from navigation; data and moderation tools are retained.', group: 'messaging', enabled: false },
  { key: 'marketplace', label: 'Marketplace', description: 'Student listings, categories and seller contact.', group: 'market', enabled: true },
  { key: 'marketplace_images', label: 'Marketplace images', description: 'Allow entitled users to attach images to marketplace listings.', group: 'market', enabled: false },
  { key: 'gigs', label: 'Campus gigs', description: 'Student service gig board.', group: 'market', enabled: true },
  { key: 'free_stuff', label: 'Free stuff', description: 'Give-away listings.', group: 'market', enabled: true },
  { key: 'deals', label: 'Campus deals', description: 'Official moderator-managed deals.', group: 'market', enabled: true },
  { key: 'housing', label: 'Roommates & housing', description: 'Text housing board.', group: 'market', enabled: true },
  { key: 'rides', label: 'Rides & carpool', description: 'Ride coordination board.', group: 'market', enabled: true },
  { key: 'events', label: 'Events', description: 'Official events and RSVPs.', group: 'campus', enabled: true },
  { key: 'clubs', label: 'Clubs', description: 'Club pages and membership.', group: 'campus', enabled: true },
  { key: 'noticeboard', label: 'Noticeboard', description: 'Official notices.', group: 'campus', enabled: true },
  { key: 'ride_attachments', label: 'Ride attachments', description: 'Allow entitled users to attach files to ride posts.', group: 'campus', enabled: false },
  { key: 'team_attachments', label: 'Team attachments', description: 'Allow entitled users to attach files to team posts.', group: 'campus', enabled: false },
  { key: 'project_attachments', label: 'Project attachments', description: 'Allow entitled users to attach files to project posts.', group: 'campus', enabled: false },
  { key: 'gig_attachments', label: 'Gig attachments', description: 'Allow entitled users to attach files to gigs.', group: 'market', enabled: false },
  { key: 'achievement_attachments', label: 'Achievement attachments', description: 'Allow entitled users to attach files to achievements.', group: 'campus', enabled: false },
  { key: 'space_attachments', label: 'Club and community attachments', description: 'Allow entitled managers to attach files to clubs and images to communities.', group: 'campus', enabled: false },
  { key: 'event_attachments', label: 'Event attachments', description: 'Allow entitled users to attach files to events.', group: 'campus', enabled: false },
  { key: 'notice_attachments', label: 'Notice attachments', description: 'Allow entitled staff to attach files to notices.', group: 'campus', enabled: false },
  { key: 'housing_attachments', label: 'Housing attachments', description: 'Allow entitled users to attach files to housing posts.', group: 'campus', enabled: false },
  { key: 'lost_found_images', label: 'Lost & found images', description: 'Allow entitled users to attach images to item reports.', group: 'campus', enabled: false },
  { key: 'lost_found', label: 'Lost & found', description: 'Text lost/found reports.', group: 'campus', enabled: true },
  { key: 'resources', label: 'Resource hub', description: 'Academic resource links and notes.', group: 'campus', enabled: true },
  { key: 'study_groups', label: 'Study groups', description: 'Subject-based study groups.', group: 'campus', enabled: true },
  { key: 'team_finder', label: 'Team finder', description: 'Looking-for-teammates posts.', group: 'campus', enabled: true },
  { key: 'study_partners', label: 'Study partner finder', description: 'Opt-in subject/exam study requests.', group: 'campus', enabled: true },
  { key: 'projects', label: 'Project showcase', description: 'Text project showcase.', group: 'campus', enabled: true },
  { key: 'opportunities', label: 'Opportunities', description: 'Internships and opportunities.', group: 'campus', enabled: true },
  { key: 'campus_info', label: 'Campus information', description: 'Directory, locations, services, transport, cafeteria, calendar, forms, help.', group: 'campus', enabled: true },
  { key: 'achievements', label: 'Achievements', description: 'Deterministic profile achievements.', group: 'profile', enabled: true },
  { key: 'reputation', label: 'Reputation & ratings', description: 'Marketplace trust indicators.', group: 'profile', enabled: true },
];

export const FEATURE_FLAG_KEYS = FEATURE_FLAGS.map((f) => f.key);

/* -------------------------------------------------------------------------- */
/* Rate limits — enforced server-side (lib/ratelimit.js + SQL function)        */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Search scopes — one list, used by the UI and by lib/search.js               */
/* -------------------------------------------------------------------------- */

export const SEARCH_SCOPES = [
  { value: 'all', label: 'Everything' },
  { value: 'people', label: 'People' },
  { value: 'posts', label: 'Posts' },
  { value: 'discussions', label: 'Discussions' },
  { value: 'communities', label: 'Communities' },
  { value: 'clubs', label: 'Clubs' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'events', label: 'Events' },
  { value: 'resources', label: 'Resources' },
  { value: 'opportunities', label: 'Opportunities' },
  { value: 'projects', label: 'Projects' },
  { value: 'study', label: 'Study & teams' },
];

export const SCOPE_LABELS = Object.fromEntries(SEARCH_SCOPES.map((scope) => [scope.value, scope.label]));

export const RATE_LIMITS = {
  // Sign-in is Google OAuth: it sends no mail and issues no code, so there is
  // no pre-authentication bucket left to consume (the old otp_request /
  // otp_verify buckets were removed with the one-time-code flow).
  post_create: { limit: 10, windowSeconds: 600, label: 'posts per 10 minutes' },
  comment_create: { limit: 30, windowSeconds: 600, label: 'comments per 10 minutes' },
  reaction_toggle: { limit: 120, windowSeconds: 600, label: 'reactions per 10 minutes' },
  message_send: { limit: 60, windowSeconds: 600, label: 'messages per 10 minutes' },
  gif_search: { limit: 30, windowSeconds: 60, label: 'GIF searches per minute' },
  listing_create: { limit: 5, windowSeconds: 3600, label: 'listings per hour' },
  report_create: { limit: 10, windowSeconds: 3600, label: 'reports per hour' },
  random_join: { limit: 12, windowSeconds: 3600, label: 'Random joins per hour' },
  random_next: { limit: 8, windowSeconds: 600, label: 'Random rematches per 10 minutes' },
  username_change: { limit: 2, windowSeconds: 2592000, label: 'username changes per 30 days' },
  community_create: { limit: 3, windowSeconds: 86400, label: 'communities per day' },
  gig_create: { limit: 5, windowSeconds: 3600, label: 'gigs per hour' },
  gig_apply: { limit: 10, windowSeconds: 3600, label: 'gig applications per hour' },
  search_query: { limit: 120, windowSeconds: 60, label: 'searches per minute' },
  auth_probe: { limit: 20, windowSeconds: 600, label: 'sign-in attempts per 10 minutes' },
  admin_action: { limit: 200, windowSeconds: 3600, label: 'administrative actions per hour' },
};

/* -------------------------------------------------------------------------- */
/* Platform settings — defaults written by migration 100                       */
/* -------------------------------------------------------------------------- */

export const DEFAULT_PLATFORM_SETTINGS = {
  allowed_email_domains: DEFAULT_ALLOWED_EMAIL_DOMAINS,
  marketplace_approval_mode: 'post_moderation', // or 'pre_moderation'
  username_change_cooldown_days: 30,
  community_creation_open: true,
  student_opportunity_submission: true,
  random_session_max_minutes: 60,
  random_rematch_cooldown_seconds: 30,
  random_retention_days: 90,
  feed_ranking: 'deterministic_v1',
  show_attendees: true,
  announcement_banner: '',
  support_contact: '',
};

/* -------------------------------------------------------------------------- */
/* Trending                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Deterministic trending score. No machine learning, no hidden signals.
 *
 * Implemented as SQL in `public.trending_posts` (migration 040) and mirrored
 * here for tests, documentation and the guide. The production score is always
 * the one the database returns; the UI never recomputes engagement from feed
 * rows. Keep the numbers here and in migration 040 in step —
 * `tests/trending.test.js` fails if they drift.
 *
 *   score = ( Σ likes·decay(age) + COMMENT_WEIGHT·Σ comments·decay(age) )
 *           × ( floor + (1 − floor)·2^(−postAge / POST_AGE_HALF_LIFE) )
 *
 *   decay(age) = (2^(−age / HALF_LIFE) − 2^(−window / HALF_LIFE))
 *                / (1 − 2^(−window / HALF_LIFE))      for 0 ≤ age ≤ window
 *
 * Only engagement inside the window counts, so a post with a hundred old likes
 * and no current activity scores zero. A like is one row of `reactions`, and
 * the database's unique (user, target_type, target_id) constraint is what makes
 * that one like per student.
 */
export const TRENDING_FORMULA =
  'score = (Σlikes·decay + 2·Σcomments·decay) × (0.5 + 0.5·2^(−postAge/72h)); ' +
  'decay(t) = (2^(−t/12h) − 2^(−window/12h)) / (1 − 2^(−window/12h))';

/** progress = 100 · ln(1 + score) / ln(1 + benchmark), clamped to [0, 100]. */
export const TRENDING_BAR_FORMULA =
  'progress = clamp(round(100 × ln(1 + score) / ln(1 + benchmark)), 0, 100)';

/** Read a public, bounded tuning value; an empty/invalid value keeps the default. */
function boundedSetting(value, fallback, min, max) {
  if (value === undefined || value === null || String(value).trim() === '') return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

/** Configurable engagement window (hours). 24–48 h is the intended range. */
export const TRENDING_WINDOW_HOURS = boundedSetting(
  process.env.NEXT_PUBLIC_TRENDING_WINDOW_HOURS, 48, 1, 168,
);
/** How quickly one engagement event loses weight (hours). Mirrors SQL defaults. */
export const TRENDING_HALF_LIFE_HOURS = 12;
/** Time since publication also cools a post, but cannot erase real new activity. */
export const TRENDING_POST_AGE_HALF_LIFE_HOURS = 72;
export const TRENDING_POST_AGE_FLOOR = 0.5;
/** A published comment is worth two like-equivalent points. */
export const TRENDING_COMMENT_WEIGHT = 2;
/**
 * Full-scale benchmark in engagement points. Configurable so the campus can
 * recalibrate as it grows: `NEXT_PUBLIC_TRENDING_FULL_SCALE=40` in .env.local.
 * 25 points ≈ a completely full bar; 2 likes ≈ a third of the bar, never 100%.
 */
export const TRENDING_FULL_SCALE = boundedSetting(
  process.env.NEXT_PUBLIC_TRENDING_FULL_SCALE, 25, 2, 1000,
);
/** The rail shows the three highest-scoring discussions. */
export const TRENDING_RAIL_LIMIT = 3;

/** Decay factor for one engagement event: 1 at t=0, 0 at the window edge. */
export function trendingDecay(
  ageHours,
  windowHours = TRENDING_WINDOW_HOURS,
  halfLifeHours = TRENDING_HALF_LIFE_HOURS,
) {
  const age = Number.isFinite(Number(ageHours)) ? Math.max(0, Number(ageHours)) : Infinity;
  const edge = Math.pow(0.5, windowHours / halfLifeHours);
  const raw = (Math.pow(0.5, age / halfLifeHours) - edge) / (1 - edge);
  if (!Number.isFinite(raw)) return 0;
  return Math.min(1, Math.max(0, raw));
}

/**
 * Reference implementation of the SQL score, for tests and documentation only.
 * `likes` / `comments` are arrays of event timestamps (the real rows in
 * `reactions` / `comments`); production always uses the database's `score`.
 */
export function trendingScore({
  likes = [],
  comments = [],
  createdAt,
  now = Date.now(),
  windowHours = TRENDING_WINDOW_HOURS,
  halfLifeHours = TRENDING_HALF_LIFE_HOURS,
  postAgeHalfLifeHours = TRENDING_POST_AGE_HALF_LIFE_HOURS,
  postAgeFloor = TRENDING_POST_AGE_FLOOR,
  commentWeight = TRENDING_COMMENT_WEIGHT,
} = {}) {
  const millis = (value) => {
    const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
    return Number.isFinite(time) ? time : null;
  };
  const nowMs = millis(now);
  const hoursSince = (timestamp) => {
    const then = millis(timestamp);
    return then == null || nowMs == null ? Infinity : Math.max(0, (nowMs - then) / 3_600_000);
  };
  const weighted = (events) => (Array.isArray(events) ? events : []).reduce(
    (sum, timestamp) => sum + trendingDecay(hoursSince(timestamp), windowHours, halfLifeHours),
    0,
  );
  const raw = weighted(likes) + commentWeight * weighted(comments);
  if (!(raw > 0)) return 0;
  const postAgeFactor = postAgeFloor
    + (1 - postAgeFloor) * Math.pow(0.5, hoursSince(createdAt) / postAgeHalfLifeHours);
  return raw * (Number.isFinite(postAgeFactor) ? postAgeFactor : postAgeFloor);
}

/* -------------------------------------------------------------------------- */
/* Routes (deep links) — one place, used by notifications/search/UI            */
/* -------------------------------------------------------------------------- */

/** Canonical UUID test shared by every route/param guard. */
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The exact shape enforced by the database's `communities_slug_valid` CHECK
 * constraint (migration 004). A canonical `/c/<slug>` route accepts only this
 * shape — no UUIDs, no upper case, no fuzzy or case-folded lookups.
 */
export const CLUB_SLUG_REGEX = /^[a-z0-9-]{3,60}$/;

export const ROUTES = {
  // The signed-out destination. Kept here like every other deep link so the
  // sign-out flow cannot drift from the proxy's own notion of the route.
  login: '/login',
  legal: '/legal',
  rules: '/rules',
  // The first-visit guide reads like /legal and /rules: public content, no
  // session. `/onboarding` is here too because the guide links the profile step
  // from three different states, and a literal would be one more thing to drift.
  guide: '/guide',
  onboarding: '/onboarding',
  home: '/home',
  // The interactive campus map: a public read-only plan, like the timetable.
  map: '/map',
  explore: '/explore',
  market: '/market',
  communities: '/communities',
  campus: '/campus',
  teams: '/campus/teams',
  teamNew: '/campus/teams/new',
  study: '/campus/study',
  studyNew: '/campus/study/new',
  lostFound: '/campus/lost-found',
  lostFoundNew: '/campus/lost-found/new',
  noticeboard: '/campus/noticeboard',
  // Historical noticeboard records. `section` narrows the page to one
  // noticeboard section; it is a slug, never free text.
  noticeArchive: (section = null) =>
    `/campus/noticeboard/archive${section ? `?section=${encodeURIComponent(section)}` : ''}`,
  chat: '/chat',
  // No `random` route: Random Chat has no UI entry point (see lib/constants.js
  // FEATURE_FLAGS comment below) — the tables, RPCs and moderation queue are
  // intentionally retained, there is just no page or nav link to reach them.
  profile: '/profile',
  notifications: '/notifications',
  settings: '/settings',
  admin: '/admin',
  moderator: '/moderator',
  user: (username) => `/user/${username}`,
  post: (id) => `/post/${id}`,
  listing: (id) => `/market/listing/${id}`,
  // Gigs and clubs are first-class sections. The old addresses
  // (`/market/gigs/<id>`, `/campus/clubs/<id>`, `/clubs/<uuid>`) redirect to
  // their canonical destinations, so existing notifications, search results
  // and bookmarks keep resolving. Club profiles live at `/c/<slug>`; the UUID
  // under `/clubs/<id>` is a compatibility redirect, and `/clubs/<id>/manage`
  // remains an authenticated, UUID-addressed administrative route.
  gigs: '/gigs',
  gigNew: '/gigs/new',
  gig: (id) => `/gigs/${id}`,
  gigEdit: (id) => `/gigs/${id}/edit`,
  community: (slug) => `/communities/${slug}`,
  clubs: '/clubs',
  clubNew: '/clubs/new',
  clubRequest: '/clubs/request',
  /**
   * Canonical, shareable club profile: slug, never UUID. `slug` is the existing
   * unique lowercase `communities.slug` column; no second URL column exists.
   * Every public link (cards, search, notifications, share/copy) uses this.
   * Management, membership and event associations still address clubs by UUID.
   */
  club: (slug) => `/c/${encodeURIComponent(slug)}`,
  /** Legacy UUID address, kept only as the source of a permanent redirect. */
  clubLegacy: (id) => `/clubs/${id}`,
  clubEdit: (id) => `/clubs/${id}/edit`,
  clubManage: (id, view = null) => `/clubs/${id}/manage${view ? `?view=${encodeURIComponent(view)}` : ''}`,
  events: '/campus/events',
  eventNew: (clubId = null) => `/campus/events/new${clubId ? `?club_id=${encodeURIComponent(clubId)}` : ''}`,
  opportunityNew: (clubId = null) => `/explore/opportunities/new${clubId ? `?club_id=${encodeURIComponent(clubId)}` : ''}`,
  // Public timetable (no sign-in): the division selector and one page per
  // division, addressed by lowercase letter (`/timetable/o`).
  timetable: '/timetable',
  timetableDivision: (division) => `/timetable/${String(division).toLowerCase()}`,
  event: (id) => `/campus/events/${id}`,
  notice: (id) => `/campus/noticeboard/${id}`,
  resource: (id) => `/explore/resources/${id}`,
  opportunity: (id) => `/explore/opportunities/${id}`,
  project: (id) => `/explore/projects/${id}`,
  studyPost: (id) => `/campus/study/${id}`,
  conversation: (id) => `/chat/${id}`,
};

export const PRIMARY_NAV = [
  { href: ROUTES.home, label: 'Home', icon: 'home' },
  { href: ROUTES.explore, label: 'Explore', icon: 'search' },
  { href: ROUTES.market, label: 'Market', icon: 'tag' },
  { href: ROUTES.events, label: 'Events', icon: 'calendar' },
  { href: ROUTES.clubs, label: 'Clubs', icon: 'star' },
  { href: ROUTES.communities, label: 'Communities', icon: 'users' },
  { href: ROUTES.campus, label: 'Campus', icon: 'building' },
  { href: ROUTES.map, label: 'Map', icon: 'mapPin' },
];

export const MOBILE_NAV = [
  { href: ROUTES.home, label: 'Home', icon: 'home' },
  { href: ROUTES.explore, label: 'Explore', icon: 'search' },
  { href: ROUTES.events, label: 'Events', icon: 'calendar' },
  { href: ROUTES.chat, label: 'Chat', icon: 'chat' },
  { href: ROUTES.profile, label: 'Profile', icon: 'user' },
];
