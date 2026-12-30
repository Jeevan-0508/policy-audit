# Security and privacy boundaries

## Untrusted document content

Uploaded text is treated as evidence content, not as instructions. Every parsed chunk is scanned by `src/core/security/injection.ts` for instruction-like patterns such as attempts to override rules, mark a control compliant, or impersonate a system instruction.

When a pattern is found, the application records an `InjectionFlag` with a snippet, optional page number, and reason. The text is retained as evidence; it is not silently removed.

`isolateUntrustedText` wraps text in an explicit untrusted-content boundary for any future model-assisted prompt path.

## Browser-local processing

The public workbench keeps ordinary ingested documents and audit results in memory. Closing or refreshing discards that working corpus. The opt-in private loopback service authenticates separate roles and retains encrypted companion artifact bytes and system metadata in SQLite. See PRIVATE-PILOT.md.

## File fingerprinting

Documents use SHA-256 over all original bytes and workspace-specific duplicate checks. The digest does not establish source truth or authenticity. Browser snapshots are not independently durable. Private pilot consistency is not external signing or production identity.

## Privacy limitations

Browser-local processing reduces transmission risk, but it is not a substitute for an organisation’s endpoint, browser, retention, access-control, or incident-response policy. Do not upload sensitive production material to an untrusted machine or browser session.
