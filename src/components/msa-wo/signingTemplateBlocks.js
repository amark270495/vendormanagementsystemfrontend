import { createTemplateForKind, getTemplateKind } from './templateRegistry';

const htmlOf = block => block.type === 'html' ? block.html || '' : (block.rows || []).flat().map(cell => cell.html || '').join(' ');
const plain = value => new DOMParser().parseFromString(value, 'text/html').body.textContent || '';
const signatureBlock = (master, page) => master.pages[page].blocks.find(block =>
  block.className === 'wo-signature-table' || /signature-grid|signature-columns/.test(htmlOf(block)));

// Bind the familiar Word By/Name/Title/Date signing section to the same
// measured signing blocks used by the existing contract workflow.
export const repairImportedSigningAreas = (value, restoreMissing = false) => {
  const template = JSON.parse(JSON.stringify(value));
  const kind = getTemplateKind(template);
  if (kind === 'offer') return template;
  const master = createTemplateForKind(kind);
  const positions = kind === 'referral' ? [6, 7] : [5, 6];
  if (template.pages.length !== master.pages.length) return template;
  for (const position of positions) {
    const blocks = template.pages[position].blocks;
    if (blocks.some(block => block.className === 'wo-signature-table' || /data-signature-field=|signature-columns/.test(htmlOf(block)))) continue;
    const defaultBlock = signatureBlock(master, position);
    if (!defaultBlock) continue;
    let start = blocks.findIndex(block => {
      const content = htmlOf(block), text = plain(content);
      return block.type === 'table'
        ? /AUTHORIZED_SIGNATURE_NAME/.test(content) && /Purnima|Taproot/i.test(text)
        : /Taproot/i.test(text) && /VENDOR_NAME/.test(content);
    });
    let end = start;
    if (start >= 0 && blocks[start].type !== 'table') {
      end = blocks.findIndex((block, index) => index >= start && index <= start + 18 && /\bDate\s*:/i.test(plain(htmlOf(block))));
      if (end < start) start = -1;
    }
    if (start >= 0) blocks.splice(start, end - start + 1, JSON.parse(JSON.stringify(defaultBlock)));
    else if (restoreMissing) blocks.push(JSON.parse(JSON.stringify(defaultBlock)));
  }
  return template;
};
