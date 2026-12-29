/**
 * @file shared/playwright/checks/U19/repository-id.js
 *
 * The OAI repository id of the fleet a check runs on, as its own site-wide
 * Identify answers it: a campaign fleet's is built from its database name, a
 * dataset fleet's comes with the dataset.
 */
async function repositoryId(app) {
    const url = app.url('/index.php/index/oai?verb=Identify');
    const answer = await fetch(url);
    const [, id] = (await answer.text()).match(/<repositoryIdentifier>([^<]+)</) || [];
    if (!id) {
        throw new Error(`U19: no repositoryIdentifier at ${url} (${answer.status})`);
    }
    return id;
}

module.exports = {repositoryId};
