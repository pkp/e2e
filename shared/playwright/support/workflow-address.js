// @ts-check
/**
 * @file shared/playwright/support/workflow-address.js
 *
 * The address the page objects open a submission's workflow at: the
 * dashboard's own deep link, with the list behind the panel searched for
 * that submission's number, as a user who looked it up and pressed "View"
 * has it. The panel is the same; the list holds the one row instead of a
 * page of thirty other tests' submissions.
 *
 * Those thirty were the dearest request of the suite: the list is fetched
 * on every opening and again after every action in the panel, and a
 * worker's server answers one request at a time, so the panel's own
 * requests waited behind it (5,500 fetches, 7% of the OJS suite's time,
 * 2026-12-22).
 *
 * The view is named because the dashboard drops the phrase when it has to
 * pick the view itself; each is its dashboard's first, the one the bare
 * address opens. For someone without that view the dashboard falls back to
 * the bare address's behavior.
 *
 * A test about the address itself (an emailed link, a refused reader, U24's
 * doors) types the bare one: `WorkflowPage.editorialUrl()` / `authorUrl()`.
 */

/**
 * @param {string} contextPath the context's path, with a locale segment when the caller uses one
 * @param {number|string} submissionId
 * @param {{author?: boolean, menuKey?: string|null}} [options] author: My Submissions; menuKey: the panel's page
 * @returns {string}
 */
function workflowAddress(contextPath, submissionId, {author = false, menuKey = null} = {}) {
    const [dashboard, view] = author ? ['mySubmissions', 'active'] : ['editorial', 'assigned-to-me'];
    const key = menuKey ? `&workflowMenuKey=${menuKey}` : '';
    return `/index.php/${contextPath}/dashboard/${dashboard}?currentViewId=${view}&searchPhrase=${submissionId}&workflowSubmissionId=${submissionId}${key}`;
}

module.exports = {workflowAddress};
