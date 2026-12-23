// U21 "Submission wizard" on stable-3_5_0, claim check K1: readers and small steps k1.js uses.
// Nothing here runs by itself.
const {screen, shot, record, signIn, idle, sql, rawKeys} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');
const {sideNav} = require('../../U08-stable-3_5_0/K4/lib.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const endAnchored = (name) => new RegExp(`${esc(name)}\\s*$`);

/** Everything k1.js needs on one page of one app. */
module.exports = function make(app, page) {
    const isOMP = app.name === 'omp';
    const dialogs = [];
    const errs = [];
    const traffic = [];
    page.on('dialog', async (d) => {
        dialogs.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300)});
        if (d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
    });
    page.on('pageerror', (e) => errs.push({at: Date.now(), type: 'pageerror', text: flat(e.message, 300), url: rel(page.url())}));
    page.on('response', async (r) => {
        const u = r.url();
        const m = r.request().method();
        if (r.status() >= 500) errs.push({at: Date.now(), type: `HTTP ${r.status()}`, text: `${m} ${rel(u)}`});
        if (!/\/api\/v1\//.test(u) || /_test\//.test(u) || m === 'GET') return;
        const e = {at: Date.now(), op: r.request().headers()['x-http-method-override'] || m, url: rel(u).split('?')[0], status: r.status(), sent: flat(r.request().postData(), 300)};
        if (r.status() >= 400) e.body = await r.text().then((b) => flat(b, 400)).catch(() => null);
        traffic.push(e);
    });
    const since = (t0) => ({
        writes: traffic.filter((x) => x.at >= t0), errors: errs.filter((x) => x.at >= t0), dialogs: dialogs.filter((x) => x.at >= t0),
    });

    async function snap(name, facts, png = true) {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300), text: {}, notices: []}; }
        s.nav = await sideNav(page).catch(() => null);
        if (facts) s.facts = facts;
        record(name, s);
        if (png) await shot(page, name).catch(() => {});
        return s;
    }
    const as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const url = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    async function go(address) {
        const r = await page.goto(address);
        await idle(page).catch(() => {});
        return r;
    }
    const h1 = async () => flat(await page.locator('h1').first().innerText().catch(() => null), 160);

    // ---------------------------------------------------------------- database, as evidence beside a screen
    const db = (q) => { try { return sql(app, q); } catch (e) { return `SQL ${flat(e.message, 200)}`; } };
    const ct = app.contextTables;
    const nameOf = 'coalesce(s.setting_value, ug.user_group_id::text)';
    const groupsOf = (username, ctx) => db(`select string_agg(${nameOf}, ', ' order by ${nameOf}) from user_user_groups uug join users u on u.user_id = uug.user_id join user_groups ug on ug.user_group_id = uug.user_group_id left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en' where u.username = '${username}' and (uug.date_end is null or uug.date_end > now()) and ug.context_id = (select ${ct.id} from ${ct.table} where path = '${ctx}')`);
    const storage = (ctx) => db(`select ${nameOf} || ' ' || ug.ctid::text from user_groups ug left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en' where ug.context_id = (select ${ct.id} from ${ct.table} where path = '${ctx}') order by ug.ctid`).split('\n');
    const assigned = (id) => db(`select u.username || ' as ' || ${nameOf} from stage_assignments sa join users u on u.user_id = sa.user_id join user_groups ug on ug.user_group_id = sa.user_group_id left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en' where sa.submission_id = ${Number(id)}`).split('\n');
    const authorsOf = (id) => db(`select a.email || ' as ' || ${nameOf} || (case when p.primary_contact_id = a.author_id then ' primary' else '' end) from authors a join publications p on p.publication_id = a.publication_id left join user_groups ug on ug.user_group_id = a.user_group_id left join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'name' and s.locale = 'en' where p.submission_id = ${Number(id)}`).split('\n');
    const draftRow = (id) => db(`select s.submission_id, s.locale, s.date_submitted, s.submission_progress, s.stage_id from submissions s where s.submission_id = ${Number(id)}`);
    const draftIds = (ctx) => db(`select string_agg(submission_id::text, ',' order by submission_id) from submissions where context_id = (select ${ct.id} from ${ct.table} where path = '${ctx}')`);

    // ---------------------------------------------------------------- the start screen
    async function readForm() {
        return page.evaluate(() => {
            const f = (x) => (x || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const root = document.querySelector('main') || document.body;
            return {
                h1: f((document.querySelector('h1') || {}).innerText),
                fields: [...root.querySelectorAll('.pkpFormField')].filter(vis).map((x) => {
                    const l = x.querySelector('.pkpFormField__heading, legend, .pkpFormFieldLabel');
                    return {
                        label: f(l && l.innerText), required: !!x.querySelector('.pkpFormFieldLabel__required, .pkpFormField--options__required, [class*="required"]'),
                        desc: f((x.querySelector('.pkpFormField__description, .pkpFormField--options__description') || {}).innerText).slice(0, 400),
                        options: [...x.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => `${i.type} ${i.name || ''}: ${f(i.labels && i.labels[0] ? i.labels[0].innerText : '')}${i.checked ? ' *' : ''}`),
                        error: f([...x.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => e.innerText).join(' | ')),
                    };
                }),
                buttons: [...root.querySelectorAll('.pkpForm button')].filter(vis).map((b) => f(b.innerText) + (b.disabled ? ' [disabled]' : '')),
                foot: f([...root.querySelectorAll('.pkpFormPage__footer, .pkpForm__errorSummary, .pkpFormErrors')].map((x) => x.innerText).join(' | ')).slice(0, 500),
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
    }
    /** Open the start screen by address; the form (or the page shown instead) as data. */
    async function readStart(ctx, name) {
        const t0 = Date.now();
        const r = await go(url(ctx, '/submission'));
        const o = {status: r ? r.status() : null, url: rel(page.url()), form: await readForm()};
        o.notAllowed = await page.getByRole('heading', {name: 'Not Allowed'}).count();
        o.begin = await page.getByRole('button', {name: 'Begin Submission'}).count();
        o.raw = await rawKeys(page).catch(() => null);
        o.submitAs = (o.form.fields || []).filter((x) => /^Submit As/.test(x.label)).map((x) => ({options: x.options, desc: x.desc}))[0] || null;
        o.sections = (o.form.fields || []).filter((x) => /^Section/.test(x.label)).map((x) => x.options)[0] || null;
        const s = await snap(name, o);
        if (!o.begin) o.text = flat((s.text && (s.text.main || s.text.body)) || await page.locator('body').innerText().catch(() => ''), 900);
        Object.assign(o, {notices: s.notices}, since(t0));
        return o;
    }
    async function typeRich(id, text) {
        await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
        await waitForEditorReady(page, id);
        const b = page.frameLocator(`#${id}_ifr`).locator('body');
        await b.click();
        await b.fill(text);
    }
    const richValue = (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);
    const TITLE = 'startSubmission-title-control';
    async function fillStart(title, {section, submitAs, language, type} = {}) {
        if (title) await typeRich(TITLE, title);
        for (const n of [section, submitAs, language, type]) if (n) await page.getByRole('radio', {name: n, exact: typeof n === 'string'}).first().check();
        const groups = await page.locator('main input[type=radio]').evaluateAll((els) => {
            const g = {}; for (const e of els) (g[e.name] ||= []).push(e.checked); return Object.entries(g).filter(([, v]) => !v.some(Boolean)).map(([k]) => k);
        });
        for (const g of groups) await page.locator(`main input[type=radio][name="${g}"]`).first().check();
        for (const re of [/meets all of these requirements/, /agree to have my data collected/]) {
            const box = page.getByRole('checkbox', {name: re});
            if (await box.count()) await box.check();
        }
        await sleep(200);
    }
    /** Press "Begin Submission"; what the button and the line above it show until the page leaves, and the outcome. */
    async function pressBegin(ctx, name, {facts = {}} = {}) {
        const t0 = Date.now();
        const before = draftIds(ctx);
        const seen = [];
        await page.exposeFunction(`__k1seen${t0}`, (x) => { if (seen[seen.length - 1] !== x) seen.push(x); }).catch(() => {});
        await page.evaluate((fn) => {
            const read = () => {
                const b = [...document.querySelectorAll('button')].find((x) => /Begin Submission/.test(x.innerText));
                const st = document.querySelector('.pkpFormPage__footer, .pkpFormPage__status');
                window[fn](`${b ? (b.disabled ? 'button disabled' : 'button enabled') : 'no button'} | ${st ? st.innerText.replace(/\s+/g, ' ').trim() : ''} | spinner ${document.querySelectorAll('.pkpForm .pkpSpinner, .pkpFormPage__footer .pkpSpinner').length}`);
            };
            window.__k1timer = setInterval(read, 20);
        }, `__k1seen${t0}`).catch(() => {});
        const posted = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: 20_000}).catch(() => null);
        await page.getByRole('button', {name: 'Begin Submission'}).click();
        const r = await posted;
        const o = {...facts, post: r ? r.status() : 'no POST'};
        const opened = r && r.status() < 400 && await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000}).then(() => true, () => false);
        o.whilePressed = seen;
        o.ms = Date.now() - t0;
        if (opened) {
            await page.locator('.pkpSteps').waitFor({timeout: T}).catch(() => {});
            await idle(page).catch(() => {});
            o.id = Number((page.url().match(/[?&]id=(\d+)/) || [])[1]);
            o.wizard = await wizardHead();
            o.assigned = assigned(o.id); o.contributors = authorsOf(o.id); o.row = draftRow(o.id);
        } else {
            await sleep(700);
            o.form = await readForm();
            o.title = flat(await richValue(TITLE), 200);
        }
        const s = await snap(name, o);
        o.notices = s.notices;
        o.draftsBefore = before; o.draftsAfter = draftIds(ctx);
        Object.assign(o, since(t0));
        return o;
    }

    // ---------------------------------------------------------------- the wizard
    const cur = () => page.locator('.pkpSteps__step__label--current');
    const curText = async () => flat(await cur().innerText().catch(() => ''), 80);
    const footer = () => page.locator('.submissionWizard__footer');
    async function wizardHead() {
        return {
            h1: await h1(), step: await curText(), url: rel(page.url()),
            details: flat(await page.locator('.submissionWizard__submissionDetails').innerText().catch(() => null), 200),
            line: flat(await page.locator('#submission-configuration').innerText({timeout: 1000}).catch(() => null), 200),
            rail: (await page.locator('.pkpSteps__step__label').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)),
            footer: await footer().locator('button, a').evaluateAll((els) => els.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()}${e.disabled ? ' [disabled]' : ''}`)).catch(() => null),
            cancel: await page.locator('#cancelSubmission').count().catch(() => null),
        };
    }
    async function continueTo(label) {
        const button = footer().getByRole('button', {name: 'Continue', exact: true});
        for (let i = 0; ; i++) {
            await button.click({timeout: 15_000});
            try { await cur().filter({hasText: endAnchored(label)}).waitFor({timeout: 10_000}); await idle(page).catch(() => {}); return; } catch (e) { if (i >= 2) throw e; }
        }
    }
    async function nextStep() {
        const labels = (await page.locator('.pkpSteps__step__label').allInnerTexts()).map((x) => flat(x, 80));
        const i = labels.indexOf(await curText());
        return labels[i + 1].replace(/^\d+\s*/, '');
    }
    /** "Continue" until the named step; an empty English abstract is filled on the way, OPS's relation answered. */
    async function walkTo(label) {
        const path = [];
        for (let i = 0; i < 7; i++) {
            const c = await curText(); path.push(c);
            if (endAnchored(label).test(c)) break;
            const abs = 'titleAbstract-abstract-control-en';
            if (/Details$/.test(c) && await page.locator(`#${abs}_ifr`).isVisible().catch(() => false)) {
                await waitForEditorReady(page, abs).catch(() => {});
                if (!flat(await richValue(abs))) await typeRich(abs, 'An abstract typed by the K1 check.');
            }
            if (/For Readers$/.test(c)) {
                const rad = page.getByRole('radio', {name: 'This preprint has not been published elsewhere.', exact: true});
                if (await rad.count() && !(await rad.isChecked())) { await rad.check(); await sleep(300); }
            }
            await continueTo(await nextStep());
        }
        await page.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(page).catch(() => {});
        return path;
    }
    async function submitNow() {
        const o = {};
        const b = footer().getByRole('button', {name: 'Submit', exact: true});
        o.button = {count: await b.count(), disabled: await b.isDisabled({timeout: 3000}).catch(() => null)};
        if (!o.button.count || o.button.disabled) return o;
        await b.click();
        const d = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Submit', exact: true})}).last();
        await d.waitFor({timeout: 10_000});
        o.confirm = flat(await d.innerText(), 400);
        await d.getByRole('button', {name: 'Submit', exact: true}).click();
        o.completed = await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 45_000}).then(() => true, () => false);
        await idle(page).catch(() => {});
        return o;
    }
    return {T, page, isOMP, sleep, flat, rel, esc, snap, as, url, go, h1, db, groupsOf, storage, assigned, authorsOf, draftRow, draftIds,
        readForm, readStart, fillStart, pressBegin, typeRich, richValue, TITLE, cur, curText, footer, wizardHead, continueTo, nextStep, walkTo, submitNow, since, sideNav: () => sideNav(page)};
};
