// src/pages/CreateReferralAgreementPage.jsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  FileSignature,
  Info,
  LayoutTemplate,
  Printer,
  RotateCcw,
  Save,
  Send,
} from 'lucide-react';
import { apiService } from '../api/apiService';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import MSATemplatePages from '../components/msa-wo/MSATemplatePages';
import DocumentPreviewToolbar from '../components/msa-wo/DocumentPreviewToolbar';
import { fetchPublishedTemplate } from '../components/msa-wo/documentTemplateClient';
import { loadPublishedTemplateForKind } from '../components/msa-wo/templateRegistry';
import { REFERRAL_PACKAGE_OPTIONS } from '../components/msa-wo/ReferralTemplateDefinition';
import { DEFAULT_DOCUMENT_DATA } from '../components/msa-wo/MSATemplateDefinition';
import { generateDocumentPdf } from '../components/msa-wo/documentPdf';
import { installPrintPageSize } from '../components/msa-wo/printPageSize';
import '../components/msa-wo/MSADocumentStyles.css';
import '../components/msa-wo/DocumentWorkspace.css';

const DRAFT_STORAGE_KEY = 'vms2_referral_agreement_create_draft_v1';

const formatLongDate = (value) => {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  }
  return value;
};

const todayIso = () => new Date().toISOString().split('T')[0];

const createInitialForm = () => ({
  vendorName: '',
  companyAddress: '',
  vendorEmail: '',
  authorizedSignatureName: '',
  authorizedPersonTitle: '',
  state: '',
  federalId: '',
  agreementDate: todayIso(),
  CONTRACT_NUMBER: `REF-${String(Date.now()).slice(-6)}`,
  clientName: '',
  clientLocation: '',
  candidateName: '',
  jobTitle: '',
  tentativeStartDate: '',
  rate: '',
  perHour: 'PER HOUR',
  net: '30',
  vendorSignDate: '',
  taprootSignDate: '',
});

