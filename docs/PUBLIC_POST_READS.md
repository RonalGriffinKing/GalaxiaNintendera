# Public posts: anonymous read diagnosis (17 December 2026)

Confirmed against the deployed Firestore service using anonymous REST queries and the same public Firebase configuration as Studio/web (same project). No writes, tokens or rule changes.

- status=approved, visibility=public, releaseAt<=PC time: HTTP 403 PERMISSION_DENIED.
- Identical query with cutoff one minute earlier: HTTP 200, five documents (limit 5).
- PC clock observed about two seconds ahead of Firestore HTTP Date.
- Using publicPostClock synchronized against https://galaxianintendera.com/ HEAD Date: HTTP 200, five documents.
- Unfiltered collection query: HTTP 403. Future-release query: HTTP 403.

The rules candidate requires releaseAt <= request.time. Query authorization must prove that every possible result is allowed; a visitor cutoff ahead of the server fails even when all stored documents are old. Administrative reads can bypass this branch. Repairing status/visibility/releaseAt on old posts does not repair the query cutoff.

Fix: main.js synchronizes a public clock before mounting Vue. publicPosts.js, Home2Page and CategoryPage use publicPostNow; PostPage inherits the shared query. Time advances using performance.now rather than the editable device clock. A one-second margin covers HTTP Date precision. HEAD requests use no-store; existing service worker ignores HEAD. If the Date header/network is unavailable, the fallback subtracts 60 seconds from local time; extreme device skew still requires restoring connectivity/server headers.

Validation: 338 tests / 60 files passed; public build 451 modules passed. Real anonymous corrected queries passed without weakening data permissions. Local candidate files are not proof of all deployed rules: the native Firebase console inspection failed due to the computer-use tool becoming unavailable. The claim here is based on actual deployed read responses, not on pretending the console was inspected.

Files: src/services/publicPostClock.js and its test; src/main.js; publicPosts.js; Home2Page.vue; CategoryPage.vue; PROJECT_MAP.md. Studio migration remains unchanged. Correction is local until web code is committed/published; no deployment or push performed during this investigation.
