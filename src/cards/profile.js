// @ts-check

// Layout and palette ported from the "pine-tree" theme of
// kgnio/github-profile-stats-card, with totals taken from the stats fetcher.
//
// MIT License. Copyright (c) 2025 Kağan Mamak.
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions: The above copyright
// notice and this permission notice shall be included in all copies or
// substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS",
// WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
// THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE
// FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
// TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR
// THE USE OR OTHER DEALINGS IN THE SOFTWARE.

const W = 1080;
const H = 260;
const PAD = 14;

const COLORS = {
  bgStops: ["#F2FBF4", "#EFE6D7"],
  cardStroke: "#B69B78",
  divider: "#B69B78",
  panelBg: "#FBF8F3",
  panelStroke: "#C3A382",
  textStrong: "#142017",
  textMuted: "#2E3C33",
  textDim: "#55665B",
  accentStops: ["#1F8A4C", "#6D28D9", "#9A7B4F"],
  chartFill: "#1F8A4C",
  listLabel: "#1F8A4C",
  listValue: "#1F2A23",
  listIcon: "#6D28D9",
};

const FONT_FAMILY =
  '"Tahoma","Verdana","Segoe UI",system-ui,-apple-system,Roboto,Helvetica,Arial,sans-serif';

const LEFT_DIVIDER_X = 430;
const RIGHT_DIVIDER_X = 750;
const DIVIDER_Y = 52;

const CHART_X = 48;
const CHART_Y = 58;
const CHART_W = 340;
const CHART_H = 96;
const CHART_PAD = 14;
const GRID_LINES = 4;

const RING_R = 52;
const RING_STROKE = 10;
const RING_CY = 108;

const LIST_X = RIGHT_DIVIDER_X + 28;
const LIST_Y = 66;
const LIST_ROW_H = 32;

const ICONS = {
  star: "M12 2.2l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.7 6.1 20.2l1.2-6.5-4.8-4.6 6.6-.9L12 2.2z",
  commit: "M9 12a3 3 0 1 0 6 0Zm-7 0h4m8 0h8",
  pr: "M6 4v16m0-13a2 2 0 1 0 0-4Zm0 14a2 2 0 1 0 0-4Zm6-14h6a2 2 0 0 1 2 2v7m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  issue: "M12 2a10 10 0 1 0 0 20Zm0 6v6m0 4h.01",
  list: "M4 6h16M4 10h16M4 14h16M4 18h16",
};

/**
 * @typedef {{ date: string, count: number }} ContributionDay
 */

/**
 * Computes contribution totals and streaks from daily counts. The last day is
 * today; while it has no contributions yet the current streak counts back from
 * yesterday, so the streak does not read 0 every morning.
 *
 * @param {ContributionDay[]} daily Daily counts, oldest first.
 * @returns {{ total: number, current: number, longest: number, lastActive: string | null }} Streak summary.
 */
