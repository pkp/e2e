// U48, chunk I0101 (flake u48s13-jats-two-files, 2027-01-01), OJS only, on `main` and on stable-3_5_0: two files handed to
// the "JATS XML" page together, and what the page shows beside what is stored, by the order in which the server took them.
// Spec: lines/stable-3_5_0/docs/specs/U48-jats-and-body-text.md Rule 4b; docs/specs/U48-jats-and-body-text.md Rules 3, 4.
//
//   plain       article.xml and second.xml dropped together, nothing held
//   req-first   the first file's request let out only after the second's answer: the server takes the second first
//   req-second  the second file's request let out only after the first's answer: the order of the drop
//   ans-first   the server takes them in the order of the drop; the first's answer reaches the page 1.5 s after the second's
//   ans-second  the same, the second's answer held 4 s
//   long-first  nothing held: a first file of about 1.8 MB and a short second one, dropped
//   long-second nothing held: the short one first (control)
//   picker      long-first again, chosen in "Upload"'s file picker
//
// Each case has an article of its own in a scratch journal. The page is read 2 s and 10 s after both answers, then "Title &
// Abstract" and "JATS XML" are pressed and it is read again. Facts in two-files[-<run>]-ojs.json; no assertions. Twice each:
//   PROBE_FEATURE=flake-0101 PROBE_AGENT=u48s13-main PROBE_RUN=r1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U48/I0101/two-files.js
//   on 3.5: PKP_E2E_LINE=stable-3_5_0 in front, PROBE_FEATURE=flake-0101-3_5, PROBE_AGENT=u48s13-35. CASES=plain,picker narrows.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, outFile} = require('../../../probe');
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALL = ['plain', 'req-first', 'req-second', 'ans-first', 'ans-second', 'long-first', 'long-second', 'picker'];
const CASES = (process.env.CASES || ALL.join(',')).split(',');

