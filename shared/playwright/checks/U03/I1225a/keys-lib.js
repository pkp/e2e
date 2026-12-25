// Helpers of keys.js beside it, from the 3.5 check's K4/lib.js. Requiring this file runs nothing; no assertions, only reads.
// The Password, Notifications and API Key reads are SW3/lib.js's.
const {launch, screen, shot, record, idle} = require('../../../probe');
const S = require('../SW3/lib.js');
const {sleep, flat} = S;
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 220);

/** A browser whose dialogs are answered by `b.answer` and whose dialogs, script errors and requests are kept. */
async function browser(app, label) {
    const b = await launch(app);
    Object.assign(b, {label, answer: 'accept', dialogs: [], errors: [], calls: []});
    const hook = (page) => {
        page.on('dialog', async (d) => {
            const a = d.type() === 'beforeunload' ? 'accept' : b.answer;
            b.dialogs.push(`${d.type()}: ${flat(d.message(), 200)} -> ${a}`);
            await (a === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
        });
        page.on('pageerror', (e) => b.errors.push(flat(e.message || String(e), 200)));
    };
    hook(b.page);
    b.context = b.page.context();
    b.context.on('page', hook);
    b.context.on('response', (r) => {
        if (!/\$\$\$call\$\$\$|\/api\/v1\/|\/login|\/user\/profile/.test(r.url()) || /\.(js|css|png|svg|woff2?)(\?|$)/.test(r.url())) return;
        const q = r.request();
        b.calls.push(`${q.method()}${q.headers()['x-http-method-override'] ? `(${q.headers()['x-http-method-override']})` : ''} ${r.status()} ${strip(r.url())}${r.status() >= 300 && r.status() < 400 ? ` -> ${strip(r.headers().location).slice(0, 90)}` : ''} [${(r.headers()['content-type'] || '').split(';')[0]}]`);
    });
    /** Run one press and read what came with it in `ms`, never waiting for jQuery (an ended session may never settle). */
    b.press = async (fn, ms = 5000) => {
        const m = [b.dialogs.length, b.errors.length, b.calls.length];
        let error = null, value;
        try { value = await fn(); } catch (e) { error = flat(String(e.message || e), 250); }
        await sleep(ms);
        return {error, value, dialogs: b.dialogs.slice(m[0]), scriptErrors: b.errors.slice(m[1]), calls: b.calls.slice(m[2]).slice(0, 8)};
    };
    return b;
}

/** screen() + PNG, bounded: a page whose script is stuck still gets its text and its PNG. */
async function snap(page, name, ms = 12000) {
    let s = await Promise.race([screen(page).catch((e) => ({url: page.url(), error: flat(String(e), 200)})), sleep(ms).then(() => null)]);
    if (!s) s = {url: page.url(), unsettled: true, text: {main: await page.locator('main').first().innerText({timeout: 3000}).catch(() => null)}};
    record(name, s);
    await shot(page, name).catch(() => {});
    return {file: name, notices: s.notices, unsettled: s.unsettled || undefined};
}

/** The Profile page as it stands: open tab, its form, text, spinner, page notice (bounded reads). */
async function profileState(page) {
    const panel = page.locator('#profileTabs .ui-tabs-panel[aria-hidden="false"]').first();
    return {
        url: strip(page.url()),
        openTab: flat(await page.locator('#profileTabs > ul > li[aria-selected="true"] > a').first().innerText({timeout: 1500}).catch(() => null), 40),
        forms: await panel.locator('form').evaluateAll((f) => f.map((x) => x.id)).catch(() => null),
        text: flat(await panel.innerText({timeout: 1500}).catch(() => null), 140),
        spinners: await page.locator('#profileTabs .pkp_spinner.is_visible:visible').count().catch(() => null),
        toast: await S.toastNow(page),
        loginForm: await page.locator('form#login').count().catch(() => null),
    };
}

/** The Password tab: the three boxes typed, "Save" pressed, and the tab, its lines and the page notice right after. */
async function trySave(page, profile, a, b, c) {
    await S.typePasswords(profile, a, b, c);
    const r = await S.savePassword(page, profile);
    const s = r.state;
    return {sent: r.requests.length, toasts: r.toasts, notice: s.notice, line: s.newPasswordLine && s.newPasswordLine.text,
        labels: (s.subLabels || []).map((l) => `${(l.for || '').replace(/-.*/, '')}${/error/.test(l.cls) ? '!' : ''}=${l.text}`),
        boxes: [s.oldPassword, s.password, s.password2].map((v) => (v == null ? null : v.length))};
}

/** A sign-in typed on the Login page of a browser of its own (the one at hand keeps its session). */
async function typedSignIn2(b, app, contextPath, username, password) {
    const c = await launch(app);
    try { return await S.typedSignIn(c.page, app, contextPath, username, password); } finally { await c.close(); }
}

module.exports = {...S, strip, browser, snap, profileState, trySave, typedSignIn2, idle};
