// Reads the league from ESPN's fantasy API and prints the scoreboard's data.json.
// Needs ESPN_S2 and ESPN_SWID (your browser cookies) for a private league.
// Usage: node fetch.mjs > site/data.json
const LEAGUE = process.env.LEAGUE_ID || "78815817";
const SEASON = process.env.SEASON || "2026";
const ROUND_PERIOD = Number(process.env.MATCHUP_PERIOD || 13); // Playoff Round 2
const ADVANCE = Number(process.env.ADVANCE || 4);

const base = `https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/${SEASON}/segments/0/leagues/${LEAGUE}`;
const headers = { Accept: "application/json" };
if (process.env.ESPN_S2 && process.env.ESPN_SWID) {
  headers.Cookie = `espn_s2=${process.env.ESPN_S2}; SWID=${process.env.ESPN_SWID}`;
}

async function get(qs) {
  const r = await fetch(`${base}?${qs}`, { headers });
  if (!r.ok) throw new Error(`ESPN answered ${r.status}. Check the ESPN_S2 and ESPN_SWID secrets.`);
  const ct = r.headers.get("content-type") || "";
  if (!ct.includes("json")) throw new Error("ESPN sent a login page instead of data. The cookies have likely expired.");
  return r.json();
}

const head = await get("view=mTeam&view=mSettings&view=mStatus");
const weeks = head.settings.scheduleSettings.matchupPeriods[ROUND_PERIOD].map(Number).sort((a, b) => a - b);
const sp = Math.min(head.scoringPeriodId, weeks[weeks.length - 1]);
const live = await get(`view=mMatchupScore&view=mScoreboard&scoringPeriodId=${sp}`);

const teams = {};
for (const t of head.teams) {
  teams[t.id] = [(t.name || `${t.location} ${t.nickname}`).replace(/\s+/g, " ").trim(), t.abbrev, t.playoffSeed, t.logo || ""];
}

const r2 = n => Math.round(n * 100) / 100;
const side = s => {
  const p = s.pointsByScoringPeriod || {};
  const pts = weeks.map(w => r2(p[w] || 0));
  const total = pts.reduce((a, b) => a + b, 0);
  const proj = s.totalProjectedPointsLive ?? s.totalPointsLive ?? total;
  return [s.teamId, ...pts, r2(Math.max(proj, total))];
};

const matchups = live.schedule
  .filter(m => m.matchupPeriodId === ROUND_PERIOD && m.playoffTierType === "WINNERS_BRACKET" && m.home && m.away)
  .map(m => [side(m.home), side(m.away)]);

if (!matchups.length) throw new Error(`No winner's bracket matchups found for matchup period ${ROUND_PERIOD}.`);

const out = { asOf: new Date().toISOString(), advance: ADVANCE, weeks, teams: {}, matchups };
for (const m of matchups) for (const [id] of m) out.teams[id] = teams[id];
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
