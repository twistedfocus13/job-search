# Job Search: Cisco-style regression report — 2026-12-26
## Scope
Dad, Amy, and general workspaces; disposable synthetic encrypted fixtures; no real job data, reviews, settings, applications or contacts changed. Original encrypted payloads, site authentication and last-pull file are preserved.
## Reproduced defects and corrections
| Defect | Correction / acceptance |
|---|---|
| Distinct requisitions at the same URL path were discarded as duplicates | Preserve requisition query keys; normalize only recognized tracking parameters; repeated links deduplicated. |
| Storage errors falsely reported success | Dad and general/Amy saves report actual failure; Dad remains visibly unsaved on card switch until a successful retry. |
| Dad posting fields offered edits which could not persist | Shared facts now explicitly read-only; review, notes and classification remain editable. |
| Large Amy encrypted workspace failed to serialize | Chunk base64 conversion; 65 long-note synthetic jobs persisted and could reopen. |
| Delayed general search could contaminate a switched workspace | Assignment guards retain target profile. |
| Amy quick search used $65k instead of $60k | Use $60k and accept only original posted dates within seven days; unknown dates not presented as verified fresh. |
| Crowded ring and Idea Web cards overlapped / had invisible hit targets | Pack measured cards into pages, retain full list and labels, compact on narrow screens, re-pack on resize. |
## Evidence
- 27 functional/error scenario checks (18 core, 4 failure/storage, 5 additional).
- 132 responsive probes across 12 views and 11 viewport profiles, including 320×568 phone, folded and portrait tablets, landscape phone, desktop, full-HD and simulated ViewSonic/split display.
- 12 dense-map checks (2 map modes × 6 viewport sizes), each enumerating all 53 active fixture cards without overlap or blocked hit targets; 65 total records including archived.
- JavaScript syntax and unchanged encrypted payload verification.
- No real employer APIs or actual applications exercised; fake ATS requests used on isolated localhost. Physical ViewSonic and live third-party search rate limits remain unverified. Static browser passcodes do not replace server-side authorization.
## Repeat
From a local checkout install Python cryptography, run `python tests/job-qa/prepare-fixture.py`; it creates a disposable `qa-local/` directory containing synthetic data and the test pages. Serve only that directory on localhost (e.g. `python -m http.server 4173 --directory qa-local`). Run jobqa.html, failures.html, extra.html, map-tests.html on the isolated origin. Tests manipulate fixture storage only. Never run them on the production origin. The .txt extensions prevent direct execution on public Pages.
