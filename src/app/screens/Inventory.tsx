import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_REQUIREMENTS } from '@core/frameworks';
import { selectApplicability, type ScopeStatus, type SystemInput } from '@core/inventory';
import { useAuditStore } from '../lib/store';
const fieldClass = 'w-full bg-ink-800 border border-line rounded px-3 py-2 text-sm';
export function Inventory() {
  const {systems,activeSystemId,addSystem,selectSystem,setScopeDecision,status}=useAuditStore();
  const active=systems.find(s=>s.id===activeSystemId);const busy=status==='ingesting'||status==='auditing';
  const [input,setInput]=useState<SystemInput>({name:'',owner:'',purpose:'',role:'unknown',risk:'unknown',reviewDate:new Date().toISOString().slice(0,10)});
  const [error,setError]=useState('');const [framework,setFramework]=useState('eu-ai-act');
  const [reqId,setReqId]=useState('');const [decision,setDecision]=useState<ScopeStatus>('UNKNOWN');
  const [rationale,setRationale]=useState('');const [reviewer,setReviewer]=useState('');
  const selected=ALL_REQUIREMENTS.find(r=>r.id===reqId);
  const scope=selected&&active?selectApplicability(selected,active):null;
  return <div className="p-6 max-w-5xl">
    <h1 className="text-xl font-semibold">AI system inventory</h1>
    <p className="text-sm text-fg-dim mt-1 mb-5">Create a separate workspace for each system. Scope decisions require a human reviewer; risk and role are context, not legal determinations.</p>
    <div className="grid md:grid-cols-2 gap-4">
      <form className="border border-line rounded p-4 space-y-3" onSubmit={e=>{e.preventDefault();try{addSystem(input);setError('');setInput({...input,name:'',owner:'',purpose:''});}catch(err){setError((err as Error).message);}}}>
        <h2 className="font-medium">Register a system</h2>
        <label className="block text-sm">System name<input className={fieldClass} required maxLength={160} value={input.name} onChange={e=>setInput({...input,name:e.target.value})}/></label>
        <label className="block text-sm">Accountable owner<input className={fieldClass} required maxLength={160} value={input.owner} onChange={e=>setInput({...input,owner:e.target.value})}/></label>
        <label className="block text-sm">Intended purpose<textarea className={fieldClass} required maxLength={1000} value={input.purpose} onChange={e=>setInput({...input,purpose:e.target.value})}/></label>
        <label className="block text-sm">Actor role<select className={fieldClass} value={input.role} onChange={e=>setInput({...input,role:e.target.value as SystemInput['role']})}>{['unknown','provider','deployer','both'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="block text-sm">Risk classification (reviewer-entered)<select className={fieldClass} value={input.risk} onChange={e=>setInput({...input,risk:e.target.value as SystemInput['risk']})}>{['unknown','annex-i','annex-iii','other'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="block text-sm">Assessment date<input type="date" className={fieldClass} required value={input.reviewDate} onChange={e=>setInput({...input,reviewDate:e.target.value})}/></label>
        <button className="border border-accent text-accent rounded px-3 py-2" disabled={busy}>Create workspace</button>
        {error&&<p role="alert" className="text-critical">{error}</p>}
      </form>
      <section className="border border-line rounded p-4 space-y-2"><h2 className="font-medium">Your systems</h2>
        {systems.length===0&&<p className="text-sm text-fg-dim">No systems registered.</p>}
        {systems.map(s=><button type="button" className={`w-full text-left border rounded p-3 ${s.id===activeSystemId?'border-accent':'border-line'}`} key={s.id} disabled={busy} onClick={()=>{selectSystem(s.id);setReqId('');}}><strong>{s.name}</strong><p className="text-sm text-fg-dim">{s.owner} · {s.role} · {s.risk} · {s.reviewDate}</p></button>)}
      </section>
    </div>
    {active&&<section className="border border-line rounded p-4 mt-4 space-y-3">
      <h2 className="font-medium">Scope decisions — {active.name}</h2>
      <p className="text-sm text-fg-dim">{ALL_REQUIREMENTS.filter(r=>selectApplicability(r,active).status==='APPLICABLE').length} selected for assessment; all undecided controls remain unknown.</p>
      <label className="block text-sm">Framework<select className={fieldClass} value={framework} onChange={e=>{setFramework(e.target.value);setReqId('');}}>{[...new Set(ALL_REQUIREMENTS.map(r=>r.framework))].map(v=><option key={v}>{v}</option>)}</select></label>
      <label className="block text-sm">Control<select aria-label="Control" className={fieldClass} value={reqId} onChange={e=>{const r=ALL_REQUIREMENTS.find(x=>x.id===e.target.value);setReqId(e.target.value);const d=r?selectApplicability(r,active):null;setDecision(d?.status??'UNKNOWN');setRationale(d?.reviewer?d.rationale:'');setReviewer(d?.reviewer??'');}}><option value="">Select a control</option>{ALL_REQUIREMENTS.filter(r=>r.framework===framework).map(r=><option key={r.id} value={r.id}>{r.reference}: {r.title} — {selectApplicability(r,active).status}</option>)}</select></label>
      {selected&&<><p className="text-sm">{selected.applicability}; {selected.effectiveDate??'Application date requires scope review'}. Current: {scope?.status}</p>
      <form className="space-y-2" onSubmit={e=>{e.preventDefault();setScopeDecision(selected.id,{status:decision,rationale,reviewer,reviewedOn:active.reviewDate});}}>
        <label className="block text-sm">Review decision<select aria-label="Review decision" className={fieldClass} value={decision} onChange={e=>setDecision(e.target.value as ScopeStatus)}>{['UNKNOWN','APPLICABLE','NOT_APPLICABLE','FUTURE'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="block text-sm">Evidence-based rationale<textarea className={fieldClass} required maxLength={2000} value={rationale} onChange={e=>setRationale(e.target.value)}/></label>
        <label className="block text-sm">Reviewer<input className={fieldClass} required maxLength={160} value={reviewer} onChange={e=>setReviewer(e.target.value)}/></label>
        <button className="border border-accent text-accent rounded px-3 py-2" disabled={busy}>Save scope decision</button>
      </form></>}
      <Link to="/upload" className="text-accent text-sm block">Continue to evidence upload →</Link>
    </section>}
  </div>;
}
