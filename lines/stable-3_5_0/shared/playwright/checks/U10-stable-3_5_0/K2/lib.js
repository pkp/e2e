// U10 on stable-3_5_0, claim check, chunk K2: what k2.js and theme.js share (pictures, the settings tabs, the home page
// read as data, the scratch theme's package). Requiring this runs nothing.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {execFileSync} = require('child_process');
const {screen, shot, record, idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

// ---- pictures -----------------------------------------------------------------
const crcTable = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
};
const png = (w, h, [r, g, b]) => {
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
        raw[y * (w * 3 + 1)] = 0;
        for (let x = 0; x < w; x++) {
            const o = y * (w * 3 + 1) + 1 + x * 3;
            const stripe = (x + y) % 20 < 10;
            raw[o] = stripe ? r : 255; raw[o + 1] = stripe ? g : 255; raw[o + 2] = stripe ? b : 255;
        }
    }
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
const FILES = {
    small: {name: 'k2-home-small.png', mimeType: 'image/png', buffer: png(300, 100, [30, 140, 160])},
    big: {name: 'k2-home-big.png', mimeType: 'image/png', buffer: png(2000, 400, [160, 60, 30])},
};

// ---- helpers ------------------------------------------------------------------
const ctxUrl = (app, ctxPath, p = '', locale = '') => app.url(`/index.php/${ctxPath}${locale ? '/' + locale : ''}${p}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page).catch((e) => ({screenError: String(e.message || e)}));
    record(name, {...s, ...extra});
    await shot(page, name).catch(() => {});
    return s;
}

/** Open Settings › Website on a top tab and a side tab (ids as the page gives them). */
async function openTab(page, app, P, topId, sideId, {reload = true} = {}) {
    if (reload) {
        await page.goto('about:blank');
        await page.goto(ctxUrl(app, P, '/management/settings/website'));
        await idle(page);
    }
    const top = page.locator(`#${topId}-button`).first();
    await top.waitFor({timeout: T});
    if ((await top.getAttribute('aria-selected')) !== 'true') { await top.click(); await idle(page); }
    if (sideId) {
        const side = page.locator(`#${sideId}-button`).first();
        await side.waitFor({timeout: T});
        if ((await side.getAttribute('aria-selected')) !== 'true') { await side.click(); await idle(page); }
    }
    await sleep(500);
    return page.locator(`[role="tabpanel"]#${sideId || topId}`).first();
}

/** A Vue form's fields as data. */
async function formFields(panel) {
    return panel.evaluate((root) => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        return {
            fields: [...root.querySelectorAll('.pkpFormField')].filter((f) => f.offsetParent !== null).map((f) => ({
                label: txt(f.querySelector('.pkpFormFieldLabel, legend, .pkpFormField__heading, label')),
                description: txt(f.querySelector('.pkpFormField__description')),
                options: [...f.querySelectorAll('input[type=radio], input[type=checkbox]')].map((i) => ({type: i.type, name: i.name, value: i.value, checked: i.checked, label: txt(i.closest('label')) || (i.labels && i.labels[0] ? txt(i.labels[0]) : null)})),
                texts: [...f.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=hidden]):not([type=file]), textarea')].map((i) => ({name: i.name, id: i.id, value: i.value})),
            })),
            buttons: [...root.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => ({text: txt(b), disabled: b.disabled})),
        };
    }).catch((e) => ({error: String(e.message || e)}));
}

