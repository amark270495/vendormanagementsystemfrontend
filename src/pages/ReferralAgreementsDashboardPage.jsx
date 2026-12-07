import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../api/apiService';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import Modal from '../components/Modal';

const ReferralAgreementsDashboardPage = () => {
  const { user } = useAuth();
  const { canManageMSAWO = false } = usePermissions();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');
  const [filter, setFilter] = useState('');
  const [preview, setPreview] = useState(null);
  const load = useCallback(async () => {
    if (!canManageMSAWO) return;
    setLoading(true);
    try {
      const rows = [], seen = new Set(); let token = null;
      do {
        const response = await apiService.getReferralAgreements(token);
        if (!response.data?.success) throw new Error(response.data?.message || 'Referral agreements could not be loaded.');
        rows.push(...(response.data.data || [])); token = response.data.continuationToken || null;
        if (token) { const key=JSON.stringify(token); if(seen.has(key)||seen.size>=100)throw new Error('The agreement list could not be completed.');seen.add(key); }
      } while(token);
      setDocuments([...new Map(rows.map(row=>[row.rowKey,row])).values()].sort((a,b)=>String(b.submittedOn).localeCompare(String(a.submittedOn))));
    } catch(error){setMessage(error.response?.data?.message||error.message);}
    finally{setLoading(false);}
  }, [canManageMSAWO]);
  useEffect(()=>{load();},[load]);
  const action = async (row, type) => {
    if (type==='delete'&&!window.confirm('Delete this unsigned referral agreement?'))return;
    setBusy(row.rowKey);setMessage('');
    try{
      if(type==='view'){
        const response=await apiService.getMSADocumentUrl(row.partitionKey,row.rowKey,user.userIdentifier);
        const url=response.data?.documentUrl||response.data?.pdfUrl;
        if(!response.data?.success||!url)throw new Error(response.data?.message||'The document could not be loaded.');
        setPreview({url,title:row.contractNumber||'Referral Agreement'});
      }else{
        const response=type==='delete'?await apiService.deleteReferralAgreement(row.partitionKey,row.rowKey):await apiService.resendReferralAgreement(row.partitionKey,row.rowKey);
        if(!response.data?.success)throw new Error(response.data?.message||'The operation failed.');
        setMessage(response.data.message||'Agreement updated.');await load();
      }
    }catch(error){setMessage(error.response?.data?.message||error.message);}finally{setBusy('');}
  };
  if(!canManageMSAWO)return <div className="p-8 text-center">You do not have permission to manage Referral Agreements.</div>;
  const visible=documents.filter(row=>[row.vendorName,row.candidateName,row.clientName,row.contractNumber,row.status].some(value=>String(value||'').toLowerCase().includes(filter.toLowerCase())));
  return <div className="referral-create-page">
    <div className="referral-page-toolbar"><div><h1>Referral Agreements</h1><p>Agency referral agreements and purchase orders.</p></div><button onClick={()=>navigate('/create-referral-agreement')}>Create agreement</button><button onClick={()=>navigate('/referral-template-editor')}>Template editor</button><button onClick={load} disabled={loading}>Refresh</button></div>
    <label className="referral-form-field">Search agreements<input value={filter} onChange={event=>setFilter(event.target.value)} placeholder="Agency, candidate, client, contract or status"/></label>
    <p role="status">{message}</p>
    {loading?<p>Loading agreements...</p>:<div className="overflow-x-auto bg-white rounded-xl border"><table className="w-full text-sm text-left"><thead><tr>{['Agency','Candidate','Client','Contract','Status','Actions'].map(label=><th key={label} className="p-3">{label}</th>)}</tr></thead><tbody>{visible.map(row=><tr key={row.rowKey} className="border-t"><td className="p-3">{row.vendorName}</td><td className="p-3">{row.candidateName}</td><td className="p-3">{row.clientName}</td><td className="p-3">{row.contractNumber}</td><td className="p-3">{row.status}</td><td className="p-3"><div className="flex flex-wrap gap-2"><button disabled={!!busy} onClick={()=>action(row,'view')}>View PDF</button><button disabled={!!busy||row.status==='Fully Signed'} onClick={()=>navigate(`/referral-sign?token=${encodeURIComponent(row.rowKey)}`)}>Taproot signing</button><button disabled={!!busy||row.status==='Fully Signed'} onClick={()=>action(row,'resend')}>Resend email</button><button disabled={!!busy||!['Pending','Document Ready'].includes(row.status)} onClick={()=>action(row,'delete')}>Delete unsigned</button></div></td></tr>)}</tbody></table>{!visible.length&&<p className="p-5">No referral agreements found.</p>}</div>}
    <Modal isOpen={!!preview} onClose={()=>setPreview(null)} title={preview?.title||'Referral Agreement'} size="5xl">{preview&&<iframe className="w-full h-[80vh]" src={preview.url} title={preview.title}/>}</Modal>
  </div>;
};
export default ReferralAgreementsDashboardPage;
