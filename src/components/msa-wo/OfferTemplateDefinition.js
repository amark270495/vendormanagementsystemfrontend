import { createDefaultTemplate } from './MSATemplateDefinition';

export const OFFER_TEMPLATE_ID = 'TPL-OFFER-LETTER-TAPROOT';
export const createOfferTemplate = () => ({
  ...createDefaultTemplate(),
  templateId: OFFER_TEMPLATE_ID,
  templateFamily: 'offer',
  templateName: 'Taproot Offer Letter',
  requiresSourceImport: true,
  documentData: { employeeName: 'Employee name', employeeEmail: 'employee@example.com', jobTitle: 'Job title', startDate: 'December 21, 2026', offerAcceptanceDate: 'December 12, 2026', clientName: 'Client name', vendorName: 'Vendor name', billingRate: '85.00', term: 'per hour', workLocation: 'Work location', rolesResponsibilities: 'Roles and responsibilities', employeeSign: '', employeeSignDate: '' },
  pages: [{ id: 'offer-page-1', part: 'MSA', blocks: [{ id: 'offer-source-required', type: 'html', html: '<p>Load the existing Offer Letter Word template, or import its DOCX file, to begin editing. The existing offer wording will be preserved.</p>' }] }],
});
