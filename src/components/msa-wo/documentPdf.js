// src/components/msa-wo/documentPdf.js
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { prepareSignaturePlacementFields } from './signatureFieldDecorator';
import { buildSignaturePlacementManifest, validateSignaturePlacementManifest } from './signaturePlacement';

const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

const rect = (element, page, index) => {
  const box = element.getBoundingClientRect();
  const outer = page.getBoundingClientRect();
  const value = {
    pageIndex: index,
    x: (box.left - outer.left) / outer.width,
    y: (box.top - outer.top) / outer.height,
    width: box.width / outer.width,
    height: box.height / outer.height,
  };
  if (
    Object.values(value).some(number => !Number.isFinite(number)) ||
    value.width <= 0 ||
    value.height <= 0 ||
    value.x < 0 ||
    value.y < 0 ||
    value.x + value.width > 1.001 ||
    value.y + value.height > 1.001
  ) {
    throw new Error('A signature field leaves the page. Adjust it in the template editor.');
  }
  return value;
};

export const generateDocumentPdf = async (
  documentRoot,
  template,
  kind = 'msa',
  options = {}
) => {
  if (!documentRoot) throw new Error('Document preview is unavailable.');
  if (document.fonts?.ready) await document.fonts.ready;

  const shell = documentRoot.matches('.document-pages-shell')
    ? documentRoot
    : documentRoot.querySelector('.document-pages-shell');
  if (!shell) throw new Error('Document pages are unavailable.');

  const packageMode = options.packageMode || template?.packageMode || 'MSA_WO';

  const copy = shell.cloneNode(true);
  copy.classList.add('vms-pdf-capture');
  copy.querySelectorAll('[data-layout-ui]').forEach(element => element.remove());
  copy.removeAttribute('data-layout-mode');
  Object.assign(copy.style, {
    position: 'absolute',
    left: '-12000px',
    top: '0',
    minWidth: '0',
    width: 'max-content',
    margin: '0',
    padding: '0',
  });
  document.body.append(copy);

  try {
    const pages = [...copy.querySelectorAll('.a4-page')];
    const expectedReferralPages =
      packageMode === 'MSA' ? 7 : packageMode === 'WO' ? 1 : 8;

    if (
      (kind === 'msa' && pages.length !== 7) ||
      (kind === 'referral' && pages.length !== expectedReferralPages) ||
      !pages.length
    ) {
      throw new Error('The template has an unexpected page count.');
    }

    for (const image of copy.querySelectorAll('img')) {
      if (image.complete && image.naturalWidth) continue;
      await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error('A document image did not load.')),
          8000
        );
        image.onload = () => {
          clearTimeout(timer);
          resolve();
        };
        image.onerror = () => {
          clearTimeout(timer);
          reject(new Error('A document image could not be loaded.'));
        };
      });
    }

    await nextFrame();

    if (
      [...copy.querySelectorAll('.page-body')].some(
        body =>
          body.scrollHeight > body.clientHeight + 2 ||
          body.scrollWidth > body.clientWidth + 2
      )
    ) {
      throw new Error(
        'Document text overflows a page. Adjust the template before creating the PDF.'
      );
    }

    if (kind === 'msa') {
      prepareSignaturePlacementFields(copy);
      await nextFrame();
    }

    let signaturePlacementManifest = null;
    let offerSignaturePlacement = null;

    if (kind === 'msa') {
      signaturePlacementManifest = buildSignaturePlacementManifest(copy, {
        expectedPageCount: 7,
        templateId: template.templateId,
        templateVersion: template.version,
        documentType: 'MSA_WO',
      });
      validateSignaturePlacementManifest(signaturePlacementManifest, 7);
    } else if (kind === 'referral') {
      const fields = {};
      const guards = {};

      pages.forEach((page, index) => {
        page.querySelectorAll('[data-signature-field]').forEach(el => {
          fields[el.dataset.signatureField] = rect(el, page, index);
        });
        page.querySelectorAll('[data-signature-guard]').forEach(el => {
          guards[el.dataset.signatureGuard] = rect(el, page, index);
        });
      });

      const activeParts =
        packageMode === 'MSA'
          ? ['msa']
          : packageMode === 'WO'
          ? ['wo']
          : ['msa', 'wo'];

      for (const part of activeParts) {
        const expected =
          part === 'msa' ? 6 : packageMode === 'WO' ? 0 : 7;

        for (const role of ['vendor', 'taproot']) {
          for (const type of ['signature', 'audit']) {
            if (fields[`${part}.${role}.${type}`]?.pageIndex !== expected) {
              throw new Error(
                packageMode === 'WO'
                  ? 'Keep purchase-order signatures on page 1.'
                  : 'Keep agreement signatures on page 7 and purchase-order signatures on page 8.'
              );
            }
          }
          for (const type of part === 'msa' ? ['meta'] : ['name', 'title', 'date']) {
            if (guards[`${part}.${role}.${type}`]?.pageIndex !== expected) {
              throw new Error('A protected signatory detail is missing.');
            }
          }
        }
      }

      const referralDocumentType =
        packageMode === 'MSA'
          ? 'REFERRAL_ONLY'
          : packageMode === 'WO'
          ? 'REFERRAL_PO_ONLY'
          : 'REFERRAL_PO';

      signaturePlacementManifest = {
        schemaVersion: 1,
        coordinateSystem: 'normalized-page',
        pageCount: expectedReferralPages,
        packageMode,
        documentType: referralDocumentType,
        templateId: template.templateId,
        templateVersion: template.version,
        fields,
        guards,
      };
    } else {
      const signatures = [];
      pages.forEach((page, index) => {
        const dates = [...page.querySelectorAll('[data-offer-signature-date]')];
        page.querySelectorAll('[data-offer-signature]').forEach((el, slot) => {
          const date = dates[slot] || dates[0];
          signatures.push({
            ...rect(el, page, index),
            ...(date ? { dateRect: rect(date, page, index) } : {}),
          });
        });
      });
      if (!signatures.length) {
        throw new Error(
          'Insert the Employee Signature field in the offer template before generating the PDF.'
        );
      }
      offerSignaturePlacement = {
        schemaVersion: 1,
        documentType: 'OFFER_LETTER',
        pageCount: pages.length,
        employeeSignatures: signatures,
      };
    }

    const style = document.createElement('style');
    style.textContent =
      '.vms-pdf-capture [data-signature-field]{visibility:hidden!important}.vms-pdf-capture [data-signature-guard]{outline:none!important;box-shadow:none!important}';
    copy.append(style);

    const width = Number(template.styleConfig.pageWidth) || 210;
    const height = Number(template.styleConfig.pageHeight) || 297;
    const pdf = new jsPDF({
      orientation: width > height ? 'landscape' : 'portrait',
      unit: 'mm',
      format: [width, height],
      compress: true,
    });

    for (let index = 0; index < pages.length; index++) {
      if (index) {
        pdf.addPage([width, height], width > height ? 'landscape' : 'portrait');
      }
      const canvas = await html2canvas(pages[index], {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
      });
      pdf.addImage(
        canvas.toDataURL('image/jpeg', 0.94),
        'JPEG',
        0,
        0,
        width,
        height,
        undefined,
        'FAST'
      );
    }

    return {
      pdfBase64: pdf.output('datauristring').split(',')[1],
      ...(signaturePlacementManifest ? { signaturePlacementManifest } : {}),
      ...(offerSignaturePlacement ? { offerSignaturePlacement } : {}),
    };
  } finally {
    copy.remove();
  }
};