import { apiService } from '../../api/apiService';
import { TEMPLATE_STORAGE_KEY } from './MSATemplateDefinition';
import { getTemplateKind, isValidTemplate, readTemplateVersions } from './templateRegistry';
import { repairImportedSigningAreas } from './signingTemplateBlocks';
import { REFERRAL_LAYOUT_REVISION, isCurrentReferralLayout } from './ReferralTemplateDefinition';

export const cacheTemplateVersions = (kind, versions) => {
  const all = [...readTemplateVersions().filter(item => getTemplateKind(item) !== kind), ...versions.filter(isValidTemplate)];
  try { localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(all)); } catch { /* The server remains the source of truth if browser storage is full. */ }
  return all;
};
export const fetchTemplateHistory = async kind => {
  const response = await apiService.getDocumentTemplates(kind);
  if (!response.data?.success || !Array.isArray(response.data.versions)) throw new Error(response.data?.message || 'Unable to load document templates.');
  cacheTemplateVersions(kind, response.data.versions);
  return response.data;
};
export const fetchPublishedTemplate = async kind => {
  const data = await fetchTemplateHistory(kind);
  return data.versions.filter(item => item.status === 'ACTIVE' && isValidTemplate(item) && (kind!=='referral'||isCurrentReferralLayout(item))).sort((a,b)=>Number(b.version)-Number(a.version))[0] || null;
};
export const storeTemplate = async (kind, template, publish, etag) => {
  const response = await apiService.saveDocumentTemplate(kind, template, publish, etag);
  if (!response.data?.success || !isValidTemplate(response.data.template)) throw new Error(response.data?.message || 'The template was not saved.');
  cacheTemplateVersions(kind, response.data.versions);
  return response.data;
};
export const fileToBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader(); reader.onerror=()=>reject(new Error('The file could not be read.'));
  reader.onload=()=>resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(file);
});
export const importWordTemplate = async (kind, file) => {
  if (!file.name.toLowerCase().endsWith('.docx') || file.size > 8*1024*1024) throw new Error('Choose a DOCX file up to 8 MB.');
  const response = await apiService.importWordDocument(kind, await fileToBase64(file));
  if (!response.data?.success || !isValidTemplate(response.data.template)) throw new Error(response.data?.message || 'The Word document could not be imported.');
  const imported=repairImportedSigningAreas(response.data.template);
  return kind==='referral'?{...imported,referralLayoutRevision:REFERRAL_LAYOUT_REVISION,layoutProfile:'referral-word-v4'}:imported;
};
export const downloadWordTemplate = async (kind, template, filled=false) => {
  const copy = JSON.parse(JSON.stringify(template));
  if (copy.logoUrl && !copy.logoUrl.startsWith('data:')) {
    const response = await fetch(copy.logoUrl);
    if (!response.ok) throw new Error('The header image could not be loaded for Word export.');
    const image = await response.blob();
    if (!['image/png','image/jpeg','image/webp'].includes(image.type)) throw new Error('Use a PNG, JPG or WebP header image for Word export.');
    copy.logoUrl=`data:${image.type};base64,${await fileToBase64(image)}`;
  }
  const response = await apiService.exportWordDocument(kind, copy, filled);
  if (!response.data?.success || !response.data.fileBase64) throw new Error(response.data?.message || 'The Word document could not be exported.');
  const bytes=Uint8Array.from(atob(response.data.fileBase64), char=>char.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes], {type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}));
  const link=document.createElement('a');link.href=url;link.download=response.data.fileName;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
