import { createDefaultTemplate, deepCloneTemplate, DYNAMIC_FIELDS, TEMPLATE_STORAGE_KEY } from './MSATemplateDefinition';
import { createReferralTemplate, REFERRAL_TEMPLATE_ID, isCurrentReferralLayout } from './ReferralTemplateDefinition';
import { createOfferTemplate, OFFER_TEMPLATE_ID } from './OfferTemplateDefinition';

export const TEMPLATE_OPTIONS = [
  { kind: 'msa', id: 'TPL-MSA-WO-TAPROOT', label: 'Master Services Agreement + Work Order' },
  { kind: 'referral', id: REFERRAL_TEMPLATE_ID, label: 'Agency Referral Agreement + Purchase Order - December 2026' },
  { kind: 'offer', id: OFFER_TEMPLATE_ID, label: 'Offer Letter' },
];
export const getTemplateKind = template => template?.templateId === REFERRAL_TEMPLATE_ID ? 'referral' : template?.templateId === OFFER_TEMPLATE_ID ? 'offer' : 'msa';
export const createTemplateForKind = kind => kind === 'referral' ? createReferralTemplate() : kind === 'offer' ? createOfferTemplate() : createDefaultTemplate();
export const getTemplateFields = kind => DYNAMIC_FIELDS.filter(field => !field.templateKinds || field.templateKinds.includes(kind));

export const isValidTemplate = value => Boolean(
  value && TEMPLATE_OPTIONS.some(option => option.id === value.templateId) &&
  value.styleConfig && typeof value.styleConfig === 'object' &&
  Array.isArray(value.pages) && value.pages.length &&
  value.pages.every(page => typeof page.id === 'string' && ['MSA', 'WO'].includes(page.part) &&
    Array.isArray(page.blocks) && page.blocks.every(block => typeof block.id === 'string' &&
      ((block.type === 'html' && typeof block.html === 'string') ||
       (block.type === 'table' && Array.isArray(block.rows)))))
);

export const readTemplateVersions = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(TEMPLATE_STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
};

export const loadPublishedTemplateForKind = kind => {
  const fallback = createTemplateForKind(kind);
  const versions = readTemplateVersions().filter(item => item?.templateId === fallback.templateId && item.status === 'ACTIVE' && isValidTemplate(item) && (kind!=='referral'||isCurrentReferralLayout(item)));
  versions.sort((a, b) => Number(b.version || 0) - Number(a.version || 0));
  return versions.length ? deepCloneTemplate(versions[0]) : fallback;
};

export const loadEditorTemplateForKind = kind => {
  const fallback = createTemplateForKind(kind);
  const versions = readTemplateVersions().filter(item => item?.templateId === fallback.templateId && item.status !== 'ARCHIVED' && isValidTemplate(item) && (kind!=='referral'||isCurrentReferralLayout(item)));
  versions.sort((a, b) => Number(b.version || 0) - Number(a.version || 0));
  return versions.length ? deepCloneTemplate(versions[0]) : fallback;
};
