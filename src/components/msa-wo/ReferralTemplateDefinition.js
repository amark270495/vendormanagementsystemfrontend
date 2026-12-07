import { createDefaultTemplate, DEFAULT_LOGO_URL } from './MSATemplateDefinition';
import originalPages from './ReferralOriginalPages';
import wordSource from './ReferralWordBaseline';

export const REFERRAL_TEMPLATE_ID = 'TPL-REFERRAL-PO-TAPROOT-202612';
export const REFERRAL_LAYOUT_REVISION = 4;
export const REFERRAL_PACKAGE_OPTIONS = [
  { type: 'REFERRAL_PO', mode: 'MSA_WO', label: 'Referral Agreement And PO', pages: 8 },
  { type: 'REFERRAL', mode: 'MSA', label: 'Only Referral Agreement', pages: 7 },
  { type: 'PO', mode: 'WO', label: 'Only PO', pages: 1 },
];
export const getReferralPackage = type => REFERRAL_PACKAGE_OPTIONS.find(option => option.type === type) || REFERRAL_PACKAGE_OPTIONS[0];
export const isCurrentReferralLayout = template => template?.referralLayoutRevision === REFERRAL_LAYOUT_REVISION;
export const createReferralPages = () => JSON.parse(JSON.stringify(originalPages));
export const createReferralTemplate = () => ({
  ...createDefaultTemplate(),
  templateId: REFERRAL_TEMPLATE_ID,
  templateFamily: 'referral',
  templateName: 'Taproot Agency Referral Agreement + Purchase Order',
  referralLayoutRevision: REFERRAL_LAYOUT_REVISION,
  layoutProfile: 'referral-original',
  sourceDocumentSha256: wordSource.sourceDocumentSha256,
  logoUrl: DEFAULT_LOGO_URL,
  footerText: '317 Ranch Road 620 South, Suite 302F | Austin, TX 78734 | 512-919-4001 | info@taproot-solutions.com',
  styleConfig: {
    ...createDefaultTemplate().styleConfig,
    pageWidth: 215.9, pageHeight: 279.4,
    marginTop: 25.4, marginBottom: 25.4, marginLeft: 25.4, marginRight: 25.4,
    fontFamily: 'Calibri, "Segoe UI", Arial, sans-serif',
    fontSize: 11, lineHeight: 1.065, titleSize: 12,
    logoWidth: 54, logoMaxHeight: 18, headerTop: 5.8, logoAlignment: 'center',
    footerFontSize: 8, footerRuleWidth: 0, footerBottom: 7.5, footerInset: 15,
    footerPadding: 1.1, footerAlignment: 'center',
  },
  documentData: { ...createDefaultTemplate().documentData,
    agreementDate: new Date().toLocaleDateString('en-US', {year:'numeric',month:'long',day:'numeric'}),
    vendorSignDate: '', taprootSignDate: '',
  },
  pages: createReferralPages(),
});