const summarizeContributions = (daily) => {
  let total = 0;
  let longest = 0;
  let run = 0;
  for (const day of daily) {
    total += day.count;
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  let current = 0;
  const start =
    daily.length > 0 && daily[daily.length - 1].count === 0
      ? daily.length - 2
      : daily.length - 1;
  for (let i = start; i >= 0 && daily[i].count > 0; i--) {
    current++;
  }

  let lastActive = null;
  for (let i = daily.length - 1; i >= 0; i--) {
    if (daily[i].count > 0) {
      lastActive = daily[i].date;
      break;
    }
  }

  return { total, current, longest, lastActive };
};

/**
 * @param {number} x Divider x position.
 * @returns {string} Dashed divider SVG.
 */
const renderDivider = (x) => `
    <line x1="${x}" y1="${DIVIDER_Y}" x2="${x}" y2="${H - DIVIDER_Y}"
      stroke="${COLORS.divider}" stroke-width="1" stroke-dasharray="3 7" opacity="0.85" />
    <line x1="${x}" y1="${DIVIDER_Y}" x2="${x}" y2="${H - DIVIDER_Y}"
      stroke="url(#accent)" stroke-width="1.4" stroke-dasharray="2 7" opacity="0.65" />`;

/**
 * Renders the 30-day "forest" chart: one stem with a dot per day.
 *
 * @param {number[]} values Daily counts.
 * @returns {string} Chart SVG.
 */
const renderChart = (values) => {
  const max = Math.max(1, ...values);
  const denom = Math.max(1, values.length - 1);
  const iw = CHART_W - CHART_PAD * 2;
  const ih = CHART_H - CHART_PAD * 2;
  const baseY = CHART_PAD + ih;

  return values
    .map((value, i) => {
      const x = (CHART_PAD + (iw * i) / denom).toFixed(2);
      const y = (CHART_PAD + ih - (ih * value) / max).toFixed(2);
      return `
      <line x1="${x}" y1="${baseY.toFixed(2)}" x2="${x}" y2="${y}"
        stroke="${COLORS.chartFill}" stroke-width="2.16" stroke-linecap="round" opacity="0.9" />
      <circle cx="${x}" cy="${y}" r="3.20"
        fill="${COLORS.chartFill}" stroke="url(#accent)" stroke-width="1" fill-opacity="0.98" />`;
    })
    .join("");
};

/**
 * Renders the pine-tree profile card.
 *
 * @param {object} input Card data.
 * @param {ContributionDay[]} input.daily Daily contribution counts of the last year, oldest first.
 * @param {number} input.stars Total stars.
 * @param {number} input.commits Total commits.
 * @param {number} input.prs Total pull requests.
 * @param {number} input.issues Total issues.
 * @param {number} input.contributedTo Number of repositories contributed to.
 * @returns {string} Card SVG.
 */
const renderProfileCard = ({
  daily,
  stars,
  commits,
  prs,
  issues,
  contributedTo,
}) => {
  const { total, current, longest, lastActive } = summarizeContributions(daily);
  const series = daily.slice(-30).map((day) => day.count);
  const maxLabel = Math.max(1, ...series);

  const midX = (LEFT_DIVIDER_X + RIGHT_DIVIDER_X) / 2;
  const circumference = 2 * Math.PI * RING_R;
  const ratio = Math.min(1, current / Math.max(1, longest, current));
  const dash = `${(ratio * circumference).toFixed(2)} ${circumference.toFixed(2)}`;

  const gridLines = Array.from({ length: GRID_LINES + 1 }, (_, i) => {
    const y = (
      CHART_PAD +
      ((CHART_H - CHART_PAD * 2) * i) / GRID_LINES
    ).toFixed(2);
    return `<line x1="${CHART_PAD}" y1="${y}" x2="${CHART_W - CHART_PAD}" y2="${y}"
      stroke="${COLORS.panelStroke}" opacity="0.66" />`;
  }).join("");

  const fmt = (/** @type {number} */ n) => n.toLocaleString("en-US");
  const rows = [
    { icon: ICONS.star, filled: true, label: "Total Stars:", value: stars },
    { icon: ICONS.commit, label: "Total Commits:", value: commits },
    { icon: ICONS.pr, label: "Total PRs:", value: prs },
    { icon: ICONS.issue, label: "Total Issues:", value: issues },
    { icon: ICONS.list, label: "Contributed to:", value: contributedTo },
  ]
    .map((row, i) => {
      const icon = row.filled
        ? `<path d="${row.icon}" fill="${COLORS.listIcon}" opacity="0.92" />`
        : `<path d="${row.icon}" stroke="${COLORS.listIcon}" stroke-width="2"
            stroke-linecap="round" stroke-linejoin="round" opacity="0.92" />`;
      return `
      <g transform="translate(0,${i * LIST_ROW_H})">
        <svg x="0" y="-15" width="20" height="20" viewBox="0 0 24 24" fill="none">
          ${icon}
        </svg>
        <text x="30" y="0" fill="${COLORS.listLabel}" font-size="14.5" font-weight="650">${row.label}</text>
        <text x="186" y="0" fill="${COLORS.listValue}" font-size="14.5" font-weight="850">${fmt(row.value)}</text>
      </g>`;
    })
    .join("");

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none"
  xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="titleId descId">
  <title id="titleId">GitHub profile stats</title>
  <desc id="descId">${fmt(total)} contributions in the last year, ${current}-day streak, ${fmt(stars)} stars, ${fmt(commits)} commits, ${fmt(prs)} pull requests, ${fmt(issues)} issues, contributed to ${fmt(contributedTo)} repositories</desc>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="${W}" y2="${H}" gradientUnits="userSpaceOnUse">
      <stop stop-color="${COLORS.bgStops[0]}" />
      <stop offset="1" stop-color="${COLORS.bgStops[1]}" />
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      ${COLORS.accentStops.map((color, i) => `<stop offset="${i / 2}" stop-color="${color}" />`).join("")}
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="18" flood-color="#000000" flood-opacity="0.12" />
    </filter>
    <style>
      text { font-family: ${FONT_FAMILY}; dominant-baseline: alphabetic; }
    </style>
  </defs>

  <rect x="${PAD}" y="${PAD}" width="${W - PAD * 2}" height="${H - PAD * 2}"
    rx="22" fill="url(#bg)" stroke="${COLORS.cardStroke}" stroke-width="1" filter="url(#shadow)" />
  <path d="M${W - 360} ${PAD} L${W - 140} ${PAD} L${W - 40} ${H - PAD} L${W - 260} ${H - PAD} Z"
    fill="url(#accent)" opacity="0.08" />
  ${renderDivider(LEFT_DIVIDER_X)}
  ${renderDivider(RIGHT_DIVIDER_X)}

  <g transform="translate(${CHART_X},${CHART_Y})">
    <rect x="0" y="0" width="${CHART_W}" height="${CHART_H}" rx="16"
      fill="${COLORS.panelBg}" stroke="${COLORS.panelStroke}" />
    ${gridLines}
    ${renderChart(series)}
    <text x="${CHART_PAD}" y="${CHART_H - 3}" fill="${COLORS.textDim}" font-size="11">Last 30 days</text>
    <text x="${CHART_W - CHART_PAD}" y="18" text-anchor="end" fill="${COLORS.textDim}" font-size="11">max ${maxLabel}</text>
    <g transform="translate(0,134)">
      <text x="0" y="0" fill="${COLORS.textStrong}" font-size="30" font-weight="820">${fmt(total)}</text>
      <text x="104" y="0" fill="${COLORS.textMuted}" font-size="14" font-weight="650">Total contributions</text>
      <text x="0" y="30" fill="${COLORS.textDim}" font-size="12">Last active</text>
      <text x="74" y="30" fill="${COLORS.textStrong}" font-size="12" font-weight="700">${lastActive || "-"}</text>
    </g>
  </g>

  <g>
    <circle cx="${midX}" cy="${RING_CY}" r="${RING_R}" stroke="${COLORS.divider}" stroke-width="${RING_STROKE}" />
    <circle cx="${midX}" cy="${RING_CY}" r="${RING_R}" stroke="url(#accent)" stroke-width="${RING_STROKE}"
      stroke-linecap="round" stroke-dasharray="${dash}" transform="rotate(-90 ${midX} ${RING_CY})" />
    <text x="${midX}" y="${RING_CY + 16}" text-anchor="middle" fill="${COLORS.textStrong}" font-size="40" font-weight="900">${current}</text>
    <text x="${midX}" y="${RING_CY + 84}" text-anchor="middle" fill="${COLORS.textMuted}" font-size="14" font-weight="450">${current}-day commit streak</text>
    <text x="${midX}" y="${RING_CY + 104}" text-anchor="middle" fill="${COLORS.textDim}" font-size="12" font-weight="420">Coding consistently for ${current} days in a row.</text>
  </g>

  <g transform="translate(${LIST_X},${LIST_Y})">
    ${rows}
  </g>
</svg>`;
};

export { renderProfileCard, summarizeContributions };
export default renderProfileCard;
