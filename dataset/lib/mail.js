/**
 * @file dataset/lib/mail.js
 *
 * Reads mail the app sent from Mailpit, through the suites' own client
 * (shared/playwright/support/mail.js). Read-only: nothing is deleted, so
 * a catcher shared with other installs keeps its mail; a message is
 * matched by recipient, time and content, never by position.
 */
'use strict';
const {PkpMail} = require('../../shared/playwright/support/mail.js');

class MailCatcher {
    constructor(url) {
        this.url = url.replace(/\/+$/, '');
        this.mailpit = new PkpMail({url: this.url});
    }

    /**
     * Wait for a message to `to` sent since `since` (ms) whose HTML matches
     * `pattern` (queued mail goes out when the app's job runner gets to it);
     * returns the pattern's match on the newest such message.
     * @param {{to: string, since: number, pattern: RegExp, timeoutMs?: number}} options
     */
    async waitFor({to, since, pattern, timeoutMs = 30_000}) {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
            const found = await this.mailpit._search({to, since: new Date(since)});
            for (const m of found.messages || []) {
                const full = await this.mailpit.fullMessage(m.ID);
                const match = (full.HTML || full.Text || '').replace(/&amp;/g, '&').match(pattern);
                if (match) return match;
            }
            if (Date.now() > deadline) {
                throw new Error(`no mail to ${to} matching ${pattern} at ${this.url} within ${timeoutMs / 1000} s`);
            }
            await new Promise((r) => setTimeout(r, 200));
        }
    }
}

module.exports = {MailCatcher};
