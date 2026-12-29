// U28 "Reviewer's review" on stable-3_5_0: claim check chunk K2, steps 1 and 2 of the review wizard, the
// answer to a request, and who is refused (spec Actors rows 2-4, Fields step 1 and the decline window,
// Rules 6-11 and 15, Side effects "Accepting" and "Declining", the Settings bullets those rest on, register
// A3 and A6). Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md.
//
// Run, the 3.5 fleets up (PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature U28-stable-3_5_0):
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U28-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=step1 \
//       bin/app-lock.sh shared ojs -- node bin/probe.js ojs \
//       lines/stable-3_5_0/shared/playwright/checks/U28-stable-3_5_0/K2/k2.js
//
// Then omp the same way, and both again as PROBE_RUN=s2 (every fact is read twice, each run on scratch
// journals or presses of its own; `publicknowledge` and the roster are only read). PART picks the parts, a
// comma list, default all of the app's:
//   step1     Rules 6, 7, 9, 11, 15 (the assigned reviewer), Side effects "Accepting", td3, td11
//   filesearch  the "Search" link of step 1's "Review Files" list (Rule 7)
//   decline   the decline window and its ways out, Rule 10, Side effects "Declining", A3, td11
//   ci        Rules 8 and 11, "Restrict File Access", guidelines, td4 (every setting on from the seed)
//   refused   Rule 15, Actors rows 2 and 4, A6: every role at the wizard, the list and a file link
//   settings  the Settings bullets on their own screens, seeded, new ("Create Journal") and changed ones
//   oneclick  a one-click link after the reviewer declined
//   ops       OPS alone: the control for the two addresses
// Outputs: .reports/U28-stable-3_5_0/ccK2/<part>-<screen>-<run>-<app>.json (+ .png) and the part's
// answers in `<part>-facts-<run>-<app>.json`. Needs Mailpit. Helpers: ./lib.js.
const path = require('path');
const {forEachApp, loc, note, idle, record, signOut} = require('../../../probe');
const L = require('./lib');
const {P, flat, sleep, fact, sect, part, snap, actor, closeActor, journal, seed, tabsOf, readStep1, topWindow, readDetails,
    openRound, rowOf, rowText, rowMenu, editRequest, history, activityLog, mailTo, openLink, openPage} = L;

