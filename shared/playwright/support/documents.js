/**
 * @file lib/pkp/playwright/support/documents.js
 *
 * When a page's document is replaced, for a page object that keeps count of
 * the page's requests.
 *
 * A request still unanswered when the page's next document takes over is
 * dropped by the browser, and Playwright reports neither `requestfinished`
 * nor `requestfailed` for it: a count that waits for one of the two waits
 * for good. Its answer reaches nobody and sets no cookie.
 */

const withoutHash = (url) => url.split('#')[0];

/**
 * Call back each time a new document takes over the page. A same-document
 * change of the address (a hash, `history.pushState`) is none, and nor is a
 * download. Everything the page had asked before the callback belonged to
 * the document that is gone, except the new document's own request, which is
 * the callback's argument. The request alone is no sign of the takeover: the
 * page being left still sends its own until the answer is in.
 *
 * @param {import('@playwright/test').Page} page
 * @param {(request: import('@playwright/test').Request) => void} callback
 */
function onNewDocument(page, callback) {
    let navigation = null;
    let answered = false;
    page.on('request', (request) => {
        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
            navigation = request;
            answered = false;
        }
    });
    page.on('response', (response) => {
        if (response.request() === navigation) {
            answered = true;
        }
    });
    page.on('framenavigated', (frame) => {
        if (frame !== page.mainFrame() || !answered || withoutHash(frame.url()) !== withoutHash(navigation.url())) {
            return;
        }
        const request = navigation;
        navigation = null;
        answered = false;
        callback(request);
    });
}

module.exports = {onNewDocument};
