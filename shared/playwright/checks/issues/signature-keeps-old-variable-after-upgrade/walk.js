// Steps 4 to 8 of docs/issues/pkp-lib-13356-signature-variable-raw-after-upgrade.md, on the install sign34.js and carry.js
// made (or, MODE=nb, on the plain 3.4 dataset upgraded, whose signature was never given a code):
//   signature  dbarnes: Settings › Workflow › "Emails", the "Signature" box and the codes "Insert Content" offers now
//   assign     dbarnes: "Participants" › "Assign", Minoti Inoue, the predefined message; the end of "Message"; "OK"; the mail
//   submit     the dataset's author submits; the confirmation the author gets and the mail the assigned editor gets
//   wayround   (PART=wayround alone) dbarnes writes the "Signature" again with "{$contextName}", "Save"; the end of "Message"
//   MODE=nb    the neighbour of the fix: "Signature" and the end of "Message" on an install that holds no old code, and a digest
//              of every other context setting and of the email templates, the same with the fix in and out
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all <this file>      (PART=signature,assign,submit narrows)
//   (3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 and the line's feature in front.)
const {forEachApp, launch, signIn, signOut, screen, shot, record, sql, tag} = require('../../../probe');
const L = require('./lib.js');

const NB = process.env.MODE === 'nb';
const PARTS = (process.env.PART || (NB ? 'signature,message,digest' : 'signature,assign,submit')).split(',');

forEachApp(async (app) => {
    const w = L.WORDS[app.name];
    const facts = {app: app.name, line: app.line || 'main'};
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {failed: String(e.stack || e).split('\n').slice(0, 4).join(' | ')};
            await shot(page, `${name}-failed`).catch(() => {});
        }
        console.log(`[${app.name}]`, name, JSON.stringify(facts[name]));
    };
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await part('signature', async () => {
            await L.openSignature(page, app);
            const box = await L.readSignature(page);
            record('signature', {...(await screen(page)), box});
            await shot(page, 'signature');
            const rows = await L.openInsert(page);
            return {...box, offered: (await rows.allInnerTexts()).map((s) => (/\{\$\w+\}/.exec(s) || [''])[0])};
        });
        await part('assign', async () => {
            const since = Date.now() - 2000;
            const out = await L.assign(page, app);
            return {...out, mail: await L.letters(page, app, 'minoue@mailinator.com', w.title, since)};
        });
        await part('wayround', async () => {
            await L.openSignature(page, app);
            const written = await L.writeSignature(page, app, '{$contextName}');
            return {written, filled: await L.fillAssign(page, app, await L.openAssign(page, app))};
        });
        await part('message', async () => L.fillAssign(page, app, await L.openAssign(page, app)));
        await part('digest', async () => {
            const t = app.contextTables;
            return {
                settings: sql(app, `select count(*), md5(string_agg(${t.id} || '|' || locale || '|' || setting_name || '|' || coalesce(setting_value, ''), '#' order by ${t.id}, locale, setting_name)) from ${t.settings} where setting_name <> 'emailSignature'`),
                signature: sql(app, `select md5(setting_value) from ${t.settings} where setting_name = 'emailSignature'`),
                defaults: sql(app, `select count(*), md5(string_agg(email_key || locale || subject || body, '#' order by email_key, locale)) from email_templates_default_data`),
                templates: sql(app, `select count(*), md5(coalesce(string_agg(email_id || locale || setting_name || setting_value, '#' order by email_id, locale, setting_name), '')) from email_templates_settings`),
            };
        });
        await signOut(page).catch(() => {});
        await part('submit', async () => {
            const title = `${tag('lr0101a')} submission`;
            const since = Date.now() - 2000;
            await signIn(page, w.author, {contextPath: app.contextPath});
            const out = await L.submit(page, app, title);
            await signOut(page).catch(() => {});
            out.mail = await L.letters(page, app, `${w.author}@mailinator.com`, title, since);
            out.editors = {};
            for (const u of ['dbarnes', 'dbuskins']) out.editors[u] = (await L.letters(page, app, `${u}@mailinator.com`, title, since, 3000)).map((m) => ({subject: m.subject, signature: m.signature}));
            return out;
        });
    } finally {
        record('facts', facts);
        await close();
    }
});