const ALL = ['step1', 'filesearch', 'decline', 'ci', 'refused', 'settings', 'oneclick', 'ops'];
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const brief = (ms) => ms.map((m) => ({subject: m.subject, from: m.from, replyTo: m.replyTo, to: m.to, text: m.text.slice(0, 700)}));

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const parts = {};
    const FILES = [{file: 'article.pdf'}, {file: 'notes.md'}];
    /** Who got a message about `s` since `since`: account → count, the first control waited for. */
    const whoGot = async (j, s, since, subject) => {
        const out = {};
        for (const k of ['ed', 'se', 'ge', 'dis', 'fund', 'mgr', 'au', 'rv1', 'rv2']) {
            if (!j.u[k]) continue;
            const ms = await app.mail._search({to: `${j.u[k]}@mail.test`, contains: s.tag, since});
            out[k] = (ms.messages || []).filter((m) => !subject || m.Subject.includes(subject)).length;
        }
        out.contact = ((await app.mail._search({to: j.contact, contains: s.tag, since})).messages || []).length;
        return out;
    };

    // =======================================================================================
    parts.step1 = async () => {
        const j = await journal(app, 'a', {metadata: {subjects: 'enable', disciplines: 'enable', agencies: 'enable', dataAvailability: 'enable'}});
        const team = [{username: j.u.ed, role: 'editor'}, {username: j.u.se, role: 'sectionEditor'}, {username: j.u.dis, role: 'sectionEditor'}, {username: j.u.fund, role: 'funding'}, ...(isOMP ? [] : [{username: j.u.ge, role: 'guestEditor'}])];
        const inv = [{username: j.u.rv1, status: 'invited'}];
        const m1 = await seed(app, j, 'm1', {reviewers: inv, files: FILES, participants: team, keywords: ['Alpha key', 'Beta key'], subjects: ['Subject one'], disciplines: ['Discipline one'], ...(isOMP ? {} : {supportingAgencies: ['Agency one']})}); // OMP: typed on the screen below
        const n1 = await seed(app, j, 'n1', {reviewers: inv, participants: team});
        const x1 = await seed(app, j, 'x1', {reviewers: inv, participants: []});
        const x2 = await seed(app, j, 'x2', {reviewers: inv, participants: [{username: j.u.dis, role: 'sectionEditor'}]});
        const r2 = await seed(app, j, 'r2', {participants: team, rounds: [{reviewers: [{username: j.u.rv1, status: 'completed', comments: 'Round one words.'}]}, {reviewers: inv}]});
        fact('ids', {m1: m1.id, n1: n1.id, x1: x1.id, x2: x2.id, r2: r2.id});

        const se = await actor(app, j.u.se, j.J);
        await sect('type data availability', async () => {
            await openRound(se, m1, null);
            await se.page.getByRole('link', {name: 'Metadata', exact: true}).filter({visible: true}).first().click();
            const frame = se.page.locator('iframe[id*="dataAvailability"]').filter({visible: true}).first();
            await frame.waitFor({timeout: 30000}); await idle(se.page); await sleep(1500);
            await frame.contentFrame().locator('body').click();
            await frame.contentFrame().locator('body').pressSequentially('Data are on request.');
            if (isOMP) {
                const box = se.page.locator('input[id*="supportingAgencies"]').filter({visible: true}).first();
                fact('agencies box', await box.count());
                if (await box.count()) { await box.click(); await box.pressSequentially('Agency one'); await sleep(1500); await box.press('Enter'); await sleep(500); }
            }
            await se.page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click();
            await se.page.locator('.pkpFormPage__status', {hasText: 'Saved'}).first().waitFor({timeout: 30000});
            await snap(se.page, 'metadata-typed');
        });

        const rv = await actor(app, j.u.rv1, j.J);
        await sect('from the list', async () => {
            await rv.L.goto('actionRequired');
            fact('list row unanswered', flat(await rv.L.row(m1.tag).innerText()));
            await rv.L.openWizard(rv.L.row(m1.tag), 'Respond to request');
            const d = await readStep1(rv, 'step1-unanswered');
            fact('step1 unanswered', d);
            await loc(rv.page, 'step 1 › form', rv.page.locator('#reviewStep1Form'));
            fact('step1 order', ['Request for Review', isOMP ? 'Book Title' : 'Article Title', isOMP ? 'Description' : 'Abstract', 'Review Type', 'Review Files', 'View All Submission Details', 'Review Schedule', 'About Due Dates', 'Competing Interests', 'privacy statement', 'Decline Review Request', 'Accept Review'].map((x) => `${x}@${d.text.indexOf(x)}`));
            fact('consent html', await rv.page.locator('#reviewStep1Form label', {has: rv.page.locator('input[name=privacyConsent]')}).first().innerHTML().then((h) => flat(h, 400)));
        });
        await sect('typed steps', async () => {
            for (const n of [2, 3, 4]) {
                await rv.page.goto(rv.W.url(m1.id, n)); await rv.W.expectOpen(); await rv.W.expectStep(1);
                fact(`typed step ${n} unanswered`, {tabs: await tabsOf(rv.page), address: rv.page.url().split('index.php')[1]});
            }
        });
        await sect('no files, no terms', async () => {
            await rv.W.goto(n1.id);
            const d = await readStep1(rv, 'step1-nofiles');
            fact('step1 no files', {files: d.files, filesBlock: d.filesBlock});
            fact('details none, Anonymous/Anonymous', await readDetails(rv, 'details-none-doubleanonymous'));
        });
        await sect('details and dialogs', async () => {
            await rv.W.goto(m1.id); await rv.W.expectStep(1);
            fact('details full, Anonymous/Anonymous', await readDetails(rv, 'details-full-doubleanonymous'));
            await rv.W.aboutDueDatesLink.click(); await sleep(600);
            await snap(rv.page, 'about-due-dates');
            fact('about due dates', await topWindow(rv.page));
            await rv.page.getByRole('dialog').filter({hasText: 'either accept or decline'}).getByRole('button').first().click();
            await sleep(700);
            fact('about due dates closed', await topWindow(rv.page));
        });
        await sect('consent refused', async () => {
            await rv.W.goto(m1.id); await rv.W.expectStep(1); await idle(rv.page);
            await rv.W.acceptButton.click(); await sleep(1500);
            await snap(rv.page, 'consent-refused');
            fact('consent refused', {tabs: await tabsOf(rv.page), errors: await rv.page.locator('#reviewStep1Form .error').evaluateAll((e) => e.filter((x) => x.getClientRects().length && x.innerText).map((x) => `${x.tagName}[for=${x.getAttribute('for')}] ${x.innerText.trim()}`)), notices: await rv.page.locator('.app__notifications .pkpNotification').allInnerTexts()});
        });
        await sect('file link', async () => {
            const link = rv.W.reviewFileLink(1, 'article.pdf');
            fact('file link attributes', await link.first().evaluate((e) => ({target: e.target, rel: e.rel, download: e.getAttribute('download')})));
            const d = await rv.W.downloadReviewFile(1, 'article.pdf');
            await idle(rv.page);
            fact('file pressed on step 1', {name: d.suggestedFilename(), address: rv.page.url().split('index.php')[1], tabs: await tabsOf(rv.page), accept: await rv.W.acceptButton.isVisible()});
        });
        await sect('privacy link', async () => {
            await rv.W.goto(m1.id); await rv.W.expectStep(1);
            const pop = rv.page.context().waitForEvent('page', {timeout: 6000}).catch(() => null);
            await rv.W.privacyStatementLink.click(); const p = await pop; const pg = p || rv.page;
            await pg.waitForLoadState('load'); await sleep(800);
            fact('privacy link', {newTab: !!p, address: pg.url().split('index.php')[1], h1: await pg.locator('h1').allInnerTexts()});
            if (p) await p.close();
        });
        await sect('Anonymous/Disclosed', async () => {
            await openRound(se, m1);
            fact('row before', await rowText(se, 'Revone'));
            fact('edit window types', await editRequest(se, 'Revone', {type: 1, untick: 'notes.md', responseDue: day(9), reviewDue: day(20)}, 'edit-window'));
            await rv.W.goto(m1.id);
            const d = await readStep1(rv, 'step1-disclosed');
            fact('step1 Anonymous/Disclosed', {text: d.text.match(/Review Type[^|]*\|[^|]*/i), files: d.files, dates: d.readonly, wanted: [day(9), day(20)]});
            fact('details full, Anonymous/Disclosed', await readDetails(rv, 'details-full-disclosed'));
        });
        await sect('Open', async () => {
            await openRound(se, m1); await editRequest(se, 'Revone', {type: 3});
            await rv.W.goto(m1.id);
            fact('step1 Open', (await readStep1(rv, 'step1-open')).text.match(/Review Type[^|]*\|[^|]*/i));
            fact('details full, Open', await readDetails(rv, 'details-full-open'));
            await openRound(se, n1); await editRequest(se, 'Revone', {type: 3});
            await rv.W.goto(n1.id); await rv.W.expectStep(1);
            fact('details none, Open', await readDetails(rv, 'details-none-open'));
        });
        let since = new Date(Date.now() - 2000);
        await sect('accept', async () => {
            await rv.W.goto(m1.id); await rv.W.accept(); await idle(rv.page);
            const s = await snap(rv.page, 'step2-after-accept');
            fact('after accept', {tabs: await tabsOf(rv.page), text: flat(await rv.W.tabPanel(2).innerText(), 500), controls: await rv.W.tabPanel(2).locator('a:visible, button:visible').allInnerTexts(), address: rv.page.url().split('index.php')[1], notices: s.notices});
            await rv.page.goto(rv.W.url(m1.id)); await rv.W.expectOpen(); await rv.W.expectStep(2);
            fact('reload opens', await tabsOf(rv.page));
            await rv.page.goto(rv.W.url(m1.id, 4)); await rv.W.expectOpen(); await rv.W.expectStep(2);
            fact('typed step 4 after accept', await tabsOf(rv.page));
            await rv.W.goBackLink.click(); await rv.page.waitForLoadState('load'); await rv.W.expectOpen();
            const d = await readStep1(rv, 'step1-accepted');
            fact('step1 after accept, by Go Back', d);
            await rv.W.saveAndContinueButton.click(); await rv.W.expectStep(2);
            fact('Save and continue', await tabsOf(rv.page));
            await rv.W.continueToStep3(); await idle(rv.page); await rv.W.expectReviewFilesSettled(3);
            await snap(rv.page, 'step3');
            fact('step3', {tabs: await tabsOf(rv.page), files: await rv.W.reviewFilesGrid(3).locator('tbody tr:visible').allInnerTexts().then((x) => x.map((y) => flat(y))), guidelinesLine: await rv.W.guidelinesLink.count()});
            await rv.page.goto(rv.W.url(m1.id)); await rv.W.expectOpen(); await rv.W.expectStep(3);
            fact('reload after step 3', await tabsOf(rv.page));
            await rv.page.goto(rv.W.url(m1.id, 4)); await rv.W.expectOpen(); await rv.W.expectStep(3);
            fact('typed step 4 after step 3', await tabsOf(rv.page));
            await rv.W.selectStep(1); fact('step 1 tab revisited', await tabsOf(rv.page));
            await rv.L.goto('actionRequired'); fact('list row accepted', flat(await rv.L.row(m1.tag).innerText()));
        });
        await sect('accept, editor side', async () => {
            await app.mail.find({to: `${j.u.se}@mail.test`, contains: m1.tag, since, timeoutMs: 20000}).catch(() => fact('no accept email to se', true));
            await sleep(1500);
            fact('accept email reached', await whoGot(j, m1, since));
            fact('accept email', brief(await mailTo(app, `${j.u.se}@mail.test`, {contains: m1.tag, since})));
            await openRound(se, m1);
            await snap(se.page, 'editor-accepted');
            fact('editor row accepted', await rowText(se, 'Revone'));
            fact('editor menu accepted', await rowMenu(se, 'Revone'));
            fact('history accepted', await history(se, 'Revone', 'history-accepted'));
            fact('activity log accepted', (await activityLog(se, 'log-accepted')).filter((r) => /review|email/i.test(r)).slice(0, 12));
        });
        await sect('accept with nobody, or a disabled editor alone, assigned', async () => {
            for (const s of [x1, x2]) {
                since = new Date(Date.now() - 2000);
                await rv.W.goto(s.id); await rv.W.accept(); await idle(rv.page); await sleep(2500);
                fact(`accept ${s.key} reached`, {got: await whoGot(j, s, since), tabs: await tabsOf(rv.page)});
            }
        });
        await sect('two rounds', async () => {
            await rv.page.goto(rv.W.url(r2.id));
            const d = await readStep1(rv, 'step1-round2');
            const box = rv.page.getByRole('button', {name: /Read Round \d+ Review/});
            fact('round 2 of 2', {tabs: d.tabs, buttons: d.buttons, previous: await box.allInnerTexts()});
            await box.first().click(); await sleep(800); await idle(rv.page); await sleep(800);
            await snap(rv.page, 'previous-round-window');
            fact('earlier round window', flat((await topWindow(rv.page)).text, 900));
            await rv.W.goto(m1.id); fact('previous box on one round', await box.count());
        });
        await sect('submitted, for td11', async () => {
            await openRound(se, r2, 'Review Round 1');
            fact('history submitted', await history(se, 'Revone', 'history-submitted'));
            fact('activity log submitted', (await activityLog(se, 'log-submitted')).filter((r) => /review/i.test(r)).slice(0, 12));
        });
    };

    // =======================================================================================
    parts.decline = async () => {
        const j = await journal(app, 'd');
        const team = [{username: j.u.ed, role: 'editor'}, {username: j.u.se, role: 'sectionEditor'}, {username: j.u.dis, role: 'sectionEditor'}, {username: j.u.fund, role: 'funding'}, ...(isOMP ? [] : [{username: j.u.ge, role: 'guestEditor'}])];
        const inv = [{username: j.u.rv1, status: 'invited'}];
        const d = {};
        for (const k of ['d1', 'd2', 'd3']) d[k] = await seed(app, j, k, {reviewers: inv, participants: team, files: [{file: 'article.pdf'}]});
        d.x1 = await seed(app, j, 'x1', {reviewers: inv, participants: []});
        d.x2 = await seed(app, j, 'x2', {reviewers: inv, participants: [{username: j.u.dis, role: 'sectionEditor'}]});
        const rv = await actor(app, j.u.rv1, j.J); const {page, W} = rv;
        const win = W.declineDialog();
        await sect('window', async () => {
            await W.goto(d.d1.id); await W.expectStep(1);
            await W.openDecline(); await idle(page);
            await snap(page, 'window');
            fact('decline window', await topWindow(page));
            fact('prefilled', await W.declineMessageBody().innerText());
            await loc(page, 'decline window › message', win.locator('iframe'));
        });
        await sect('ways out', async () => {
            // Unchanged; changed with the caret still in the box; changed with the caret out of it. Each by "Close" and Escape.
            const type = async () => { await W.declineMessageBody().click(); await page.keyboard.press('Control+End'); await W.declineMessageBody().pressSequentially(' Unsent words.'); };
            for (const [how, prep] of [['unchanged', async () => {}], ['changed, caret in', type], ['changed, caret out', async () => { await type(); await win.locator('form#declineReviewForm p').first().click(); await sleep(300); }]]) {
                for (const way of ['Close', 'Escape']) {
                    for (const answer of ['dismiss', 'accept']) {
                        if (!(await win.count())) { await W.goto(d.d1.id); await W.expectStep(1); await W.openDecline(); await idle(page); }
                        await prep(); rv.dialogs.length = 0; rv.answer = answer;
                        if (way === 'Close') await win.getByRole('button', {name: 'Close', exact: true}).first().click(); else await page.keyboard.press('Escape');
                        await sleep(1500);
                        fact(`left by ${way}, ${how}, ${answer}`, {asked: rv.dialogs.map((x) => `${x.type}: ${x.message}`), open: await win.count()});
                    }
                }
            }
            rv.answer = 'accept';
            await W.goto(d.d1.id); await W.expectStep(1); await W.openDecline(); await idle(page);
            fact('prefilled on reopening', /Unsent words/.test(await W.declineMessageBody().innerText()));
            fact('still unanswered', await tabsOf(page));
        });
        let since = new Date(Date.now() - 2000);
        await sect('decline', async () => {
            if (!(await win.count())) { await W.goto(d.d1.id); await W.expectStep(1); await W.openDecline(); }
            await idle(page);
            await W.confirmDecline({appendText: 'Added by the reviewer.'});
            await page.waitForLoadState('load'); await idle(page);
            const s = await snap(page, 'landing');
            fact('landing', {address: page.url().split('index.php')[1], title: s.title, h1: await page.locator('h1').allInnerTexts(), h2: await page.locator('h2').allInnerTexts(), mentions: /declin/i.test(`${s.text.main} ${s.text.header}`), notices: s.notices, text: flat(s.text.main, 300)});
            for (const v of ['declined', 'all', 'actionRequired']) {
                await rv.L.goto(v); await snap(page, `list-${v}`);
                const r = rv.L.row(d.d1.tag); const c = await r.count();
                fact(`list ${v}`, {rows: c, text: c ? flat(await r.innerText()) : null, buttons: c ? await rv.L.rowActions(r).count() : null});
            }
            fact('wizard after decline', await openPage(rv, `/index.php/${j.J}/reviewer/submission/${d.d1.id}`, 'wizard-after-decline'));
        });
        const se = await actor(app, j.u.se, j.J);
        await sect('decline, editor side', async () => {
            await app.mail.find({to: `${j.u.se}@mail.test`, contains: d.d1.tag, since, timeoutMs: 20000}).catch(() => fact('no decline email to se', true));
            await sleep(1500);
            fact('decline email reached', await whoGot(j, d.d1, since));
            fact('decline email', brief(await mailTo(app, `${j.u.se}@mail.test`, {contains: d.d1.tag, since})));
            await openRound(se, d.d1); await snap(se.page, 'editor-declined');
            fact('editor row declined', await rowText(se, 'Revone'));
            fact('editor menu declined', await rowMenu(se, 'Revone'));
            fact('history declined', await history(se, 'Revone', 'history-declined'));
            fact('activity log declined', (await activityLog(se, 'log-declined')).filter((r) => /review|email/i.test(r)).slice(0, 12));
        });
        await sect('resend', async () => {
            await P.clickRowAction(se.page, rowOf(se, 'Revone'), 'Resend Review Request');
            const m = se.page.getByRole('dialog').filter({has: se.page.locator('form[id*="esend"]')});
            await m.locator('form[id*="esend"]').waitFor({timeout: 30000}); await L.waitForLegacyFormSettled(se.page, m); await sleep(1500);
            await snap(se.page, 'resend-window');
            await m.getByRole('button', {name: 'Resend Review Request', exact: true}).click();
            await m.locator('form[id*="esend"]').waitFor({state: 'hidden', timeout: 30000}); await idle(se.page);
            await openRound(se, d.d1);
            fact('editor row after resend', await rowText(se, 'Revone'));
            await rv.L.goto('actionRequired'); fact('list row after resend', flat(await rv.L.row(d.d1.tag).innerText()));
            await rv.L.goto('declined'); fact('declined view after resend', await rv.L.row(d.d1.tag).count());
            await W.goto(d.d1.id); const s = await readStep1(rv, 'step1-after-resend');
            fact('step1 after resend', {buttons: s.buttons, links: s.links, consent: s.consent, tabs: s.tabs});
        });
        await sect('emptied and replaced messages', async () => {
            for (const [k, how] of [['d2', {replace: ''}], ['d3', {replace: 'Only this sentence.'}]]) {
                since = new Date(Date.now() - 2000);
                await W.goto(d[k].id); await W.expectStep(1); await W.openDecline(); await idle(page); await sleep(800);
                const body = W.declineMessageBody();
                await body.click(); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
                if (how.replace) await body.pressSequentially(how.replace);
                fact(`${k} box before sending`, await body.innerText());
                await snap(page, `${k}-message`);
                await W.confirmDecline(); await page.waitForLoadState('load'); await idle(page);
                // Its text may name nothing of the submission: found by the subject, since the press.
                await app.mail.find({to: `${j.u.se}@mail.test`, subject: 'Unable to Review', since, timeoutMs: 20000}).catch(() => null);
                const got = await app.mail._search({to: `${j.u.se}@mail.test`, subject: 'Unable to Review', since});
                const full = [];
                for (const m of got.messages || []) { const f = await app.mail.fullMessage(m.ID); full.push({subject: f.Subject, text: flat(f.Text, 700)}); }
                fact(`${k} email`, full);
            }
        });
        await sect('decline with nobody, or a disabled editor alone, assigned', async () => {
            for (const k of ['x1', 'x2']) {
                since = new Date(Date.now() - 2000);
                await W.goto(d[k].id); await W.expectStep(1); await W.decline(); await page.waitForLoadState('load'); await idle(page); await sleep(2500);
                fact(`decline ${k} reached`, {got: await whoGot(j, d[k], since), address: page.url().split('index.php')[1]});
            }
        });
    };

    // =======================================================================================
    parts.ci = async () => {
        const j = await journal(app, 'c', {review: {competingInterests: '<p>K2 policy text.</p>', reviewGuidelines: '<p>K2 external guidelines.</p>', restrictReviewerFileAccess: true, ...(isOMP ? {internalReviewGuidelines: '<p>K2 internal guidelines.</p>'} : {})}});
        const team = [{username: j.u.se, role: 'sectionEditor'}];
        const files = [{file: 'article.pdf'}];
        const s = {};
        for (const k of ['c1', 'c2', 'c3', 'c4']) s[k] = await seed(app, j, k, {reviewers: [{username: j.u.rv1, status: 'invited'}], participants: team, files});
        if (isOMP) s.i1 = await seed(app, j, 'i1', {internal: true, reviewers: [{username: j.u.irv, status: 'invited'}], participants: team, files});
        const rv = await actor(app, j.u.rv1, j.J); const {page, W} = rv;
        const se = await actor(app, j.u.se, j.J);
        const badge = async (k) => { await openRound(se, s[k]); await snap(se.page, `editor-${k}`); return rowText(se, 'Revone'); };
        await sect('step 1 with a policy', async () => {
            await W.goto(s.c1.id);
            fact('step1', await readStep1(rv, 'step1'));
            await rv.page.locator('#reviewStep1Form').getByRole('link', {name: 'Competing Interests', exact: true}).click(); await sleep(700);
            await snap(page, 'policy-dialog'); fact('policy dialog', await topWindow(page));
            await page.getByRole('dialog').last().getByRole('button').first().click(); await sleep(700);
        });
        await sect('radios', async () => {
            const shown = () => W.competingInterestsFrame.isVisible();
            fact('box at first', await shown());
            await W.hasCompetingInterestsRadio.check(); await sleep(700); fact('box after "I may have"', await shown());
            await W.typeInto(W.competingInterestsBody, 'Worked with the author.');
            await snap(page, 'statement-typed');
            await W.noCompetingInterestsRadio.check(); await sleep(700); fact('box after "I do not"', await shown());
            await W.hasCompetingInterestsRadio.check(); await sleep(700); fact('box back', {shown: await shown(), text: await W.competingInterestsBody.innerText()});
        });
        await sect('c1 accept with a statement', async () => {
            await W.accept(); await idle(page);
            await snap(page, 'step2-guidelines');
            fact('step2 guidelines', flat(await W.tabPanel(2).innerText(), 400));
            fact('c1 row after accept', await badge('c1'));
            await W.goBackLink.click(); await page.waitForLoadState('load'); await W.expectOpen();
            const d = await readStep1(rv, 'step1-accepted');
            fact('step1 accepted', {radios: d.radios, shown: d.statementShown, filesBlock: d.filesBlock, reviewFilesWords: /Review Files/.test(d.text), buttons: d.buttons, links: d.links, statement: await W.competingInterestsBody.innerText()});
        });
        await sect('unsaved change left', async () => {
            // The statement changed, not saved: another step's tab, then the page left.
            await page.goto(W.url(s.c1.id, 1)); await W.expectOpen(); await W.expectStep(1); await sleep(800);
            await W.typeInto(W.competingInterestsBody, ' More words.'); await page.locator('h1').first().click(); await sleep(400);
            fact('typed, before leaving', await W.competingInterestsBody.innerText()); rv.dialogs.length = 0;
            await W.tab(2).click(); await sleep(1500); await idle(page);
            fact('tab 2 with the statement changed', {asked: rv.dialogs.slice(), tabs: await tabsOf(page)});
            await W.selectStep(1); await sleep(800);
            fact('back on step 1', await W.competingInterestsBody.innerText());
            await W.typeInto(W.competingInterestsBody, ' More words.'); await page.locator('h1').first().click(); await sleep(400); rv.dialogs.length = 0;
            await rv.L.goto('actionRequired').catch(() => {});
            fact('page left with the statement changed', rv.dialogs.slice());
            await W.page.goto(W.url(s.c1.id, 1)); await W.expectOpen(); await W.expectStep(1); await sleep(800);
            fact('statement after a reload', await W.competingInterestsBody.innerText());
        });
        await sect('step 3 with the files restricted', async () => {
            await W.goto(s.c1.id); await W.expectStep(2); await W.continueToStep3(); await W.expectReviewFilesSettled(3); await idle(page);
            await snap(page, 'step3');
            const lk = W.reviewFileLink(3, 'article.pdf');
            fact('step3 files', {links: await lk.count(), file: (await W.downloadReviewFile(3, 'article.pdf')).suggestedFilename()});
            await W.guidelinesLink.click(); await sleep(700); await snap(page, 'guidelines-dialog'); fact('step3 guidelines dialog', await topWindow(page));
            await page.getByRole('dialog').last().getByRole('button').first().click(); await sleep(700);
        });
        await sect('c1 changed to none', async () => {
            await page.goto(W.url(s.c1.id, 1)); await W.expectOpen(); await W.expectStep(1); await sleep(500);
            await W.noCompetingInterestsRadio.check(); await W.saveAndContinueButton.click(); await W.expectStep(2); await idle(page);
            fact('c1 row after "I do not"', await badge('c1'));
            await page.goto(W.url(s.c1.id, 1)); await W.expectOpen(); const d = await readStep1(rv, 'step1-changed');
            fact('step1 after "I do not"', {radios: d.radios, shown: d.statementShown, statement: await W.competingInterestsBody.innerText().catch(() => null)});
            await W.hasCompetingInterestsRadio.check(); await sleep(600); await W.typeInto(W.competingInterestsBody, 'Declared later.');
            await W.saveAndContinueButton.click(); await W.expectStep(2); await idle(page);
            fact('c1 row after "Save and continue" with a statement', await badge('c1'));
        });
        await sect('c2 second choice, no statement', async () => {
            await W.goto(s.c2.id); await W.expectStep(1); await W.hasCompetingInterestsRadio.check(); await sleep(600);
            await W.accept(); await idle(page);
            fact('c2 row', await badge('c2'));
            await page.goto(W.url(s.c2.id, 1)); await W.expectOpen(); const d = await readStep1(rv, 'c2-step1');
            fact('c2 step1 again', {radios: d.radios, shown: d.statementShown});
        });
        await sect('c4 first choice accepted', async () => { await W.goto(s.c4.id); await W.accept(); await idle(page); fact('c4 row', await badge('c4')); });
        await sect('c3 declined with a statement', async () => {
            await W.goto(s.c3.id); await W.expectStep(1); await W.hasCompetingInterestsRadio.check(); await sleep(600);
            await W.typeInto(W.competingInterestsBody, 'Typed before declining.');
            rv.dialogs.length = 0;
            await W.decline(); await page.waitForLoadState('load'); await idle(page);
            fact('c3 decline asked', rv.dialogs.slice());
            fact('c3 row declined', await badge('c3'));
            await P.clickRowAction(se.page, rowOf(se, 'Revone'), 'Resend Review Request');
            const m = se.page.getByRole('dialog').filter({has: se.page.locator('form[id*="esend"]')});
            await m.locator('form[id*="esend"]').waitFor({timeout: 30000}); await L.waitForLegacyFormSettled(se.page, m); await sleep(1500);
            await m.getByRole('button', {name: 'Resend Review Request', exact: true}).click();
            await m.locator('form[id*="esend"]').waitFor({state: 'hidden', timeout: 30000}); await idle(se.page);
            await W.goto(s.c3.id); const d = await readStep1(rv, 'c3-after-resend');
            fact('c3 step1 after resend', {radios: d.radios, shown: d.statementShown, statement: await W.competingInterestsBody.innerText().catch(() => null), buttons: d.buttons});
        });
        if (isOMP) await sect('internal reviewer', async () => {
            const irv = await actor(app, j.u.irv, j.J);
            await irv.W.goto(s.i1.id); const d = await readStep1(irv, 'internal-step1');
            fact('internal step1', {tabs: d.tabs, filesBlock: d.filesBlock, radios: d.radios.length, heading: d.heading});
            await irv.W.accept(); await idle(irv.page); await snap(irv.page, 'internal-step2');
            fact('internal step2', flat(await irv.W.tabPanel(2).innerText(), 400));
            await irv.W.continueToStep3(); await irv.W.expectReviewFilesSettled(3); await snap(irv.page, 'internal-step3');
            fact('internal step3 files', await irv.W.reviewFileLink(3, 'article.pdf').count());
        });
    };

    // =======================================================================================
    parts.refused = async () => {
        const j = await journal(app, 'r');
        const team = [{username: j.u.se, role: 'sectionEditor'}, {username: j.u.fund, role: 'funding'}];
        const files = [{file: 'article.pdf'}];
        const w1 = await seed(app, j, 'w1', {reviewers: [{username: j.u.rv1, status: 'invited'}, {username: j.u.rv2, status: 'declined'}, {username: j.u.rv3, status: 'accepted'}], participants: team, files});
        const i1 = isOMP ? await seed(app, j, 'i1', {internal: true, reviewers: [{username: j.u.irv, status: 'invited'}], participants: team, files}) : null;
        const wiz = `/index.php/${j.J}/reviewer/submission/${w1.id}`; const listAt = `/index.php/${j.J}/dashboard/reviewAssignments`;
        let href = null; let ihref = null;
        await sect('cancel a reviewer', async () => {
            const se = await actor(app, j.u.se, j.J); await openRound(se, w1);
            await L.cancelReviewer(se, 'Revthree'); await openRound(se, w1);
            fact('cancelled row', await rowText(se, 'Revthree')); await closeActor(se);
        });
        await sect('assigned reviewer', async () => {
            const rv = await actor(app, j.u.rv1, j.J);
            fact('rv1 wizard', await openPage(rv, wiz, 'rv1-wizard'));
            await rv.W.expectStep(1); await rv.W.expectReviewFilesSettled(1);
            href = app.url(new URL(await rv.W.reviewFileLink(1, 'article.pdf').first().getAttribute('href'), app.baseURL).href.replace(/^https?:\/\/[^/]+/, ''));
            fact('file link', href.split('index.php')[1]);
            await closeActor(rv);
            if (i1) {
                const ir = await actor(app, j.u.irv, j.J); await ir.W.goto(i1.id); await ir.W.expectReviewFilesSettled(1);
                ihref = app.url(new URL(await ir.W.reviewFileLink(1, 'article.pdf').first().getAttribute('href'), app.baseURL).href.replace(/^https?:\/\/[^/]+/, ''));
                fact('internal file link as irv', await openLink(ir.page, ihref)); await closeActor(ir);
            }
        });
        await sect('other live assignments', async () => {
            // Submitted; asked in Round 1 alone with Round 2 open; accepted, and the submission moved on.
            const ext = isOMP ? 'skipInternalReview' : 'sendExternalReview';
            const o = {
                submitted: await seed(app, j, 'done', {reviewers: [{username: j.u.rv4, status: 'completed'}], participants: team}),
                'earlier round alone': await seed(app, j, 'past', {participants: team, rounds: [{reviewers: [{username: j.u.rv4, status: 'accepted'}]}, {reviewers: []}]}),
                'moved on': await seed(app, j, 'moved', {reviewers: [{username: j.u.rv4, status: 'accepted'}], participants: team, decisions: [ext, 'accept']}),
            };
            const rv = await actor(app, j.u.rv4, j.J);
            for (const [k, s] of Object.entries(o)) {
                const r = await openPage(rv, `/index.php/${j.J}/reviewer/submission/${s.id}`, `rv4-${k.replace(/ /g, '-')}`);
                fact(`wizard, ${k}`, {address: r.address, h1: r.h1, tabs: await tabsOf(rv.page).catch(() => [])});
            }
            await closeActor(rv);
        });
        // Every account: the wizard's address, the list's address, the assigned reviewer's file link.
        for (const k of ['admin', 'mgr', 'ed', 'se', 'se2', 'fund', 'fund2', 'cop', 'au', 'au2', 'rd', 'sm', 'rv0', 'rv1', 'rv2', 'rv3', 'irv']) {
            if (k !== 'admin' && !j.u[k]) continue;
            await sect(`as ${k}`, async () => {
                const a = await actor(app, k === 'admin' ? 'admin' : j.u[k], j.J);
                if (k !== 'rv1') fact(`${k} wizard`, await openPage(a, wiz, `${k}-wizard`));
                const l = await openPage(a, listAt, `${k}-list`);
                l.group = await a.page.getByText('My Assignments as Reviewer').count(); fact(`${k} list`, l);
                // The declined and the cancelled reviewer's link is no claim of this chunk.
                if (!['rv2', 'rv3'].includes(k)) {
                    fact(`${k} file link`, await openLink(a.page, href)); await snap(a.page, `${k}-file-link`).catch(() => {});
                    if (ihref && ['rv0', 'au', 'se', 'mgr'].includes(k)) fact(`${k} internal file link`, await openLink(a.page, ihref));
                }
                await closeActor(a);
            });
        }
        await sect('signed out', async () => {
            const a = await actor(app, null, j.J);
            fact('signed out file link', await openLink(a.page, href)); await snap(a.page, 'signedout-file-link').catch(() => {});
            fact('signed out list', await openPage(a, listAt, 'signedout-list'));
            fact('signed out wizard', await openPage(a, wiz, 'signedout-wizard'));
            const pw = a.page.locator('input#password'); await pw.evaluate((e) => e.removeAttribute('maxlength'));
            await a.page.locator('input#username').fill(j.u.rv1); await pw.fill(`${j.u.rv1}${j.u.rv1}`);
            await a.page.locator('form#login button[type=submit]').click(); await a.page.waitForURL(/reviewer\/submission/, {timeout: 30000}).catch(() => {}); await idle(a.page);
            const s = await snap(a.page, 'signedin-from-login');
            fact('signed in from there', {address: a.page.url().split('index.php')[1], title: s.title, tabs: await tabsOf(a.page)});
        });
        await sect('session ended under an open page', async () => {
            // A6's ordinary way: the workflow (then the wizard) open in one tab, signed out in another, a file's name pressed.
            for (const [k, open] of [['se', async (a) => { await openRound(a, w1); return a.page.getByRole('table', {name: 'Files for Review'}).getByRole('link', {name: /article\.pdf/}).first(); }],
                ['rv1', async (a) => { await a.W.goto(w1.id); await a.W.expectReviewFilesSettled(1); return a.W.reviewFileLink(1, 'article.pdf').first(); }]]) {
                const a = await actor(app, j.u[k], j.J); const link = await open(a);
                fact(`${k} file name's link`, await link.evaluate((e) => ({target: e.target, href: e.getAttribute('href').split('index.php')[1]})));
                const other = await a.page.context().newPage(); await other.goto(app.url(`/index.php/${j.J}/login/signOut`)); await sleep(500); await other.close();
                const pop = a.page.context().waitForEvent('page', {timeout: 5000}).catch(() => null);
                await link.click(); const p = await pop; await sleep(1500); const pg = p || a.page;
                fact(`${k} pressed after sign-out`, {newTab: !!p, address: pg.url().split('index.php')[1], body: flat(await pg.locator('body').innerText().catch(() => ''), 300), asked: a.dialogs.slice()});
                await pg.screenshot({path: require('../../../probe').outFile(`refused-${k}-after-signout.png`)}).catch(() => {});
                await closeActor(a);
            }
        });
    };

    // =======================================================================================
    parts.settings = async () => {
        const readSetup = async (a, ctx, label) => {
            const R = new L.ReviewSettingsPage(a.page, ctx);
            await R.goto('Setup'); await idle(a.page); await snap(a.page, `${label}-setup`);
            const setup = await a.page.locator('#reviewSetup').evaluate((f) => [...f.querySelectorAll('input:not([type=submit]):not([type=range]), select')].map((i) => ({name: i.name, value: i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value, label: i.labels && i.labels[0] ? i.labels[0].innerText.trim().replace(/\s+/g, ' ') : null})));
            await R.openSideTab('Reviewer Guidance'); await idle(a.page); await sleep(1500); await snap(a.page, `${label}-guidance`);
            const guidance = {headings: await R.guidance.headings()};
            for (const k of ['internalReviewGuidelines', 'reviewGuidelines', 'competingInterests']) if (await R.guidance.richFrame(k).count()) guidance[k] = await R.guidance.richBody(k).innerText();
            fact(`${label} review settings`, {setup, guidance, sideTabs: await R.sideTabNames()});
            await a.page.goto(app.url(`/index.php/${ctx}/management/settings/website#setup/privacy`)); await a.page.reload(); await idle(a.page);
            if (!(await a.page.locator('iframe[id^="privacy-privacyStatement"]').first().isVisible().catch(() => false))) {
                await a.page.locator('#setup-button').click(); await a.page.getByRole('tab', {name: 'Privacy Statement', exact: true}).click();
            }
            const f = a.page.locator('iframe[id^="privacy-privacyStatement"]').first(); await f.waitFor({timeout: 30000}); await sleep(1500);
            await snap(a.page, `${label}-privacy`);
            fact(`${label} privacy statement`, flat(await f.contentFrame().locator('body').innerText(), 200));
        };
        const j = await journal(app, 's');
        await sect('seeded journal', async () => { const a = await actor(app, 'manager.maya', 'publicknowledge'); await readSetup(a, 'publicknowledge', 'seeded'); await closeActor(a); });
        await sect('scratch journal', async () => { const a = await actor(app, j.u.mgr, j.J); await readSetup(a, j.J, 'scratch'); await closeActor(a); });
        await sect('Create Journal', async () => {
            const {HostedJournalsPage} = require(path.join(L.PAGES, 'HostedJournalsPages.js'));
            const a = await actor(app, 'admin', 'publicknowledge');
            fact('page object', typeof HostedJournalsPage);
            await a.page.goto(app.url('/index.php/index/admin/contexts')); await idle(a.page);
            await a.page.getByRole('link', {name: isOMP ? /Create Press/ : /Create Journal/}).first().click();
            const form = a.page.locator('form').filter({has: a.page.locator('[id^="context-name-control"]')}).first();
            await form.locator('[id^="context-name-control"]').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(1500);
            const pathName = `${j.J}new`;
            await form.locator('[id="context-name-control-en"]').fill(`K2 new ${pathName}`);
            await form.locator('[id="context-acronym-control-en"]').fill('KN');
            await form.locator('#context-contactName-control').fill('Carla Contact'); await form.locator('#context-contactEmail-control').fill(`${pathName}@mail.test`);
            const country = form.locator('#context-country-control'); if (await country.count()) await country.selectOption({label: 'Canada'});
            await form.locator('#context-urlPath-control').fill(pathName);
            const en = form.locator('input[name="supportedLocales"][value="en"]'); if (!(await en.isChecked())) await en.click();
            const pr = form.locator('input[name="primaryLocale"][value="en"]'); if (!(await pr.isChecked())) await pr.click();
            const box = form.locator('input[name="enabled"]'); if (!(await box.isChecked())) await box.click();
            const saved = a.page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: 60000});
            await form.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await saved; fact('created', {status: r.status(), body: r.ok() ? 'ok' : flat(await r.text(), 300)});
            await idle(a.page);
            await readSetup(a, pathName, 'new'); await closeActor(a);
        });
        const team = [{username: j.u.se, role: 'sectionEditor'}];
        const s1 = await seed(app, j, 's1', {reviewers: [{username: j.u.rv1, status: 'invited'}], participants: team, files: [{file: 'article.pdf'}]});
        const s2 = await seed(app, j, 's2', {participants: team, files: [{file: 'article.pdf'}]});
        const s3 = await seed(app, j, 's3', {reviewers: [{username: j.u.rv1, status: 'invited'}], participants: team});
        const rv = await actor(app, j.u.rv1, j.J);
        const keep = (d) => ({files: d.files, filesBlock: d.filesBlock, consent: d.consent.length, radios: d.radios.length, type: d.text.match(/Review Type[^|]*\|[^|]*/i), dates: d.readonly.map((x) => x.value), buttons: d.buttons});
        await sect('defaults, as the reviewer', async () => { await rv.W.goto(s1.id); fact('step1 at the defaults', keep(await readStep1(rv, 'step1-defaults'))); });
        const mgr = await actor(app, j.u.mgr, j.J);
        await sect('changed on screen', async () => {
            const R = new L.ReviewSettingsPage(mgr.page, j.J);
            await R.goto('Setup'); await idle(mgr.page);
            await R.setup.modeRadio('Open').check();
            await mgr.page.locator('#reviewSetup input[name="numWeeksPerResponse"]').fill('2'); await mgr.page.locator('#reviewSetup input[name="numWeeksPerReview"]').fill('6');
            await mgr.page.locator('#reviewSetup input[name="restrictReviewerFileAccess"]').check();
            await R.setup.save();
            await R.reloadAndOpen('Reviewer Guidance'); await idle(mgr.page);
            await R.guidance.typeInto('reviewGuidelines', 'K2 typed guidelines.'); await R.guidance.typeInto('competingInterests', 'K2 typed policy.');
            await R.guidance.save(); await snap(mgr.page, 'changed-guidance');
            await rv.W.goto(s1.id); fact('step1, open request, settings changed', keep(await readStep1(rv, 'step1-changed')));
        });
        await sect('privacy statement emptied', async () => {
            await mgr.page.goto(app.url(`/index.php/${j.J}/management/settings/website`)); await idle(mgr.page);
            await mgr.page.locator('#setup-button').click(); await mgr.page.getByRole('tab', {name: 'Privacy Statement', exact: true}).click();
            const f = mgr.page.locator('iframe[id^="privacy-privacyStatement"]').first(); await f.waitFor({timeout: 30000}); await sleep(2000);
            await f.contentFrame().locator('body').click(); await mgr.page.keyboard.press('Control+a'); await mgr.page.keyboard.press('Delete');
            await mgr.page.locator('[id="privacy"]').getByRole('button', {name: 'Save', exact: true}).click();
            await mgr.page.locator('[id="privacy"] .pkpFormPage__status', {hasText: 'Saved'}).waitFor({timeout: 30000});
            await rv.W.goto(s3.id); fact('step1 with no privacy statement', keep(await readStep1(rv, 'step1-noprivacy')));
            await rv.W.accept({privacy: false}); fact('accepted without a box', await tabsOf(rv.page));
        });
        await sect('a request added after the change', async () => {
            const se = await actor(app, j.u.se, j.J); await openRound(se, s2);
            const m = await P.openAddReviewerModal(se.page); await P.selectReviewer(se.page, m, j.n.rv1);
            fact('Add Reviewer presets', {type: await m.locator('input[name="reviewMethod"]:checked').evaluate((e) => e.labels[0].innerText.trim()), dates: await m.locator('input.datepicker').evaluateAll((e) => e.map((x) => x.value)), wanted: [day(14), day(42)]});
            await snap(se.page, 'add-reviewer');
            await m.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); await m.waitFor({state: 'detached', timeout: 45000}); await idle(se.page);
            await rv.W.goto(s2.id); fact('step1 of the new request', keep(await readStep1(rv, 'step1-new-request')));
            fact('details of the new request', await readDetails(rv, 'details-new-request'));
            await rv.W.accept({privacy: false}); fact('step2 typed guidelines', flat(await rv.W.tabPanel(2).innerText(), 300));
            await rv.W.continueToStep3(); await rv.W.expectReviewFilesSettled(3); fact('step3 files', await rv.W.reviewFileLink(3, 'article.pdf').count());
            // The emails of a journal with "One-click Reviewer Access" off.
            const ms = await mailTo(app, `${j.u.rv1}@mail.test`, {contains: s2.tag, wait: 15000});
            fact('request email, one-click off', ms.map((x) => ({subject: x.subject, links: (x.html.match(/href=(["'])(.*?)\1/g) || []).map((h) => h.replace(/https?:\/\/[^/]+/, ''))})));
        });
    };

    // =======================================================================================
    parts.oneclick = async () => {
        const j = await journal(app, 'o', {review: {reviewerAccessKeysEnabled: true}});
        const s = await seed(app, j, 'o1', {participants: [{username: j.u.se, role: 'sectionEditor'}]});
        const se = await actor(app, j.u.se, j.J);
        const since = new Date(Date.now() - 2000);
        await openRound(se, s); await P.addReviewer(se.page, j.n.rv1);
        const [m] = await mailTo(app, `${j.u.rv1}@mail.test`, {contains: s.tag, since, wait: 20000});
        const link = (m.html.match(/href=(["'])(.*?)\1/g) || []).map((h) => h.slice(6, -1).replace(/&amp;/g, '&')).find((h) => /invitation|key=/.test(h));
        fact('link found', !!link);
        if (!link) { fact('hrefs', m.html.match(/href=(["'])(.*?)\1/g)); return; }
        const open = async (label) => {
            const a = await actor(app, null, j.J);
            await a.page.goto(link.replace(/^https?:\/\/[^/]+/, app.baseURL)); await idle(a.page).catch(() => {});
            const x = await snap(a.page, label);
            fact(label, {title: x.title, h1: (await a.page.locator('h1').allInnerTexts()).map((y) => flat(y, 100)), text: flat(x.text.main, 250), tabs: await tabsOf(a.page).catch(() => [])});
            return a;
        };
        const a = await open('link before the answer');
        await sect('declines there', async () => { await a.W.expectStep(1); await a.W.decline(); await a.page.waitForLoadState('load'); fact('landed', a.page.url().split('index.php')[1]); });
        await open('link after the decline');
        await openRound(se, s); fact('row', await rowText(se, 'Revone'));
    };

    // =======================================================================================
    // The "Search" link over step 1's "Review Files" list.
    parts.filesearch = async () => {
        const j = await journal(app, 'f');
        const s = await seed(app, j, 'f1', {reviewers: [{username: j.u.rv1, status: 'invited'}], files: FILES, participants: [{username: j.u.se, role: 'sectionEditor'}]});
        const rv = await actor(app, j.u.rv1, j.J);
        await rv.W.goto(s.id); await rv.W.expectStep(1); await rv.W.expectReviewFilesSettled(1);
        const grid = rv.W.reviewFilesGrid(1);
        const rows = async () => (await grid.locator('tbody tr:visible').allInnerTexts()).map((y) => flat(y));
        const fields = () => grid.locator('input:visible, select:visible, button:visible').evaluateAll((e) => e.map((x) => `${x.tagName} ${x.name || ''} ${x.innerText || x.value || ''}`.trim()));
        fact('shape', {heads: await grid.locator('th').allInnerTexts(), controls: (await grid.locator('a:visible, button:visible').allInnerTexts()).map((x) => flat(x)), rows: await rows(), fields: await fields()});
        await grid.locator('a.pkp_linkaction_search').click(); await sleep(1000); await idle(rv.page);
        await snap(rv.page, 'open'); fact('"Search" pressed', await fields());
        const box = grid.locator('input[name="search"]');
        for (const [k, phrase] of [['one file', 'notes'], ['none', 'zebra'], ['emptied', '']]) {
            // The form closes with each search: "Search" opens it again.
            if (!(await box.isVisible())) { await grid.locator('a.pkp_linkaction_search').click(); await sleep(800); }
            fact(`box before "${phrase}"`, await box.inputValue()); await box.fill(phrase); await grid.locator('button:visible').first().click(); await sleep(1500); await idle(rv.page);
            await snap(rv.page, `searched-${k.replace(' ', '-')}`); fact(`searched, ${k}`, {phrase, rows: await rows(), fields: await fields()});
        }
        fact('step still there', await tabsOf(rv.page));
    };

    // =======================================================================================
    parts.ops = async () => {
        for (const k of ['admin', 'manager.maya', 'sectioneditor.ana', 'author.alex', 'reader.rosa', null]) {
            const a = await actor(app, k, 'publicknowledge');
            for (const [n, at] of [['wizard', '/index.php/publicknowledge/reviewer/submission/1'], ['list', '/index.php/publicknowledge/dashboard/reviewAssignments']]) fact(`${k || 'signed out'} ${n}`, await openPage(a, at, `${k || 'signedout'}-${n}`));
            await closeActor(a);
        }
    };

    const mine = app.name === 'ops' ? ['ops'] : ALL.filter((p) => p !== 'ops');
    const want = process.env.PART && process.env.PART !== 'all' ? process.env.PART.split(',') : mine;
    for (const p of mine.filter((x) => want.includes(x))) await part(p, parts[p]);
});
