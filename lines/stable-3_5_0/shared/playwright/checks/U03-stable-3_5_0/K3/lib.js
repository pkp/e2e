// Helpers of k3.js beside it. Requiring this file runs nothing; no assertions, only reads and presses.
// The Roles / Public / privacy reads are main's own (checks/U03/SW2/lib.js and the issue walks' libs), required from the root:
// the screens are the same on this version. ownServer() is K1/lib.js's, on basePort + 77 with a database name of its own.
const fs = require('fs');
const net = require('net');
const http = require('http');
const path = require('path');
const {spawn, execFileSync} = require('child_process');
const {idle, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const CHECKS = path.join(REPO, 'shared/playwright/checks');
const S = require(path.join(CHECKS, 'U03/SW2/lib.js'));
const A4 = require(path.join(CHECKS, 'issues/closed-journal-listed-on-roles-tab/lib.js'));
const REG = require(path.join(CHECKS, 'issues/server-site-register-asks-reviewing-interests/lib.js'));
const PRIV = require(path.join(CHECKS, 'issues/site-profile-privacy-link-not-found/lib.js'));
const {gif} = require(path.join(CHECKS, 'issues/refused-gif-wipes-profile-image/lib.js'));
const {flat, sleep, rel} = S;

/** Type into "Reviewing interests" without ending the word: the lookup's request and answer, and the list that opens. The box is emptied after. */
async function suggest(page, profile, typed, {pick = false, after = null} = {}) {
    const lookups = [];
    const onRes = async (r) => { if (/get-?interests/i.test(r.url())) lookups.push({term: new URL(r.url()).searchParams.get('term'), status: r.status(), body: flat(await r.text().catch(() => ''), 240)}); };
    page.on('response', onRes);
    await profile.typeInterest(typed);
    await sleep(2000);
    await idle(page).catch(() => {});
    page.off('response', onRes);
    const items = profile.interestSuggestions().filter({visible: true});
    const out = {typed, list: await items.allInnerTexts().catch(() => []), lookups: lookups.slice(-2)};
    if (after) await after(out);
    if (pick && out.list.length) {
        await items.first().click();
        await sleep(400);
        out.chipsAfterPick = await profile.interestChips().allInnerTexts();
    } else {
        // Escape first: with the list open it puts the last typed word back into the box
        await profile.interestsInput().press('Escape').catch(() => {});
        await profile.interestsInput().fill('');
    }
    return out;
}

/** The interests' × on a chip. */
async function removeChip(page, text) {
    await page.locator('#interests .tagit-choice').filter({hasText: text}).locator('.tagit-close').first().click();
    await sleep(300);
}

/** Pictures of the shapes main's kept script does not send. */
async function shapes(page, dir) {
    fs.mkdirSync(dir, {recursive: true});
    const draw = async (type, w, h) => Buffer.from(await page.evaluate(({type, w, h}) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = '#1e6292'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0c040'; g.fillRect(w / 4, h / 4, w / 2, h / 2);
        return c.toDataURL(type, 0.9).split(',')[1];
    }, {type, w, h}), 'base64');
    const w = (name, buf) => { const f = path.join(dir, name); fs.writeFileSync(f, buf); return f; };
    return {
        flatPng: w('k3-400x100.png', await draw('image/png', 400, 100)), tallJpg: w('k3-100x400.jpg', await draw('image/jpeg', 100, 400)),
        okPng: w('k3-120.png', await draw('image/png', 120, 120)), okGif: w('k3-100.gif', gif(100, 100, [0x20, 0x90, 0x40])), bigGif: w('k3-300.gif', gif(300, 300)),
    };
}

/** Drop a file from outside the browser on the upload area, as the "Drag and drop a file here" line offers. */
async function dropFile(page, file) {
    // The browser's own drag events: a DataTransfer built in the page carries no file entry, and plupload then finds nothing to send.
    const area = page.locator('#plupload .pkp_uploader_drop_zone').first();
    await area.scrollIntoViewIfNeeded();
    const b = await area.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const data = {items: [], files: [path.resolve(file)], dragOperationsMask: 1};
    for (const type of ['dragEnter', 'dragOver', 'drop']) await cdp.send('Input.dispatchDragEvent', {type, x, y, data});
    return area.evaluate((e) => `${e.id}|${e.className}|${e.innerText}`).catch((e) => String(e.message).slice(0, 80));
}

function setKey(text, section, key, value) {
    const lines = text.split('\n');
    const from = lines.findIndex((l) => l.trim() === `[${section}]`);
    let to = lines.findIndex((l, i) => i > from && /^\[[a-z0-9_]+\]\s*$/i.test(l.trim()));
    if (to < 0) to = lines.length;
    const at = lines.findIndex((l, i) => i > from && i < to && new RegExp(`^\\s*${key}\\s*=`).test(l));
    if (at >= 0) lines[at] = `${key} = ${value}`; else lines.splice(from + 1, 0, `${key} = ${value}`);
    return lines.join('\n');
}

/** A copy of the fleet's database with a `php -S` of its own: site-wide states that no other agent's context may meet. */
async function ownServer(app) {
    const port = app.basePort + 77, origin = `http://127.0.0.1:${port}`, root = path.resolve(REPO, app.root);
    const db = `${app.db}_u03k3_${process.env.PROBE_RUN || 'x'}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cfg = outFile('own-config.inc.php'), logFile = outFile('own-server.log'), cache = outFile('own-cache.d').replace(/\/?$/, '');
    if (await new Promise((ok) => { const s = net.connect(port, '127.0.0.1', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); })) throw new Error(`port ${port} is taken`);
    const psql = (q) => execFileSync('psql', ['-X', '-tA', '-F', '|', '-d', db, '-c', q], {encoding: 'utf8'}).trim();
    execFileSync('dropdb', ['--if-exists', '--force', db]);
    execFileSync('createdb', [db]);
    execFileSync('bash', ['-c', `set -o pipefail; pg_dump --no-owner -d "${app.db}" | psql -X -q -v ON_ERROR_STOP=1 -d "${db}" >/dev/null`]);
    fs.mkdirSync(cache, {recursive: true});
    let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
    for (const [s, k, v] of [['general', 'base_url', `"${origin}"`], ['database', 'name', db], ['cache', 'path', cache]]) text = setKey(text, s, k, v);
    fs.writeFileSync(cfg, text);
    const fd = fs.openSync(logFile, 'a');
    const child = spawn('php', ['-d', 'max_execution_time=120', '-S', `127.0.0.1:${port}`, '-t', root],
        {cwd: root, detached: true, env: {...process.env, PHP_CLI_SERVER_WORKERS: '4', PKP_CONFIG_FILE: cfg, TEST_API_KEY: app.testApiKey}, stdio: ['ignore', fd, fd]});
    const up = () => new Promise((ok) => { const r = http.get(`${origin}/README.md`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); });
    for (let i = 0; i < 60 && !(await up()); i++) await sleep(250);
    return {
        origin, db, psql, app: {...app, baseURL: origin, port, db, url: (p) => `${origin}${p}`},
        close() {
            try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
            fs.closeSync(fd);
            execFileSync('dropdb', ['--if-exists', '--force', db]);
            for (const f of [cfg, cache]) fs.rmSync(f, {force: true, recursive: true});
        },
    };
}

module.exports = {...S, S, A4, REG, PRIV, suggest, removeChip, shapes, dropFile, ownServer, flat, sleep, rel};
