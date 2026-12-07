// Chromium applies an absolute editor canvas to the unnamed page rule. Install
// the selected Word page size only for the duration of this print operation.
export const installPrintPageSize = (config = {}) => {
  const requestedWidth = Number(config.pageWidth) || 210;
  const requestedHeight = Number(config.pageHeight) || 297;
  const width = requestedWidth >= 100 && requestedWidth <= 400 ? requestedWidth : 210;
  const height = requestedHeight >= 100 && requestedHeight <= 600 ? requestedHeight : 297;
  const style = document.createElement('style');
  style.media = 'print';
  const pageSize = `size: ${width}mm ${height}mm; margin: 0;`;
  style.textContent = `@page { ${pageSize} }
    @page vms-referral { ${pageSize} } @page vms-document-letter { ${pageSize} }
    @media print {
      body.vms-document-print, body.vms-document-print #root,
      body.vms-document-print .msa-editor-app, body.vms-document-print .document-editor-layout,
      body.vms-document-print .document-canvas, body.vms-document-print .document-pages-shell,
      body.vms-document-print .referral-create-page, body.vms-document-print .referral-create-layout,
      body.vms-document-print .referral-preview, body.vms-document-print .referral-preview-scroll {
        width: ${width}mm !important; min-width: ${width}mm !important;
      }
      body.vms-document-print .document-pages-shell .a4-page {
        page: auto !important; width: ${width}mm !important;
        height: ${height - .2}mm !important; min-height: ${height - .2}mm !important; max-height: ${height - .2}mm !important;
      }
    }`;
  const alreadyPrinting = document.body.classList.contains('vms-document-print');
  document.body.classList.add('vms-document-print');
  document.head.append(style);
  return () => { style.remove(); if (!alreadyPrinting) document.body.classList.remove('vms-document-print'); };
};
