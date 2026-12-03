// @ts-check

import { CustomError, MissingParamError } from "../common/error.js";
import { wrapTextMultiline } from "../common/fmt.js";
import { request } from "../common/http.js";
import { logger } from "../common/log.js";
import { retryer } from "../common/retryer.js";

/**
 * @typedef {{ date: string, count: number }} ContributionDay
 */

/**
 * Contribution calendar fetcher.
 *
 * @param {{ login: string }} variables Fetcher variables.
 * @param {string} token GitHub token.
 * @returns {Promise<import('axios').AxiosResponse>} Axios response.
 */
const fetcher = (variables, token) => {
  return request(
    {
      query: `
      query contributionCalendar($login: String!) {
        user(login: $login) {
          contributionsCollection {
            contributionCalendar {
              weeks {
                contributionDays {
                  date
                  contributionCount
                }
              }
            }
          }
        }
      }
      `,
      variables,
    },
    {
      Authorization: `bearer ${token}`,
    },
  );
};

/**
 * Fetch the contribution calendar of the last year, including the private
 * contributions visible to the instance token.
 *
 * @param {string} username GitHub username.
 * @returns {Promise<ContributionDay[]>} Daily contribution counts, oldest first.
 */
const fetchContributionCalendar = async (username) => {
  if (!username) {
    throw new MissingParamError(["username"]);
  }

  const res = await retryer(fetcher, { login: username });

  if (res.data.errors) {
    logger.error(res.data.errors);
    if (res.data.errors[0].type === "NOT_FOUND") {
      throw new CustomError(
        res.data.errors[0].message || "Could not fetch user.",
        CustomError.USER_NOT_FOUND,
      );
    }
    throw new CustomError(
      wrapTextMultiline(
        res.data.errors[0].message ||
          "Could not fetch the contribution calendar.",
        90,
        1,
      )[0],
      CustomError.GRAPHQL_ERROR,
    );
  }

  return res.data.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap(
      (/** @type {{ contributionDays: any[] }} */ week) =>
        week.contributionDays,
    )
    .map((/** @type {{ date: string, contributionCount: number }} */ day) => ({
      date: day.date,
      count: day.contributionCount,
    }))
    .sort(
      (/** @type {ContributionDay} */ a, /** @type {ContributionDay} */ b) =>
        a.date.localeCompare(b.date),
    );
};

export { fetchContributionCalendar };
export default fetchContributionCalendar;