const xml = (title, padding = 0) => `<?xml version="1.0" encoding="UTF-8"?>
<article xmlns:xlink="http://www.w3.org/1999/xlink" article-type="research-article"><front><article-meta><title-group>
<article-title>${title}</article-title></title-group></article-meta></front>
<body><p>${'Tides come and go. '.repeat(Math.ceil(padding / 19))}</p></body></article>
`;

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const dir = path.join(path.dirname(outFile('x')), 'files');
    fs.mkdirSync(dir, {recursive: true});
    const file = (name, text) => { const f = path.join(dir, name); fs.writeFileSync(f, text); return f; };
    const first = file('article.xml', xml('First article'));
    const second = file('second.xml', xml('Second article'));
    const long = file('long.xml', xml('Long article', 1_800_000));
    const t = tag('u48two');
    const c = await app.api.createContext({
        tag: t, context: {name: 'Tidal Review', acronym: 'TR', contactName: 'Mia Manager', contactEmail: `${t}c@mail.test`},
        users: [{username: `${t}mgr`, roles: ['manager'], givenName: 'Mia', familyName: 'Manager'}, {username: `${t}au`, roles: ['author'], givenName: 'Ada', familyName: 'Alpha'}],
    });
    const J = c.path || t;
    const {page, close} = await launch(app);
    await page.addInitScript(() => {
        window.__uploads = [];
        const send = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.send = function (body) {
            if (body instanceof FormData && body.has('file')) {
                const u = {name: body.get('name'), sent: Math.round(performance.now())};
                window.__uploads.push(u);
                this.addEventListener('load', () => { u.answered = Math.round(performance.now()); u.status = this.status; });
            }
            return send.call(this, body);
        };
    });
    try {
        await signIn(page, `${t}mgr`, {contextPath: J});
        for (const name of CASES) {
            const {submissionId} = await app.api.createSubmission({tag: `${t}${name.replace('-', '')}`, context: J, submitter: `${t}au`, title: `Tidal ${name}`, decisions: ['skipExternalReview', 'sendToProduction']});
            const files = /^(long-first|picker)$/.test(name) ? [long, second] : name === 'long-second' ? [second, long] : [first, second];
            const names = files.map((f) => path.basename(f));
            const panel = page.locator('.jatsPanel').first();
            const entry = async (label) => { await page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]').locator('nav a').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).last().click(); await idle(page); };
            await page.goto('about:blank');
            await page.goto(app.url(`/index.php/${J}/en/dashboard/editorial?workflowSubmissionId=${submissionId}`));
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor();
            await idle(page);
            await entry('JATS XML');
            await panel.locator('.filePanel__ready').waitFor();
            await screen(page); // the notices so far

            // What the page sends and hears, by file (the page's own clock), and the holds: a request or an answer of one
            // file kept back relative to the other's. Through CDP, which passes the file on whole (a `route.fetch()` sends
            // it empty).
            await page.evaluate(() => { window.__uploads = []; });
            const heard = (n) => page.waitForFunction((x) => window.__uploads.some((u) => u.name === x && u.answered), n, {timeout: 60_000});
            const held = /^(req|ans)-/.test(name);
            const hold = held ? await page.context().newCDPSession(page) : null;
            if (hold) {
                const [A, B] = names, paused = [];
                hold.on('Fetch.requestPaused', async (e) => {
                    const go = () => hold.send('Fetch.continueRequest', {requestId: e.requestId}).catch(() => {});
                    if (e.request.method !== 'POST') return go();
                    const atAnswer = e.responseStatusCode !== undefined;
                    const nth = atAnswer ? paused.find((x) => x.id === e.networkId).n : names[paused.length];
                    if (!atAnswer) paused.push({id: e.networkId, n: nth});
                    if (!atAnswer && name === 'req-first' && nth === A) { await heard(B); await sleep(300); }
                    if (!atAnswer && name === 'req-second' && nth === B) { await heard(A); await sleep(300); }
                    if (!atAnswer && name.startsWith('ans-') && nth === B) await sleep(1500); // the first is taken by then
                    if (atAnswer && name === 'ans-first' && nth === A) { await heard(B); await sleep(1500); }
                    if (atAnswer && name === 'ans-second' && nth === B) await sleep(4000);
                    return go();
                });
                const urlPattern = '*/jats';
                await hold.send('Fetch.enable', {patterns: [{urlPattern, requestStage: 'Request'}, {urlPattern, requestStage: 'Response'}]});
            }
            if (name === 'picker') {
                const [chooser] = await Promise.all([page.waitForEvent('filechooser'), panel.getByRole('button', {name: 'Upload', exact: true}).click()]);
                await chooser.setFiles(files);
            } else {
                const box = await page.locator('[data-cy="workflow-primary-items"]').first().boundingBox();
                const at = {x: box.x + Math.min(box.width / 2, 300), y: box.y + 100};
                const cdp = await page.context().newCDPSession(page);
                const data = {items: [], files, dragOperationsMask: 1};
                for (const type of ['dragEnter', 'dragOver', 'drop']) { await cdp.send('Input.dispatchDragEvent', {type, ...at, data}); await sleep(200); }
                await cdp.detach();
            }
            await page.waitForFunction(() => window.__uploads.filter((u) => u.answered).length === 2, null, {timeout: 60_000});
            const read = async () => ({
                loadingSign: await panel.locator('.filePanel__loading').isVisible(),
                title: ((await panel.locator('.filePanel__fileContent').innerText().catch(() => '')).match(/<article-title[^>]*>\s*([\s\S]*?)\s*<\/article-title>/) || [])[1] || null,
                line: flat(await panel.locator('.filePanel__fileContentFooter, .filePanel__defaultContentFooter').innerText({timeout: 500}).catch(() => null)),
                buttons: (await panel.locator('.filePanel__header button').allInnerTexts()).map((x) => flat(x)),
            });
            await sleep(2000);
            const fact = {order: names, uploads: await page.evaluate(() => window.__uploads), after2s: await read()};
            fact.notices = (await screen(page)).notices;
            await sleep(8000);
            fact.after10s = await read();
            await shot(page, `two-files-${name}`, {viewport: true});
            if (hold) await hold.detach();
            await entry('Title & Abstract');
            await entry('JATS XML');
            await panel.locator('.filePanel__ready').waitFor({timeout: 20_000}).catch(() => {});
            fact.reopened = await read();
            record('two-files', {[name]: fact}, {merge: true});
            console.log(`[${name}] ${JSON.stringify(fact)}`);
        }
    } finally {
        await close();
    }
});