/** Press a form's "Save" and wait for the request and the "Saved" note. */
async function saveIn(page, scope) {
    const resp = page.waitForResponse((r) => /^(PUT|POST)$/.test(r.request().method()) && /\/api\/v1\//.test(r.url()) && !/temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null);
    await scope.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await resp;
    const saved = await scope.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    await idle(page);
    const errors = await scope.locator('.pkpFieldError').allInnerTexts().catch(() => []);
    return {status: r ? r.status() : null, url: r ? r.url().replace(/^.*\/index\.php/, '') : null, saved, errors};
}

const THEME = {
    summary: /^Show the (journal|press|server) summary on the homepage\.$/,
    hdr: /^Show the homepage image as the header background\.$/,
};

/** Set the "Theme" tab's boxes as given ({summary, hdr}), save, and return the form before and after. */
async function setTheme(page, app, P, want) {
    const panel = await openTab(page, app, P, 'appearance', 'theme');
    await panel.locator('.pkpFormField').first().waitFor({timeout: T});
    const before = await formFields(panel);
    for (const [k, v] of Object.entries(want)) {
        await panel.getByRole('checkbox', {name: THEME[k]}).setChecked(v);
    }
    const save = await saveIn(page, panel);
    return {before, save, after: await formFields(panel)};
}

async function typeRich(page, id, text) {
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    const frame = page.locator(`[id="${id}_ifr"]`);
    await frame.contentFrame().locator('body').click();
    await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
    if (text) await page.keyboard.type(text);
    await sleep(300);
}

async function uploadHomeImage(page, app, P, file, alt) {
    const panel = await openTab(page, app, P, 'appearance', 'appearance-setup');
    const w = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 10_000}).catch(() => null);
    await page.locator('[id="appearanceSetup-homepageImage-hiddenFileId-en"]').setInputFiles(file);
    const up = await w;
    await sleep(1200); await idle(page);
    if (alt !== undefined) {
        const altBox = page.locator('[id="appearanceSetup-homepageImage-control-en"]').locator('xpath=ancestor::div[contains(@class,"pkpFormField")][1]').locator('input[type="text"], textarea').first();
        await altBox.fill(alt);
    }
    const save = await saveIn(page, panel);
    return {upload: up ? up.status() : null, save};
}

