// U05 on stable-3_5_0, claim check K2: the helpers of k2.js (never run on its own).
// Sessions, snapshots and the submission wizard's steps come from ../../U21-stable-3_5_0/K4/lib.js.
const path = require('path');
const {idle, drainJobs} = require('../../../probe');
const {kit, T, sleep, flat, rel} = require('../../U21-stable-3_5_0/K4/lib.js');

const LINE_ROOT = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const linePage = (n) => require(path.join(LINE_ROOT, 'shared/playwright/pages', n));
const email = (u) => `${u}@mail.test`;
const state = (row) => (row ? row.boxes.map((b) => (b.checked ? 'ticked' : 'unticked') + (b.disabled ? ' greyed' : '')).join(' / ') : null); // Enable / Do not send

const ROW = {
    announcement: /announcement/i,
    issue: /^An issue has been published\.$/,
    submitted: /has been submitted\.$/,
    needs: /needs to be assigned\.$/,
    added: /^Discussion added\.$/,
    activity: /^Discussion activity\.$/,
    review: /^A reviewer has commented on/,
    stats: /^Statistics report summary\.$/,
};

function helpers(app) {
    const K = kit(app);

    // ---- the tab
    async function readTab(p) {
        const form = p.locator('form#notificationSettingsForm');
        await form.waitFor({timeout: T});
        return form.evaluate((f) => {
            const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
            const root = f.querySelector('#notificationSettings') || f;
            const groups = [];
            for (const node of root.querySelectorAll(':scope > h4, :scope > .section')) {
                if (node.tagName === 'H4') { groups.push({group: t(node), rows: []}); continue; }
                const boxes = [...node.querySelectorAll('input[type=checkbox]')].map((i) => ({id: i.id, label: t(f.querySelector(`label[for="${i.id}"]`) || i.closest('label')), checked: i.checked, disabled: i.disabled}));
                const sentence = t(node.querySelector('ul.checkbox_and_radiobutton > label'));
                if (sentence || boxes.length) (groups[groups.length - 1] || groups[groups.push({group: null, rows: []}) - 1]).rows.push({sentence, boxes});
            }
            return groups;
        });
    }
    const rows = (tab) => tab.flatMap((g) => g.rows.map((r) => `${g.group} | ${r.sentence} | ${state(r)}`));
    const rowOf = (tab, re) => tab.flatMap((g) => g.rows).find((r) => re.test(r.sentence || '')) || null;
    async function openTab(S, ctx = S.ctx) {
        await S.page.goto('about:blank');
        await S.page.goto(app.url(`/index.php/${ctx}/user/profile/notificationSettings`));
        await idle(S.page);
        return readTab(S.page);
    }
    async function saveTab(S) {
        const p = S.page;
        const posted = p.waitForResponse((r) => r.request().method() === 'POST' && /save-profile|notification/i.test(r.url()), {timeout: T}).catch(() => null);
        await p.locator('form#notificationSettingsForm').getByRole('button', {name: 'Save', exact: true}).click();
        const res = await posted;
        await idle(p); await sleep(600);
        return res ? res.status() : null;
    }
    // One row's boxes set by pressing them, "Save", read on the same page and after a reload.
    async function setRow(S, re, {enable, noEmail}, name, ctx = S.ctx) {
        const p = S.page;
        const row = rowOf(await openTab(S, ctx), re);
        const o = {row: row && row.sentence, before: state(row)};
        const form = p.locator('form#notificationSettingsForm');
        if (noEmail !== undefined) await form.locator(`input#${row.boxes[1].id}`).setChecked(noEmail);
        if (enable !== undefined) await form.locator(`input#${row.boxes[0].id}`).setChecked(enable);
        o.pressed = [noEmail !== undefined ? `"${row.boxes[1].label}" → ${noEmail}` : null, enable !== undefined ? `"${row.boxes[0].label}" → ${enable}` : null].filter(Boolean).join(', ');
        o.unsaved = state(rowOf(await readTab(p), re));
        o.save = await saveTab(S);
        const {s} = await S.snap(`${name}-saved`);
        o.notices = s.notices;
        o.samePage = state(rowOf(await readTab(p), re));
        await p.reload(); await idle(p);
        const after = await readTab(p);
        o.reloaded = state(rowOf(after, re));
        o.others = rows(after).filter((r) => !/ticked \/ unticked$/.test(r) || /untick\w+ \/ untick/.test(r));
        o.snap = (await S.snap(`${name}-reloaded`)).id;
        return o;
    }

    // ---- the Tasks window, from the Profile page every role can open
    async function tasks(S, name, ctx = S.ctx) {
        const {TasksPanel} = linePage('NotificationsPages.js');
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(app.url(`/index.php/${ctx}/user/profile`));
        const panel = new TasksPanel(p);
        await panel.bell().waitFor({timeout: T}); await idle(p);
        const o = {bell: await panel.count()};
        await panel.open(); await idle(p); await sleep(300);
        o.rows = (await panel.rows().allInnerTexts()).map((x) => flat(x, 260));
        o.snap = (await S.snap(`tasks-${name}`)).id;
        await panel.close().catch(() => {});
        return o;
    }

    // ---- mail: one address, exactly (Mailpit's "to:" also matches a part of an address)
    async function box(user) {
        const to = email(user);
        const res = await (await fetch(`${app.mail.url}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}&limit=100`)).json();
        const mine = (res.messages || []).filter((m) => (m.To || []).some((x) => x.Address === to)).sort((a, b) => a.Created.localeCompare(b.Created));
        const out = [];
        for (const m of mine) {
            const full = await app.mail.fullMessage(m.ID);
            const h = await (await fetch(`${app.mail.url}/api/v1/message/${m.ID}/headers`)).json().catch(() => ({}));
            out.push({subject: m.Subject, from: `${m.From.Name} <${m.From.Address}>`, text: flat(full.Text, 4000), html: full.HTML, footerLink: /unsubscribe/i.test(full.Text || ''), listUnsubscribe: !!h['List-Unsubscribe']});
        }
        return out;
    }
    const subjects = async (user) => (await box(user)).map((m) => m.subject);
    async function until(user, re, ms = 30_000) { // the positive control: this person's email is in
        for (const t0 = Date.now(); Date.now() - t0 < ms; await sleep(500)) if ((await subjects(user)).some((s) => re.test(s))) return true;
        return false;
    }
    const drain = async () => { const d = await drainJobs(app).catch((e) => ({error: flat(e.message, 200)})); await sleep(1500); return d.error || {passes: d.passes}; };
    const here = (link) => link.replace(/^https?:\/\/[^/]+/, app.baseURL);
    const linkIn = (html, re) => { const m = [...(html || '').matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].find((x) => re.test(x[3].replace(/<[^>]+>/g, '').trim())); return m ? here(m[2].replace(/&amp;/g, '&')) : null; };

    // ---- announcements, issues
    async function announce(S, title, loud, name) {
        const p = S.page;
        await p.goto('about:blank');
        const r = await p.goto(S.url('/management/settings/announcements'));
        await idle(p);
        const o = {title, page: r.status(), h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80)};
        o.sideMenu = await p.locator('nav').getByRole('link', {name: 'Announcements', exact: true}).count();
        o.list = (await S.snap(`${name}-list`)).id;
        await p.getByRole('button', {name: /Add Announcement/i}).first().click();
        const send = p.getByRole('checkbox', {name: 'Send an email about this to all registered users.'});
        await send.waitFor({timeout: T});
        const form = send.locator('xpath=ancestor::form[1]');
        await form.locator('input[name^="title"], input[id^="title"]').first().fill(title);
        const body = form.frameLocator('iframe').first().locator('body');
        await body.click(); await body.fill(`Short description of ${title}`);
        o.boxArrives = await send.isChecked();
        await send.setChecked(loud);
        await S.snap(`${name}-form`);
        const posted = p.waitForResponse((x) => x.request().method() === 'POST' && /\/api\/v1\/announcements/.test(x.url()), {timeout: T});
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        o.saved = (await posted).status();
        await form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(p);
        await S.snap(`${name}-saved`);
        return o;
    }
    async function announcementsSwitch(S, on, name) { // Settings › Website › "Setup" › "Announcements" › "Enable announcements"
        const p = S.page;
        const open = async () => {
            await p.goto('about:blank');
            await p.goto(S.url('/management/settings/website')); await idle(p);
            await p.locator('#setup-button').click();
            await p.getByRole('tab', {name: 'Announcements', exact: true}).filter({visible: true}).first().click();
            const b = p.getByRole('checkbox', {name: /Enable announcements/i}).first();
            await b.waitFor({timeout: T});
            return b;
        };
        const b = await open();
        const o = {before: await b.isChecked()};
        await b.setChecked(on);
        const saved = p.waitForResponse((r) => /^(PUT|POST)$/.test(r.request().method()) && /\/api\/v1\/contexts/.test(r.url()), {timeout: T});
        await b.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click();
        o.save = (await saved).status();
        await idle(p); await S.snap(`${name}-saved`);
        o.reloaded = await (await open()).isChecked();
        return o;
    }
    async function publishIssue(S, ident, loud, name) {
        const p = S.page;
        await p.goto('about:blank');
        await p.goto(S.url('/manageIssues')); await idle(p);
        const row = p.locator('tr.gridRow').filter({hasText: ident}).first();
        await row.locator('a.show_extras').click(); await idle(p);
        await p.getByRole('link', {name: 'Publish Issue'}).click();
        const d = p.getByRole('dialog').filter({hasText: 'Are you sure you want to publish the new issue?'});
        const b = d.locator('input[type="checkbox"]').first();
        await b.waitFor({timeout: T});
        const o = {question: flat(await d.innerText(), 300), boxArrives: await b.isChecked()};
        await b.setChecked(loud);
        await S.snap(`${name}-dialog`);
        await d.getByRole('button', {name: 'OK', exact: true}).click();
        await d.waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(p); await S.snap(`${name}-after`);
        return o;
    }

    // ---- Settings › Workflow › "Emails", "For Editors", "Editorial statistics"
    const ON = 'Send a monthly email to editors.', OFF = 'Do not send the email to editors.';
    async function statsSetting(S, press, name) {
        const p = S.page;
        const read = async () => {
            await p.goto('about:blank');
            await p.goto(S.url('/management/settings/workflow')); await idle(p);
            await p.locator('#emails-button').click();
            await p.getByRole('radio', {name: ON}).waitFor({timeout: T});
            return {
                on: await p.getByRole('radio', {name: ON}).isChecked(), off: await p.getByRole('radio', {name: OFF}).isChecked(),
                field: flat(await p.locator('fieldset.pkpFormField').filter({hasText: ON}).first().innerText(), 500),
                group: flat(await p.locator('.pkpFormGroup').filter({hasText: ON}).first().locator('.pkpFormGroup__heading, legend, h3, h2').first().innerText().catch(() => null), 100),
            };
        };
        const o = {arrives: await read()};
        o.snap = (await S.snap(`${name}-arrives`)).id;
        if (press === null) return o;
        const r = p.getByRole('radio', {name: press ? ON : OFF});
        await r.check();
        const saved = p.waitForResponse((x) => /^(PUT|POST)$/.test(x.request().method()) && /\/api\/v1\/contexts/.test(x.url()), {timeout: T});
        await r.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click();
        o.pressed = press ? ON : OFF; o.save = (await saved).status();
        await idle(p); await S.snap(`${name}-saved`);
        const again = await read();
        o.reloaded = {on: again.on, off: again.off};
        return o;
    }
    async function unsubscribeBoxes(p, link) {
        const r = await p.goto(link); await idle(p).catch(() => {});
        return {status: r.status(), sentence: flat(await p.locator('form#unsubscribeNotificationForm').locator('xpath=ancestor::*[contains(@class,"page")][1]').innerText().catch(() => null), 300),
            boxes: await p.locator('form#unsubscribeNotificationForm input[type=checkbox]').evaluateAll((els) => els.map((e) => `${e.checked ? 'ticked' : 'unticked'} ${((e.labels && e.labels[0]) || e.closest('label') || {}).innerText || ''}`.replace(/\s+/g, ' ').trim()))};
    }
    return {K, readTab, rows, rowOf, openTab, saveTab, setRow, tasks, box, subjects, until, drain, here, linkIn, announce, announcementsSwitch, publishIssue, statsSetting, unsubscribeBoxes};
}
module.exports = {helpers, ROW, T, sleep, flat, rel, email, state, linePage, LINE_ROOT};
