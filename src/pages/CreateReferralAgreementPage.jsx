import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { apiService } from '../api/apiService';
import { MSATemplatePages } from '../components/msa-wo/MSATemplatePages';
import { TEMPLATE_STORAGE_KEY } from '../components/msa-wo/MSATemplateDefinition';
import { loadPublishedTemplateForKind } from '../components/msa-wo/templateRegistry';
import { REFERRAL_TEMPLATE_ID, createReferralTemplate, getReferralPackage, REFERRAL_PACKAGE_OPTIONS } from '../components/msa-wo/ReferralTemplateDefinition';
import { fetchPublishedTemplate, downloadWordTemplate } from '../components/msa-wo/documentTemplateClient';
import { overflowingPageNumbers } from '../components/msa-wo/documentOverflow';
import { generateDocumentPdf } from '../components/msa-wo/documentPdf';
import { installPrintPageSize } from '../components/msa-wo/printPageSize';
import DocumentPreviewToolbar from '../components/msa-wo/DocumentPreviewToolbar';
import { ArrowUpRight, Building2, BriefcaseBusiness, Check, Download, FileSignature, FileText, Info, LayoutTemplate, PenLine, RotateCcw, Send, Upload } from 'lucide-react';

const localToday = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const initialData = () => ({
  vendorName: '', companyAddress: '', state: '', federalId: '', vendorEmail: '',
  authorizedSignatureName: '', authorizedPersonTitle: '', contractNumber: '',
  candidateName: '', jobTitle: '', clientName: '', clientLocation: '', tentativeStartDate: '',
  rate: '', perHour: 'PER HOUR', net: '30', typeOfServices: '', typeOfSubcontract: '',
  agreementDate: localToday(), vendorSignDate: '', taprootSignDate: '',
});
const dateText = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
const FORM_SECTIONS = [
  { id: 'agency', label: 'Agency', keys: ['vendorName', 'companyAddress', 'vendorEmail', 'agreementDate'] },
  { id: 'placement', label: 'Placement', keys: ['candidateName', 'jobTitle', 'clientName', 'clientLocation', 'rate', 'tentativeStartDate'] },
  { id: 'signatories', label: 'Signatories', keys: ['authorizedSignatureName'] },
];
const FormSection = ({ id, number, title, description, icon, children }) => <section className="referral-form-section" id={`referral-section-${id}`} aria-labelledby={`referral-heading-${id}`}><div className="referral-section-heading"><span className="referral-section-icon">{React.createElement(icon, { size: 18, 'aria-hidden': true })}</span><div><span className="document-eyebrow">Section {number}</span><h2 id={`referral-heading-${id}`}>{title}</h2><p>{description}</p></div></div>{children}</section>;

const Field = ({ name, label, values, onChange, required = false, type = 'text', multiline = false, children }) => (
  <label className="referral-form-field" htmlFor={`referral-${name}`}>
    <span>{label}{required ? ' *' : ''}</span>
    {children ? <select id={`referral-${name}`} name={name} value={values[name]} onChange={onChange} required={required}>{children}</select> :
      multiline ? <textarea id={`referral-${name}`} name={name} value={values[name]} onChange={onChange} required={required} maxLength={500} rows={3} /> :
        <input id={`referral-${name}`} name={name} value={values[name]} onChange={onChange} required={required} type={type} maxLength={name === 'federalId' ? 40 : 180} min={type === 'number' ? 0 : undefined} max={type === 'number' ? 9999999.99 : undefined} step={type === 'number' ? '0.01' : undefined} />}
  </label>
);

