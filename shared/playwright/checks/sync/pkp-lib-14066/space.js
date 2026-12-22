// pkp-lib#14066, review item 2 (3.4): the space typed after an italic or bold word in the title.
// STATE=after PKP_E2E_LINE=stable-3_4_0 PROBE_FEATURE=<dataset fleet> PROBE_AGENT=s node bin/probe.js ojs <this file>
// STATE=base serves the files from before the update out of .reports/r14066/{old,base34}.
// Typing " x" after a formatted word, then Save at once: is the space stored? STATE=after|base
const fs = require('fs'); const R = require('path').resolve(__dirname, '../../../../..'); const probe = require(R + '/shared/playwright/probe');
const J = '/index.php/publicknowledge', BASE = process.env.STATE === 'base', B = R + '/.reports/r14066/';
probe.forEachApp(async (app) => { const {page, close} = await probe.launch(app); const out = {};
  if (BASE) await page.route(/\/(js\/(build|pkp\.min)\.js|lib\/pkp\/lib\/vendor\/tinymce\/tinymce\/|lib\/pkp\/styles\/tinymce\/|plugins\/generic\/tinymce\/plugins\/)/, (x) => { const p = new URL(x.request().url()).pathname; const f = p.includes('/vendor/') ? B + 'old/vendor-3_4_0/' + p.split('/tinymce/tinymce/')[1] : p.includes('/styles/tinymce/') ? B + 'old/skin-3_4_0/' + p.split('/styles/tinymce/')[1] : B + 'base34' + p; return fs.existsSync(f) ? x.fulfill({path: f, contentType: f.endsWith('css') ? 'text/css' : 'application/javascript'}) : x.fulfill({status: 404}); });
  try { await probe.signIn(page, 'admin', {contextPath: 'publicknowledge'});
    const db = () => probe.sql(app, `SELECT setting_name, setting_value FROM publication_settings WHERE setting_name IN ('title','abstract') AND locale='en' AND publication_id=(SELECT current_publication_id FROM submissions WHERE submission_id=12)`);
    const T = 'titleAbstract-title-control-en', A = 'titleAbstract-abstract-control-en';
    for (const [n, how] of Object.entries({key: 'Control', button: 'button', bold: 'b', wait: 'wait'})) {
      probe.sql(app, `UPDATE publication_settings SET setting_value='T' WHERE setting_name='title' AND locale='en' AND publication_id=(SELECT current_publication_id FROM submissions WHERE submission_id=12)`);
      probe.sql(app, `UPDATE publication_settings SET setting_value='<p>A</p>' WHERE setting_name='abstract' AND locale='en' AND publication_id=(SELECT current_publication_id FROM submissions WHERE submission_id=12)`);
      await page.goto(app.url(`${J}/workflow/access/12`)); await probe.idle(page); await page.locator('a,button').filter({hasText: /^\s*Publication\s*$/}).first().click(); await page.waitForFunction((a) => a.every((id) => window.tinymce && tinymce.get(id) && tinymce.get(id).initialized), [T, A]); await page.waitForTimeout(400); const r = {};
      for (const id of [T, A]) { await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' in ');
        const tog = async () => how === 'button' ? page.evaluate((id) => tinymce.get(id).execCommand('Italic'), id) : page.keyboard.press(how === 'b' ? 'Control+b' : 'Control+i');
        await tog(); await page.keyboard.type('Bos'); await tog(); await page.keyboard.type(' taurus'); if (how === 'wait') await page.waitForTimeout(3000);
        r[id === T ? 'titleValue' : 'abstractValue'] = await page.evaluate((id) => [tinymce.get(id).getContent(), tinymce.get(id).getBody().innerHTML], id); }
      const form = page.locator('form').filter({has: page.locator(`#${T}`)}).last(); const saved = page.waitForResponse((x) => /publications\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
      await form.getByRole('button', {name: 'Save', exact: true}).click(); const s = await saved; r.save = s && s.status(); await page.waitForTimeout(200); r.db = db(); out[n] = r; }
  } finally { const j = JSON.stringify(out, null, 1).replace(/[\u00a0-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); fs.writeFileSync(`${B}space-${process.env.STATE}.json`, j); console.log(j); await close(); }
});
