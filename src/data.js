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

/* Skills tactics board. Each formation = a group of skills.
   x / y are positions on the pitch in % (0–100). */
export const playbook = [
  {
    name: 'Frontend',
    players: [
      { label: 'JavaScript', x: 50, y: 18 },
      { label: 'React', x: 24, y: 40 },
      { label: 'TypeScript', x: 76, y: 40 },
      { label: 'Three.js', x: 36, y: 66 },
      { label: 'GSAP', x: 64, y: 66 },
      { label: 'Tailwind', x: 50, y: 86 },
    ],
  },
  {
    name: 'Backend',
    players: [
      { label: 'Node.js', x: 50, y: 22 },
      { label: 'Express', x: 20, y: 34 },
      { label: 'Python', x: 80, y: 34 },
      { label: 'MongoDB', x: 30, y: 72 },
      { label: 'PostgreSQL', x: 70, y: 72 },
      { label: 'REST / APIs', x: 50, y: 52 },
    ],
  },
  {
    name: 'CS Core',
    players: [
      { label: 'DSA', x: 50, y: 14 },
      { label: 'Java', x: 22, y: 30 },
      { label: 'C++', x: 78, y: 30 },
      { label: 'OOP', x: 50, y: 48 },
      { label: 'DBMS', x: 26, y: 78 },
      { label: 'OS & Networks', x: 74, y: 78 },
    ],
  },
  {
    name: 'Tools',
    players: [
      { label: 'Git', x: 18, y: 50 },
      { label: 'GitHub', x: 36, y: 26 },
      { label: 'Linux', x: 36, y: 74 },
      { label: 'Docker', x: 62, y: 30 },
      { label: 'Figma', x: 62, y: 70 },
      { label: 'VS Code', x: 84, y: 50 },
    ],
  },
];

/* Projects — shown as "match cards" in a horizontal scroll */
export const projects = [
  {
    title: 'PlayMaker',
    kind: 'Sports Analytics',
    year: '2026',
    desc: 'Dashboard that turns match stats into heatmaps, pass networks and player workload insights for coaches.',
    stack: ['React', 'Python', 'FastAPI', 'D3'],
    link: '#',
    hue: 78,
  },
  {
    title: 'CodeArena',
    kind: 'Web Platform',
    year: '2025',
    desc: 'Real-time competitive coding rooms — 1v1 DSA battles with live scoreboards, ELO ranking and replays.',
    stack: ['Next.js', 'Socket.io', 'Redis'],
    link: '#',
    hue: 190,
  },
  {
    title: 'AlgoViz',
    kind: 'Education Tool',
    year: '2025',
    desc: 'Interactive visualiser for sorting, graph and DP algorithms with step-through playback and complexity notes.',
    stack: ['TypeScript', 'Canvas', 'Vite'],
    link: '#',
    hue: 320,
  },
  {
    title: 'CampusHub',
    kind: 'Full-Stack App',
    year: '2024',
    desc: 'Campus events and clubs platform with RSVPs, team sign-ups and notifications for 2,000+ students.',
    stack: ['Express', 'PostgreSQL', 'React'],
    link: '#',
    hue: 30,
  },
];

/* Career timeline.
   type: 'match' (competitions / wins) | 'training' (learning) | 'transfer' (internships / roles) */
export const timeline = [
  { year: '2026', type: 'match', title: 'Hackathon Winner', text: 'First place at a 36-hour national hackathon.' },
  { year: '2025', type: 'transfer', title: 'Software Engineering Intern', text: 'Built internal tools and shipped features to production.' },
  { year: '2025', type: 'training', title: 'Open Source Contributor', text: 'Merged pull requests into open-source projects I use every day.' },
  { year: '2024', type: 'match', title: 'Coding Contest Finalist', text: 'Reached the finals of an inter-college competitive programming contest.' },
  { year: '2023', type: 'training', title: 'Kick-off: CS Degree', text: 'Started Computer Science and wrote my first real program.' },
];
