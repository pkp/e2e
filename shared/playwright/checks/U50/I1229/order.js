// U50 claim check, chunk I1229 (incidentals of 2026-12-25), OJS only: which article order an issue keeps.
// Spec: docs/specs/U50-*.md Rules 10, 10a, 10b, register A22.
//
// One scratch journal, three articles in "Articles" of each issue, seeded published; the manager drives, a signed-out
// visitor reads the issue's page five times after each step (the distinct orders), the tab is read once.
//   Vol. 1  nobody orders it, nothing on it is saved: read, after "Done" in Vol. 2's "Order", after the journal's
//           "Sections" list is reordered and put back
//   Vol. 3  never ordered: article 2 "Unpublish" then "Publish"; then articles 1 and 3 "Create New
//           Version" › "Publish"
//   Vol. 4  article 2 given a new version, left unpublished; "Order", article 3 dragged to the top, "Done"; then the
//           new version published
//   Vol. 5  (control) the same drag and "Done"; then article 2 given a new version and that published; then article 1
//           "Unpublish" then "Publish"
// The numbers the articles hold (`publications.seq`) are read from the database as evidence only.
//   PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK1 PROBE_RUN=r1 bin/app-lock.sh shared ojs -- node bin/probe.js ojs shared/playwright/checks/U50/I1229/order.js
// (then PROBE_RUN=r2). Facts in order-facts-<run>-ojs.json; no assertions. Uses openWorkflow, unpublish and publish of
// ../../issues/issue-articles-change-order-between-loads/lib.js.
const {forEachApp, launch, signIn, screen, shot, record, sql, tag, idle} = require('../../../probe');
const L = require('../../issues/issue-articles-change-order-between-loads/lib');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const Meta = require('../../../../../apps/ojs/playwright/pages/PublicationMetadataPages.js');
    const t = tag('ik1ord');
    const vols = [1, 2, 3, 4, 5];
    const c = await app.api.createContext({
        tag: t, context: {name: 'Order Review', acronym: 'OR', contactName: 'Mia Manager', contactEmail: `${t}contact@mail.test`},
        users: [{username: `${t}mgr`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}],
        sections: [{title: 'Articles', abbrev: 'ART'}, {title: 'Reviews', abbrev: 'REV'}],
        issues: vols.map((v) => ({volume: v, number: '1', year: 2026, published: true})),
    });
    const J = c.path || t;
    const A = Object.create(app, {contextPath: {value: J, enumerable: true}});
    const issueId = Object.fromEntries((c.issues || []).map((i) => [i.volume, i.id]));
    const label = (v) => `Vol. ${v} No. 1 (2026)`;
    const S = {};
    for (const v of vols) for (const n of [1, 2, 3]) {
        const r = await app.api.createSubmission({tag: `${t}v${v}n${n}`, context: J, submitter: `${t}au`, title: `V${v} article ${n}`, issue: {volume: v, number: '1', year: 2026}, section: 'ART', published: true});
        S[`${v}.${n}`] = r.submissionId;
    }
    record('order-seed', {J, issueId, S});
    const {page, close} = await launch(app);
    const V = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const step = async (k, fn) => {
        let v;
        try { v = (await fn()) ?? 'done'; } catch (e) {
            v = {FAILED: String(e.message || e).slice(0, 600)};
            await shot(page, `order-${k}-failed`, {viewport: true}).catch(() => {});
        }
        record('order-facts', {[k]: v}, {merge: true});
        console.log(`[ojs] ${k}: ${JSON.stringify(v).slice(0, 1200)}`);
    };
    const toc = async (v) => {
        const admin = new IssuesAdmin(page, J);
        await admin.goto('Back Issues');
        const win = await admin.openManagement('Back Issues', label(v));
        await win.openTab('Table of Contents');
        return win;
    };
    const read = async (v, k) => {
        const seen = [];
        for (let i = 0; i < 5; i++) {
            await V.page.goto(app.url(`/index.php/${J}/issue/view/${issueId[v]}`));
            seen.push((await V.page.locator('.obj_issue_toc .obj_article_summary .title a').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ').trim().replace(/^V\d article /, '')).join(', '));
        }
        record(`order-${k}-page`, await screen(V.page));
        const tab = await (await toc(v)).tocOutline();
        record(`order-${k}-tab`, await screen(page));
        const seq = sql(app, `select p.publication_id, p.seq, p.status, p.version_major, p.version_minor, s.submission_id from publications p join submissions s using (submission_id) where p.issue_id=${issueId[v]} order by 6, 1`).split('\n');
        return {page: [...new Set(seen)], tab, seq};
    };
    const orderAndDone = async (v) => {
        const win = await toc(v);
        const ordering = win.tocOrdering();
        await ordering.start();
        await win.dragArticle(`V${v} article 3`, `V${v} article 1`, 'above');
        // article 1 may stand below another: put 3 above every other
        const now = (await win.tocOutline()).filter((x) => !x.startsWith('#'));
        if (!/article 3/.test(now[0])) await win.dragArticle(`V${v} article 3`, now[0], 'above');
        const before = await win.tocOutline();
        await ordering.done();
        await idle(page);
        return {dragged: before};
    };
    const republish = async (id, v) => {
        await L.openWorkflow(page, A, id);
        const un = await L.unpublish(page);
        return {unpublish: un, publish: await L.publish(page, label(v))};
    };
    const newVersion = async (id) => {
        await L.openWorkflow(page, A, id);
        const Cls = Object.values(Meta).find((x) => typeof x === 'function' && x.prototype && x.prototype.createNewVersionUntouched);
        return new Cls(page, J).createNewVersionUntouched();
    };
    const publishNewest = async (id, v) => { await L.openWorkflow(page, A, id); return L.publish(page, label(v)); };
    try {
        await signIn(page, `${t}mgr`, {contextPath: J});
        // Vol. 1: nothing saved on it
        await step('v1-start', () => read(1, 'v1-start'));
        await step('v2-done', () => orderAndDone(2));
        await step('v2-read', () => read(2, 'v2-read'));
        await step('v1-after-done-elsewhere', () => read(1, 'v1-after-done-elsewhere'));
        await step('sections-reordered', async () => {
            const tab = new SectionsTab(page, J);
            await tab.goto();
            await tab.startOrdering();
            await tab.drag('Reviews', 'Articles');
            return (await tab.done()).status();
        });
        await step('v1-after-sections', () => read(1, 'v1-after-sections'));
        await step('v3-start', () => read(3, 'v3-start'));
        await step('v3-republish', () => republish(S['3.2'], 3));
        await step('v3-after-republish', () => read(3, 'v3-after-republish'));
        await step('v3-new-version', async () => ({id: await newVersion(S['3.1']), publish: await publishNewest(S['3.1'], 3)}));
        await step('v3-after-new-version', () => read(3, 'v3-after-new-version'));
        await step('v3-new-version-3', async () => ({id: await newVersion(S['3.3']), publish: await publishNewest(S['3.3'], 3)}));
        await step('v3-after-new-version-3', () => read(3, 'v3-after-new-version-3'));
        await step('v1-after-others-republished', () => read(1, 'v1-after-others-republished'));
        // Vol. 4: the newer version exists at "Done"
        await step('v4-draft', () => newVersion(S['4.2']));
        await step('v4-done', () => orderAndDone(4));
        await step('v4-after-done', () => read(4, 'v4-after-done'));
        await step('v4-publish-draft', () => publishNewest(S['4.2'], 4));
        await step('v4-after-publish', () => read(4, 'v4-after-publish'));
        // Vol. 5: the newer version made after "Done"
        await step('v5-done', () => orderAndDone(5));
        await step('v5-after-done', () => read(5, 'v5-after-done'));
        await step('v5-new-version', async () => ({id: await newVersion(S['5.2']), publish: await publishNewest(S['5.2'], 5)}));
        await step('v5-after-new-version', () => read(5, 'v5-after-new-version'));
        await step('v5-republish', () => republish(S['5.1'], 5));
        await step('v5-after-republish', () => read(5, 'v5-after-republish'));
    } finally {
        await close();
        await V.close();
    }
});
