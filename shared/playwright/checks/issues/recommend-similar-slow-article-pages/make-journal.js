// The large journal of issue report docs/issues/pkp-lib-9897-recommend-similar-slow-article-pages.md:
// writes Native XML import files (Tools › Import/Export › "Native XML Plugin" › "Import") holding
// `articles` published articles of the dataset's issue "Vol. 1 No. 2 (2014)", each file under 2 MB
// (PHP's default upload limit). Needs nothing but Node, so it runs beside any OJS install:
//
//   node make-journal.js <main|3.5> <folder> [articles=4800]
//
// Every article has five keywords of two words in English and the same five in French, abstracts of
// about 250 words in both languages and three contributors with a short biography, so the search
// index gets some 700 words an article, as a journal whose PDFs are indexed has. An article's
// keywords come from one of 40 themes; its abstracts use the theme's words, a few words of other
// themes and invented filler words, some frequent and most rare, as in real text. The same journal
// comes out on every run.
const fs = require('fs');
const path = require('path');

const NOUNS = [
    ['library', 'bibliothèque'], ['archive', 'fonds'], ['catalogue', 'répertoire'], ['reader', 'lecteur'],
    ['teacher', 'enseignant'], ['curriculum', 'programme'], ['classroom', 'classe'], ['literacy', 'alphabétisation'],
    ['nurse', 'infirmier'], ['hospital', 'hôpital'], ['vaccine', 'vaccin'], ['diagnosis', 'diagnostic'],
    ['river', 'rivière'], ['wetland', 'marais'], ['fishery', 'pêcherie'], ['drought', 'sécheresse'],
    ['maize', 'maïs'], ['harvest', 'récolte'], ['soil', 'sol'], ['irrigation', 'arrosage'],
    ['enzyme', 'enzyme'], ['protein', 'protéine'], ['genome', 'génome'], ['bacterium', 'bactérie'],
    ['alloy', 'alliage'], ['corrosion', 'rouille'], ['turbine', 'turbine'], ['battery', 'batterie'],
    ['parliament', 'parlement'], ['election', 'scrutin'], ['treaty', 'traité'], ['migration', 'exode'],
    ['tariff', 'tarif'], ['inflation', 'inflation'], ['wage', 'salaire'], ['cooperative', 'coopérative'],
    ['theatre', 'théâtre'], ['poetry', 'poésie'], ['dialect', 'dialecte'], ['manuscript', 'manuscrit'],
];
const ADJECTIVES = [
    ['rural', 'rural'], ['digital', 'numérique'], ['public', 'public'], ['regional', 'régional'],
    ['bilingual', 'bilingue'], ['primary', 'primaire'], ['inclusive', 'inclusif'], ['vocational', 'professionnel'],
    ['clinical', 'clinique'], ['paediatric', 'pédiatrique'], ['chronic', 'chronique'], ['preventive', 'préventif'],
    ['coastal', 'côtier'], ['seasonal', 'saisonnier'], ['tropical', 'tropical'], ['alpine', 'alpin'],
    ['organic', 'biologique'], ['resistant', 'résistant'], ['fertile', 'fertile'], ['sustainable', 'durable'],
    ['microbial', 'microbien'], ['cellular', 'cellulaire'], ['synthetic', 'synthétique'], ['molecular', 'moléculaire'],
    ['thermal', 'thermique'], ['metallic', 'métallique'], ['electric', 'électrique'], ['portable', 'portatif'],
    ['constitutional', 'constitutionnel'], ['federal', 'fédéral'], ['electoral', 'électoral'], ['colonial', 'colonial'],
    ['fiscal', 'fiscal'], ['informal', 'informel'], ['industrial', 'industriel'], ['agrarian', 'agraire'],
    ['medieval', 'médiéval'], ['modern', 'moderne'], ['oral', 'oral'], ['popular', 'populaire'],
];
const GIVEN = 'Ana Bruno Carla Diego Elena Fabio Greta Hugo Irene Jorge Karin Lucas Marta Nuno Olga Paulo Rosa Sergio Teresa Ulrich'.split(' ');
const FAMILY = 'Albers Bergeira Cortinho Dahlsen Eckova Falkani Granen Holmsen Iversen Jansova Kronos Lindell Morani Nordeira Osterer Palmsen Quintell Rossani Silvinho Torrani'.split(' ');
const THEMES = NOUNS.length;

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

/** 6,000 invented filler words of a language, none holding a theme's word. */
function filler(seed) {
    const rand = prng(seed);
    const syllables = 'ba ce di fo gu ha je ki lo mu na pe qui ro su ta ve xi yo za bra cle dri flo gru pla ste tri vre nor mel tan'.split(' ');
    const words = new Set();
    while (words.size < 6000) {
        let w = '';
        for (let i = 0, n = 3 + Math.floor(rand() * 2); i < n; i++) w += syllables[Math.floor(rand() * syllables.length)];
        words.add(w);
    }
    return [...words];
}
const FILLER = [filler(11), filler(23)]; // en, fr

