import { createDefaultTemplate } from './MSATemplateDefinition';
import source from './ReferralWordBaseline';

export const REFERRAL_TEMPLATE_ID = 'TPL-REFERRAL-PO-TAPROOT-202612';
export const REFERRAL_LAYOUT_REVISION = 4;
export const REFERRAL_PACKAGE_OPTIONS = [
  { type: 'REFERRAL_PO', mode: 'MSA_WO', label: 'Referral Agreement And PO', pages: 8 },
  { type: 'REFERRAL', mode: 'MSA', label: 'Only Referral Agreement', pages: 7 },
  { type: 'PO', mode: 'WO', label: 'Only PO', pages: 1 },
];
export const getReferralPackage = type => REFERRAL_PACKAGE_OPTIONS.find(option => option.type === type) || REFERRAL_PACKAGE_OPTIONS[0];
export const isCurrentReferralLayout = template => template?.referralLayoutRevision === REFERRAL_LAYOUT_REVISION;
export const createReferralPages = () => JSON.parse(JSON.stringify(source.pages));
export const createReferralTemplate = () => ({
  ...createDefaultTemplate(),
  templateId: REFERRAL_TEMPLATE_ID,
  templateFamily: 'referral',
  templateName: 'Taproot Agency Referral Agreement + Purchase Order',
  referralLayoutRevision: REFERRAL_LAYOUT_REVISION,
  layoutProfile: 'referral-word-v4',
  sourceDocumentSha256: source.sourceDocumentSha256,
  logoUrl: source.logoUrl,
  footerText: source.footerText,
  styleConfig: { ...createDefaultTemplate().styleConfig, ...source.styleConfig },
  documentData: { ...createDefaultTemplate().documentData,
    agreementDate: new Date().toLocaleDateString('en-US', {year:'numeric',month:'long',day:'numeric'}),
    vendorSignDate: '', taprootSignDate: '',
  },
  pages: createReferralPages(),
});