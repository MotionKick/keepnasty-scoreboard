# Keepnasty playoff scoreboard

A live scoreboard for the Keepnasty ESPN league that applies the league's own Round 2 rules:

- **Points race:** the 8 teams in Playoff Round 2 are ranked by combined points over both weeks; the top 4 advance.
- **H2H + bonus wins:** ESPN's matchups stay, and the top 4 scorers of the 8 each week get a bonus win.

## How it works

`.github/workflows/update.yml` runs `fetch.mjs` hourly, and every 10 minutes during NFL game windows. The script reads ESPN's fantasy API with the commissioner's cookies (stored as repository secrets), writes `site/data.json`, and deploys `site/` to GitHub Pages. League members only ever see the scores, never the cookies.

## Setup

1. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → New repository secret:** add
   - `ESPN_S2`: the value of the `espn_s2` cookie from fantasy.espn.com
   - `ESPN_SWID`: the value of the `SWID` cookie, including the curly braces
   (In Chrome: open the league on fantasy.espn.com, then DevTools → Application → Cookies → https://fantasy.espn.com.)
3. **Actions → Refresh scoreboard → Run workflow** to publish the first version.

The cookies last about a year. If the job starts failing with "login page" or 401, copy fresh values into the two secrets.

## Next round

Set `MATCHUP_PERIOD` in the workflow's env to the next round's matchup period (Round 3 is 14) if you want the same rules there.
