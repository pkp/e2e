// The large journal of issue report docs/issues/pkp-lib-5887-recommend-by-author-organization-matches-everyone.md:
// writes Native XML import files (Tools › Import/Export › "Native XML Plugin" › "Import") holding
// `articles` published articles of the dataset's issue "Vol. 1 No. 2 (2014)", each file under 2 MB
// (PHP's default upload limit). Needs nothing but Node, so it runs beside any OJS install:
//
//   node make-journal.js <main|3.5> <folder> [articles=4800]
//
// Every article has 4 to 7 contributors (English and French names and short biographies, a country,
// a URL). The people are invented and always the same: 12,000 of them, some with
// one article and some with several, as in a real journal. The last article, "The large collaboration
// article", has 32 contributors, each of whom also signs three of the other articles. No file, no
// abstract to speak of, no galley: only what the article page and the plugin read.
const fs = require('fs');
const path = require('path');

const GIVEN = 'Ana Bruno Carla Diego Elena Fabio Greta Hugo Irene Jorge Karin Lucas Marta Nuno Olga Paulo Quentin Rosa Sergio Teresa Ulrich Vera Walter Xenia Yara Zeno Alice Boris Clara Daniel Emma Felix Gloria Henrik Ines Jonas Klara Leon Maria Nadia Oscar Petra Ramon Sofia Tomas Ursula Victor Wanda Yusuf Zoe'.split(' ');
const ROOT = 'Alba Berg Cort Dahl Eck Falk Gran Holm Iver Jans Kron Lind Mora Nord Oste Palm Quin Ross Silv Torr Ulm Vald West Yates Zell Arro Bast Cald Dorn Erik'.split(' ');
const TAIL = 'a e i o u er en in on ar as es os eira inho sen son ell ani ova'.split(' ');

/** Person n of 12,000: a name of their own, the same on every run. */
function person(n) {
    const g = GIVEN[n % GIVEN.length];
    const m = Math.floor(n / GIVEN.length);
    const family = ROOT[m % ROOT.length] + TAIL[Math.floor(m / ROOT.length) % TAIL.length];
    return {n, given: g, family};
}

/** A small seeded generator, so two runs write the same journal. */
function prng(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const BIO = 'studies the history and the practice of scholarly publishing, with a special interest in how journals are read, cited and kept. Earlier work looked at libraries, reading rooms and the people who run them, in several countries and languages.';
const TEAM = Array.from({length: 32}, (_, i) => 101 + i * 367); // the 32 of the large collaboration article

function author(line, p, seq, id) {
    const role = line === 'main' ? 'contributor_type="PERSON"' : 'user_group_ref="Author"';
    return `<author include_in_browse="true" seq="${seq}" id="${id}" ${role}>` +
        `<givenname locale="en">${p.given}</givenname><givenname locale="fr_CA">${p.given}</givenname>` +
        `<familyname locale="en">${p.family}</familyname><familyname locale="fr_CA">${p.family}</familyname>` +
        `<country>CA</country><email>lt24b-${p.n}@mailinator.com</email><url>https://example.org/people/${p.n}</url>` +
        `<biography locale="en">${p.given} ${p.family} ${BIO}</biography><biography locale="fr_CA">${p.given} ${p.family} ${BIO}</biography>` +
        (line === 'main' ? '<contributor_roles><contributor_role_id>1</contributor_role_id></contributor_roles>' : '') +
        '</author>';
}

function article(line, n, title, people) {
    const id = 100000 + n;
    const version = line === 'main' ? `id="${id}" version_stage="VoR" version_minor="0" version_major="1"` : 'version="1"';
    const first = n * 100;
    return `<article xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" locale="en" date_submitted="2026-01-05" status="3" submission_progress="" current_publication_id="${id}" stage="production">` +
        `<id type="internal" advice="ignore">${id}</id>` +
        `<publication ${version} status="3" primary_contact_id="${first}" url_path="" seq="0" access_status="0" date_published="2026-01-05" section_ref="ART">` +
        `<id type="internal" advice="ignore">${id}</id><title locale="en">${title}</title><abstract locale="en">An article of the large journal.</abstract>` +
        '<copyrightHolder locale="en">Journal of Public Knowledge</copyrightHolder><copyrightYear>2026</copyrightYear>' +
        `<authors>${people.map((p, i) => author(line, p, i, first + i)).join('')}</authors>` +
        '<issue_identification><volume>1</volume><number>2</number><year>2014</year></issue_identification>' +
        '</publication></article>';
}

function journal(line, count) {
    const rand = prng(5887);
    const out = [];
    for (let i = 1; i < count; i++) {
        const people = new Map();
        // The team's other articles: each of the 32 signs three.
        if (i <= TEAM.length * 3) people.set(TEAM[(i - 1) % TEAM.length], person(TEAM[(i - 1) % TEAM.length]));
        const size = 4 + Math.floor(rand() * 4);
        // Squaring the draw gives a few people many articles and most people one or two.
        while (people.size < size) {
            const n = Math.floor(rand() ** 1.5 * 12000);
            if (!TEAM.includes(n)) people.set(n, person(n));
        }
        out.push(article(line, i, `Large journal article ${i}`, [...people.values()]));
    }
    out.push(article(line, count, 'The large collaboration article', TEAM.map(person)));
    return out;
}

const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<articles xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">\n';
const LIMIT = 1.9 * 1024 * 1024;

function write(line, dir, count) {
    fs.mkdirSync(dir, {recursive: true});
    const files = [];
    let body = [];
    let bytes = 0;
    const flush = () => {
        if (!body.length) return;
        const file = path.join(dir, `large-journal-${String(files.length + 1).padStart(2, '0')}.xml`);
        fs.writeFileSync(file, `${HEAD}${body.join('\n')}\n</articles>\n`);
        files.push({file, articles: body.length});
        body = [];
        bytes = 0;
    };
    for (const a of journal(line, count)) {
        if (bytes + a.length > LIMIT) flush();
        body.push(a);
        bytes += a.length + 1;
    }
    flush();
    return files;
}

module.exports = {write, TEAM, person};

if (require.main === module) {
    const [line, dir, count] = process.argv.slice(2);
    if (!['main', '3.5'].includes(line) || !dir) {
        console.error('usage: node make-journal.js <main|3.5> <folder> [articles=4800]');
        process.exit(2);
    }
    for (const f of write(line, dir, Number(count || 4800))) console.log(f.file, f.articles);
}
