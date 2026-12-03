// @ts-check

import { renderProfileCard } from "../src/cards/profile.js";
import { guardAccess } from "../src/common/access.js";
import {
  CACHE_TTL,
  resolveCacheSeconds,
  setCacheHeaders,
  setErrorCacheHeaders,
} from "../src/common/cache.js";
import {
  MissingParamError,
  retrieveSecondaryMessage,
} from "../src/common/error.js";
import { parseArray } from "../src/common/ops.js";
import { renderError } from "../src/common/render.js";
import { fetchContributionCalendar } from "../src/fetchers/contributions.js";
import { fetchStats } from "../src/fetchers/stats.js";

// @ts-ignore
export default async (req, res) => {
  const { username, exclude_repo, cache_seconds } = req.query;
  res.setHeader("Content-Type", "image/svg+xml");

  const access = guardAccess({
    res,
    id: username,
    type: "username",
    colors: {},
  });
  if (!access.isPassed) {
    return access.result;
  }

  try {
    const [stats, daily] = await Promise.all([
      fetchStats(username, true, parseArray(exclude_repo)),
      fetchContributionCalendar(username),
    ]);
    const cacheSeconds = resolveCacheSeconds({
      requested: parseInt(cache_seconds, 10),
      def: CACHE_TTL.STATS_CARD.DEFAULT,
      min: CACHE_TTL.STATS_CARD.MIN,
      max: CACHE_TTL.STATS_CARD.MAX,
    });

    setCacheHeaders(res, cacheSeconds);

    return res.send(
      renderProfileCard({
        daily,
        stars: stats.totalStars,
        commits: stats.totalCommits,
        prs: stats.totalPRs,
        issues: stats.totalIssues,
        contributedTo: stats.contributedTo,
      }),
    );
  } catch (err) {
    setErrorCacheHeaders(res);
    return res.send(
      renderError({
        message:
          err instanceof Error ? err.message : "An unknown error occurred",
        secondaryMessage:
          err instanceof Error ? retrieveSecondaryMessage(err) : undefined,
        renderOptions: {
          show_repo_link: !(err instanceof MissingParamError),
        },
      }),
    );
  }
};
