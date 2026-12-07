import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../api/apiService';
import { useAuth } from '../context/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import Modal from '../components/Modal';
import Dropdown from '../components/Dropdown';
import { ArrowRight, CheckCheck, ChevronLeft, ChevronRight, Clock3, FileSignature, FileText, Info, LayoutTemplate, Mail, MoreHorizontal, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import '../components/msa-wo/DocumentWorkspace.css';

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
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [loadError, setLoadError] = useState('');
  const load = useCallback(async () => {
    if (!canManageMSAWO) return;
    setLoading(true); setLoadError('');
    try {
      const rows = [], seen = new Set(); let token = null;
      do {
        const response = await apiService.getReferralAgreements(token);
        if (!response.data?.success) throw new Error(response.data?.message || 'Referral agreements could not be loaded.');
        rows.push(...(response.data.data || [])); token = response.data.continuationToken || null;
        if (token) { const key=JSON.stringify(token); if(seen.has(key)||seen.size>=100)throw new Error('The agreement list could not be completed.');seen.add(key); }
      } while(token);
      setDocuments([...new Map(rows.map(row=>[row.rowKey,row])).values()].sort((a,b)=>String(b.submittedOn).localeCompare(String(a.submittedOn))));
    } catch(error){setLoadError(error.response?.data?.message||error.message);}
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
  const visible=documents.filter(row=>(statusFilter==='all'||(statusFilter==='signed'?row.status==='Fully Signed':row.status!=='Fully Signed'))&&[row.vendorName,row.candidateName,row.clientName,row.contractNumber,row.status].some(value=>String(value||'').toLowerCase().includes(filter.trim().toLowerCase())));
  const pageCount=Math.max(1,Math.ceil(visible.length/20)), currentPage=Math.min(page,pageCount), displayed=visible.slice((currentPage-1)*20,currentPage*20);
  const signed=documents.filter(row=>row.status==='Fully Signed').length;
  const chooseStatus=value=>{setStatusFilter(value);setPage(1);};
  const clearFilters=()=>{setFilter('');setStatusFilter('all');setPage(1);};
  return <div className="referral-create-page document-workspace referral-dashboard">
    <header className="document-workspace-header"><div className="document-workspace-title"><span className="document-title-icon"><FileSignature size={24}/></span><div><p className="document-eyebrow">Docs & Reports / Agreements</p><h1>Referral Agreements</h1><p>Manage agency agreements, purchase orders and signatures in one place.</p></div></div><div className="document-header-actions"><button className="document-button" type="button" onClick={()=>navigate('/referral-template-editor')}><LayoutTemplate size={16}/>Template editor</button><button className="document-button document-button-primary" type="button" onClick={()=>navigate('/create-referral-agreement')}><Plus size={17}/>Create agreement</button></div></header>
    <div className="document-message" role="status" aria-live="polite">{message&&<><Info size={17}/><span>{message}</span></>}</div>
    {loadError&&<div className="document-message document-message-error" role="alert"><Info size={17}/><span>{loadError}</span><button type="button" disabled={loading} onClick={load}>Try again</button></div>}
    <div className="referral-summary-grid" aria-label="Agreement status summary">{[{key:'all',label:'All agreements',count:documents.length,icon:FileText,description:'Agency agreement + purchase order'},{key:'pending',label:'Awaiting signatures',count:documents.length-signed,icon:Clock3,description:'Agreements still in progress'},{key:'signed',label:'Fully signed',count:signed,icon:CheckCheck,description:'Completed by both parties'}].map(({key,label,count,icon,description})=><button type="button" className={`referral-summary-card ${statusFilter===key?'is-selected':''}`} key={key} aria-pressed={statusFilter===key} onClick={()=>chooseStatus(key)}><div><span>{label}</span><strong>{loading?'—':count}</strong><p>{description}</p></div><span className={`referral-summary-icon ${key}`}>{React.createElement(icon,{size:21})}</span></button>)}</div>
    <section className="referral-records" aria-label="Referral agreements list">
      <div className="referral-records-toolbar"><div><h2>Agreement library</h2><p>{loading?'Loading your agreements...':`${visible.length} ${visible.length===1?'agreement':'agreements'}${statusFilter==='all'?'':statusFilter==='signed'?' · fully signed':' · awaiting signatures'}`}</p></div><div className="referral-records-tools"><label className="referral-search"><Search size={17} aria-hidden="true"/><input aria-label="Search agreements" value={filter} onChange={event=>{setFilter(event.target.value);setPage(1);}} placeholder="Search agency, candidate or contract..."/>{filter&&<button type="button" aria-label="Clear agreement search" onClick={()=>{setFilter('');setPage(1);}}><X size={15}/></button>}</label><button type="button" className="document-icon-button" title="Refresh agreements" aria-label="Refresh agreements" disabled={loading} onClick={load}><RefreshCw size={17} className={loading?'document-spin':''}/></button></div></div>
      <div className="referral-filter-tabs" aria-label="Filter agreements by status">{[['all','All agreements'],['pending','Awaiting signatures'],['signed','Fully signed']].map(([key,label])=><button type="button" key={key} aria-pressed={statusFilter===key} className={statusFilter===key?'is-active':''} onClick={()=>chooseStatus(key)}>{label}</button>)}{(filter||statusFilter!=='all')&&<button type="button" className="referral-clear-filters" onClick={clearFilters}>Clear filters<X size={13}/></button>}</div>
      {loading?<div className="referral-loading" aria-label="Loading agreements" aria-busy="true">{Array.from({length:5},(_,index)=><div className="referral-skeleton-row" key={index}><span/><span/><span/></div>)}</div>:displayed.length?<>
        <div className="referral-table-scroll"><table className="referral-table"><thead><tr>{['Agency / candidate','Client','Contract','Status','Actions'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{displayed.map(row=><tr key={row.rowKey}><td><div className="referral-agency-cell"><span className="referral-agency-avatar">{(row.vendorName||'A').slice(0,2).toUpperCase()}</span><div><strong>{row.vendorName||'Unnamed agency'}</strong><span>{row.candidateName||'Candidate not specified'}</span></div></div></td><td>{row.clientName||'—'}</td><td><span className="referral-contract">{row.contractNumber||'—'}</span><small className="referral-document-kind">{({REFERRAL_PO:'Referral Agreement + PO',REFERRAL:'Referral Agreement',PO:'Purchase Order'})[row.documentType]||'Referral Agreement + PO'}</small></td><td><span className={`document-status-badge ${row.status==='Fully Signed'?'is-signed':row.status==='Vendor Signed'?'is-review':'is-pending'}`}><span className="document-status-dot"/>{row.status||'Pending'}</span></td><td><div className="referral-row-actions"><button type="button" className="document-button" disabled={!!busy} onClick={()=>action(row,'view')}><FileText size={15}/>View PDF</button><Dropdown portal align="right" trigger={<button type="button" className="document-icon-button" aria-label={`More actions for ${row.contractNumber||row.vendorName}`} disabled={!!busy}><MoreHorizontal size={18}/></button>}><div className="referral-action-menu"><button type="button" role="menuitem" disabled={!!busy||row.status==='Fully Signed'} onClick={()=>navigate(`/referral-sign?token=${encodeURIComponent(row.rowKey)}`)}><FileSignature size={15}/>Taproot signing</button><button type="button" role="menuitem" disabled={!!busy||row.status==='Fully Signed'} onClick={()=>action(row,'resend')}><Mail size={15}/>Resend email</button><button type="button" role="menuitem" className="is-destructive" disabled={!!busy||!['Pending','Document Ready'].includes(row.status)} onClick={()=>action(row,'delete')}><Trash2 size={15}/>Delete unsigned</button></div></Dropdown></div></td></tr>)}</tbody></table></div>
        <div className="referral-pagination"><span>Showing {(currentPage-1)*20+1}–{Math.min(currentPage*20,visible.length)} of {visible.length}</span><div><button type="button" aria-label="Previous agreement page" className="document-icon-button" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}><ChevronLeft size={16}/></button><span>Page {currentPage} of {pageCount}</span><button type="button" aria-label="Next agreement page" className="document-icon-button" disabled={currentPage===pageCount} onClick={()=>setPage(currentPage+1)}><ChevronRight size={16}/></button></div></div>
      </>:<div className="referral-empty-state"><span><FileSignature size={28}/></span><h3>{documents.length?'No matching agreements':'Your agreements start here'}</h3><p>{documents.length?'Try another search or clear your filters.':'Create an agency referral agreement and purchase order, then track its signatures here.'}</p>{documents.length?<button type="button" className="document-button" onClick={clearFilters}>Clear filters</button>:<button type="button" className="document-button document-button-primary" onClick={()=>navigate('/create-referral-agreement')}>Create your first agreement<ArrowRight size={16}/></button>}</div>}
    </section>
    <Modal isOpen={!!preview} onClose={()=>setPreview(null)} title={preview?.title||'Referral Agreement'} size="5xl">{preview&&<iframe className="w-full h-[80vh]" src={preview.url} title={preview.title}/>}</Modal>
  </div>;
};
export default ReferralAgreementsDashboardPage;
