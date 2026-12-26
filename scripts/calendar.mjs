// Loads the contribution calendar, from GitHub or from a saved JSON file.
import { readFileSync } from "node:fs";

async function fetchCalendar() {
  const { GITHUB_TOKEN, GITHUB_USER } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_USER) throw new Error("Set GITHUB_TOKEN and GITHUB_USER");
  const query = `query($login: String!) {
    user(login: $login) {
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
  const calendar = body.data?.user?.contributionsCollection?.contributionCalendar;
  if (!res.ok || !calendar) {
    throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body.message)}`);
  }
  return calendar;
}

export const loadCalendar = async (file) => (file ? JSON.parse(readFileSync(file, "utf8")) : fetchCalendar());
