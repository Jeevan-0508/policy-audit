import { create } from 'zustand';
import type { AuditResult } from '@core/engine/audit';
import { recordFindingReview, type FindingReview } from '@core/engine/report';
import { runAudit } from '@core/engine/audit';
import { ingestFile, UnsupportedFileError, FileTooLargeError, type IngestResult } from '@core/parsers';
import { addDocumentToCorpus } from '@core/parsers/custody';
import { buildDemoFiles } from '@core/demo/corpus';
import { ALL_REQUIREMENTS } from '@core/frameworks';
import { attachCompanionObservations, type CompanionObservation } from '@core/companion';
import { createDemoSystem, createSystem, type SystemInput, type SystemRecord, type ScopeDecision } from '@core/inventory';
import type { FrameworkId } from '@core/types';

export interface UploadError { filename: string; message: string; }
type Workspace = { ingested: IngestResult[]; result: AuditResult | null; selectedFrameworks?: FrameworkId[] };
interface AuditStore {
  systems: SystemRecord[];
  activeSystemId: string | null;
  workspaces: Record<string, Workspace>;
  companions: Record<string,CompanionObservation[]>;
  clearPilotWorkspaces: ()=>void;
  openPilotSystem: (system:{id:string;name:string;owner:string;purpose:string},observations:CompanionObservation[])=>void;
  ingested: IngestResult[];
  uploadErrors: UploadError[];
  result: AuditResult | null;
  status: 'idle' | 'ingesting' | 'auditing' | 'done';
  selectedFrameworks: FrameworkId[] | undefined;
  addSystem: (input:SystemInput) => void;
  selectSystem: (id:string) => void;
  setScopeDecision: (requirementId:string, decision:ScopeDecision) => void;
  addFiles: (files: FileList | File[]) => Promise<void>;
  removeDocument: (documentId: string) => void;
  runAuditNow: () => void;
  reviewFinding: (id:string, review:FindingReview) => void;
  loadDemoCorpus: () => Promise<void>;
  reset: () => void;
  setSelectedFrameworks: (fw: FrameworkId[] | undefined) => void;
}
const isBusy = (s:AuditStore) => s.status === 'ingesting' || s.status === 'auditing';
const emptyWorkspace = (): Workspace => ({ingested:[],result:null,selectedFrameworks:undefined});

export const useAuditStore = create<AuditStore>((set, get) => ({
  systems:[],activeSystemId:null,workspaces:{},companions:{},ingested:[],uploadErrors:[],result:null,status:'idle',selectedFrameworks:undefined,
  clearPilotWorkspaces: () => {
    const s=get();if(isBusy(s))throw new Error('Wait for the current audit operation before changing roles.');
    const ids=new Set(Object.keys(s.companions));
    const workspaces=Object.fromEntries(Object.entries(s.workspaces).filter(([id])=>!ids.has(id)));
    const activePrivate=!!s.activeSystemId&&ids.has(s.activeSystemId);
    set({systems:s.systems.filter(x=>!ids.has(x.id)),workspaces,companions:{},...(activePrivate?{...emptyWorkspace(),activeSystemId:null,uploadErrors:[],status:'idle' as const}:{})});
  },
  openPilotSystem: (system,observations) => {
    if(isBusy(get())||!(/^[a-f0-9-]{36}$/).test(system.id))return;
    const known=get().systems.some(s=>s.id===system.id);
    if(!known){const local=createSystem({name:system.name,owner:system.owner,purpose:system.purpose,role:'unknown',risk:'unknown',reviewDate:new Date().toISOString().slice(0,10)});set(s=>({systems:[...s.systems,{...local,id:system.id}]}));}
    get().selectSystem(system.id);
    set(s=>({companions:{...s.companions,[system.id]:attachCompanionObservations(system.id,observations)},result:null,status:'idle'}));
  },
  addSystem: input => {
    if(isBusy(get())) throw new Error('Wait for the current operation to finish.');
    const system = createSystem(input);
    set(s => ({systems:[...s.systems,system]}));
    get().selectSystem(system.id);
  },
  selectSystem: id => {
    const s = get();
    if(isBusy(s) || id === s.activeSystemId || !s.systems.some(x=>x.id===id)) return;
    const saved = {...s.workspaces};
    if(s.activeSystemId) saved[s.activeSystemId] = {ingested:s.ingested,result:s.result,selectedFrameworks:s.selectedFrameworks};
    const next = saved[id] ?? emptyWorkspace();
    set({...next,activeSystemId:id,workspaces:saved,uploadErrors:[],status:next.result?'done':'idle'});
  },
  setScopeDecision: (requirementId, decision) => {
    const s = get();
    if(!s.activeSystemId || isBusy(s) || !ALL_REQUIREMENTS.some(r=>r.id===requirementId)) return;
    set({systems:s.systems.map(x=>x.id===s.activeSystemId?{...x,decisions:{...x.decisions,[requirementId]:{...decision}}}:x),result:null,status:'idle'});
  },
  addFiles: async files => {
    const s=get();
    if(isBusy(s) || !s.activeSystemId) return;
    set({status:'ingesting',result:null});
    let next=[...s.ingested];
    const errors:UploadError[]=[];
    for(const file of Array.from(files)) {
      if(next.length >= 40){errors.push({filename:file.name,message:'Workspace document limit reached (40).'});continue;}
      try {next=addDocumentToCorpus(next,await ingestFile(file,s.activeSystemId),s.activeSystemId);}
      catch(err) {errors.push({filename:file.name,message:err instanceof UnsupportedFileError || err instanceof FileTooLargeError?err.message:`Failed to parse ${file.name}: ${(err as Error).message}`});}
    }
    if(get().activeSystemId!==s.activeSystemId) return;
    set({ingested:next,uploadErrors:errors,status:'idle'});
  },
  removeDocument: documentId => {
    if(isBusy(get())) return;
    set({ingested:get().ingested.filter(i=>i.document.id!==documentId),result:null,status:'idle'});
  },
  reviewFinding: (id,review) => {const s=get();if(s.result&&!isBusy(s))set({result:recordFindingReview(s.result,id,review)});},
  runAuditNow: () => {
    const s=get();
    if(isBusy(s) || s.ingested.length===0) return;
    const system=s.systems.find(x=>x.id===s.activeSystemId);if(!system) return;
    set({status:'auditing'});
    try{set({result:{...runAudit(s.ingested,s.selectedFrameworks,system),companionObservations:structuredClone(s.companions[system.id]??[])},status:'done'});}
    catch(err){set({result:null,status:'idle',uploadErrors:[{filename:'Audit',message:(err as Error).message}]});}
  },
  loadDemoCorpus: async () => {
    if(isBusy(get())) return;
    const demo=createDemoSystem(ALL_REQUIREMENTS);
    set(s=>({systems:[...s.systems,demo]}));get().selectSystem(demo.id);
    await get().addFiles(buildDemoFiles());
    if(get().activeSystemId===demo.id) get().runAuditNow();
  },
  reset: () => {
    if(isBusy(get())) return;
    set({ingested:[],uploadErrors:[],result:null,status:'idle'});
  },
  setSelectedFrameworks: fw => {
    if(isBusy(get())) return;
    set({selectedFrameworks:fw,result:null,status:'idle'});
  },
}));