/** What the visitor's home page holds, part by part, top to bottom. */
async function homeRead(page) {
    return page.evaluate(() => {
        const txt = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : null);
        const rel = (h) => (h || '').replace(/^https?:\/\/[^/]+/, '');
        const root = document.querySelector('.page_index_journal, .page_homepage, .page_index_server');
        const label = (c) => {
            const cl = (c.className || '').toString();
            if (/highlights/.test(cl)) return 'carousel';
            if (/homepage_image/.test(cl) || c.tagName === 'IMG') return 'homepage image';
            if (/categoryHeader/.test(cl)) return 'categories';
            if (/homepage_about/.test(cl)) return 'about';
            if (/cmp_announcements/.test(cl)) return 'announcements';
            if (/latest_articles/.test(cl)) return 'latest publications';
            if (/current_issue/.test(cl)) return 'current issue';
            if (/additional_content/.test(cl)) return 'additional content';
            if (/cmp_monographs_list/.test(cl)) return `monographs: ${txt(c.querySelector('.title, h2, h3'))}`;
            if (/archiveHeader/.test(cl)) return 'search + category links';
            if (/homepage_latest_preprints/.test(cl)) return 'latest preprints';
            return `${c.tagName.toLowerCase()}.${cl}`;
        };
        const parts = root ? [...root.children].map((c) => {
            const r = c.getBoundingClientRect();
            return {part: label(c), cls: (c.className || '').toString(), heading: txt(c.querySelector('h2, h3')), text: (txt(c) || '').slice(0, 300), height: Math.round(r.height), top: Math.round(r.top + scrollY)};
        }) : null;
        const hi = root ? root.querySelector(':scope > .homepage_image img, :scope > img') : null;
        const list = (sel, scope = document) => [...scope.querySelectorAll(sel)].map((e) => txt(e));
        const links = (scope) => (scope ? [...scope.querySelectorAll('a')].map((a) => ({text: txt(a), href: rel(a.getAttribute('href'))})) : null);
        const latest = document.querySelector('.latest_articles');
        const ci = document.querySelector('.current_issue');
        const lp = document.querySelector('.homepage_latest_preprints');
        const ah = document.querySelector('.archiveHeader');
        const siteName = document.querySelector('.pkp_site_name a');
        return {
            url: location.href,
            title: document.title,
            rootClass: root ? root.className : null,
            parts,
            partOrder: parts ? parts.filter((p) => p.height > 0 || /homepage image/.test(p.part)).map((p) => p.part) : null,
            homepageImage: hi ? {src: rel(hi.getAttribute('src')), hasAlt: hi.hasAttribute('alt'), alt: hi.getAttribute('alt'), natural: [hi.naturalWidth, hi.naturalHeight], shown: [Math.round(hi.getBoundingClientRect().width), Math.round(hi.getBoundingClientRect().height)], parent: hi.parentElement.className, outer: hi.outerHTML.slice(0, 300)} : null,
            header: (() => { const h = document.querySelector('.pkp_structure_head'); const cs = h ? getComputedStyle(h) : null; return h ? {bgImage: cs.backgroundImage.slice(0, 200), inline: [...document.querySelectorAll('style')].map((s) => s.textContent).filter((s) => /pkp_structure_head/.test(s)).map((s) => s.slice(0, 300))} : null; })(),
            siteName: siteName ? {text: txt(siteName), href: rel(siteName.getAttribute('href'))} : null,
            carousel: list('.highlights .swiper-slide'),
            categories: links(document.querySelector('.categoryHeader')),
            about: (() => { const a = document.querySelector('.homepage_about'); return a ? {heading: txt(a.querySelector('h2')), text: txt(a)} : null; })(),
            announcements: (() => { const a = document.querySelector('.cmp_announcements'); return a ? {heading: txt(a.querySelector('h2')), text: txt(a).slice(0, 300), links: links(a)} : null; })(),
            latest: latest ? {heading: txt(latest.querySelector('h2')), items: list('.latest_articles .obj_article_summary .title'), text: txt(latest), links: links(latest), pageInfo: list('.latest_articles .cmp_pagination, .latest_articles .pkp_pagination')} : null,
            currentIssue: ci ? {heading: txt(ci.querySelector('h2')), name: txt(ci.querySelector('.current_issue_title')), toc: list('.current_issue .obj_article_summary .title'), text: txt(ci).slice(0, 400), links: links(ci)} : null,
            monographLists: [...document.querySelectorAll('.cmp_monographs_list')].map((m) => ({heading: txt(m.querySelector('.title, h2, h3')), items: list('.obj_monograph_summary .title', m)})),
            archiveHeader: ah ? {search: [...ah.querySelectorAll('input, button')].map((i) => ({tag: i.tagName, type: i.type, name: i.name, text: txt(i) || i.getAttribute('aria-label') || i.value})), links: links(ah.querySelector('.archiveHeader_categories'))} : null,
            latestPreprints: lp ? {heading: txt(lp.querySelector('h2')), items: list('.homepage_latest_preprints li .title, .homepage_latest_preprints li h3'), count: lp.querySelectorAll('ul > li').length, links: links(lp).filter((l) => !/preprint\/view/.test(l.href))} : null,
            additional: txt(document.querySelector('.additional_content')),
            pagination: [...document.querySelectorAll('.cmp_pagination')].map((p) => ({text: txt(p), links: links(p)})),
            mainText: (txt(document.querySelector('.pkp_structure_main')) || '').slice(0, 1500),
            sidebar: (txt(document.querySelector('.pkp_structure_sidebar')) || '').slice(0, 300),
            footer: (txt(document.querySelector('.pkp_structure_footer_wrapper, .pkp_structure_footer')) || '').slice(0, 300),
            skipLinks: [...document.querySelectorAll('.cmp_skip_to_content a')].map((a) => ({text: txt(a), href: a.getAttribute('href')})),
        };
    });
}

async function visitHome(vis, app, P, name, {qs = '', suffix = ''} = {}) {
    await vis.goto(ctxUrl(app, P, suffix) + qs);
    await idle(vis);
    await vis.waitForFunction(() => [...document.images].every((i) => i.complete), null, {timeout: 8000}).catch(() => {});
    const h = await homeRead(vis).catch((e) => ({error: String(e.message || e)}));
    await snap(vis, name, {home: h});
    return h;
}