const CreateReferralAgreementPage = () => {
  const { user } = useAuth();
  const { canManageMSAWO = false } = usePermissions();
  const navigate = useNavigate();
  const form = useRef(null);
  const documentRoot = useRef(null);
  const fileInput = useRef(null);
  const templateRequest = useRef(0);
  const previewOverride = useRef(false);
  const [values, setValues] = useState(initialData);
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState('');
  const [message, setMessage] = useState('');
  const [baseTemplate, setBaseTemplate] = useState(() => loadPublishedTemplateForKind('referral'));
  const [overflow, setOverflow] = useState({});
  const [creating, setCreating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [mobileView, setMobileView] = useState('details');
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [created, setCreated] = useState(false);
  const [documentType,setDocumentType]=useState('REFERRAL_PO');
  const selectedPackage=getReferralPackage(documentType);
  const placementRequired=documentType!=='REFERRAL';
  const update = event => { const { name, value } = event.target; setValues(current => ({ ...current, [name]: value })); };
  const reloadTemplate = useCallback(async () => {
    const request = ++templateRequest.current;
    try {
      const published = await fetchPublishedTemplate('referral');
      if (request !== templateRequest.current) return;
      previewOverride.current = false;
      setBaseTemplate(published || loadPublishedTemplateForKind('referral'));
      setGenerationError('');
    } catch {
      if (request === templateRequest.current) setMessage('The server template could not be loaded. Check the backend connection before creating an agreement.');
    }
  }, []);

  useEffect(() => {
    if (canManageMSAWO) reloadTemplate();
    return () => { templateRequest.current += 1; };
  }, [canManageMSAWO, reloadTemplate]);

  useEffect(() => {
    const refresh = () => { if (!previewOverride.current) reloadTemplate(); };
    const storageChanged = event => { if (event.key === TEMPLATE_STORAGE_KEY) refresh(); };
    window.addEventListener('storage', storageChanged);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener('focus', refresh);
    };
  }, [reloadTemplate]);

  useEffect(() => {
    if (!canManageMSAWO || !user?.userIdentifier) return undefined;
    let cancelled = false;
    setVendorsLoading(true);
    (async () => {
      try {
        const found = [], seen = new Set();
        let token = null;
        do {
          const response = await apiService.getMSAWOVendorCompanies(user.userIdentifier, 100, token);
          if (cancelled) return;
          if (!response.data?.success) throw new Error('Vendor lookup failed');
          found.push(...(Array.isArray(response.data.companies) ? response.data.companies : []));
          token = response.data.continuationToken || response.data.nextContinuationToken || null;
          if (token) {
            const key = JSON.stringify(token);
            if (seen.has(key) || seen.size >= 50) throw new Error('Vendor lookup incomplete');
            seen.add(key);
          }
        } while (token);
        setVendors(found);
      } catch {
        if (!cancelled) setMessage('Saved vendors are unavailable. Enter the agency details manually.');
      } finally { if (!cancelled) setVendorsLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [canManageMSAWO, user?.userIdentifier]);

  const renderedTemplate = useMemo(() => ({
    ...baseTemplate,
    templateFamily: 'referral',
    packageMode: selectedPackage.mode,
    documentType,
    documentData: {
      ...baseTemplate.documentData, ...values,
      // The address is inline in the Word agreement's opening paragraph.
      // Keep the original form/record value; pasted line breaks must not add pages.
      companyAddress: values.companyAddress.replace(/\s+/gu, ' ').trim(),
      CURRENT_DATE: dateText(localToday()), CONTRACT_NUMBER: values.contractNumber,
      agreementDate: dateText(values.agreementDate), tentativeStartDate: dateText(values.tentativeStartDate),
      vendorSignDate: dateText(values.vendorSignDate), taprootSignDate: dateText(values.taprootSignDate),
      rate: values.rate === '' ? '' : Number(values.rate).toFixed(2),
    },
  }), [baseTemplate, values, selectedPackage.mode, documentType]);

  const handleOverflow = useCallback((pageId, overflowing) => {
    setOverflow(current => current[pageId] === overflowing ? current : { ...current, [pageId]: overflowing });
  }, []);

  const chooseVendor = event => {
    const index = event.target.value;
    if (!index) { setSelectedVendor(''); return; }
    if (values.vendorName && !window.confirm('Replace the agency details with this saved vendor?')) return;
    const vendor = vendors[Number(index)];
    if (!vendor) return;
    const aliases = { vendorName: ['vendorName', 'vendorCompanyName'], state: ['state', 'companyStateName'], federalId: ['federalId', 'ein'], companyAddress: ['companyAddress', 'vendorCompanyAddress'], vendorEmail: ['vendorEmail', 'vendorPocEmail', 'vendorPOCMail'], authorizedSignatureName: ['authorizedSignatureName', 'vendorAuthorizedSignPersonName', 'authorizedSignPersonName'], authorizedPersonTitle: ['authorizedPersonTitle', 'vendorAuthorizedPersonTitle', 'authorizedSignPersonTitle'] };
    const agency = Object.fromEntries(Object.entries(aliases).map(([key, names]) => [key, String(names.map(name => vendor[name]).find(value => typeof value === 'string') || '').slice(0, key === 'companyAddress' ? 500 : key === 'federalId' ? 40 : 180)]));
    setValues(current => ({ ...current, ...agency })); setSelectedVendor(index);
  };

  const saveDraft = () => {
    const draft = { schema: 'taproot-referral-draft', version: 2, templateId: REFERRAL_TEMPLATE_ID, documentType, data: values };
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'Taproot_Referral_Draft.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage('Draft downloaded. The template layout is managed in the shared template editor.');
  };
  const loadDraft = async event => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    try {
      if (file.size > 100000) throw new Error('Choose a referral draft under 100 KB.');
      const draft = JSON.parse(await file.text());
      if (draft.schema !== 'taproot-referral-draft' || ![1,2].includes(draft.version) || draft.templateId !== REFERRAL_TEMPLATE_ID || !draft.data || Array.isArray(draft.data) || typeof draft.data !== 'object' || !REFERRAL_PACKAGE_OPTIONS.some(option=>option.type===(draft.documentType||'REFERRAL_PO'))) throw new Error('Choose a valid Taproot referral draft.');
      const next = initialData();
      for (const key of Object.keys(next)) {
        const value = draft.data[key];
        if (value === undefined) continue;
        if (typeof value !== 'string' || value.length > (key === 'companyAddress' ? 500 : key === 'federalId' ? 40 : 180)) throw new Error('The draft contains an invalid field.');
        if (['agreementDate', 'tentativeStartDate', 'vendorSignDate', 'taprootSignDate'].includes(key) && value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(new Date(`${value}T00:00:00`).getTime()))) throw new Error('The draft contains an invalid date.');
        next[key] = value;
      }
      if (!['PER HOUR', 'PER DAY', 'PER MONTH', 'FIXED'].includes(next.perHour) || !['15', '30', '45', '60', '90'].includes(next.net)) throw new Error('The draft contains unsupported payment options.');
      if (hasEnteredData() && !window.confirm('Replace the entered details with this draft?')) return;
      setValues(next); setDocumentType(draft.documentType||'REFERRAL_PO');setOverflow({});setSelectedVendor(''); setMessage('Draft loaded.');
    } catch (error) { setMessage(error.message || 'Unable to load the draft.'); }
  };

  const hasEnteredData = () => Boolean(values.vendorName || values.candidateName || values.clientName || values.companyAddress);
  const goTo = target => { if (!hasEnteredData() || window.confirm('Leave this form? Download a draft first to keep entered details.')) navigate(target); };
  const printDocument = async () => {
    if (!form.current.reportValidity()) return;
    if (document.fonts?.ready) await document.fonts.ready;
    const root = documentRoot.current;
    if (!root) return;
    const pages = root.querySelectorAll('.page-body');
    const overflow = overflowingPageNumbers(root, 'referral');
    if (pages.length !== selectedPackage.pages || overflow.length) {
      setGenerationError(overflow.length
        ? 'Content exceeds the margins on page ' + overflow.join(', ') + '. Review the layout before printing.'
        : 'The selected package must have ' + selectedPackage.pages + ' pages.');
      return;
    }
    setGenerationError('');
    document.body.classList.add('msa-print-mode', 'referral-print-mode');
    const removePageSize = installPrintPageSize(renderedTemplate.styleConfig);
    const cleanup = () => { removePageSize(); document.body.classList.remove('msa-print-mode', 'referral-print-mode'); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    try { window.print(); } catch { cleanup(); setMessage('The browser could not open printing.'); }
  };

  const createDocument = async () => {
    if (!form.current.reportValidity() || creating) return;
    setCreating(true); setCreated(false); setGenerationError(''); setMessage('Preparing the agreement and signing fields...');
    try {
      const generated = await generateDocumentPdf(documentRoot.current, renderedTemplate, 'referral');
      const response = await apiService.createReferralAgreement({ ...values, ...generated,
        documentType,
        contractNumber: values.contractNumber || `Taproot-${documentType==='PO'?'PO':'Ref'}-${crypto.randomUUID().slice(0,8)}`,
        templateId: baseTemplate.templateId, templateVersion: baseTemplate.version, templateName: baseTemplate.templateName,
      });
      if (!response.data?.success) throw new Error(response.data?.message || 'The referral agreement was not created.');
      setCreated(true);
      setMessage(response.data.message || 'Referral agreement created. Open the dashboard to view and sign it.');
    } catch (error) {
      const reason = error.response?.data?.message || error.message || 'The document could not be created.';
      setGenerationError(reason);
      setMessage(reason);
    } finally { setCreating(false); }
  };

  if (!canManageMSAWO) return <div className="p-8 text-center"><h1>Access Denied</h1><p>You do not have permission to manage MSA and Work Orders.</p></div>;

  const sections=FORM_SECTIONS.filter(section=>placementRequired||section.id!=='placement');
  const completedFields = sections.flatMap(section => section.keys).filter(key => String(values[key]).trim()).length;
  const requiredCount=sections.flatMap(section=>section.keys).length;
  const overflowPageNumbers=renderedTemplate.pages.filter(page=>selectedPackage.mode==='MSA_WO'||page.part===selectedPackage.mode).map((page,index)=>overflow[page.id]?index+1:null).filter(Boolean);
  const loadOriginalLayout = () => {
    templateRequest.current += 1;
    previewOverride.current = true;
    setBaseTemplate(createReferralTemplate());
    setOverflow({});
    setCreated(false);
    setGenerationError('');
    setMessage('Original referral template loaded for this document. Your details and selected package were kept.');
  };
  const resetToOriginal = () => {
    if (!window.confirm('Clear the entered details and return to the original referral template?')) return;
    loadOriginalLayout();
    setValues(initialData());
    setSelectedVendor('');
    setDocumentType('REFERRAL_PO');
    setMessage('Form cleared. The original referral template is ready.');
  };
  return <div className="referral-create-page document-workspace" data-mobile-view={mobileView}>
    <header className="document-workspace-header no-print">
      <div className="document-workspace-title"><span className="document-title-icon"><FileSignature size={24} aria-hidden="true" /></span><div><p className="document-eyebrow">Docs & Reports / Referral Agreements</p><h1>{documentType==='PO'?'New purchase order':'New referral agreement'}</h1><p>{selectedPackage.label}</p></div></div>
      <div className="document-header-actions"><button type="button" className="document-button" onClick={() => goTo('/referral-agreements')}><FileText size={16} />Referral dashboard</button><button type="button" className="document-button" onClick={() => goTo('/referral-template-editor')}><LayoutTemplate size={16} />Edit template / header image</button></div>
    </header>
    <div className="document-message no-print" role="status" aria-live="polite">{message && <><Info size={17} aria-hidden="true" /><span>{message}</span>{created && <button type="button" onClick={() => goTo('/referral-agreements')}>Open dashboard <ArrowUpRight size={15} /></button>}</>}</div>
    <fieldset className="referral-package-options no-print"><legend>Choose document package</legend><div>{REFERRAL_PACKAGE_OPTIONS.map(option=><label key={option.type} className={documentType===option.type?'is-selected':''}><input type="radio" name="referral-package" aria-label={option.label} value={option.type} checked={documentType===option.type} onChange={()=>{setDocumentType(option.type);setOverflow({});setCreated(false);}}/><span><strong>{option.label}</strong><small>{option.pages} {option.pages===1?'page':'pages'} · preview, create and send</small></span></label>)}</div><button type="button" onClick={resetToOriginal}><RotateCcw size={14}/>Reset form and template</button></fieldset>
    <div className="referral-progress no-print" aria-label="Agreement details progress">{sections.map((section,index) => {
      const done = section.keys.every(key => String(values[key]).trim());
      return <button type="button" key={section.id} className={done ? 'is-complete' : ''} onClick={() => { setMobileView('details'); requestAnimationFrame(() => document.getElementById(`referral-section-${section.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}><span>{done ? <Check size={14} /> : index + 1}</span>{section.label}<small>{done ? 'Complete' : 'Details'}</small></button>;
    })}<span className="referral-progress-count">{completedFields} of {requiredCount} required fields filled</span></div>
    <div className="referral-mobile-tabs no-print" role="tablist" aria-label="Agreement workspace"><button type="button" role="tab" aria-selected={mobileView==='details'} onClick={()=>setMobileView('details')}>Agreement details</button><button type="button" role="tab" aria-selected={mobileView==='preview'} onClick={()=>setMobileView('preview')}>Document preview</button></div>
    <div className="referral-create-layout">
      <form ref={form} className="referral-details no-print" onSubmit={event => { event.preventDefault(); createDocument(); }} aria-label="Referral agreement details">
        <div className="referral-form-intro"><span className="document-eyebrow">Agreement details</span><p>Complete the fields below. Your document updates as you type.</p><span className="document-required-hint">* Required field</span></div>
        <label className="referral-form-field referral-template-picker">Document template<select aria-label="Document template" value="referral" onChange={event => { if (event.target.value === 'msa') goTo('/create-msa-wo'); }}><option value="msa">Master Services Agreement + Work Order</option><option value="referral">Agency Referral Agreement + Purchase Order</option></select></label>
        <FormSection id="agency" number="01" title="Agency information" description="Who is referring the candidate?" icon={Building2}>
          <div className="referral-vendor-picker"><label className="referral-form-field">Saved vendor<select aria-label="Saved vendor" value={selectedVendor} disabled={vendorsLoading} onChange={chooseVendor}><option value="">{vendorsLoading ? 'Loading saved vendors...' : 'Enter details manually'}</option>{vendors.map((vendor, index) => <option key={index} value={String(index)}>{vendor.vendorName || vendor.vendorCompanyName || 'Unnamed vendor'}</option>)}</select></label><p>Select a saved vendor to fill the agency and signatory details.</p></div>
          <Field name="vendorName" label="Agency / vendor name" values={values} onChange={update} required />
          <Field name="companyAddress" label="Company address" values={values} onChange={update} required multiline />
          <Field name="vendorEmail" label="Agency email for signing" values={values} onChange={update} type="email" required />
          <Field name="agreementDate" label="Agency agreement date" values={values} onChange={update} type="date" required />
        </FormSection>
        {placementRequired&&<FormSection id="placement" number="02" title="Placement & purchase order" description="Candidate, client and commercial terms." icon={BriefcaseBusiness}>
          {Object.entries({ candidateName: 'Candidate name', jobTitle: 'Candidate role', clientName: 'Client name', clientLocation: 'Client location' }).map(([name, label]) => <Field key={name} name={name} label={label} values={values} onChange={update} required />)}
          <div className="referral-field-grid"><Field name="rate" label="Referral fee (USD)" values={values} onChange={update} type="number" required /><Field name="perHour" label="Fee basis" values={values} onChange={update}><option value="PER HOUR">Per hour</option><option value="PER DAY">Per day</option><option value="PER MONTH">Per month</option><option value="FIXED">Fixed fee</option></Field></div>
          <Field name="tentativeStartDate" label="Tentative start date" values={values} onChange={update} type="date" required />
          <Field name="net" label="Payment terms" values={values} onChange={update}>{['15', '30', '45', '60', '90'].map(value => <option key={value} value={value}>Net {value}</option>)}</Field>
        </FormSection>}
        <FormSection id="signatories" number={placementRequired?'03':'02'} title="Signatories" description="Review the people signing this agreement." icon={PenLine}>
          <div className="referral-signatory-card"><span>Taproot signatory</span><strong>Purnima Govada</strong><p>Director · Taproot Solutions Inc.</p></div>
          <Field name="authorizedSignatureName" label="Agency signatory name" values={values} onChange={update} required />
          <Field name="authorizedPersonTitle" label="Agency signatory title" values={values} onChange={update} />
          <details><summary>Optional signing dates</summary><Field name="vendorSignDate" label="Agency signing date" values={values} onChange={update} type="date" /><Field name="taprootSignDate" label="Taproot signing date" values={values} onChange={update} type="date" /><p>Leave blank until signed.</p></details>
          <details><summary>Additional agreement details</summary>{Object.entries({ state: 'State of registration', federalId: 'Federal tax ID / EIN', contractNumber: 'Contract number', typeOfServices: 'Type of services', typeOfSubcontract: 'Subcontract type' }).map(([name, label]) => <Field key={name} name={name} label={label} values={values} onChange={update} />)}</details>
        </FormSection>
        <div className="referral-submit-panel">{generationError && <div className="referral-overflow" role="alert">{generationError}</div>}<p><Send size={15} aria-hidden="true" />The selected package will be sent to the agency email above.</p><button className="document-button document-button-primary" type="submit" disabled={creating} aria-busy={creating}><Send size={16} />{creating ? 'Creating agreement...' : documentType==='PO'?'Create PO & send for signing':documentType==='REFERRAL'?'Create referral agreement & send for signing':'Create agreement & send for signing'}</button><div className="referral-draft-actions"><button type="button" onClick={saveDraft}><Download size={14} />Download draft</button><button type="button" onClick={() => fileInput.current?.click()}>Load draft<Upload size={14}/></button><button type="button" onClick={() => { if (window.confirm('Clear the entered details? Download a draft first to keep them.')) { setValues(initialData()); setSelectedVendor(''); setCreated(false); } }}><RotateCcw size={14} />Clear</button></div></div>
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={loadDraft} />
      </form>
      <section className="referral-preview" aria-label="Live document preview">
        <div className="referral-preview-toolbar no-print"><div><span className="document-eyebrow">Document preview</span><strong>{selectedPackage.label}</strong><p>{selectedPackage.pages} {selectedPackage.pages===1?'page':'pages'} · Version {baseTemplate.version} <span className={`document-status-badge ${baseTemplate.status==='ACTIVE'?'is-signed':'is-pending'}`}>{baseTemplate.status==='ACTIVE'?'Published':'Word layout'}</span></p></div><div className="document-preview-actions"><button type="button" className="document-icon-button" title="Reload published template" aria-label="Reload published template" onClick={reloadTemplate}><RotateCcw size={16}/></button><button type="button" disabled={creating} onClick={loadOriginalLayout}>Use original layout</button><button type="button" onClick={async () => { try { await downloadWordTemplate('referral', renderedTemplate, true); } catch (error) { setMessage(error.response?.data?.message || error.message); } }}><Download size={15}/>Download filled DOCX</button><button type="button" onClick={printDocument}><FileText size={15}/>Print / save PDF</button></div></div>
        <DocumentPreviewToolbar viewportRef={documentRoot} pageCount={selectedPackage.pages} pageWidth={renderedTemplate.styleConfig.pageWidth || 215.9} />
        <div className="referral-preview-scroll" ref={documentRoot}><MSATemplatePages template={renderedTemplate} editMode={false} onOverflowChange={handleOverflow} /></div>
        {overflowPageNumbers.length>0 && <div className="no-print referral-overflow" role="alert">Page overflow detected on {overflowPageNumbers.length===1?'page':'pages'} {overflowPageNumbers.join(', ')}. Review the page settings before generating. <button type="button" disabled={creating} onClick={loadOriginalLayout}>Use original layout and keep details</button></div>}
        <p className="no-print referral-template-hint"><Info size={14} aria-hidden="true"/> Review the selected {selectedPackage.pages}-page package before sending. Use the original layout to return to the settings used for the first signed agreements.</p>
      </section>
    </div>
  </div>;
};

export default CreateReferralAgreementPage;
