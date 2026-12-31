// Helpers of the kept walk for docs/issues/pkp-lib-13838-slider-keyboard-focus-ring-faint.md
// (pkp/pkp-lib#13838). Requiring this file runs nothing.

const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
/** WCAG contrast ratio of two [r, g, b] colours, to two decimals. */
const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
};
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

/** A PNG buffer as rows of [r, g, b], decoded by a blank page of the same browser. */
async function pixels(context, png) {
    const blank = await context.newPage();
    try {
        return await blank.evaluate(async (b64) => {
            const blob = await (await fetch('data:image/png;base64,' + b64)).blob();
            const image = await createImageBitmap(blob, {colorSpaceConversion: 'none'});
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const g = canvas.getContext('2d');
            g.drawImage(image, 0, 0);
            const d = g.getImageData(0, 0, image.width, image.height).data;
            return Array.from({length: image.height}, (_, y) =>
                Array.from({length: image.width}, (__, x) => Array.from(d.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 3))));
        }, png.toString('base64'));
    } finally {
        await blank.close();
    }
}

/** The element's surroundings: its box with `pad` pixels on each side, on whole pixels. */
async function clipOf(locator, pad = 14) {
    await locator.scrollIntoViewIfNeeded();
    const b = await locator.boundingBox();
    const x = Math.floor(b.x - pad);
    const y = Math.floor(b.y - pad);
    return {x: Math.max(0, x), y: Math.max(0, y), width: Math.ceil(b.x + b.width + pad) - Math.max(0, x), height: Math.ceil(b.y + b.height + pad) - Math.max(0, y)};
}

const still = (page) => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, {timeout: 5000}).catch(() => {});

/** The window's own pixels over the clip, once no transition runs. */
async function picture(page, clip) {
    await still(page);
    return page.screenshot({clip, animations: 'allow', caret: 'hide'});
}

/**
 * What the focus changed on the rendered page: the two pictures of one clip compared pixel by pixel.
 * `mark`: the colour most changed pixels have; `background`: the colour most of them had before;
 * `contrast`: the one against the other. `column`: straight up from the middle of the control's top
 * edge, 10 pixels, nearest first, the colour with the focus and without it. `best`: the highest
 * contrast any pixel of that column has against its own colour without the focus, from 1 px out.
 */
async function focusMark(context, before, after, clip, box) {
    const a = await pixels(context, before);
    const b = await pixels(context, after);
    const count = (list) => Object.entries(list.reduce((m, c) => ((m[hex(c)] = (m[hex(c)] || 0) + 1), m), {})).sort((x, y) => y[1] - x[1]);
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const changed = [];
    a.forEach((row, y) => row.forEach((c, x) => hex(c) !== hex(b[y][x]) && changed.push([c, b[y][x]])));
    if (!changed.length) return {changedPixels: 0};
    const mark = count(changed.map(([, n]) => n));
    const was = count(changed.map(([o]) => o));
    const cx = Math.round(box.x + box.width / 2 - clip.x);
    const top = Math.round(box.y - clip.y);
    const column = [];
    for (let i = 1; i <= 10 && top - i >= 0; i++) column.push([b[top - i][cx], a[top - i][cx]]);
    return {
        changedPixels: changed.length,
        mark: mark[0][0],
        markShare: `${mark[0][1]} of ${changed.length}`,
        background: was[0][0],
        contrast: ratio(rgb(mark[0][0]), rgb(was[0][0])),
        column: column.map(([n, o]) => (hex(n) === hex(o) ? hex(n) : `${hex(n)} (was ${hex(o)}, ${ratio(n, o)}:1)`)),
        best: Math.max(...column.slice(1).map(([n, o]) => ratio(n, o))),
    };
}

/** The element that has the focus, as a screen reader is told of it, and its focus styles. */
const focused = (page) =>
    page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const byId = (ids) => (ids || '').split(/\s+/).filter(Boolean).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ');
        const label = e.getAttribute('aria-label') || byId(e.getAttribute('aria-labelledby')) || (e.labels && e.labels[0] && e.labels[0].textContent) || e.textContent || '';
        const s = getComputedStyle(e);
        return {
            tag: e.tagName.toLowerCase(),
            type: e.getAttribute('type'),
            role: e.getAttribute('role'),
            name: label.replace(/\s+/g, ' ').trim().slice(0, 80),
            now: e.getAttribute('aria-valuenow'),
            min: e.getAttribute('aria-valuemin'),
            max: e.getAttribute('aria-valuemax'),
            text: e.getAttribute('aria-valuetext'),
            focusVisible: e.matches(':focus-visible'),
            boxShadow: s.boxShadow,
            outline: `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor} offset ${s.outlineOffset}`,
        };
    });

/** Press `key` until the focus is on an element `test` accepts; the stops on the way are returned. */
async function tabTo(page, test, {key = 'Tab', max = 40} = {}) {
    const stops = [];
    for (let i = 0; i < max; i++) {
        await page.keyboard.press(key);
        const f = await focused(page);
        stops.push(f ? `${f.role || f.type || f.tag}: ${f.name}` : null);
        if (f && test(f)) {
            await still(page);
            return {reached: true, stops, at: await focused(page)};
        }
    }
    return {reached: false, stops, at: null};
}

module.exports = {ratio, pixels, clipOf, picture, focusMark, focused, tabTo, still};
