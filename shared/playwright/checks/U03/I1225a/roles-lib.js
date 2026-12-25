// Helpers of roles.js beside it, from the 3.5 check's K3/lib.js. Requiring this file runs nothing; no assertions, only reads and
// presses. The Roles, Public and Register reads are SW2/lib.js's and the issue walks'.
const fs = require('fs');
const path = require('path');
const {idle} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const CHECKS = path.join(REPO, 'shared/playwright/checks');
const S = require(path.join(CHECKS, 'U03/SW2/lib.js'));
const REG = require(path.join(CHECKS, 'issues/server-site-register-asks-reviewing-interests/lib.js'));
const {gif} = require(path.join(CHECKS, 'issues/refused-gif-wipes-profile-image/lib.js'));
const {flat, sleep, rel} = S;

/** Type into "Reviewing interests" without ending the word: the lookup's request and answer, and the list that opens. The box is emptied after. */
async function suggest(page, profile, typed, {pick = false, after = null} = {}) {
    const lookups = [];
    const onRes = async (r) => { if (/vocabs\/interests/.test(r.url())) lookups.push({term: new URL(r.url()).searchParams.get('term'), status: r.status(), body: flat(await r.text().catch(() => ''), 240)}); };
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

module.exports = {...S, S, REG, suggest, removeChip, shapes, dropFile, flat, sleep, rel};
