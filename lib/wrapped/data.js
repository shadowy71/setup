// Supplied historical snapshots. Values are intentionally not combined across sources.
const metric = (value, label, unit, source, period) => ({ value, label, unit, source, period, status: 'supplied / verified' });
const signupSource = 'Supabase Auth, created_at, Asia/Kolkata';
const signupPeriod = '1 October–19 December 2026 inclusive (IST); December is partial';
const analyticsSource = 'Vercel Analytics screenshot';
const analyticsPeriod = '30-day snapshot captured 16 December 2026';
const exportSource = 'Separate route-statistics extract';
const exportPeriod = 'Reporting window not supplied';
const referralSource = 'Vercel Analytics screenshot, Referrers tab';
export const wrappedData = {
  signup: {
    total: metric(242, 'Registered accounts', 'accounts', signupSource, signupPeriod),
    months: [
      metric(54, 'October', 'accounts', signupSource, signupPeriod),
      metric(161, 'November', 'accounts', signupSource, signupPeriod),
      metric(27, 'December', 'accounts', signupSource, signupPeriod),
    ],
  },
  traffic: {
    visitors: metric(2726, 'Visitors', 'visitors', analyticsSource, analyticsPeriod),
    views: metric(8718, 'Page views', 'page views', analyticsSource, analyticsPeriod),
    bounce: metric(47, 'Bounce rate', '%', analyticsSource, analyticsPeriod),
  },
  screenshotRoutes: [
    metric(826, 'Timetable', 'visitors', analyticsSource, analyticsPeriod),
    metric(554, 'Division O', 'visitors', analyticsSource, analyticsPeriod),
    metric(313, 'Division P', 'visitors', analyticsSource, analyticsPeriod),
    metric(447, 'Home', 'visitors', analyticsSource, analyticsPeriod),
    metric(352, 'Sign in', 'visitors', analyticsSource, analyticsPeriod),
    metric(182, 'Landing', 'visitors', analyticsSource, analyticsPeriod),
    metric(182, 'Division K', 'visitors', analyticsSource, analyticsPeriod),
  ],
  timetableExport: [
    ['Timetable', 13, 624, 985],
    ['Division A', 1, 32, 45], ['Division B', 1, 61, 81], ['Division C', 1, 67, 109],
    ['Division D', 1, 53, 62], ['Division E', 1, 36, 41], ['Division F', 2, 75, 113],
    ['Division G', 2, 83, 104], ['Division H', 1, 47, 56], ['Division I', '<0.5', 17, 22],
    ['Division J', 3, 142, 205], ['Division K', 3, 161, 256], ['Division L', 1, 54, 99],
    ['Division M', 2, 121, 152], ['Division N', 1, 60, 75], ['Division O', 11, 523, 799],
    ['Division P', 6, 287, 385], ['Division Q', 2, 105, 129], ['Division R', 2, 117, 163],
    ['FA-II', 3, 125, 150],
  ].map(([label, share, visitors, views]) => ({ label, share: metric(share, label, '%', exportSource, exportPeriod), visitors: metric(visitors, label, 'visitors', exportSource, exportPeriod), views: metric(views, label, 'page views', exportSource, exportPeriod) })),
  routeExport: [
    ['Events', 117, 210], ['Explore', 117, 245], ['Clubs', 83, 143],
    ['Marketplace', 66, 109], ['Messaging', 59, 99], ['Campus', 47, 80],
    ['Noticeboard', 24, 31], ['Map', 23, 26], ['Communities', 22, 28],
  ].map(([label, visitors, views]) => ({ label, visitors: metric(visitors, label, 'visitors', exportSource, exportPeriod), views: metric(views, label, 'page views', exportSource, exportPeriod) })),
  referrers: [
    ['Google Accounts', 140], ['Reddit', 71], ['Instagram link', 60],
    ['Android Quick Search', 59], ['Google Search', 51], ['Reddit app', 38], ['Instagram', 7],
  ].map(([label, value]) => metric(value, label, 'visitors', referralSource, analyticsPeriod)),
};
// Group related recorded referrer rows without implying deduplicated people.
export const groupedReferrers = [
  ['Google Accounts', ['Google Accounts']],
  ['Reddit', ['Reddit', 'Reddit app']],
  ['Instagram', ['Instagram link', 'Instagram']],
  ['Android Quick Search', ['Android Quick Search']],
  ['Google Search', ['Google Search']],
].map(([label, names]) => ({ label, value: wrappedData.referrers.filter((row) => names.includes(row.label)).reduce((sum, row) => sum + row.value, 0) }));

const storySpeed = 1.5;
export const chapters = [
  { id: 'opening', title: 'The first chapter', duration: 8500 },
  { id: 'community', title: 'The community', duration: 11000 },
  { id: 'traffic', title: 'The campus showed up', duration: 10500 },
  { id: 'timetable', title: 'The timetable takeover', duration: 10500 },
  { id: 'ecosystem', title: 'More than a timetable', duration: 11000 },
  { id: 'discovery', title: 'How did you find us?', duration: 11000 },
  { id: 'momentum', title: 'The momentum', duration: 9500 },
  { id: 'next', title: 'What comes next', duration: 8000 },
  { id: 'finale', title: 'The final frame', duration: 0 },
].map((chapter) => ({ ...chapter, duration: Math.round(chapter.duration / storySpeed) }));
