// Builds the GitHub streak data for the portfolio's "GitHub Activity" card.
// Runs in GitHub Actions (see .github/workflows/github-stats.yml) with the
// workflow's GITHUB_TOKEN, and writes github-stats.json.
import { writeFileSync } from 'node:fs';

const USER = process.env.GH_USER || 'carlosz98';
const TOKEN = process.env.GITHUB_TOKEN;
const OUT = process.argv[2] || 'github-stats.json';

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const { user } = await gql(`query($u:String!){ user(login:$u){ createdAt
  contributionsCollection { contributionYears } } }`, { u: USER });

const days = [];
for (const year of [...user.contributionsCollection.contributionYears].sort()) {
  const d = await gql(`query($u:String!,$f:DateTime!,$t:DateTime!){ user(login:$u){
    contributionsCollection(from:$f,to:$t){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }`,
    { u: USER, f: `${year}-01-01T00:00:00Z`, t: `${year}-12-31T23:59:59Z` });
  for (const w of d.user.contributionsCollection.contributionCalendar.weeks)
    for (const day of w.contributionDays) days.push([day.date, day.contributionCount]);
}
// one entry per date, oldest first, nothing after today
const today = new Date().toISOString().slice(0, 10);
const byDate = new Map(days.filter(([d]) => d <= today));
const dates = [...byDate.keys()].sort();

let total = 0, longest = { len: 0, start: null, end: null }, run = { len: 0, start: null };
for (const d of dates) {
  const c = byDate.get(d); total += c;
  if (c > 0) { if (!run.len) run.start = d; run.len++; if (run.len > longest.len) longest = { len: run.len, start: run.start, end: d }; }
  else run = { len: 0, start: null };
}
// current streak: today counts if you already contributed; otherwise it runs through yesterday
let i = dates.length - 1;
if (i >= 0 && byDate.get(dates[i]) === 0) i--;
let cur = { len: 0, start: null, end: i >= 0 ? dates[i] : null };
while (i >= 0 && byDate.get(dates[i]) > 0) { cur.len++; cur.start = dates[i]; i--; }
if (!cur.len) cur.end = null;

const last365 = dates.slice(-371); // whole weeks for the heatmap
const out = {
  user: USER,
  updated: new Date().toISOString(),
  since: user.createdAt.slice(0, 10),
  total,
  lastYear: last365.slice(-365).reduce((s, d) => s + byDate.get(d), 0),
  current: cur,
  longest,
  days: last365.map(d => [d, byDate.get(d)]),
};
writeFileSync(OUT, JSON.stringify(out));
console.log(`total ${total}, current ${cur.len}, longest ${longest.len}`);
