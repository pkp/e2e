// Helpers for walk.js (U76 A76). Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {expect} = require('@playwright/test');

const T = 60_000;
const CTX = 'publicknowledge';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

// A published item's page per app, by its address in the default dataset.
const READER_PAGE = {
    ojs: `/index.php/${CTX}/en/article/view/mwandenga-signalling-theory`,
    omp: `/index.php/${CTX}/en/catalog/book/5`,
    ops: `/index.php/${CTX}/en/preprint/view/17`,
};

/**
 * The report's terminal command: `count` requests for `url`, `parallel` at a
 * time, each answer's status counted. `done` resolves to `{codes: {200: n, …}}`.
 */
function curlMany(url, count, parallel) {
    const args = ['-s', '-Z', '--parallel-max', String(parallel), '-o', '/dev/null', '-w', '%{http_code}\\n', `${url}?n=[1-${count}]`];
    const child = spawn('curl', args, {stdio: ['ignore', 'pipe', 'inherit']});
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    const run = {finished: false};
    run.done = new Promise((resolve) => child.on('close', (exit) => {
        run.finished = true;
        const codes = {};
        for (const line of out.split('\n').filter(Boolean)) codes[line] = (codes[line] || 0) + 1;
        resolve({exit, codes});
    }));
    return run;
}

/** The "Theme" form (Settings › Website › "Appearance" › "Theme", the page's landing tab) and its "Save". */
async function openThemeTab(page, app) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${CTX}/management/settings/website`));
    const form = page.locator('form').filter({has: page.locator('select[name="themePluginPath"]')});
    await expect(form).toBeVisible({timeout: T});
    return {form, select: form.locator('select[name="themePluginPath"]'), save: form.getByRole('button', {name: 'Save', exact: true})};
}

/** Press "Save" and wait for its answer; returns the status. */
async function pressSave(page, tab) {
    const answer = page.waitForResponse((r) => /\/contexts\/\d+\/theme/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await tab.save.click();
    return (await answer).status();
}

/** The report's console line: press the form's "Save" whenever it can be pressed. */
const PRESSER = () => {
    const save = [...document.querySelector('select[name="themePluginPath"]').closest('form').querySelectorAll('button')].find((b) => b.textContent.trim() === 'Save');
    window.presser = setInterval(() => save.disabled || save.click(), 100);
};

/** The 500 answers among a server log's lines, grouped by the error's words (`php -S` puts them on the answer's own line). */
function failures(lines) {
    const kinds = {};
    for (const text of lines.filter((l) => /\[500\]: /.test(l))) {
        const kind = (text.match(/Invalid compiled template for '[^']*\/([^/']+)'/) && `Smarty: Invalid compiled template (${text.match(/Invalid compiled template for '[^']*\/([^/']+)'/)[1]})`)
            || (/File does not exist at path \S*\.blade\.php/.test(text) && 'File does not exist at path cache/t_compile/….blade.php')
            || (/File does not exist at path/.test(text) && 'File does not exist at path cache/t_compile/….php')
            || (/Failed opening required/.test(text) && 'Failed opening required cache/t_compile/….php')
            || (/View \[[^\]]*\] not found/.test(text) && 'View […] not found')
            || flat(text, 200);
        kinds[kind] = (kinds[kind] || 0) + 1;
    }
    return kinds;
}

/** The compiled copies of a template in the app's cache/t_compile, newest first. */
function compiledCopies(app, test) {
    const dir = path.join(app.root, 'cache', 't_compile');
    return fs.readdirSync(dir).filter((f) => f.endsWith('.php')).map((f) => path.join(dir, f))
        .filter((f) => test(path.basename(f), fs.readFileSync(f, 'utf8')))
        .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
}

module.exports = {T, CTX, READER_PAGE, sleep, flat, curlMany, openThemeTab, pressSave, PRESSER, failures, compiledCopies};
