import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {useAuditStore} from '../lib/store';
import type {CompanionObservation} from '@core/companion';
type System={id:string;name:string;owner:string;purpose:string;accessRole?:string};
type Summary={system:System;observations:CompanionObservation[];auditIntegrity:string;eventCount:number;headDigest:string;limitations:string};
const cls='w-full rounded border border-line bg-ink-800 p-2 text-sm';
export function Pilot(){
 const local=['127.0.0.1','localhost'].includes(location.hostname);
 const [token,setToken]=useState(''),[identity,setIdentity]=useState<{id:string;role:string}|null>(null),[systems,setSystems]=useState<System[]>([]),[summary,setSummary]=useState<Summary|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const [name,setName]=useState(''),[owner,setOwner]=useState(''),[purpose,setPurpose]=useState(''),[operators,setOperators]=useState(''),[auditors,setAuditors]=useState('');
 const [kind,setKind]=useState('agent-receipt'),[artifact,setArtifact]=useState<File|null>(null);
 const openPilotSystem=useAuditStore(s=>s.openPilotSystem);const clearPilotWorkspaces=useAuditStore(s=>s.clearPilotWorkspaces);const navigate=useNavigate();
 async function api(path:string,method='GET',body?:unknown){
  if(!local)throw new Error('Private pilot API is available only in the local deployment.');
  const response=await fetch('/api/'+path,{method,headers:{authorization:'Bearer '+token,...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await response.json();if(!response.ok)throw new Error(data.error??'Private pilot request failed.');return data;
 }
 async function action(fn:()=>Promise<void>){setBusy(true);setMessage('');try{await fn();}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 async function refresh(){setSystems(await api('systems'));}
 return <div className="p-6 max-w-5xl">
  <h1 className="text-xl font-semibold">Private pilot · companion evidence</h1>
  <p className="text-sm text-fg-dim mb-4">Connect actual released Agent Receipt and Causal Proof artifacts to an assigned system. Companion checks do not establish legal compliance.</p>
  {!local?<p className="text-partial">Public demonstration is read-only for pilot integrations. Install the private local service to access this workflow. No credentials or artifacts can be sent from this public page.</p>:<>
  {!identity?<form className="border border-line rounded p-4 space-y-3" onSubmit={e=>{e.preventDefault();void action(async()=>{const me=await api('me');clearPilotWorkspaces();await refresh();setIdentity(me);});}}>
   <p className="text-sm text-fg-dim">Connecting clears prior browser-only pilot workspaces. Export any unsaved report before changing roles.</p>
   <label className="block text-sm">Local role token<input type="password" autoComplete="off" className={cls} value={token} onChange={e=>setToken(e.target.value)}/></label>
   <button className="border border-accent text-accent p-2 rounded" disabled={busy}>Connect to private pilot</button>
  </form>:<>
  <div className="flex items-center justify-between mb-4"><p>{identity.id} · {identity.role}</p><button className="text-accent" onClick={()=>{clearPilotWorkspaces();setToken('');setIdentity(null);setSystems([]);setSummary(null);setArtifact(null);}}>Disconnect</button></div>
  {identity.role==='admin'&&<form className="border border-line rounded p-4 space-y-2 mb-4" onSubmit={e=>{e.preventDefault();void action(async()=>{await api('systems','POST',{name,owner,purpose,operators:operators.split(',').map(x=>x.trim()).filter(Boolean),auditors:auditors.split(',').map(x=>x.trim()).filter(Boolean)});await refresh();setMessage('Private system registered.');});}}>
   <h2 className="font-medium">Register private system and assign roles</h2>
   <label className="block text-sm">System name<input required className={cls} value={name} onChange={e=>setName(e.target.value)}/></label>
   <label className="block text-sm">Owner<input required className={cls} value={owner} onChange={e=>setOwner(e.target.value)}/></label>
   <label className="block text-sm">Purpose<textarea required className={cls} value={purpose} onChange={e=>setPurpose(e.target.value)}/></label>
   <label className="block text-sm">Operator IDs (comma-separated)<input className={cls} value={operators} onChange={e=>setOperators(e.target.value)}/></label>
   <label className="block text-sm">Auditor IDs (comma-separated)<input className={cls} value={auditors} onChange={e=>setAuditors(e.target.value)}/></label>
   <button className="border border-accent text-accent p-2 rounded" disabled={busy}>Register private system</button>
  </form>}
  <section className="border border-line rounded p-4 mb-4"><h2 className="font-medium">Authorized systems</h2>
  {!systems.length&&<p>No systems assigned.</p>}{systems.map(s=><button key={s.id} className="block text-accent mt-2" onClick={()=>void action(async()=>{setSummary(await api('systems/'+s.id));setArtifact(null);})} disabled={busy}>{s.name} — {s.accessRole}</button>)}</section>
  {summary&&<section className="border border-line rounded p-4 space-y-3">
   <h2 className="font-medium">{summary.system.name}</h2><p className="text-sm text-fg-dim">Local audit chain: {summary.auditIntegrity} · {summary.eventCount} events. Not an independently anchored ledger.</p>
   {systems.find(s=>s.id===summary.system.id)?.accessRole==='operator'&&<form className="space-y-2" onSubmit={e=>{e.preventDefault();void action(async()=>{if(!artifact)throw new Error('Select an artifact.');const max=kind==='agent-receipt'?1000000:10000000;if(artifact.size>max)throw new Error('Artifact exceeds local limit.');
      const bytes=new Uint8Array(await artifact.arrayBuffer());let input='';for(let i=0;i<bytes.length;i+=0x8000)input+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
      const o=await api('systems/'+summary.system.id+'/companion','POST',{kind,artifactBase64:btoa(input)});setSummary(await api('systems/'+summary.system.id));setMessage('Recorded observation: '+o.verification);setArtifact(null);
   });}}>
   <label className="block text-sm">Companion product<select aria-label="Companion product" className={cls} value={kind} onChange={e=>setKind(e.target.value)}><option value="agent-receipt">Agent Receipt</option><option value="causal-proof">Causal Proof</option></select></label>
   <label className="block text-sm">Raw portable JSON artifact<input className={cls} type="file" accept=".json,application/json" onChange={e=>setArtifact(e.target.files?.[0]??null)}/></label>
   <button className="border border-accent text-accent p-2 rounded" disabled={busy||!artifact}>Verify and record artifact</button>
   </form>}
   {summary.observations.map(o=><div key={o.kind+o.sourceSha256} className="border border-line rounded p-3"><strong>{o.kind} · {o.verification}</strong><p className="text-2xs break-all">{o.sourceSha256}</p><p className="text-sm text-fg-dim">System binding: operator assigned · Compliance: not determined · Source authenticity: not established</p></div>)}
   {summary.auditIntegrity==='CONSISTENT'&&<button className="border border-accent text-accent p-2 rounded" onClick={()=>{openPilotSystem(summary.system,summary.observations);navigate('/inventory');}}>Open in audit workbench</button>}
  </section>}
  </>}
  </>}
  {message&&<p role="status" className="text-sm text-accent mt-3">{message}</p>}
 </div>;
}
