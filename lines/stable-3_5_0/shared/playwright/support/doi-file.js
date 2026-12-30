/**
 * @file shared/playwright/support/doi-file.js
 *
 * doiFile — the text of the registration file "Export DOIs" on the DOIs page
 * would download for one or more works of a context whose agency is Crossref
 * (OJS, OPS). The test installs cannot fetch the agency's format, so the
 * button ends in its "Error" window there; the script beside this file
 * (doi-file.php) runs the same export code on the install with the format
 * check off. It only reads, so any project may call it, parallel ones
 * included. docs/process/scenarios.md, "Reading a Crossref file".
 */
const {execFileSync} = require('child_process');
const path = require('path');

/** The server this worker's tests drive, as base-test.js's `baseURL` has it. */
const workerURL = () => {
    const basePort = parseInt(process.env.PLAYWRIGHT_BASE_PORT || '8000', 10);
    return `http://127.0.0.1:${basePort + parseInt(process.env.TEST_PARALLEL_INDEX || '0', 10)}`;
};

/**
 * Throws, with the reason, where the page gives no file: an unknown context,
 * one whose agency is missing, not Crossref or not configured, and a work
 * that is not a published one of the context.
 *
 * @param {object} options
 * @param {string} options.contextPath
 * @param {number|string|Array<number|string>} options.submissionIds in the order the file is to hold them
 * @param {string} [options.appRoot]
 * @param {string} [options.baseURL] the server the addresses in the file name; the test's own by default
 * @returns {string} the file's text
 */
function doiFile({contextPath, submissionIds, appRoot = process.env.PKP_APP_ROOT, baseURL = workerURL()}) {
    if (!appRoot || !process.env.PKP_CONFIG_FILE) {
        throw new Error('doiFile: PKP_APP_ROOT or PKP_CONFIG_FILE unset — run through the app\'s Playwright config');
    }
    const ids = [submissionIds].flat().map(String);
    if (!contextPath || !ids.length || !ids.every((id) => /^[1-9]\d*$/.test(id))) {
        throw new Error(`doiFile: contextPath and submissionIds are needed, got ${JSON.stringify({contextPath, submissionIds})}`);
    }
    const script = path.join(__dirname, 'doi-file.php');
    try {
        return execFileSync('php', [script, path.resolve(appRoot), new URL(baseURL).host, contextPath, ...ids], {
            env: process.env, // PKP_CONFIG_FILE points the script at the test config
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
            timeout: 60_000,
            maxBuffer: 16 * 1024 * 1024,
        });
    } catch (error) {
        throw new Error(`doiFile: ${String(error.stderr || '').trim() || error.message}`);
    }
}

module.exports = {doiFile};
