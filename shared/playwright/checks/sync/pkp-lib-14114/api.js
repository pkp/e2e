// PR review of pkp/pkp-lib#14114 (issue pkp/pkp-lib#14098): what the author response endpoints answer each role.
// OJS on PKP's default test dataset, submission 13, after the kept walk (MODE=walk) of
// ../../issues/assistant-completed-author-response-reads-submitted/walk.js: the response is modified and
// complete, svogt is the review stage's Funding coordinator. mfritz (Copyeditor) is not assigned to it; after
// that walk's MODE=prep mfritz is assigned on Copyediting alone, an assistant role without the review stage.
//   reads     GET of the single response: assistant, editor, author, copyeditor (READS_ONLY=1 stops here)
//   refusals  the assistant's request, modify, complete/revert and delete calls, and the response unchanged after them
//   revert    the editor reverts the completion: what editor, assistant and author are sent; then completes it again
//
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-14114/api.js
const {forEachApp, launch, signIn, record, sql, idle} = require('../../../probe');

const ID = 13;

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const base = (p) => `${app.baseURL}/index.php/${app.contextPath}/${p}`;
    const row = sql(app, `select r.response_id, r.review_round_id from review_round_author_responses r join review_rounds rr on rr.review_round_id = r.review_round_id where rr.submission_id = ${ID}`);
    const [responseId, roundId] = String(row).trim().split(/[|\t,]/);
    const one = `reviews/${ID}/${roundId}/authorResponse/${responseId}`;
    const facts = {responseId, roundId};

    const as = async (username, fn) => {
        const {page, close} = await launch(app);
        try {
            await signIn(page, username, {contextPath: app.contextPath});
            await page.goto(base('en/user/profile'));
            await idle(page);
            return await fn((method, p, body) => page.evaluate(async ({url, method, body}) => {
                const headers = {'X-Csrf-Token': window.pkp?.currentUser?.csrfToken || '', Accept: 'application/json', 'Content-Type': 'application/json'};
                const r = await fetch(url, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
                const text = await r.text();
                let json = null;
                try { json = JSON.parse(text); } catch (_) { /* not json */ }
                return {status: r.status, hadToken: !!headers['X-Csrf-Token'], json, text: json ? undefined : text.slice(0, 300)};
            }, {url: base(`api/v1/${p}`), method, body}));
        } finally {
            await close();
        }
    };
    const FIELDS = ['dateConfirmed', 'dateReverted', 'confirmationChangedByUser', 'lastModifiedByUser'];
    const state = (r) => (r.status !== 200 || !r.json ? {status: r.status, body: r.json || r.text} : {
        status: 200, ...Object.fromEntries(FIELDS.map((f) => [f, f in r.json ? r.json[f] : '(not sent)'])),
    });
    const read = (username) => as(username, async (call) => state(await call('GET', one)));
    const say = (k, v) => { facts[k] = v; console.log(`[api] ${k}: ${JSON.stringify(v)}`); };

    // Reads only, each in its own browser, so they run side by side.
    const readAll = async (prefix, users) => {
        const got = await Promise.all(users.map(([, u]) => read(u)));
        users.forEach(([k], i) => say(`${prefix}-${k}`, got[i]));
    };
    const ROLES = [['assistant', 'svogt'], ['editor', 'dbarnes'], ['author', 'lkumiega']];
    await readAll('read', [...ROLES, ['copyeditor', 'mfritz']]);
    if (process.env.READS_ONLY) return record('facts-api-reads', facts);
    say('refusals', await as('svogt', async (call) => {
        const out = {};
        const before = await call('GET', one);
        const keep = async (k, ...a) => { const r = await call(...a); out[k] = {status: r.status, hadToken: r.hadToken, body: r.json || r.text}; };
        await keep('request', 'POST', `reviews/${ID}/${roundId}/authorResponse/requestResponse`, {});
        await keep('modify', 'PUT', one, {authorResponse: {en: '<p>changed by the assistant</p>'}, associatedAuthorIds: (before.json?.associatedAuthors || []).map((a) => a.id)});
        await keep('revert', 'PUT', `${one}/confirmation`, {markAs: 'reverted'});
        await keep('delete', 'DELETE', one);
        out.unchanged = JSON.stringify((await call('GET', one)).json) === JSON.stringify(before.json);
        return out;
    }));
    const mark = (markAs) => as('dbarnes', async (call) => state(await call('PUT', `${one}/confirmation`, {markAs})));
    say('revert', await mark('reverted'));
    await readAll('reverted', ROLES);
    say('complete-again', await mark('confirmed'));
    record('facts-api', facts);
});
