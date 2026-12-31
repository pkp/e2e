// U46 "Galleys" on stable-3_5_0, claim check chunk K4: small files made on the spot, each holding one word of its own
// (k4.js is the entry script; requiring this runs nothing). The app reads a file's type from its content, so each has a true header.
const txt = (word) => Buffer.from(`Notes for the reader.\nThe word is ${word} here.\n`);
const html = (word, extra = '') => Buffer.from(`<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Page</title></head>\n<body><h1>Page</h1><p>The word is ${word} here.</p>${extra}</body>\n</html>\n`);
const xml = (word) => Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>\n<article><front><article-meta><title-group><article-title>Small</article-title></title-group></article-meta></front><body><p>The word is ${word} here.</p></body></article>\n`);
const ps = (word) => Buffer.from(`%!PS-Adobe-3.0\n/Times-Roman findfont 12 scalefont setfont\n72 700 moveto\n(The word is ${word} here) show\nshowpage\n`);
/** One page of plain text, the text stream not packed. */
function pdf(word) {
    const s = `BT /F1 14 Tf 72 700 Td (The word is ${word} here) Tj ET`;
    const o = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>', `<< /Length ${s.length} >>\nstream\n${s}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
    let b = '%PDF-1.4\n'; const at = []; o.forEach((x, i) => { at.push(b.length); b += `${i + 1} 0 obj\n${x}\nendobj\n`; }); const x = b.length;
    return Buffer.from(`${b}xref\n0 6\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
}
/** The older Word format: a compound file with one "WordDocument" stream. */
function doc(word) {
    const FREE = 0xFFFFFFFF; const END = 0xFFFFFFFE; const u32 = (...n) => { const b = Buffer.alloc(4 * n.length); n.forEach((v, i) => b.writeUInt32LE(v >>> 0, 4 * i)); return b; }; const u16 = (...n) => { const b = Buffer.alloc(2 * n.length); n.forEach((v, i) => b.writeUInt16LE(v, 2 * i)); return b; };
    const data = Buffer.alloc(4096, 32); Buffer.from([0xec, 0xa5, 0xc1, 0]).copy(data); data.write(` The word is ${word} here. `, 8);
    const fat = [0xFFFFFFFD, END, 3, 4, 5, 6, 7, 8, 9, END]; while (fat.length < 128) fat.push(FREE);
    const entry = (name, type, child, start, size, cls) => { const n = Buffer.alloc(64); n.write(name, 'utf16le'); return Buffer.concat([n, u16(name ? 2 * name.length + 2 : 0), Buffer.from([type, 1]), u32(FREE, FREE, child), cls || Buffer.alloc(16), Buffer.alloc(20), u32(start, size, 0)]); };
    const head = Buffer.concat([Buffer.from('D0CF11E0A1B11AE1', 'hex'), Buffer.alloc(16), u16(0x3E, 3, 0xFFFE, 9, 6), Buffer.alloc(6), u32(0, 1, 1, 0, 4096, END, 0, END, 0, 0), u32(...Array(108).fill(FREE))]);
    return Buffer.concat([head, u32(...fat), entry('Root Entry', 5, 1, END, 0, Buffer.from('0609020000000000C000000000000046', 'hex')), entry('WordDocument', 2, FREE, 2, 4096), entry('', 0, FREE, 0, 0), entry('', 0, FREE, 0, 0), data]);
}
/** The newer Word format: a zip with its parts stored, not packed. */
function docx(word) {
    const crc = (b) => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return (c ^ -1) >>> 0; };
    const parts = {
        '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
        '_rels/.rels': '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
        'word/document.xml': `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>The word is ${word} here</w:t></w:r></w:p></w:body></w:document>`,
    };
    const local = []; const central = []; let at = 0;
    for (const [name, text] of Object.entries(parts)) {
        const n = Buffer.from(name); const d = Buffer.from(text); const m = Buffer.alloc(26); m.writeUInt16LE(20, 0); m.writeUInt16LE(0x5A21, 8); m.writeUInt32LE(crc(d), 10); m.writeUInt32LE(d.length, 14); m.writeUInt32LE(d.length, 18); m.writeUInt16LE(n.length, 22);
        const l = Buffer.concat([Buffer.from('504b0304', 'hex'), m, n, d]); const c = Buffer.alloc(42); c.writeUInt16LE(20, 0); m.copy(c, 2, 0, 26); c.writeUInt32LE(at, 38);
        central.push(Buffer.concat([Buffer.from('504b0102', 'hex'), c, n])); local.push(l); at += l.length;
    }
    const c = Buffer.concat(central); const e = Buffer.alloc(18); e.writeUInt16LE(3, 4); e.writeUInt16LE(3, 6); e.writeUInt32LE(c.length, 8); e.writeUInt32LE(at, 12); return Buffer.concat([...local, c, Buffer.from('504b0506', 'hex'), e]);
}
const MAKE = {txt, html, xml, ps, pdf, doc, docx};
const TYPE = {txt: 'text/plain', html: 'text/html', xml: 'text/xml', ps: 'application/postscript', pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
/** A file for an upload box: `make('page.html', 'word')`. */
const make = (name, word, extra) => { const ext = name.split('.').pop(); return {name, mimeType: TYPE[ext], buffer: MAKE[ext](word, extra)}; };
module.exports = {make, TYPE};
