// Loads what the pictures need, from GitHub or from a saved JSON file, and sums it up.
import { readFileSync } from "node:fs";

async function fetchProfile() {
  const { GITHUB_TOKEN, GITHUB_USER } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_USER) throw new Error("Set GITHUB_TOKEN and GITHUB_USER");
  const query = `query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date weekday contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: GITHUB_USER } }),
  });
  const body = await res.json();
  const user = body.data?.user;
  if (!res.ok || !user) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body.message)}`);
  return {
    followers: user.followers.totalCount,
    repositories: user.repositories.totalCount,
    calendar: user.contributionsCollection.contributionCalendar,
  };
}

/** { followers, repositories, calendar: { totalContributions, weeks } } */
export const loadProfile = async (file) => (file ? JSON.parse(readFileSync(file, "utf8")) : fetchProfile());

export const month = (date, style) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { month: style, timeZone: "UTC" });
export const dayMonth = (date) => `${Number(date.slice(8))} ${month(date, "short")}`;

/** The best day, and the longest and current streaks as { length, from, to }. */
export function summarise(weeks) {
  const days = weeks.flatMap((week) => week.contributionDays);
  const best = days.reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a));
  const none = { length: 0 };
  let run = none;
  let longest = none;
  let current = none;
  days.forEach((day, i) => {
    if (day.contributionCount) run = { length: run.length + 1, from: run.from ?? day.date, to: day.date };
    // Today is not over yet, so an empty today does not end the streak
    else if (i < days.length - 1) run = none;
    if (run.length > longest.length) longest = run;
    current = run;
  });
  return { best, longest, current };
}