/** A page other than the home page: does it carry the additional content? */
async function visitOther(vis, url, name) {
    const resp = await vis.goto(url);
    await idle(vis);
    const o = await vis.evaluate(() => ({url: location.href, additional: document.querySelector('.additional_content') ? document.querySelector('.additional_content').innerText.trim() : null, hasWelcome: document.body.innerText.includes('Welcome text'), h1: (document.querySelector('h1') || {}).innerText || null})).catch((e) => ({error: String(e.message || e)}));
    o.status = resp ? resp.status() : null;
    await snap(vis, name, {other: o});
    return o;
}

// ---- the scratch theme --------------------------------------------------------
const HOME_TPL = {ojs: 'frontend/pages/indexJournal.tpl', omp: 'frontend/pages/index.tpl', ops: 'frontend/pages/indexServer.tpl'};
/** A theme's names from its product name (lower-case letters and digits). */
function themeNames(product) {
    const className = `${product.charAt(0).toUpperCase()}${product.slice(1)}ThemePlugin`;
    return {product, className, id: className.toLowerCase(), marker: `${product}-marker`, display: `K2 ${product} Theme`};
}
/**
 * Build a theme package of our own (no third-party code) and return its path: a child of "Default Theme" that has a home
 * page of its own (the app's template plus a line only this theme has), one field of its own ("K2 note") and a lighter
 * shade worked out of the header's colour (the line under the header). An upload copies the files, so an installed theme's files carry
 * the time of the upload, whatever the package's dates.
 */
function buildTheme(outDir, {appName, appRoot, product}) {
    const {className, marker, display} = themeNames(product);
    const home = HOME_TPL[appName];
    const original = fs.readFileSync(path.join(appRoot, 'templates', home), 'utf8');
    const headerRe = /(\{include file="frontend\/components\/header\.tpl"[^}]*\})/;
    if (!headerRe.test(original)) throw new Error(`no header include in ${home}`);
    const only = `frontend/${product}-only.tpl`;
    const src = path.join(outDir, `src-${product}`);
    fs.rmSync(src, {recursive: true, force: true});
    const files = {
        'version.xml': `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE version SYSTEM "../../../lib/pkp/dtd/pluginVersion.dtd">
<version>
\t<application>${product}</application>
\t<type>plugins.themes</type>
\t<release>1.0.0.0</release>
\t<date>2026-12-25</date>
\t<lazy-load>1</lazy-load>
\t<class>${className}</class>
</version>
`,
        [`${className}.php`]: `<?php
namespace APP\\plugins\\themes\\${product};

use PKP\\plugins\\ThemePlugin;

class ${className} extends ThemePlugin
{
    public function init()
    {
        $this->setParent('defaultthemeplugin');
        $this->addOption('k2note', 'FieldText', ['label' => 'K2 note', 'description' => 'A field only this theme has.', 'default' => '']);
        $this->modifyStyle('stylesheet', ['addLess' => ['styles/shade.less']]);
    }

    public function getDisplayName()
    {
        return '${display}';
    }

    public function getDescription()
    {
        return 'A scratch theme of the U10 K2 claim check: the Default Theme with its own home page and a lighter shade of the header colour.';
    }
}
`,
        'index.php': `<?php
require_once __DIR__ . '/${className}.php';
return new \\APP\\plugins\\themes\\${product}\\${className}();
`,
        'styles/shade.less': '.pkp_structure_head { border-bottom: 10px solid lighten(@bg-base, 20%); }\n',
        [`templates/${home}`]: original.replace(headerRe, `$1\n{include file="${only}"}`),
        [`templates/${only}`]: `<div id="${marker}" class="${marker}">${display}: the theme's own home page</div>\n`,
    };
    for (const [name, body] of Object.entries(files)) {
        const file = path.join(src, product, name);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, body);
    }
    const out = path.join(outDir, `${product}.tar.gz`);
    execFileSync('tar', ['--format', 'ustar', '-czf', out, '-C', src, product]);
    return out;
}
const themeFolder = (appRoot, product) => { const d = path.join(appRoot, 'plugins', 'themes', product); return fs.existsSync(d) ? d : null; };

module.exports = {T, sleep, flat, rel, FILES, ctxUrl, snap, openTab, formFields, saveIn, THEME, setTheme, typeRich, uploadHomeImage, homeRead, visitHome, visitOther, themeNames, buildTheme, themeFolder};
