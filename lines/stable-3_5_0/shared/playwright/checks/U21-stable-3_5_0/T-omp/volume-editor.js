// U21 on stable-3_5_0, test author OMP, finding T-omp-2 (2026-12-23): an author saves their own contributor entry, untouched, on the
// wizard's "Contributors" step, on an Edited Volume (refused over "Volume Editor", then with the box ticked, then unticked) and on a
// Monograph (goes through). Records; asserts nothing. Seeds its own press (tag prefix u21v5vol). A press only; run twice (s1, s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U21-stable-3_5_0 PROBE_AGENT=tomp PROBE_RUN=s1 bin/app-lock.sh shared omp -- \
//     node bin/probe.js omp lines/stable-3_5_0/shared/playwright/checks/U21-stable-3_5_0/T-omp/volume-editor.js
// Outputs: .reports/U21-stable-3_5_0/tomp/volume-editor-<run>-omp.json. Never in CI.
const {forEachApp, launch, signIn, record, idle, tag} = require('../../../probe');
const flat = (s, n = 900) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
forEachApp(async (app) => {
  const t = tag('u21v5vol');
  await app.api.createContext({tag: t, users: [{username: `${t}au`, roles: ['author'], givenName: 'Quilla', familyName: 'Brandt'}]});
  const o = {}; const A = await launch(app), p = A.page;
  p.on('response', async (r) => { if (/\/contributors(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET') (o.net = o.net || []).push([r.request().method(), r.status(), (await r.text().catch(() => '')).slice(0, 200), /isVolumeEditor=([^&]*)/.exec(r.request().postData() || '')?.[0]]); });
  const step = async (k, f) => { try { o[k] = await f(); } catch (e) { o[k] = 'ERR ' + e.message.slice(0, 400); } };
  const win = () => p.locator('[data-cy="active-modal"]').last();
  const cont = async () => { await p.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await idle(p); await p.waitForTimeout(1200); };
  const save = async () => { await win().getByRole('button', {name: 'Save', exact: true}).click(); await p.waitForTimeout(2500); const open = await p.locator('[id^="contributor-givenName"]').first().isVisible().catch(() => false); return {open, errors: open ? (await win().locator('.pkpFieldError, .pkpFormErrors').allInnerTexts()).map((x) => flat(x)) : null}; };
  try {
    await signIn(p, t + 'au');
    for (const type of ['Edited Volume', 'Monograph']) {
      await step(type, async () => {
        const r = {};
        await p.goto(app.url(`/index.php/${t}/submission`)); await idle(p); await p.waitForTimeout(1500);
        const f = p.frameLocator('#startSubmission-title-control_ifr').locator('body'); await f.click(); await f.fill(type + ' ' + t);
        await p.getByRole('radio', {name: new RegExp('^' + type)}).check();
        for (const c of await p.locator('input[type=checkbox]').all()) await c.check();
        await p.getByRole('button', {name: 'Begin Submission'}).click(); await p.waitForURL(/id=\d+/); await idle(p); await p.waitForTimeout(1500);
        await cont(); await cont();
        await p.locator('.listPanel--contributor li.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); await idle(p); await p.waitForTimeout(1200);
        const country = win().locator('select[name="country"]'); r.country = await country.inputValue(); if (!r.country) await country.selectOption({label: 'Canada'});
        r.saveAsItIs = await save();
        if (r.saveAsItIs.open) {
          r.snap = (await win().ariaSnapshot()).slice(-1800);
          const box = win().getByRole('checkbox', {name: /volume/i}); r.box = [await box.count(), await box.first().isChecked()];
          await box.first().check(); r.ticked = await save();
          if (!r.ticked.open) {
            await p.locator('.listPanel--contributor li.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); await idle(p); await p.waitForTimeout(1200);
            await win().getByRole('checkbox', {name: /volume/i}).first().uncheck(); r.unticked = await save();
          }
        }
        return r;
      });
    }
  } finally { await A.close(); }
  record('volume-editor', o);
});
