<p align="center">
  <img src="docs/assets/policy-audit-hero.svg" alt="POLICY//AUDIT — governance evidence traced from regulation to gap" width="100%">
</p>

<p align="center">
  <a href="https://jeevan-0508.github.io/policy-audit/">Open the live product</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="docs/getting-started.md">Technical docs</a> ·
  <a href="#run-it-locally">Run locally</a>
</p>

# POLICY//AUDIT

### Find where governance intent stops matching implementation.

POLICY//AUDIT turns a corpus of policies, architecture notes, SOPs, and configuration evidence into
an auditable set of supported, partial, missing, and conflicting findings.

It is built for people who need to review AI governance evidence without hiding the uncertainty behind
a single compliance percentage.

`LOCAL-FIRST` · `DETERMINISTIC` · `PRIVATE PILOT` · `OPEN SOURCE`

## The product in one view

<p align="center">
  <img src="docs/assets/evidence-chain.svg" alt="The POLICY//AUDIT evidence chain from regulation to control, implementation, evidence, and finding" width="100%">
</p>

<table>
<tr>
<td width="50%" valign="top">
<strong>See the evidence</strong><br>
Every result points back to the document, page or section, extracted statement, confidence, and hash.
</td>
<td width="50%" valign="top">
<strong>See the disagreement</strong><br>
Conservative contradiction checks surface policy conflicts without treating different wording as proof.
</td>
</tr>
<tr>
<td width="50%" valign="top">
<strong>See the implementation gap</strong><br>
Policy prohibitions can be compared with access grants found in YAML or JSON configuration evidence.
</td>
<td width="50%" valign="top">
<strong>Keep the human in charge</strong><br>
The system organizes evidence and findings. It does not make a legal or operational decision for you.
</td>
</tr>
</table>

## Why it matters

Governance reviews often stop at policy text or a checklist. The harder questions sit between the
documents:

- Does the architecture implement what the policy says?
- Which requirement is supported by which evidence?
- Where do two documents disagree?
- What is missing, and what should a reviewer investigate next?

POLICY//AUDIT makes those relationships visible in the browser.

## How it works

1. **Bring the evidence** — PDF, DOCX, XLSX, CSV, JSON, YAML, TXT, or Markdown.
2. **Review the findings** — coverage, contradictions, implementation gaps, severity, and agent-governance signals.
3. **Follow the trail** — every result stays connected to its source passage and document hash.

The shipped verdict path is deterministic. A future model provider may add tags, but it cannot override
classification, matching, status, severity, or finding generation.

<details>
<summary><strong>What is inside the product</strong></summary>
<br>

- Overview, Upload, Documents, Evidence, Findings, Contradictions, Requirements, Frameworks, Agent Governance, Reports, and Technical Translation screens
- Curated and paraphrased requirement families for the EU AI Act, ISO/IEC 42001, ISO/IEC 23894, NIST AI RMF, AI security, and agent governance
- Deterministic engines for classification, matching, coverage, severity, contradiction detection, implementation gaps, and agent governance profiling
- Prompt-injection scanning for untrusted document content
</details>

<details>
<summary><strong>Trust boundaries and limitations</strong></summary>
<br>

The public demonstration processes documents in browser memory. A separately launched local private pilot uses explicit role credentials, SQLite, authenticated encrypted companion artifacts and evidence verification without exposing a public upload service. The project does not provide legal advice, establish regulatory compliance, or
claim that a missing finding proves a control is absent.

The framework content is curated and paraphrased for evidence matching. Applicability scoping is
now must be scoped by a reviewer for registered systems; the synthetic demonstration is deliberately unscoped for legal applicability.
</details>

## Run it locally

```bash
bun install
bun run dev
```

Verification:

```bash
bun run test      # deterministic core tests
bun run typecheck
bun run build
```

## Project status

The browser audit engine, evidence parsers, framework crosswalk, findings, contradiction checks,
implementation-gap checks, agent-governance profile, demo corpus, and core screens are implemented.

The 0.2.0-beta.1 technical candidate includes system inventory, reviewer-recorded applicability, SHA-256 source-byte custody, separate reviewer dispositions, redacted reports, and a private role-scoped pilot service integrating the published Agent Receipt and Causal Proof verifiers.

**This is a locally validated enterprise pilot candidate, not an enterprise-certified product.** Public Pages contains the browser demo only; do not upload private evidence to a public demo or untrusted browser. Production identity/key administration, independently verified control mapping, external security review and real customer acceptance remain gated.

- [Private pilot setup and operational limits](docs/PRIVATE-PILOT.md)
- [Agent Receipt and Causal Proof integrations](docs/COMPANION-INTEGRATION.md)
- [Regulatory source register](docs/REGULATORY-SOURCE-REGISTER.md)
- [Technical candidate tester handoff](docs/TESTER-HANDOFF.md)
- [Phase status and validation](docs/PHASE-STATUS.md)

## Related systems

[AI Governance Control Room](https://github.com/Jeevan-0508/ai-governance-control-room) ·
[RISK//SWARM](https://github.com/Jeevan-0508/risk-swarm) ·
[RISK//REPLAY](https://github.com/Jeevan-0508/risk-replay) ·
[RISK//OS](https://github.com/Jeevan-0508/risk-os) ·
[Freight Risk Atlas](https://github.com/Jeevan-0508/freight-risk-atlas)

## Community testing

Try the [independent reproduction challenge](docs/COMMUNITY_TESTING.md) and share reproducible results, including failures. Contributions and technical criticism are welcome.

## License

MIT


## What this project demonstrates

- **AI governance implementation** — maps requirements and controls across EU AI Act, ISO/IEC 42001, ISO/IEC 23894, NIST AI RMF, AI security, and agent-governance content.
- **Evidence-led review** — keeps document passages, source locations, hashes, confidence, and findings connected.
- **Deterministic decision logic** — separates classification, matching, coverage, contradiction checks, severity, implementation gaps, and agent-governance profiling from any future model enhancement.
- **Security-aware document handling** — scans untrusted document content for prompt-injection patterns before it can influence the review workflow.

## Maturity and boundaries

This is an independently developed browser application. It is local-only, has no backend or account service, and does not establish legal or regulatory compliance. The framework content is curated and paraphrased, applicability scoping is currently assumed universal, and exportable audit reports are not part of the shipped build. See [limitations](docs/limitations.md), [security](docs/security.md), and [testing](docs/testing.md) before treating the demo as evidence of a broader governance programme.
