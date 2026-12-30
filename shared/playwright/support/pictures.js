// @ts-check
/**
 * Pictures a test hands to an upload box that no fixture file holds.
 *
 * Shared by the three apps' U11 suites (scenario 1 "The picture replaced"):
 * the fixtures carry PNGs only, so a JPEG is drawn in the browser.
 */

/**
 * A real JPEG, one flat colour, as a payload for `setInputFiles()`.
 *
 * @param {import('@playwright/test').Page} page any open page (it draws; nothing on it changes)
 * @param {{name?: string, width?: number, height?: number, colour?: string}} [options]
 * @returns {Promise<{name: string, mimeType: string, buffer: Buffer}>}
 */
async function drawnJpeg(page, {name = 'picture.jpg', width = 300, height = 200, colour = '#00aa77'} = {}) {
    const url = await page.evaluate(
        ({width, height, colour}) => {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
            g.fillStyle = colour;
            g.fillRect(0, 0, width, height);
            return canvas.toDataURL('image/jpeg', 0.9);
        },
        {width, height, colour}
    );
    return {name, mimeType: 'image/jpeg', buffer: Buffer.from(url.split(',')[1], 'base64')};
}

module.exports = {drawnJpeg};
