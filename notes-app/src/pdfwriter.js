// A tiny PDF writer: one JPEG picture per page, plus clickable link rectangles.
//
// A PDF file is a list of numbered "objects" followed by a lookup table (xref) that says at which byte
// position each object starts. That is the whole trick:
//   1 Catalog -> 2 Pages -> for each page: Page, a Content stream (draw the picture), the Image, and Link annotations.
// Pixels -> PDF points: 1 px = 0.75 pt, so a 1280x720 page prints as 960x540 pt (13.3 x 7.5 in).

const enc = new TextEncoder();
const pdfStr = s => '(' + s.replace(/[^\x20-\x7e]/g, '').replace(/([\\()])/g, '\\$1') + ')';

/** pages: [{w, h (px), jpeg: Uint8Array, iw, ih (image pixels), links: [{x,y,w,h,url}]}] -> Blob */
export function buildPdf(pages) {
  const chunks = []; let offset = 0; const offsets = [];
  const push = b => { if (typeof b === 'string') b = enc.encode(b); chunks.push(b); offset += b.length; };
  const startObj = n => { offsets[n] = offset; push(`${n} 0 obj\n`); };

  push(new Uint8Array([...enc.encode('%PDF-1.4\n%'), 0xe2, 0xe3, 0xcf, 0xd3, 10]));

  // Pre-assign object numbers: 1 catalog, 2 page tree, then per page: page, content, image, links...
  let next = 3; const plan = pages.map(p => {
    const o = { page: next++, content: next++, image: next++, links: [] };
    for (let i = 0; i < (p.links?.length || 0); i++) o.links.push(next++);
    return o;
  });

  startObj(1); push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  startObj(2); push(`<< /Type /Pages /Count ${pages.length} /Kids [${plan.map(o => o.page + ' 0 R').join(' ')}] >>\nendobj\n`);

  pages.forEach((p, i) => {
    const o = plan[i], W = +(p.w * 0.75).toFixed(2), H = +(p.h * 0.75).toFixed(2);
    startObj(o.page);
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${o.image} 0 R >> >> /Contents ${o.content} 0 R` +
      (o.links.length ? ` /Annots [${o.links.map(n => n + ' 0 R').join(' ')}]` : '') + ' >>\nendobj\n');
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    startObj(o.content); push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`);
    startObj(o.image);
    push(`<< /Type /XObject /Subtype /Image /Width ${p.iw} /Height ${p.ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
    push(p.jpeg); push('\nendstream\nendobj\n');
    (p.links || []).forEach((l, k) => {
      const x1 = l.x * 0.75, x2 = (l.x + l.w) * 0.75, y1 = H - (l.y + l.h) * 0.75, y2 = H - l.y * 0.75;   // PDF's y axis points up
      startObj(o.links[k]);
      push(`<< /Type /Annot /Subtype /Link /Rect [${x1.toFixed(2)} ${y1.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}] /Border [0 0 0] /A << /S /URI /URI ${pdfStr(l.url)} >> >>\nendobj\n`);
    });
  });

  const xrefAt = offset, count = next;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(String(offsets[n]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}
