# Tester handoff: 0.2.0-beta.1
Use only synthetic or specifically authorized test material. This candidate is not a certified legal assessment or production deployment.
## Scenarios
1. Register two synthetic AI systems with distinct owners. Choose one requirement using reviewer decision, rationale and date. Verify the undecided controls remain UNKNOWN rather than supported.
2. Upload a small policy, rename an identical copy and upload again; duplicate should be rejected. Upload a revised file and verify its own SHA-256. Switch systems and confirm the corpus remains separate.
3. Review findings from the synthetic demo; annotate a disposition while keeping the computed assessment intact. Export redacted JSON, check that filenames and raw excerpts are absent, and independently recompute the payload digest using sorted JSON keys / UTF-8. Its digest is unsigned.
4. Follow PRIVATE-PILOT.md. Configure separate administrator, operator and auditor roles. Register a system with explicit operator and auditor memberships. Import actual synthetic Agent Receipt and Causal Proof portable JSON artifacts using the operator. Genuine receipt should verify with configured independent public trust; Causal package without a checkpoint should report consistency only.
5. Read the system as auditor. Confirm companion data appears and duplicate imports are refused. Stop the service and restart using the same private data directory and storage key. Both observations and encrypted source artifacts should persist. Verify a redacted report for both.
6. Re-run core tests, companion tests, production build and dependency audit; use the browser rehearsal before handing results to the project owner.

Record commit, date, environment, scenario, expected and actual outcome, source hash or redacted report where relevant, and reproducible steps. Do not send private credentials, raw real customer evidence or signing keys. Record failures honestly.

## Acceptance boundary
A local pass demonstrates scoped technical behavior only. Customer data protection, independently administered role identity and key management, backup/retention, regulated applicability conclusions, independent security assessment, real investigator acceptance and production operational deployment remain separate gates.
