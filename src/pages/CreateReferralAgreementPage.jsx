import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { apiService } from '../api/apiService';

// This additional template uses the supplied December 2026 agreement. Its
// eight-page printable package does not call the seven-page MSA signing API.
const CreateReferralAgreementPage = () => {
  const { user } = useAuth();
  const { canManageMSAWO = false } = usePermissions();
  const navigate = useNavigate();
  const frame = useRef(null);
  const [height, setHeight] = useState(2100);
  const [vendorState, setVendorState] = useState({ vendors: [], vendorError: '' });

  useEffect(() => {
    if (!canManageMSAWO || !user?.userIdentifier) return undefined;
    let cancelled = false;
    const loadVendors = async () => {
      try {
        const vendors = [];
        const seen = new Set();
        let token = null;
        do {
          const response = await apiService.getMSAWOVendorCompanies(user.userIdentifier, 100, token);
          if (cancelled) return;
          if (!response.data?.success) throw new Error('Vendor companies could not be loaded. Enter the agency details manually.');
          vendors.push(...(Array.isArray(response.data.companies) ? response.data.companies : []));
          token = response.data.continuationToken || response.data.nextContinuationToken || null;
          if (token) {
            const key = JSON.stringify(token);
            if (seen.has(key) || seen.size >= 50) throw new Error('Vendor list could not be completed. Enter the agency details manually.');
            seen.add(key);
          }
        } while (token);
        setVendorState({ vendors, vendorError: '' });
      } catch {
        if (!cancelled) setVendorState({ vendors: [], vendorError: 'Saved vendors are unavailable. You can enter the agency details manually.' });
      }
    };
    loadVendors();
    return () => { cancelled = true; };
  }, [canManageMSAWO, user?.userIdentifier]);

  useEffect(() => {
    const onMessage = event => {
      if (!canManageMSAWO || event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === 'taproot-referral:ready') {
        frame.current.contentWindow.postMessage({ type: 'taproot-referral:init', ...vendorState }, window.location.origin);
      } else if (event.data?.type === 'taproot-referral:height' && Number.isFinite(event.data.height)) {
        setHeight(Math.max(600, Math.min(6000, Math.ceil(event.data.height))));
      } else if (event.data?.type === 'taproot-referral:navigate' && event.data.target === 'msa') {
        navigate('/create-msa-wo');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [canManageMSAWO, navigate, vendorState]);

  useEffect(() => {
    if (canManageMSAWO) frame.current?.contentWindow?.postMessage({ type: 'taproot-referral:init', ...vendorState }, window.location.origin);
  }, [canManageMSAWO, vendorState]);

  if (!canManageMSAWO) {
    return <div className="text-center text-gray-500 p-10 bg-white rounded-xl border"><h1 className="text-lg font-medium">Access Denied</h1><p className="mt-2 text-sm">You do not have permission to manage MSA and Work Orders.</p></div>;
  }

  return <iframe
    ref={frame}
    src={`${import.meta.env.BASE_URL}referral-agreement.html`}
    title="Agency Referral Agreement and Purchase Order"
    style={{ width: '100%', height, border: 0, display: 'block', borderRadius: 12 }}
    onLoad={() => frame.current?.contentWindow?.postMessage({ type: 'taproot-referral:init', ...vendorState }, window.location.origin)}
  />;
};

export default CreateReferralAgreementPage;
