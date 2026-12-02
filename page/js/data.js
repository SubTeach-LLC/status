import { BRANCH, REPO } from './config.js';

const RAW_URL = `https://raw.githubusercontent.com/${REPO}/${BRANCH}`;
const issuesUrl = (label) => `https://api.github.com/repos/${REPO}/issues?state=all&labels=${label}&per_page=10`;

/** Loads each service's daily downtime, plus the outage and maintenance issues (null if GitHub didn't answer). */
export async function loadStatus() {
  const [summary, outages, maintenance] = await Promise.all([
    fetchSummary(),
    fetchIssues('status'),
    fetchIssues('maintenance'),
  ]);
  const sites = await Promise.all(
    summary.map(async (site) => ({ ...site, startTime: await fetchStartTime(site.slug) })),
  );
  return { sites, outages, maintenance };
}

async function fetchSummary() {
  const response = await fetch(`${RAW_URL}/history/summary.json`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`summary.json: ${response.status}`);
  return response.json();
}

// GitHub allows 60 of these an hour per IP, and a school shares one, so a refusal must not fail the page.
async function fetchIssues(label) {
  try {
    const response = await fetch(issuesUrl(label));
    if (!response.ok) return null;
    const issues = await response.json();
    return issues.filter((issue) => !issue.pull_request);
  } catch {
    return null;
  }
}

// Days before Upptime's first check of a service show as not monitored.
async function fetchStartTime(slug) {
  try {
    const response = await fetch(`${RAW_URL}/history/${slug}.yml`, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.text()).match(/^startTime:\s*(\S+)/m)?.[1] ?? null;
  } catch {
    return null;
  }
}
