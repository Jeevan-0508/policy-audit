# Private local pilot deployment
POLICY//AUDIT is a technical candidate. The public static demo does not receive private evidence. The separately launched private service binds only to 127.0.0.1 and refuses non-local hosts and cross-origin requests. It uses separately provisioned random role tokens, not a production SSO integration.

## Prerequisites
Node.js 24+ (built-in SQLite), Bun, the two pinned clean companion checkouts and locked dependencies described in [COMPANION-INTEGRATION.md](COMPANION-INTEGRATION.md). Use a dedicated authenticated operator account and a private directory outside the source and build folders. Never copy secrets or evidence into Git or Pages.

## Start a disposable local pilot
From the repository:
```sh
bun install --frozen-lockfile
bun run build
node server/init-pilot.mjs /path/to/NEW-private-policy-config
```
This generates unique high-entropy administrator, operator and auditor tokens; they are displayed once for distribution to the appropriate local tester. The principal file stores only token digests. The 32-byte storage key is separate from the SQLite database. Store it separately with restricted access, back it up securely, and never disclose it. For Linux/Mac, key/configuration files must be mode 0600. On Windows, restrict ACL access to the operating account.

Configure local paths (example values are placeholders):
```sh
export PA_PRINCIPALS_FILE=/path/to/private-config/principals.json
export PA_STORAGE_KEY_FILE=/path/to/private-config/storage.key
export PA_DATA_DIR=/path/to/private-data
export AGENT_RECEIPT_DIR=/path/to/pinned-agent-receipt
export CAUSAL_PROOF_DIR=/path/to/pinned-causal-proof
export PA_RECEIPT_TRUST_FILE=/path/to/independently-obtained-trusted-receipt-public-keys.json
node server/start-pilot.mjs
```
Open http://127.0.0.1:8789/policy-audit/ and choose Private Pilot Integrations. Do not expose it through a public tunnel or reverse proxy. The optional Causal checkpoint and independent public key may be configured using PA_CAUSAL_CHECKPOINT and PA_CAUSAL_PUBLIC_KEY for a scoped checkpoint; without these it reports consistency only.

1. Administrator creates a scoped system and explicitly assigns existing operator/auditor IDs (initial IDs are admin, operator, auditor).
2. Disconnect and connect as an operator; import a genuine raw Agent Receipt package and Causal Proof investigation. Only the pinned local verifiers run; no artifact content may direct executable commands or trust configuration.
3. Auditors can read assigned systems; operators can write companion observations; administrators provision system memberships. Unassigned systems are not accessible. An auditor or administrator cannot import as an operator.
4. Open an assigned system in the browser workbench. Record human scope, add evidence, derive assessment and export redacted JSON. Companion observations appear in the report but never change a requirement to supported automatically.
5. The separate browser workbench is memory-only for ordinary document analysis; the server durably retains registered systems, encrypted companion source bytes and their verification observations. Export before disconnect or changing roles. Private workspaces are cleared from browser memory when switching pilot roles.

## Custody and recovery boundaries
AES-256-GCM encrypts system metadata and raw companion bytes at rest with a 32-byte operator-managed key, unique nonce and context-bound authentication. The database retains observation metadata and a consistency hash chain; this is not full-database encryption or external anchoring. File permissions are defense-in-depth, not independent administration. Source digests bind bytes, not real-world source truth. The local service verifies the persisted chain, metadata and source bytes against their recorded digests. Whole-database rollback or privileged rewriting cannot be excluded without external checkpoint custody. Stop the service before copying the database and keep the encryption key separately protected. Restore into a disposable isolated directory and rerun the consistency verification before relying on it. A lost key cannot be recovered by the app. Rotation, backup policy/retention, production identity, immediate credential revocation, hardware/managed key custody, independent assessment and real customer pilots remain external production gates.
To revoke a role token, stop the pilot, replace its configured digest with a new independently generated role credential, and restart. This is not a real-time OIDC revocation guarantee.