const CreateReferralAgreementPage = () => {
  const { user } = useAuth();
  const { canManageMSAWO = false } = usePermissions();
  const navigate = useNavigate();

  const [template, setTemplate] = useState(() =>
    loadPublishedTemplateForKind('referral')
  );
  const [templateLoading, setTemplateLoading] = useState(true);
  const [packageMode, setPackageMode] = useState('MSA_WO');
  const [formData, setFormData] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || 'null');
      return saved ? { ...createInitialForm(), ...saved } : createInitialForm();
    } catch {
      return createInitialForm();
    }
  });

  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [overflowPages, setOverflowPages] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [mobileView, setMobileView] = useState('details');

  const previewScrollRef = useRef(null);
  const previewRootRef = useRef(null);

  const selectedPackage = useMemo(
    () =>
      REFERRAL_PACKAGE_OPTIONS.find((opt) => opt.value === packageMode) ||
      REFERRAL_PACKAGE_OPTIONS[0],
    [packageMode]
  );

  const includesPurchaseOrder = packageMode === 'MSA_WO' || packageMode === 'WO';

  // Load latest ACTIVE Referral template from server
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const active = await fetchPublishedTemplate('referral');
        if (!cancelled && active) {
          setTemplate(active);
        }
      } catch {
        // Falls back to local published/master template
      } finally {
        if (!cancelled) setTemplateLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Optional: load saved vendor/agency directory if available in apiService
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loader =
          apiService.getMSAWOVendors || apiService.getVendorCompanies;
        if (!loader) return;
        const response = await loader();
        const list = response?.data?.data || response?.data?.vendors || [];
        if (!cancelled && Array.isArray(list)) {
          setVendors(list);
        }
      } catch {
        // Non-blocking: user can still type agency details manually
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleVendorSelect = (vendorKey) => {
    setSelectedVendorId(vendorKey);
    if (!vendorKey) return;
    const found = vendors.find(
      (v) => (v.rowKey || v.id || v.vendorName) === vendorKey
    );
    if (!found) return;
    setFormData((prev) => ({
      ...prev,
      vendorName: found.vendorName || prev.vendorName,
      companyAddress: found.companyAddress || prev.companyAddress,
      vendorEmail: found.vendorEmail || prev.vendorEmail,
      authorizedSignatureName:
        found.authorizedSignatureName || prev.authorizedSignatureName,
      authorizedPersonTitle:
        found.authorizedPersonTitle || prev.authorizedPersonTitle,
      state: found.state || prev.state,
      federalId: found.federalId || prev.federalId,
    }));
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const resolvedDocumentData = useMemo(() => {
    const base = {
      ...DEFAULT_DOCUMENT_DATA,
      ...(template?.documentData || {}),
    };
    return {
      ...base,
      ...formData,
      CURRENT_DATE:
        formatLongDate(formData.agreementDate) || base.CURRENT_DATE,
      agreementDate:
        formatLongDate(formData.agreementDate) || base.agreementDate,
      tentativeStartDate: formData.tentativeStartDate
        ? formatLongDate(formData.tentativeStartDate)
        : base.tentativeStartDate,
      vendorName: formData.vendorName.trim() || base.vendorName,
      companyAddress: formData.companyAddress.trim() || base.companyAddress,
      vendorEmail: formData.vendorEmail.trim() || base.vendorEmail,
      authorizedSignatureName:
        formData.authorizedSignatureName.trim() ||
        base.authorizedSignatureName,
      authorizedPersonTitle:
        formData.authorizedPersonTitle.trim() || base.authorizedPersonTitle,
      clientName: formData.clientName.trim() || base.clientName,
      clientLocation: formData.clientLocation.trim() || base.clientLocation,
      candidateName: formData.candidateName.trim() || base.candidateName,
      jobTitle: formData.jobTitle.trim() || base.jobTitle,
      rate: formData.rate.trim() || base.rate,
      perHour: formData.perHour || base.perHour,
      net: formData.net || base.net,
      vendorSignDate: formatLongDate(formData.vendorSignDate),
      taprootSignDate: formatLongDate(formData.taprootSignDate),
    };
  }, [formData, template]);

  const previewTemplate = useMemo(
    () => ({
      ...template,
      packageMode,
      documentData: resolvedDocumentData,
    }),
    [template, packageMode, resolvedDocumentData]
  );

  const visiblePages = useMemo(
    () =>
      (template?.pages || []).filter((page) => {
        if (packageMode === 'MSA') return page.part === 'MSA';
        if (packageMode === 'WO') return page.part === 'WO';
        return true;
      }),
    [template, packageMode]
  );

  const handleOverflow = useCallback((pageId, overflowing) => {
    setOverflowPages((prev) => {
      if (prev[pageId] === overflowing) return prev;
      return { ...prev, [pageId]: overflowing };
    });
  }, []);

  const overflowList = useMemo(
    () =>
      Object.entries(overflowPages)
        .filter(
          ([pageId, isOver]) =>
            isOver && visiblePages.some((p) => p.id === pageId)
        )
        .map(([pageId]) => pageId),
    [overflowPages, visiblePages]
  );

  const agencySectionComplete = Boolean(
    formData.vendorName.trim() &&
      formData.companyAddress.trim() &&
      formData.vendorEmail.trim() &&
      formData.authorizedSignatureName.trim() &&
      formData.authorizedPersonTitle.trim()
  );

  const agreementSectionComplete = Boolean(
    formData.agreementDate &&
      (!includesPurchaseOrder ||
        (formData.clientName.trim() &&
          formData.clientLocation.trim() &&
          formData.candidateName.trim() &&
          formData.jobTitle.trim() &&
          formData.tentativeStartDate &&
          formData.rate.trim()))
  );

  const completedSteps =
    (agencySectionComplete ? 1 : 0) + (agreementSectionComplete ? 1 : 0);

  const validateForm = () => {
    if (!formData.vendorName.trim()) return 'Enter the Agency company name.';
    if (!formData.companyAddress.trim()) return 'Enter the Agency address.';
    if (!formData.vendorEmail.trim()) return 'Enter the Agency email address.';
    if (!formData.authorizedSignatureName.trim()) {
      return 'Enter the Agency authorized signatory name.';
    }
    if (!formData.authorizedPersonTitle.trim()) {
      return 'Enter the Agency authorized signatory title.';
    }
    if (!formData.agreementDate) return 'Select the Agency Agreement date.';

    if (includesPurchaseOrder) {
      if (!formData.clientName.trim()) return 'Enter the Client name.';
      if (!formData.clientLocation.trim()) return 'Enter the Client location.';
      if (!formData.candidateName.trim()) return 'Enter the Candidate name.';
      if (!formData.jobTitle.trim()) return 'Enter the Candidate role / job title.';
      if (!formData.tentativeStartDate) {
        return 'Select the tentative start date.';
      }
      if (!formData.rate.trim() || Number.isNaN(Number(formData.rate))) {
        return 'Enter a valid numeric referral fee rate.';
      }
    }

    if (overflowList.length > 0) {
      return `Page overflow detected on ${overflowList.join(', ')}. Shorten long text or adjust the template before sending.`;
    }

    return '';
  };

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ ...formData, packageMode })
      );
      setMessage('Form draft saved locally in this browser.');
    } catch {
      setError('Unable to save draft locally.');
    }
  };

  const handleResetForm = () => {
    if (!window.confirm('Clear all entered details and start fresh?')) return;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setFormData(createInitialForm());
    setSelectedVendorId('');
    setPackageMode('MSA_WO');
    setError('');
    setMessage('Form cleared.');
  };

  const handleDownloadPreviewPdf = async () => {
    setError('');
    setDownloading(true);
    try {
      const { pdfBase64 } = await generateDocumentPdf(
        previewRootRef.current,
        previewTemplate,
        'referral',
        { packageMode }
      );
      const bytes = Uint8Array.from(atob(pdfBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(
        new Blob([bytes], { type: 'application/pdf' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `${(formData.vendorName || 'Referral').replace(/[^a-z0-9-_]+/gi, '_')}_${selectedPackage.documentType}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || 'Unable to generate PDF preview.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintPreview = () => {
    const removePageSize = installPrintPageSize(previewTemplate.styleConfig);
    document.body.classList.add('referral-print-mode', 'document-letter-print');
    const cleanup = () => {
      removePageSize();
      document.body.classList.remove(
        'referral-print-mode',
        'document-letter-print'
      );
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canManageMSAWO || submitting) return;

    setError('');
    setMessage('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const { pdfBase64, signaturePlacementManifest } =
        await generateDocumentPdf(
          previewRootRef.current,
          previewTemplate,
          'referral',
          { packageMode }
        );

      const payload = {
        ...resolvedDocumentData,
        packageMode,
        documentType: selectedPackage.documentType,
        templateId: template.templateId,
        templateVersion: template.version,
        pdfBase64,
        signaturePlacementManifest,
        authenticatedUsername: user?.userIdentifier || '',
      };

      const response = await apiService.createReferralAgreement(payload);
      if (!response?.data?.success) {
        throw new Error(
          response?.data?.message ||
            'The referral agreement could not be generated and sent.'
        );
      }

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate('/referral-agreements');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to generate and send the referral agreement.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!canManageMSAWO) {
    return (
      <div className="p-8 text-center">
        You do not have permission to create Referral Agreements.
      </div>
    );
  }

  return (
    <div
      className="referral-create-page document-workspace"
      data-mobile-view={mobileView}
    >
      <header className="document-workspace-header">
        <div className="document-workspace-title">
          <span className="document-title-icon">
            <FileSignature size={24} />
          </span>
          <div>
            <p className="document-eyebrow">
              Docs & Reports / Referral Agreements
            </p>
            <h1>Create Referral Agreement</h1>
            <p>
              Choose a document package, fill in agency and placement details,
              and send for electronic signature.
            </p>
          </div>
        </div>

        <div className="document-header-actions">
          <button
            type="button"
            onClick={() => navigate('/referral-agreements')}
          >
            <ArrowLeft size={16} />
            Back to agreements
          </button>
          <button
            type="button"
            onClick={() => navigate('/referral-template-editor')}
          >
            <LayoutTemplate size={16} />
            Template editor
          </button>
        </div>
      </header>

      {error && (
        <div
          className="document-message document-message-error"
          role="alert"
        >
          <Info size={17} />
          <span>{error}</span>
        </div>
      )}

      {message && (
        <div className="document-message" role="status" aria-live="polite">
          <Info size={17} />
          <span>{message}</span>
        </div>
      )}

      <div className="referral-progress" aria-label="Form completion progress">
        <button
          type="button"
          className={agencySectionComplete ? 'is-complete' : ''}
          onClick={() => {
            setMobileView('details');
            document
              .getElementById('referral-section-agency')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span>{agencySectionComplete ? <CheckCircle2 size={15} /> : '1'}</span>
          Agency & Signatory
          <small>{agencySectionComplete ? 'Complete' : 'Required'}</small>
        </button>

        <button
          type="button"
          className={agreementSectionComplete ? 'is-complete' : ''}
          onClick={() => {
            setMobileView('details');
            document
              .getElementById('referral-section-po')
              ?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <span>
            {agreementSectionComplete ? <CheckCircle2 size={15} /> : '2'}
          </span>
          {includesPurchaseOrder ? 'Agreement & PO' : 'Agreement Date'}
          <small>{agreementSectionComplete ? 'Complete' : 'Required'}</small>
        </button>

        <span className="referral-progress-count">
          {completedSteps} of 2 sections ready · {selectedPackage.pageCount}{' '}
          {selectedPackage.pageCount === 1 ? 'page' : 'pages'}
        </span>
      </div>

      <div className="referral-mobile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'details'}
          onClick={() => setMobileView('details')}
        >
          Agreement Details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === 'preview'}
          onClick={() => setMobileView('preview')}
        >
          Live Preview ({visiblePages.length})
        </button>
      </div>

      <div className="referral-create-layout">
        <form
          className="referral-details"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="referral-form-intro">
            <p>
              Select which document package to generate, complete the fields
              below, and review the live preview before sending.
            </p>
            <span className="document-required-hint">
              Fields marked * are required for the selected package.
            </span>
          </div>

          {/* 3-OPTION PACKAGE SELECTOR */}
          <div className="referral-template-picker">
            <label className="referral-form-field">
              <span>Document Option *</span>
              <select
                aria-label="Document Option"
                value={packageMode}
                onChange={(event) => {
                  setPackageMode(event.target.value);
                  setError('');
                }}
              >
                {REFERRAL_PACKAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="editor-muted">{selectedPackage.description}</p>
          </div>

          {/* SECTION 1: AGENCY & SIGNATORY */}
          <section
            id="referral-section-agency"
            className="referral-form-section"
          >
            <div className="referral-section-heading">
              <span className="referral-section-icon">
                <Building2 size={17} />
              </span>
              <div>
                <h2>Agency & Authorized Signatory</h2>
                <p>
                  Recipient agency details and the authorized person who will
                  receive the signing link.
                </p>
              </div>
            </div>

            {vendors.length > 0 && (
              <div className="referral-vendor-picker">
                <label className="referral-form-field">
                  <span>Prefill from Saved Agency / Vendor</span>
                  <select
                    value={selectedVendorId}
                    onChange={(event) => handleVendorSelect(event.target.value)}
                  >
                    <option value="">Enter agency details manually...</option>
                    {vendors.map((vendor) => {
                      const key =
                        vendor.rowKey || vendor.id || vendor.vendorName;
                      return (
                        <option key={key} value={key}>
                          {vendor.vendorName}
                        </option>
                      );
                    })}
                  </select>
                </label>
                <p>
                  Selecting a saved record populates the agency fields below;
                  you can still edit any value for this agreement.
                </p>
              </div>
            )}

            <label className="referral-form-field">
              <span>Agency Legal Name *</span>
              <input
                type="text"
                name="vendorName"
                value={formData.vendorName}
                onChange={handleChange}
                placeholder="e.g., Acme Staffing Solutions LLC"
                required
              />
            </label>

            <label className="referral-form-field">
              <span>Agency Office Address *</span>
              <textarea
                name="companyAddress"
                rows={2}
                value={formData.companyAddress}
                onChange={handleChange}
                placeholder="Street, Suite, City, State, ZIP"
                required
              />
            </label>

            <label className="referral-form-field">
              <span>Agency Signatory Email *</span>
              <input
                type="email"
                name="vendorEmail"
                value={formData.vendorEmail}
                onChange={handleChange}
                placeholder="contracts@agency.com"
                required
              />
            </label>

            <div className="referral-field-grid">
              <label className="referral-form-field">
                <span>Authorized Signatory Name *</span>
                <input
                  type="text"
                  name="authorizedSignatureName"
                  value={formData.authorizedSignatureName}
                  onChange={handleChange}
                  placeholder="Full name"
                  required
                />
              </label>

              <label className="referral-form-field">
                <span>Signatory Title *</span>
                <input
                  type="text"
                  name="authorizedPersonTitle"
                  value={formData.authorizedPersonTitle}
                  onChange={handleChange}
                  placeholder="e.g., President / Director"
                  required
                />
              </label>
            </div>

            <div className="referral-signatory-card">
              <span>Taproot Counter-Signatory</span>
              <strong>Purnima Govada · Director</strong>
              <p>Taproot Solutions Inc · Austin, TX</p>
            </div>
          </section>

          {/* SECTION 2: AGREEMENT DATE & PURCHASE ORDER */}
          <section id="referral-section-po" className="referral-form-section">
            <div className="referral-section-heading">
              <span className="referral-section-icon">
                <Briefcase size={17} />
              </span>
              <div>
                <h2>
                  {includesPurchaseOrder
                    ? 'Agreement & Purchase Order Terms'
                    : 'Agency Agreement Effective Date'}
                </h2>
                <p>
                  {includesPurchaseOrder
                    ? 'Effective agreement date, referred candidate, client, and referral fee terms.'
                    : 'Effective date for the standalone Agency Referral Agreement.'}
                </p>
              </div>
            </div>

            <div className="referral-field-grid">
              <label className="referral-form-field">
                <span>Agency Agreement Date *</span>
                <input
                  type="date"
                  name="agreementDate"
                  value={formData.agreementDate}
                  onChange={handleChange}
                  required
                />
              </label>

              {includesPurchaseOrder && (
                <label className="referral-form-field">
                  <span>Contract / PO Reference</span>
                  <input
                    type="text"
                    name="CONTRACT_NUMBER"
                    value={formData.CONTRACT_NUMBER}
                    onChange={handleChange}
                    placeholder="REF-10001"
                  />
                </label>
              )}
            </div>

            {includesPurchaseOrder && (
              <>
                <div className="referral-field-grid">
                  <label className="referral-form-field">
                    <span>Client Name *</span>
                    <input
                      type="text"
                      name="clientName"
                      value={formData.clientName}
                      onChange={handleChange}
                      placeholder="Client organization"
                      required
                    />
                  </label>

                  <label className="referral-form-field">
                    <span>Client Location *</span>
                    <input
                      type="text"
                      name="clientLocation"
                      value={formData.clientLocation}
                      onChange={handleChange}
                      placeholder="City, State or Remote"
                      required
                    />
                  </label>
                </div>

                <div className="referral-field-grid">
                  <label className="referral-form-field">
                    <span>Candidate Name *</span>
                    <input
                      type="text"
                      name="candidateName"
                      value={formData.candidateName}
                      onChange={handleChange}
                      placeholder="Referred consultant full name"
                      required
                    />
                  </label>

                  <label className="referral-form-field">
                    <span>Candidate Role *</span>
                    <input
                      type="text"
                      name="jobTitle"
                      value={formData.jobTitle}
                      onChange={handleChange}
                      placeholder="e.g., Senior Java Developer"
                      required
                    />
                  </label>
                </div>

                <div className="referral-field-grid">
                  <label className="referral-form-field">
                    <span>Referral Fee ($) *</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="rate"
                      value={formData.rate}
                      onChange={handleChange}
                      placeholder="e.g., 10.00"
                      required
                    />
                  </label>

                  <label className="referral-form-field">
                    <span>Rate Unit *</span>
                    <select
                      name="perHour"
                      value={formData.perHour}
                      onChange={handleChange}
                    >
                      <option value="PER HOUR">PER HOUR</option>
                      <option value="PER DAY">PER DAY</option>
                      <option value="PER MONTH">PER MONTH</option>
                      <option value="ONE TIME">ONE TIME</option>
                    </select>
                  </label>
                </div>

                <div className="referral-field-grid">
                  <label className="referral-form-field">
                    <span>Tentative Start Date *</span>
                    <input
                      type="date"
                      name="tentativeStartDate"
                      value={formData.tentativeStartDate}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label className="referral-form-field">
                    <span>Payment Terms (Net Days) *</span>
                    <select
                      name="net"
                      value={formData.net}
                      onChange={handleChange}
                    >
                      <option value="15">Net-15</option>
                      <option value="30">Net-30</option>
                      <option value="45">Net-45</option>
                      <option value="60">Net-60</option>
                    </select>
                  </label>
                </div>
              </>
            )}

            <details>
              <summary>Optional Pre-filled Signing Dates</summary>
              <div className="referral-field-grid">
                <label className="referral-form-field">
                  <span>Agency Signing Date</span>
                  <input
                    type="date"
                    name="vendorSignDate"
                    value={formData.vendorSignDate}
                    onChange={handleChange}
                  />
                </label>
                <label className="referral-form-field">
                  <span>Taproot Signing Date</span>
                  <input
                    type="date"
                    name="taprootSignDate"
                    value={formData.taprootSignDate}
                    onChange={handleChange}
                  />
                </label>
              </div>
            </details>
          </section>

          {/* SUBMIT PANEL */}
          <div className="referral-submit-panel">
            <p>
              <Info size={14} />
              <span>
                Generates a {selectedPackage.pageCount}-page PDF (
                <strong>{selectedPackage.label}</strong>) and emails a secure
                e-signature link to{' '}
                <strong>{formData.vendorEmail || 'the agency'}</strong>.
              </span>
            </p>

            <button
              type="submit"
              className="document-button-primary"
              disabled={submitting || templateLoading || overflowList.length > 0}
            >
              <Send size={15} />
              {submitting
                ? 'Generating & Sending...'
                : `Generate & Send (${selectedPackage.label.replace(/^\d+\)\s*/, '')})`}
            </button>

            <div className="referral-draft-actions">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSaveDraft}
              >
                <Save size={13} />
                Save draft
              </button>
              <button
                type="button"
                disabled={submitting || downloading}
                onClick={handleDownloadPreviewPdf}
              >
                <Download size={13} />
                {downloading ? 'Preparing PDF...' : 'Download PDF'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResetForm}
              >
                <RotateCcw size={13} />
                Clear form
              </button>
            </div>
          </div>
        </form>

        {/* LIVE DOCUMENT PREVIEW */}
        <aside className="referral-preview" aria-label="Document preview">
          <div className="referral-preview-toolbar">
            <div>
              <strong>
                {selectedPackage.label} · {visiblePages.length}{' '}
                {visiblePages.length === 1 ? 'Page' : 'Pages'}
              </strong>
              <p>
                Template: {template.templateName} (v{template.version})
              </p>
            </div>

            <div className="document-preview-actions">
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownloadPreviewPdf}
              >
                <Download size={14} />
                {downloading ? 'Generating...' : 'Export PDF'}
              </button>
              <button type="button" onClick={handlePrintPreview}>
                <Printer size={14} />
                Print
              </button>
            </div>
          </div>

          <DocumentPreviewToolbar
            viewportRef={previewScrollRef}
            pageCount={visiblePages.length}
            pageWidth={template.styleConfig?.pageWidth || 215.9}
          />

          <div className="referral-preview-scroll" ref={previewScrollRef}>
            <div ref={previewRootRef}>
              <MSATemplatePages
                template={previewTemplate}
                packageMode={packageMode}
                onOverflowChange={handleOverflow}
              />
            </div>
          </div>

          {overflowList.length > 0 && (
            <div className="referral-overflow" role="alert">
              Page overflow detected on {overflowList.join(', ')}. Reduce text
              length or adjust spacing in the Template Editor before sending.
            </div>
          )}

          <p className="referral-template-hint">
            <Info size={14} />
            <span>
              Signature capture boxes are automatically mapped onto the final
              signing page{visiblePages.length > 1 ? 's' : ''} when generated.
            </span>
          </p>
        </aside>
      </div>
    </div>
  );
};

export default CreateReferralAgreementPage;