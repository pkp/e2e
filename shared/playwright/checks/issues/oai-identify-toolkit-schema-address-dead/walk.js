// Issue report docs/issues/pkp-lib-13161-oai-identify-toolkit-schema-address-dead.md (pkp/pkp-lib#13161):
// the report's Steps, walked on PKP's default test dataset (a dataset fleet, harness.md
// "Dataset fleets"), context `publicknowledge`, signed out. The kit builds nothing and the walk
// changes nothing. Needs outbound web access: validate.php loads the schemas the answers name
// from their own addresses (openarchives.org, dublincore.org, w3.org).
//   PART=steps (default)
//     1. Identify opened in the browser
//     2. the schema address of its <toolkit> requested
//     3. the answer checked with validate.php
//     control: ListRecords in oai_dc checked the same way
//     alternatives (the answer's text edited, not the app): without the toolkit's
//       schemaLocation, and without the toolkit description
//     dc:title: the message of the pkp issue, got by making the Dublin Core schema file fail
//       to load (its address in a copy of oai_dc.xsd replaced by a closed local port)
//   PART=nb  the neighbour check of fix.diff, run with the fix in and out: the Identify page's
//     text, the toolkit's own values, the site-wide Identify and the other lists; everything but
//     the toolkit's schema address and the times must read the same
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=lr0101e node bin/probe.js <app|all> shared/playwright/checks/issues/oai-identify-toolkit-schema-address-dead/walk.js
//   3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front.
const fs = require('fs');
const path = require('path');
const {createHash} = require('crypto');
const {execFileSync} = require('child_process');
const {forEachApp, launch, screen, shot, record, outDir} = require('../../../probe');

const PART = process.env.PART || 'steps';
const flat = (s, n = 4000) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const TOOLKIT = /<toolkit[\s\S]*?<\/toolkit>/;

/** The answer as a harvester gets it. */
async function answer(app, ctx, query) {
    const r = await fetch(app.url(`/index.php/${ctx}/oai?${query}`), {redirect: 'follow'});
    return {status: r.status, xml: await r.text()};
}

/** validate.php on an answer's text. */
function validate(app, name, xml) {
    const file = path.join(outDir(), `${process.env.PROBE_RUN || 'main'}-${app.name}-${name}.xml`);
    fs.writeFileSync(file, xml);
    const lines = execFileSync('php', [path.join(__dirname, 'validate.php'), file], {encoding: 'utf8'}).trim().split('\n');
    return {verdict: lines[0], messages: lines.slice(1)};
}

/** What the Identify answer writes about its software. */
function toolkitOf(xml) {
    const t = (xml.match(TOOLKIT) || [''])[0];
    const of = (tag) => (t.match(new RegExp(`<${tag}>([^<]*)</${tag}>`)) || [])[1];
    const location = (t.match(/xsi:schemaLocation="([^"]*)"/) || [])[1];
    return {namespace: (t.match(/xmlns="([^"]*)"/) || [])[1], address: location ? location.trim().split(/\s+/)[1] : null, title: of('title'), name: of('name'), email: of('email'), version: of('version'), URL: of('URL')};
}

async function steps(app, page, say, facts) {
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/oai?verb=Identify`), {waitUntil: 'load'});
    const s = await screen(page);
    await shot(page, `identify-${app.name}`);
    facts.page = {status: r.status(), text: flat(s.text && s.text.main ? s.text.main : await page.locator('body').innerText())};
    const identify = await answer(app, app.contextPath, 'verb=Identify');
    facts.toolkit = toolkitOf(identify.xml);
    say('1 page', `${r.status()} ${facts.page.text.slice(0, 200)}`);
    say('1 toolkit', JSON.stringify(facts.toolkit));
    if (facts.toolkit.address) {
        // fetch, not a browser tab: with fix.diff in, a tab opened on the .xsd hung the run.
        facts.address = await fetch(facts.toolkit.address, {signal: AbortSignal.timeout(30000)})
            .then(async (a) => `answered ${a.status} ${a.headers.get('content-type')}, ${(await a.text()).length} characters`)
            .catch((e) => flat(`no answer: ${e.cause ? e.cause.code || e.cause.message : e.message}`, 200));
        say('2 schema address', facts.address);
    }
    const check = (name, xml) => {
        facts[name] = validate(app, name, xml);
        say(name, `${facts[name].verdict} ${JSON.stringify(facts[name].messages)}`);
    };
    check('identify', identify.xml);
    check('list-records', (await answer(app, app.contextPath, 'verb=ListRecords&metadataPrefix=oai_dc')).xml);
    check('alternative-no-schemaLocation', identify.xml.replace(TOOLKIT, (t) => t.replace(/\s+xsi:schemaLocation="[^"]*"/, '')));
    check('alternative-no-toolkit', identify.xml.replace(/<description>\s*<toolkit[\s\S]*?<\/toolkit>\s*<\/description>/, ''));
    const dc = await (await fetch('http://www.openarchives.org/OAI/2.0/oai_dc.xsd')).text();
    const copy = path.join(outDir(), 'oai_dc-without-dublin-core.xsd');
    fs.writeFileSync(copy, dc.replace('http://dublincore.org/', 'http://127.0.0.1:9/'));
    const list = (await answer(app, app.contextPath, 'verb=ListRecords&metadataPrefix=oai_dc')).xml;
    check('dc-schema-not-loaded', list.split('http://www.openarchives.org/OAI/2.0/oai_dc.xsd').join(copy));
}

async function neighbour(app, page, say, facts) {
    const same = (xml) => xml
        .replace(/<responseDate>[^<]*/g, '<responseDate>')
        .replace(TOOLKIT, (t) => t.replace(/(schemaLocation="\S+\s+)[^"]*"/, '$1"'));
    for (const ctx of [app.contextPath, 'index']) {
        await page.goto(app.url(`/index.php/${ctx}/oai?verb=Identify`), {waitUntil: 'load'});
        facts[`${ctx} page`] = flat(await page.locator('body').innerText());
        say(`${ctx} page`, createHash('md5').update(facts[`${ctx} page`]).digest('hex'));
        for (const query of ['verb=Identify', 'verb=ListSets', 'verb=ListMetadataFormats', 'verb=ListRecords&metadataPrefix=oai_dc', 'verb=ListIdentifiers&metadataPrefix=oai_dc', 'verb=Nothing']) {
            const a = await answer(app, ctx, query);
            if (query === 'verb=Identify') {
                facts[`${ctx} toolkit`] = toolkitOf(a.xml);
                say(`${ctx} toolkit`, JSON.stringify(facts[`${ctx} toolkit`]));
                const v = validate(app, `nb-${ctx}`, a.xml);
                say(`${ctx} Identify`, `${v.verdict} ${JSON.stringify(v.messages)}`);
            }
            facts[`${ctx} ${query}`] = {status: a.status, md5: createHash('md5').update(same(a.xml)).digest('hex')};
            say(`${ctx} ${query}`, JSON.stringify(facts[`${ctx} ${query}`]));
        }
    }
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {line: app.line, part: PART};
    const say = (name, text) => console.log(`[fact] ${app.name} ${name.padEnd(30)} ${text}`);
    try {
        await (PART === 'nb' ? neighbour : steps)(app, page, say, facts);
    } finally {
        record(`facts-${PART}`, facts);
        await close();
    }
});
