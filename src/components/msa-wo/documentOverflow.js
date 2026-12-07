// Scroll width includes hanging whitespace and may be rounded differently at
// preview zoom. For referral pages confirm the bounds of actual content.
export function pageBodyOverflows(body, family) {
  if (!body?.clientWidth || !body.clientHeight) return false;
  const tooTall = body.scrollHeight > body.clientHeight + 2;
  if (family !== 'referral') return tooTall || body.scrollWidth > body.clientWidth + 2;

  const bounds = body.getBoundingClientRect();
  const tolerance = 2 * bounds.width / body.clientWidth;
  const outside = box => box.width > 0 && (
    box.left < bounds.left - tolerance || box.right > bounds.right + tolerance
  );

  // Preserve genuine vertical overflow checks and detect oversized blocks,
  // images, lines, tables and signing fields on either edge.
  if (tooTall) return true;
  for (const element of body.querySelectorAll(
    '.document-layout-block, img, table, hr, [data-signature-field]'
  )) {
    if (outside(element.getBoundingClientRect())) return true;
  }
  if (body.scrollWidth <= body.clientWidth + 2) return false;

  const owner = body.ownerDocument;
  const walker = owner.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const range = owner.createRange();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    range.selectNodeContents(node);
    if (![...range.getClientRects()].some(outside)) continue;
    for (const word of node.data.matchAll(/\S+/gu)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      if ([...range.getClientRects()].some(outside)) return true;
    }
  }
  return false;
}

export const overflowingPageNumbers = (root, family) =>
  [...root.querySelectorAll('.page-body')].flatMap(
    (body, index) => pageBodyOverflows(body, family) ? [index + 1] : []
  );