/** The five keywords of an article, as [adjective, noun] indexes near its theme. */
function keywords(rand, theme) {
    const near = () => (theme + Math.floor(rand() * 6)) % THEMES;
    const pairs = new Map();
    while (pairs.size < 5) {
        const p = [near(), near()];
        pairs.set(p.join('-'), p);
    }
    return [...pairs.values()];
}

/** About 250 words: a fifth from the theme, a few from any theme, the rest filler (few frequent, most rare). */
function text(rand, theme, lang) {
    const out = [];
    for (let i = 0; i < 250; i++) {
        const r = rand();
        const list = rand() < 0.5 ? NOUNS : ADJECTIVES;
        if (r < 0.2) out.push(list[(theme + Math.floor(rand() * 6)) % THEMES][lang]);
        else if (r < 0.24) out.push(list[Math.floor(rand() * THEMES)][lang]);
        else out.push(FILLER[lang][Math.floor(rand() ** 3 * FILLER[lang].length)]);
        if (i % 18 === 17) out[out.length - 1] += '.';
    }
    return `${out.join(' ')}.`;
}

function author(line, rand, seq, id) {
    const role = line === 'main' ? 'contributor_type="PERSON"' : 'user_group_ref="Author"';
    const g = GIVEN[Math.floor(rand() * GIVEN.length)];
    const f = FAMILY[Math.floor(rand() * FAMILY.length)];
    const bio = (lang) => Array.from({length: 25}, () => FILLER[lang][Math.floor(rand() ** 3 * FILLER[lang].length)]).join(' ');
    return `<author include_in_browse="true" seq="${seq}" id="${id}" ${role}>` +
        `<givenname locale="en">${g}</givenname><givenname locale="fr_CA">${g}</givenname>` +
        `<familyname locale="en">${f}</familyname><familyname locale="fr_CA">${f}</familyname>` +
        `<country>CA</country><email>lt29h-${id}@mailinator.com</email>` +
        `<biography locale="en">${bio(0)}</biography><biography locale="fr_CA">${bio(1)}</biography>` +
        (line === 'main' ? '<contributor_roles><contributor_role_id>1</contributor_role_id></contributor_roles>' : '') +
        '</author>';
}

function article(line, rand, n) {
    const id = 100000 + n;
    const first = n * 10;
    const theme = Math.floor(rand() * THEMES);
    const words = keywords(rand, theme);
    const version = line === 'main' ? `id="${id}" version_stage="VoR" version_minor="0" version_major="1"` : 'version="1"';
    const chips = (lang) => words.map(([a, b]) => `<keyword><name>${lang ? `${NOUNS[b][1]} ${ADJECTIVES[a][1]}` : `${ADJECTIVES[a][0]} ${NOUNS[b][0]}`}</name></keyword>`).join('');
    return `<article xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" locale="en" date_submitted="2026-01-05" status="3" submission_progress="" current_publication_id="${id}" stage="production">` +
        `<id type="internal" advice="ignore">${id}</id>` +
        `<publication ${version} status="3" primary_contact_id="${first}" url_path="" seq="0" access_status="0" date_published="2026-01-05" section_ref="ART">` +
        `<id type="internal" advice="ignore">${id}</id><title locale="en">Large journal article ${n}</title>` +
        `<abstract locale="en">${text(rand, theme, 0)}</abstract><abstract locale="fr_CA">${text(rand, theme, 1)}</abstract>` +
        '<copyrightHolder locale="en">Journal of Public Knowledge</copyrightHolder><copyrightYear>2026</copyrightYear>' +
        `<keywords locale="en">${chips(0)}</keywords><keywords locale="fr_CA">${chips(1)}</keywords>` +
        `<authors>${[0, 1, 2].map((i) => author(line, rand, i, first + i)).join('')}</authors>` +
        '<issue_identification><volume>1</volume><number>2</number><year>2014</year></issue_identification>' +
        '</publication></article>';
}

const HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<articles xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca native.xsd">\n';
const LIMIT = 1.9 * 1024 * 1024;

function write(line, dir, count) {
    fs.mkdirSync(dir, {recursive: true});
    const rand = prng(9897);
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
    for (let n = 1; n <= count; n++) {
        const a = article(line, rand, n);
        const size = Buffer.byteLength(a) + 1;
        if (bytes + size > LIMIT) flush();
        body.push(a);
        bytes += size;
    }
    flush();
    return files;
}

module.exports = {write};

if (require.main === module) {
    const [line, dir, count] = process.argv.slice(2);
    if (!['main', '3.5'].includes(line) || !dir) {
        console.error('usage: node make-journal.js <main|3.5> <folder> [articles=4800]');
        process.exit(2);
    }
    for (const f of write(line, dir, Number(count || 4800))) console.log(f.file, f.articles);
}
