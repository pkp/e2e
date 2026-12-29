/**
 * @file shared/playwright/probe/script-check.js
 *
 * What bin/probe.js reads off a script, so a run that drove less than it was
 * asked for says so. A script's phases are its own, behind a switch in the
 * environment (PHASES=a,b or PART=a,b), and most scripts catch a phase that
 * throws, log it with the word FAILED and exit 0.
 */
const fs = require('fs');
const path = require('path');

const SWITCHES = ['PHASES', 'PHASE', 'PARTS', 'PART'];
const KIT = path.resolve(__dirname);

/** The script's text and that of every file it requires by a relative path, the kit's left out. */
function sources(file, seen = new Map()) {
    if (seen.has(file) || path.dirname(file) === KIT || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        return seen;
    }
    const text = fs.readFileSync(file, 'utf8');
    seen.set(file, text);
    for (const [, name] of text.matchAll(/require\(\s*['"`](\.{1,2}\/[^'"`]+)['"`]/g)) {
        const target = path.resolve(path.dirname(file), name);
        [target, `${target}.js`, path.join(target, 'index.js')].forEach((candidate) => sources(candidate, seen));
    }
    return seen;
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The names given in a phase switch that the script's code never mentions: as
 * a string, in a comma list, as a key or a function (`parts.name = …`
 * included), or as what a template (`s${n}`) can spell. A script that never
 * reads the switch is left alone.
 *
 * @param {string} scriptPath
 * @param {object} env
 * @returns {{name: string, unknown: string[]}[]} one entry per switch with an unknown name: a warning, never a
 *   reason to stop the run, since a name can be built in a way this does not see
 */
function unknownPhases(scriptPath, env = process.env) {
    // The files beside the script too: one may be required by a name built at run time.
    const files = new Map();
    const beside = fs.readdirSync(path.dirname(scriptPath)).filter((file) => file.endsWith('.js')).map((file) => path.join(path.dirname(scriptPath), file));
    [scriptPath, ...beside].forEach((file) => sources(file, files));
    const text = [...files.values()].join('\n').replace(/^\s*\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    const templates = [...text.matchAll(/`([^`$\s]*)\$\{[^{}`]*\}([^`$\s]*)`/g)]
        .filter(([, before, after]) => before || after)
        .map(([, before, after]) => new RegExp(`^${escape(before)}.+${escape(after)}$`));
    const known = (phase) =>
        new RegExp(`(?<![\\w-])${escape(phase)}(?=\\s*['"\`,|:({}])|\\.${escape(phase)}\\s*=(?!=)`).test(text) || templates.some((template) => template.test(phase));
    return SWITCHES.filter((name) => env[name] && new RegExp(`\\b${name}\\b`).test(text))
        .map((name) => {
            const asked = env[name].split(',').map((phase) => phase.trim()).filter((phase) => /^[\w-]+$/.test(phase));
            return {name, unknown: asked.filter((phase) => !known(phase))};
        })
        .filter(({unknown}) => unknown.length > 0);
}

/**
 * Pass this process's output on as it is and keep the lines that say FAILED.
 *
 * @returns {() => string[]} the lines kept so far
 */
function watchFailed() {
    const kept = [];
    for (const stream of [process.stdout, process.stderr]) {
        const write = stream.write;
        stream.write = function (chunk, ...rest) {
            for (const line of String(chunk).split('\n')) {
                if (/\bFAILED\b(?!["']?\s*[:=]?\s*(?:0\b|none\b|\[\]|null\b))/.test(line)) {
                    kept.push(line.trim().slice(0, 160));
                }
            }
            return write.call(this, chunk, ...rest);
        };
    }
    return () => [...kept];
}

module.exports = {unknownPhases, watchFailed};
