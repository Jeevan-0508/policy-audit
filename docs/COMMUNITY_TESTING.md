# Community testing: Governance evidence reproducibility

Independent reproduction and constructive criticism are welcome.

## Reproducible synthetic path

Use the repository's fictional ClaimsAgent corpus for a safe, repeatable first run:

1. From the repository root, run `bun install` and `bun run dev`, then open the local Vite URL.
2. Choose **Load Demo Corpus**. The five files in `src/core/demo/corpus.ts` are synthetic and go
   through the same ingestion and audit pipeline as uploaded files.
3. In **Documents**, record the document IDs, filenames, file types, sizes, fingerprints, chunk
   counts, and upload times.
4. In **Evidence**, inspect evidence IDs, source filename, page/section when available, key
   statements, confidence, evidence type, matched control IDs, and polarity.
5. In **Findings**, open a finding and follow its evidence IDs. In **Reports**, use **PRINT / EXPORT
   PDF** to save the browser-generated report and record the run ID.

The corpus has two useful expected anchors: the policy restriction on production customer/payment
data versus `claimsagent-config.yaml` access grants should produce an `IMPLEMENTATION_GAP`, and the
policy's approval requirement versus the architecture's threshold-based auto-approval should produce
a human-oversight contradiction. The repository test also asserts five documents, more than ten
evidence items, six framework coverage entries, at least fifteen findings, and one ClaimsAgent profile.

The PDF is a shareable report snapshot, not a structured evidence export. It contains run summary,
coverage, findings, contradictions, and agent-governance information, but not the full Evidence screen
register or document fingerprints. For evidence-level review, share only sanitized fixtures and retain
the PDF alongside recorded document/evidence IDs, source locations, exact statements, and the run ID.

## Applicability scope

The current engine uses universal scope. The applicability text displayed for a requirement is
reference metadata; it does not remove requirements from evaluation. The default run evaluates the
full framework catalogue, without automatic filtering by organisation, system, use case, jurisdiction,
deployment context, or risk tier. Do not interpret a missing or partial finding as a certification,
legal conclusion, or proof that a requirement applies to your organisation.

## First contribution

Use the bundled demo corpus or synthetic policy and YAML/JSON evidence. Compare a policy prohibition
with a conflicting access grant, inspect source references, and report expected versus actual findings.
Do not upload confidential policies. Findings are not legal determinations.

## Report format

- Commit SHA and environment
- Reproduction steps
- Expected and observed behavior
- Sanitized evidence or minimal fixture
- Document/evidence IDs, source page/section/row/key path when available, and the report run ID
- Suggested improvement (optional)

Open a focused issue at https://github.com/Jeevan-0508/policy-audit/issues/new after checking existing reports. For suspected security vulnerabilities, use the repository's private reporting channel if available; do not publish exploit details or secrets.

No stars, endorsements, or positive reviews are requested. Negative results are equally useful.
