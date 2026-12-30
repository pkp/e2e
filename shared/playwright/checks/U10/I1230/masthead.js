// U10 I1230, the part "masthead" (i1230.js runs it): 3.5's K4 masthead part on main's list, whose rows hold a second, empty
// label. The order over several openings before the first save (A14), the arrows' names, a click on a role's name and on the
// drag handle (A3), a saved order with a role unticked and ticked again (Rule 28), the roles' boxes, the French tab.
//   MASTHEAD=order  A14 alone: ORDERS (default 6) freshly made contexts, "Copyeditor" ticked in each, two openings of the tab
//   MASTHEAD_ROLES=<regular expression>  only the boxes of the roles it matches (each takes several seconds)
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag} = require('../../../probe');
const RUN = process.env.PROBE_RUN || '';
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const SIDE = {masthead: ['appearance', 'appearance-masthead']};

forEachApp(async (app) => {
    const isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const at = (c, p = '', l = 'en') => app.url(`/index.php/${c}${l ? `/${l}` : ''}${p}`);
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log('[k4]', new Date().toISOString().slice(11, 19), app.name, k, JSON.stringify(v).slice(0, 700)); };
    const M = await launch(app), V = await launch(app);
    const page = M.page, vis = V.page;
    const asked = [];
    page.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
    const snap = async (p, name) => { const s = await screen(p).catch((e) => ({error: String(e.message)})); record(name, s); await shot(p, name).catch(() => {}); return s; };
    const step = async (name, fn) => { try { await fn(); } catch (e) { fact(`ERROR-${name}`, String(e.stack || e).slice(0, 700)); await shot(page, `error-${name}`).catch(() => {}); } };
    const go = async (p, url) => { const r = await p.goto(url); await idle(p); return r ? r.status() : null; };
    const as = async (u, c) => { await signIn(page, u, {contextPath: c}); await idle(page); };
    const openSide = async (c, side, l = 'en') => {
        const [top, id] = SIDE[side];
        await page.goto('about:blank'); await go(page, at(c, '/management/settings/website', l));
        await page.locator(`#${top}-button`).first().click(); await idle(page);
        await page.locator(`#${id}-button`).first().click(); await idle(page); await sleep(600);
        return page.locator(`[role="tabpanel"]#${id}`).first();
    };
    const save = async (pn) => {
        const form = pn.locator('form').first();
        const btn = form.getByRole('button', {name: /^(Save|Enregistrer)$/}).last();
        if (await btn.isDisabled()) return {disabled: true};
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: 30_000}).catch(() => null);
        const none = sleep(4000).then(() => null);
        await btn.click();
        const early = await form.locator('.pkpFieldError:visible').first().waitFor({timeout: 700}).then(() => true).catch(() => false);
        const r = early ? await Promise.race([w, none]) : await w;
        const saved = await form.locator('.pkpFormPage__status', {hasText: /^\s*(Saved|Enregistré.*)\s*$/}).first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
        await idle(page); await sleep(300);
        return {status: r ? r.status() : 'nothing sent', saved, errors: (await form.locator('.pkpFieldError:visible').allInnerTexts()).map((x) => flat(x)), foot: saved ? undefined : flat(await form.locator('.pkpFormErrors').first().textContent().catch(() => ''))};
    };
    const people = (c, more = []) => [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${c}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}, ...more];
    /** The Roles tab's grid. */
    const rolesGrid = async (c) => { await go(page, at(c, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); const g = page.locator('div[id^="component-grid-settings-roles-usergroupgrid"]').first(); await g.locator('tr.gridRow').first().waitFor({timeout: T}); await sleep(400); return g; };
    const roleBox = async (c, name, value) => {
        await rolesGrid(c);
        const row = page.getByRole('row', {name: new RegExp(`Settings ${name.replace(/[()]/g, '\\$&')} `)}).first();
        await row.getByRole('link', {name: 'Settings'}).click();
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page); await sleep(300);
        const box = form.getByRole('checkbox', {name: 'Consider role in masthead list'});
        const before = (await box.count()) ? await box.isChecked() : 'no box';
        if (value === undefined) return before;
        await box.setChecked(value);
        const w = page.waitForResponse((r) => r.url().includes('update-user-group'), {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await idle(page);
        return {before, after: value, status: r ? r.status() : null};
    };

    try {
        if (process.env.MASTHEAD === 'order') return await step('order', async () => {
            const seen = [];
            for (let i = 1; i <= Number(process.env.ORDERS || 6) && !isOps; i++) {
                const c = tag('u10o'); await app.api.createContext({tag: c, context: {name: `I1230 Order ${RUN} ${i}`, acronym: 'IOR'}, users: people(c)}); await as(`${c}m`, c);
                const read = async () => { const pn = await openSide(c, 'masthead'); return (await pn.locator('label.pkpFormField--options__option').filter({has: page.locator('.orderer__up')}).locator('.pkpFormField--options__optionLabel').allInnerTexts()).map((x) => flat(x)).filter(Boolean); };
                await roleBox(c, 'Copyeditor', true); seen.push({context: c, openings: [await read(), await read()]});
                await snap(page, `m-order-${i}`); fact('order', seen);
            }
        });
        await step('masthead', async () => {
            const c = tag('u10m');
            const late = isOps ? null : 'Copyeditor';
            const top = isOps ? null : 'Production editor';
            const more = [{username: `${c}se`, roles: ['sectionEditor'], givenName: 'Sami', familyName: 'Section'}, {username: `${c}px`, roles: ['reader'], givenName: 'Pia', familyName: 'Past', pastRoles: [{role: 'sectionEditor'}, {role: 'editorialBoardMember'}]}, {username: `${c}eb`, roles: ['editorialBoardMember'], givenName: 'Ebba', familyName: 'Board'}];
            if (!isOps) more.push({username: `${c}ed`, roles: ['editor'], givenName: 'Edna', familyName: 'Editor'}, {username: `${c}ce`, roles: ['copyeditor'], givenName: 'Cora', familyName: 'Copy'}, {username: `${c}pe`, roles: ['productionEditor'], givenName: 'Piet', familyName: 'Production'}, {username: `${c}le`, roles: ['layoutEditor'], givenName: 'Lea', familyName: 'Layout'});
            await app.api.createContext({tag: c, context: {name: `K4 Masthead ${RUN}`, acronym: 'K4M', primaryLocale: 'en', supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: people(c, more)});
            note(`I1230 [${app.name}] ${RUN}: masthead ${c} (a member in each masthead role)`);
            await as(`${c}m`, c);
            const rows = (pn) => pn.locator('label.pkpFormField--options__option').filter({has: page.locator('.orderer__up')});
            const order = async (pn) => (await rows(pn).locator('.pkpFormField--options__optionLabel').allInnerTexts()).map((x) => flat(x)).filter(Boolean);
            const pub = async (l = 'en') => { const o = {}; for (const p of ['editorialMasthead', 'editorialHistory']) { await go(vis, at(c, `/about/${p}`, l)); o[p] = (await vis.locator('.pkp_structure_main h2, main h2').allInnerTexts()).map((x) => flat(x, 80)); } return o; };
            // every role's box as the context arrives
            const g = await rolesGrid(c);
            const names = (await g.locator('tr.gridRow').evaluateAll((trs) => trs.map((r) => { const td = r.querySelectorAll('td')[0]; return td.innerText.replace(/\s+/g, ' ').replace(/^\s*Settings\s*/, '').trim(); }))).filter(Boolean);
            const boxes = {}; for (const n of names.filter((x) => new RegExp(process.env.MASTHEAD_ROLES || '.').test(x))) boxes[n] = await roleBox(c, n).catch((e) => `error ${flat(e.message, 80)}`);
            fact('masthead-role-boxes', boxes);
            const seen = [];
            const openings = async (label, n) => { for (let i = 0; i < n; i++) { const pn = await openSide(c, 'masthead'); seen.push({label, tab: await order(pn), pub: (await pub()).editorialMasthead}); } };
            await openings('new', 1); await snap(page, 'm-new');
            if (!isOps) {
                await roleBox(c, late, true); await openings(`${late} ticked`, 6);
                await roleBox(c, top, true); await openings(`${top} ticked`, 2);
                await roleBox(c, 'Editorial Board Member', true); await openings('"OK" on Editorial Board Member, nothing changed', 2);
                await roleBox(c, late, true); await openings(`"OK" on ${late}, nothing changed`, 2);
                if (isOmp) { await roleBox(c, 'Internal Reviewer', true); await openings('Internal Reviewer ticked', 1); }
            } else { await roleBox(c, 'Author', true); await openings('Author ticked', 2); }
            await snap(page, 'm-ticked'); fact('masthead-openings', seen);
            // A3: a role's name clicked; the first row's up arrow and the last row's down arrow
            const o = {}; let pn = await openSide(c, 'masthead');
            const saveBtn = pn.getByRole('button', {name: 'Save', exact: true}).last();
            o.before = await order(pn); o.saveEnabledUntouched = await saveBtn.isEnabled();
            await rows(pn).nth(0).locator('.orderer__up').click(); o.firstUp = await order(pn);
            await rows(pn).last().locator('.orderer__down').click(); o.lastDown = await order(pn);
            await rows(pn).last().locator('.pkpFormField--options__optionLabel').first().click(); await sleep(300); o.lastNameClicked = await order(pn);
            await rows(pn).nth(0).locator('.pkpFormField--options__optionLabel').first().click(); await sleep(300); o.firstNameClicked = await order(pn);
            await rows(pn).nth(1).locator('.orderer__dragDrop').click(); await sleep(300); o.secondHandleClicked = await order(pn);
            o.names = await rows(pn).nth(0).evaluate((e) => [...e.querySelectorAll('button')].map((b) => b.textContent.trim())); o.aria = flat(await rows(pn).nth(0).locator('xpath=ancestor::fieldset[1]').ariaSnapshot(), 900);
            await snap(page, 'm-clicked'); fact('masthead-clicks', o);
            // saved, then a role of the list unticked and ticked again with no save between
            pn = await openSide(c, 'masthead'); await rows(pn).nth(1).locator('.orderer__up').click(); await sleep(300);
            const s = {moved: await order(pn), save: await save(pn), samePage: await order(pn), reloaded: await order(await openSide(c, 'masthead')), pub: await pub()};
            const again = s.reloaded[0]; s.again = again;   // the first of the saved order
            await roleBox(c, again, false); s.unticked = await order(await openSide(c, 'masthead')); s.untickedPub = await pub();
            await roleBox(c, again, true); s.reticked = await order(await openSide(c, 'masthead'));
            await roleBox(c, again, false); pn = await openSide(c, 'masthead'); s.saveWithout = await save(pn);
            await roleBox(c, again, true); s.retickedAfterSave = await order(await openSide(c, 'masthead')); s.pubEnd = await pub();
            fact('masthead-saved', s); await snap(vis, 'm-public-history');
            // French
            pn = await openSide(c, 'masthead', 'fr_CA');
            const fr = {tab: flat(await page.locator('#appearance-masthead-button').first().innerText()), roles: await order(pn), text: flat(await pn.innerText(), 1500), arrows: (await pn.locator('button.orderer__up, button.orderer__down').allInnerTexts()).slice(0, 4)}; await snap(page, 'm-fr');
            fr.pub = await pub('fr_CA'); await snap(vis, 'm-fr-public'); fact('masthead-fr', fr);
        });
    } finally { fact('asked', asked); await M.close(); await V.close(); }
});
