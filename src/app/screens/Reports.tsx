import { useState } from 'react';
import { buildPortableReport, type FindingReview } from '@core/engine/report';
import { useAuditStore } from '../lib/store';
import { EmptyState } from '../components/StatCard';
import { FRAMEWORK_META, CONTROLS } from '@core/frameworks';

const SEVERITY_CLASS: Record<string, string> = {
  CRITICAL: 'severity-critical',
  HIGH: 'severity-high',
  MEDIUM: '',
  LOW: '',
  INFORMATIONAL: '',
};

export function Reports() {
  const { result, reviewFinding } = useAuditStore();
  const [selected,setSelected]=useState('');
  const [reviewer,setReviewer]=useState('');
  const [rationale,setRationale]=useState('');
  const [disposition,setDisposition]=useState<FindingReview['disposition']>('NEEDS_EVIDENCE');
  const [message,setMessage]=useState('');
  const exportReport=async()=>{if(!result)return;try{
    const report=await buildPortableReport(result);const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`policy-audit-${result.run.id}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    setMessage('Redacted, unsigned integrity report exported.');
  }catch(e){setMessage((e as Error).message);}};

  if (!result) {
    return (
      <div className="p-8">
        <h1 className="text-xl font-semibold mb-6">Audit Report</h1>
        <EmptyState
          title="No audit run yet"
          body="Run an audit first (Upload Documents, or Load Demo Corpus) to generate an exportable report."
        />
      </div>
    );
  }

  const { run, coverage, findings, contradictions, agentProfiles } = result;
  const docsById = new Map(result.documents.map((d) => [d.id, d]));

  return (
    <div className="p-8 print-page max-w-4xl">
      <div className="flex items-center justify-between mb-1 no-print">
        <h1 className="text-xl font-semibold">Audit Report</h1>
        <button
          className="mono text-2xs px-4 py-2 rounded border border-accent text-accent hover:bg-accent/10"
          onClick={() => window.print()}
        >
          PRINT / EXPORT PDF
        </button>
        <button className="mono text-2xs px-4 py-2 rounded border border-accent text-accent" onClick={()=>void exportReport()}>EXPORT REDACTED JSON</button>
      </div>
      <p className="text-sm text-fg-dim mb-6 no-print">
        Browser print-to-PDF, no server round trip. Everything below is exactly what the app computed;
        nothing is reformatted for the report.
      </p>

      {message&&<p role="status" className="text-sm text-accent mb-3">{message}</p>}
      {result.scope&&<p className="text-sm text-fg-dim mb-4">Scope: {result.scope.systemName} · {result.scope.reviewDate} · {result.scope.decisions.filter(d=>d.status==='APPLICABLE').length} applicable · {result.scope.decisions.filter(d=>d.status==='UNKNOWN').length} unknown · {result.scope.decisions.filter(d=>d.status==='FUTURE').length} future · {result.scope.decisions.filter(d=>d.status==='NOT_APPLICABLE').length} not applicable. Only applicable controls enter coverage.</p>}
      <form className="border border-line rounded p-4 mb-5 space-y-3 no-print" onSubmit={e=>{e.preventDefault();try{reviewFinding(selected,{disposition,reviewer,rationale,reviewedOn:new Date().toISOString().slice(0,10)});setMessage('Reviewer disposition recorded. Engine finding unchanged.');}catch(e){setMessage((e as Error).message);}}}>
        <h2 className="font-medium">Reviewer disposition (not a compliance verdict)</h2>
        <label className="block text-sm">Finding<select aria-label="Finding" className="bg-ink-800 border border-line rounded w-full p-2" required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select a finding</option>{findings.map(f=><option key={f.id} value={f.id}>{f.id} {f.title}</option>)}</select></label>
        <label className="block text-sm">Disposition<select aria-label="Disposition" className="bg-ink-800 border border-line rounded w-full p-2" value={disposition} onChange={e=>setDisposition(e.target.value as FindingReview['disposition'])}>{['NEEDS_EVIDENCE','REVIEWED','REMEDIATION_PLANNED'].map(d=><option key={d}>{d}</option>)}</select></label>
        <label className="block text-sm">Reviewer<input required maxLength={160} className="bg-ink-800 border border-line rounded w-full p-2" value={reviewer} onChange={e=>setReviewer(e.target.value)}/></label>
        <label className="block text-sm">Reason / next action<textarea required maxLength={3000} className="bg-ink-800 border border-line rounded w-full p-2" value={rationale} onChange={e=>setRationale(e.target.value)}/></label>
        <button className="border border-accent text-accent rounded px-3 py-2">Record review</button>
      </form>
      <div className="mb-8">
        <h2 className="text-2xl font-bold mb-1">POLICY//AUDIT &mdash; Evidence Audit Report</h2>
        <div className="text-sm text-fg-dim">
          Run {run.id} &middot; generated {new Date(run.completedAt).toLocaleString()} &middot;{' '}
          {run.documentIds.length} document(s) &middot; {run.frameworkIds.length} framework(s)
        </div>
      </div>

      <section className="mb-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-mute mb-3">Executive Summary</h3>
        <div className="grid grid-cols-4 gap-3 text-sm">
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Documents</div><div className="text-lg font-semibold">{run.stats.documentsAnalyzed}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Requirements Evaluated</div><div className="text-lg font-semibold">{run.stats.requirementsEvaluated}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Findings</div><div className="text-lg font-semibold">{run.stats.findings}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Critical / High</div><div className="text-lg font-semibold">{run.stats.criticalFindings} / {run.stats.highFindings}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Contradictions</div><div className="text-lg font-semibold">{run.stats.contradictions}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Implementation Gaps</div><div className="text-lg font-semibold">{run.stats.implementationGaps}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Agent Profiles</div><div className="text-lg font-semibold">{agentProfiles.length}</div></div>
          <div className="border border-line rounded-md p-3"><div className="text-fg-mute text-2xs">Evidence Items</div><div className="text-lg font-semibold">{run.stats.evidenceItems}</div></div>
        </div>
      </section>

      <section className="mb-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-mute mb-3">Framework Coverage</h3>
        <table className="w-full text-sm border border-line">
          <thead>
            <tr className="text-left border-b border-line">
              <th className="p-2">Framework</th>
              <th className="p-2">Requirements</th>
              <th className="p-2">Supported</th>
              <th className="p-2">Partial</th>
              <th className="p-2">Missing</th>
            </tr>
          </thead>
          <tbody>
            {coverage.map((c) => (
              <tr key={c.framework} className="border-b border-line/50">
                <td className="p-2">{FRAMEWORK_META[c.framework].shortName}</td>
                <td className="p-2 mono">{c.requirementCount}</td>
                <td className="p-2 mono">{c.supportedPct}%</td>
                <td className="p-2 mono">{c.partialPct}%</td>
                <td className="p-2 mono">{c.missingPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mb-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-mute mb-3">
          Findings ({findings.length})
        </h3>
        <table className="w-full text-sm border border-line">
          <thead>
            <tr className="text-left border-b border-line">
              <th className="p-2">ID</th>
              <th className="p-2">Severity</th>
              <th className="p-2">Title</th>
              <th className="p-2">Control</th>
              <th className="p-2">Risk</th>
            </tr>
          </thead>
          <tbody>
            {findings.map((f) => (
              <tr key={f.id} className="border-b border-line/50 align-top">
                <td className="p-2 mono text-2xs text-fg-mute">{f.id}</td>
                <td className={`p-2 mono text-2xs ${SEVERITY_CLASS[f.severity]}`}>{f.severity}</td>
                <td className="p-2">
                  {f.title}
                  {result.reviews?.[f.id]&&<div className="text-2xs text-accent">Reviewer disposition: {result.reviews[f.id].disposition} · {result.reviews[f.id].reviewer}</div>}
                  <div className="text-2xs text-fg-mute mt-0.5">{f.reasoning}</div>
                </td>
                <td className="p-2 text-2xs">{CONTROLS[f.controlId]?.name ?? f.controlId}</td>
                <td className="p-2 mono">{f.riskScore}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {contradictions.length > 0 && (
        <section className="mb-8">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-mute mb-3">
            Contradictions ({contradictions.length})
          </h3>
          {contradictions.map((c) => (
            <div key={c.id} className="border border-line rounded-md p-3 mb-2 text-sm">
              <div className="mono text-2xs text-fg-mute mb-1">{c.id} &middot; {CONTROLS[c.topic]?.name ?? c.topic} &middot; {c.severity}</div>
              <div className="mb-2">{c.conflictDescription}</div>
              <div className="text-2xs text-fg-mute">
                A. {docsById.get(c.documentA.documentId)?.filename ?? c.documentA.documentName}: &ldquo;{c.documentA.statement}&rdquo;
              </div>
              <div className="text-2xs text-fg-mute">
                B. {docsById.get(c.documentB.documentId)?.filename ?? c.documentB.documentName}: &ldquo;{c.documentB.statement}&rdquo;
              </div>
            </div>
          ))}
        </section>
      )}

      {agentProfiles.length > 0 && (
        <section className="mb-8">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-fg-mute mb-3">
            Agent Governance ({agentProfiles.length})
          </h3>
          {agentProfiles.map((a) => (
            <div key={a.name} className="border border-line rounded-md p-3 mb-2 text-sm">
              <div className="font-medium mb-1">{a.name}</div>
              <div className="text-2xs text-fg-mute">
                Tools: {a.tools.join(', ') || 'none detected'} &middot; External actions: {a.externalActionsCount} &middot;
                PII: {a.piiAccess} &middot; Financial: {a.financialAction} &middot; Human approval: {a.humanApproval} &middot;
                Logging: {a.logging} &middot; Monitoring: {a.monitoring} &middot; Kill switch: {a.killSwitch} &middot;
                Least privilege: {a.leastPrivilege} &middot; Incident procedure: {a.incidentProcedure}
              </div>
            </div>
          ))}
        </section>
      )}

      {(result.companionObservations?.length??0)>0&&<section className="mb-8"><h3 className="font-medium">Companion evidence observations</h3>{result.companionObservations!.map(o=><div key={o.kind+o.sourceSha256} className="border border-line rounded p-3"><strong>{o.kind} · {o.verification}</strong><p className="text-2xs break-all">{o.sourceSha256}</p><p className="text-sm">Operator assigned; not a legal compliance determination.</p></div>)}</section>}
      <section className="text-2xs text-fg-mute border-t border-line pt-4">
        POLICY//AUDIT is an engineering and governance assessment tool. It does not provide legal advice
        and does not independently establish legal compliance. Requirement text is a paraphrased, curated
        interpretation for evidence-matching purposes. Evidence matching is deterministic keyword/pattern
        reasoning over document text, not a legal sufficiency judgement. Always have qualified legal and
        compliance review before relying on this report.
      </section>
    </div>
  );
}
