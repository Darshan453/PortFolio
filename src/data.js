/* ============================================================
   ✏️  EDIT THIS FILE — every piece of text on the site lives here.
   Theme: a Computer Science major's portfolio, told in the language of sport.
   ============================================================ */

export const profile = {
  name: 'DARSHAN K',
  initials: 'DK',
  jersey: '10',                         // your "shirt number"
  heroLine2: 'Computer Science Major', // elegant serif second line of the hero title
  role: 'Full-Stack Developer',
  degree: 'B.E. Computer Science',      // ← your degree
  college: 'Your College',              // ← your college
  email: 'hello@yourdomain.com',        // ← your public contact email
  resume: '#',                          // ← link to your resume PDF
  available: true,                      // shows the "open to internships" badge
  tagline: 'A computer science major who plays code like a sport.',
  intro:
    'I treat every project like match day — scout the problem, draw up the game plan, execute under pressure ' +
    'and review the tape afterwards. I build full-stack apps, compete in hackathons and grind DSA the way ' +
    'athletes grind pre-season. Clean code is my footwork; shipping is the final whistle.',
};

/* Player profile card in the hero (ratings out of 99) */
export const playerCard = {
  rating: 92,
  position: 'CM · Full-Stack',      // CM = central midfielder, the playmaker
  attributes: [
    { label: 'Problem Solving', value: 94 },
    { label: 'Frontend', value: 91 },
    { label: 'Backend', value: 87 },
    { label: 'DSA', value: 90 },
    { label: 'Teamwork', value: 96 },
    { label: 'Stamina', value: 93 },
  ],
  form: ['W', 'W', 'D', 'W', 'W'],  // last five "matches"
};

/* Pinned manifesto — statements reveal word by word as you scroll.
   Wrap words in *stars* to set them in gold serif italics. */
export const manifesto = [
  'Every bug is an *opponent.* Every commit is a *training rep.*',
  "I don't just write code — I *play it to win.*",
];

/* Rotating words in the hero, one set per kit (HOME / AWAY toggle) */
export const roles = {
  home: ['DEVELOPER', 'CS MAJOR', 'PLAYMAKER', 'PROBLEM SOLVER'],
  away: ['FULL-STACK DEV', 'HACKATHON PRO', 'TEAM PLAYER', 'BUILDER'],
};

export const socials = [
  { label: 'GitHub', url: 'https://github.com/' },
  { label: 'LinkedIn', url: 'https://linkedin.com/' },
  { label: 'LeetCode', url: 'https://leetcode.com/' },
  { label: 'Instagram', url: 'https://instagram.com/' },
];

/* Ticker that scrolls like a live sports broadcast */
export const ticker = [
  'CS MAJOR', 'FULL-STACK DEVELOPER', 'PROBLEM SOLVER', 'HACKATHONS',
  'DSA GRIND', 'OPEN TO INTERNSHIPS', 'GAME DAY EVERY DAY', 'SHIP IT',
];

/* "Code is my sport" — sports term ⇄ what it means in my workflow */
export const arenas = [
  { field: 'Pre-season training', code: 'Daily DSA practice' },
  { field: 'Scouting the opponent', code: 'Reading requirements & docs' },
  { field: 'Tactics board', code: 'System design' },
  { field: 'Passing the ball', code: 'Pull requests & code reviews' },
  { field: 'Reviewing match tape', code: 'Debugging & post-mortems' },
  { field: 'Match day', code: 'Shipping to production' },
];

/* Scoreboard stats — numbers animate up. tag = the sports name for the stat */
export const stats = [
  { value: 25, suffix: '+', label: 'Projects Built', tag: 'GOALS' },
  { value: 1500, suffix: '+', label: 'GitHub Commits', tag: 'TOUCHES' },
  { value: 400, suffix: '+', label: 'DSA Problems Solved', tag: 'TRAINING REPS' },
  { value: 8, suffix: '', label: 'Hackathons', tag: 'MATCHES' },
];

/* Big scoreboard: me vs the bugs. possession = % of time on home vs away */
export const score = {
  home: 'DK', homeScore: 42,
  away: 'BUGS', awayScore: 3,
  possession: { left: 'FRONTEND', right: 'BACKEND', value: 55 },
};

