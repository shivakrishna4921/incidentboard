# # Code0 review log

## 2026-12-11 — Client race-condition / state-sync review: IncidentList.jsx & IncidentDetail.jsx

Reviewed (read-only; no client code changed):
- `client/src/pages/IncidentList.jsx`, `client/src/pages/IncidentDetail.jsx`
- supporting: `components/Filters.jsx`, `components/Pagination.jsx`,
  `components/IncidentForm.jsx`, `api/axios.js`, `App.jsx`
- server contract (to verify API claims): `server/src/services/incidentService.js`,
  `server/src/controllers/incident.controller.js`

Method: PR Reviewer helper produced 7 findings. Each was then checked
against the actual source. **Verified = confirmed in the code as written.**
**Suggested / not fully verified = the helper's recommendation or a claim
that could not be confirmed.** No runtime reproduction was done (no test
runner configured for the client).

---

### Finding 1 (helper: BLOCKER) — `loadDetail()` cannot be cancelled or sequenced
`IncidentDetail.jsx:42-65`

- **Verified:** `api.get` at line 44 passes no `{ signal }`; the effect at
  61-65 has no cleanup; nothing discards an out-of-order response. All four
  mutations end with `await loadDetail()` (lines 76, 87, 117). The only
  guard is `loadedId` (lines 33-34), which derives the spinner and is itself
  overwritten in `finally` (line 57).
- **Verified (sequence A, mutation vs mutation):** click *Investigating*,
  then *Resolved* quickly — GET#1 and GET#2 race; whichever lands last wins
  via `setIncident/setComments/setTimeline` (45-47). A stale GET#1 can
  revert the UI to *Investigating* and hide the `→Resolved` timeline entry
  until the next mutation.
- **Verified by reading `App.jsx:44-49` (sequence B, navigation):** the
  detail route has no `key`, so React Router reuses the component when
  `:id` changes. Navigate A→B with A's GET still in flight: B finishes →
  `loadedId=B`; A's GET lands late → applies A's data and its closure
  `finally` sets `loadedId=A`; `loading = loadedId !== id` stays `true`;
  the effect does not re-run (dep `[loadDetail]` unchanged since the last
  render's id already matches B's). Page stuck on “Loading incident…”
  (127-133) until remount. A late old-id *error* also clears B's data
  (50-52).
- **Suggested fix (helper, not implemented):** monotonic sequence ref +
  per-call `AbortController`; apply results only if seq is latest, captured
  id is still current, and not aborted; set `loadedId` only then; effect
  cleanup aborts and bumps the sequence.

### Finding 2 (helper: MAJOR) — No busy lock on Detail mutations
`IncidentDetail.jsx:72-125, 198-230`

- **Verified:** `handleStatusChange` (72-80) sets no busy state; status
  buttons are disabled only when they match the current status (208).
  `postingComment` (40) and `saving` (37) gate only their own submit
  buttons (301; form submit).
- **Verified:** double-clicking the same target fires twice, since
  `incident.status` does not change until reload; a comment POST (113)
  overlapping a status PUT (75) produces two racing `loadDetail()` GETs —
  the “comment disappears” symptom is the stale snapshot winning (see
  Finding 1).
- **Verified server claim:** `incidentService.js:118-124` (post-B2-fix) now
  records `status_changed` whenever status changes; there is no version
  guard, so two concurrent PUTs can write duplicate/overlapping rows.
- **Verified server claim:** PUT returns the updated `incident`
  (`incident.controller.js:25`) and POST returns the created `comment`
  (`:39`), but Detail discards both responses (75, 85, 113).
- **Suggested fix (helper):** one `mutating` flag (ref-backed to close the
  synchronous double-click window) for mutation + reload; disable
  status/edit/delete/comment controls; optionally apply the PUT/POST
  responses directly, then a sequenced reload for the timeline only.

### Finding 3 (helper: MAJOR) — Successful mutation + failed reload wipes good data
`IncidentDetail.jsx:49-55, 75-76, 85-87, 113-121`

- **Verified:** `loadDetail`'s catch nulls incident/comments/timeline and
  sets a generic error; callers `await loadDetail()` inside their `try`,
  but `loadDetail` swallows its own error, so caller catches never see
  reload failures. This makes the non-fatal banner path `error && incident`
  (155-159) unreachable after a successful mutation.
- **Verified:** comment body is cleared *before* the reload (116), so a
  failed reload cannot cause a duplicate re-post; the user just sees wiped
  state with no `commentError`.
- **Verified:** PUT/POST *rejections* are handled correctly today (status:
  77-79; comment: 118-121) — the defect is specific to reload-after-success.
- **Suggested fix (helper):** initial-load vs reload semantics — only
  clear state on initial-load failure; on reload failure keep data, show
  “saved, but refresh failed” + Retry (re-GET only, never re-POST).

### Finding 4 (helper: MAJOR) — List pagination has two sources of truth; server never clamps
`IncidentList.jsx:33, 68-72, 152-157`; `Pagination.jsx:14, 22`;
`incidentService.js:41-43`

- **Verified:** requests use `filters.page`, but `Pagination` is fed
  `data.page` (153) and computes targets from it. Server echoes the
  requested page unclamped and `totalPages = max(1, ceil(total/limit))`
  (41-43); `skip = (page-1)*limit` (27) with no upper clamp.
- **Verified sequence:** on page 5, type a filter → `filters.page=1`,
  `loading=true`, but Pagination still shows stale “Page 5 of {old}” and
  stays enabled during loading; clicking *Next* then sets page
  `data.page+1 = 6` against the narrow filter.
- **Verified:** out-of-range page returns `{ items: [], page: 99,
  totalPages: 1 }` → UI shows “Page 99 of 1”; if `total` hits 0,
  `Pagination.jsx:2` hides the controls entirely (recovery = change
  filters/Reset).
- **Suggested fix (helper):** drive controls from `filters.page`, disable
  during `loading`; clamp client-side (if `page > totalPages && total > 0`,
  set `filters.page = totalPages`) and/or server-side (count first, clamp
  before `skip`).

### Finding 5 (helper: MINOR) — List fetch error leaves stale items under new filters; no retry
`IncidentList.jsx:43-48, 130-134, 136-149`

- **Verified:** catch sets `error` but preserves `data`; render shows old
  items (144-150) while inputs show the new filters. No retry affordance.
  After an error, `data.page` (old) and `filters.page` (new) diverge for
  later Prev/Next (see Finding 4).
- **Suggested fix (helper):** clear items/total on non-abort error, or tag
  data with the filters it belongs to; add a Retry button bumping a fetch
  nonce in the effect deps.

### Finding 6 (helper: MINOR) — Per-keystroke requests, no debounce; list flashes loading card
`Filters.jsx:19, 62`; `IncidentList.jsx:56-60, 74-80, 136-139`

- **Verified:** search (`q`, Filters:19) and service (Filters:62) call
  `onChange` per keystroke → effect refetch. `grep` confirmed no debounce
  anywhere in `client/src`. Each fetch sets `loading=true`, replacing the
  list with “Loading incidents…” (136-139).
- **Suggested fix (helper):** local draft state for `q`/`service` inside
  Filters, commit debounced (~250-300ms, `page:1`); selects/Reset stay
  immediate; keep previous items visible during loading.

### Finding 7 (helper: MINOR) — Create succeeds but new incident may be invisible under retained filters
`IncidentList.jsx:82-93`

- **Verified:** `handleCreate` resets only `page` (89, functional update);
  `q/status/severity/service` are preserved, so a newly created incident
  that doesn't match active filters won't appear. POST response is
  discarded.
- **Suggested fix (helper):** reset filters (or at least the matching
  ones) after create, and/or navigate to the new incident's detail page
  using the POST response.

---

### Confirmed correct (helper findings verified as sound — no action needed)

- **IncidentList abort wiring is correct.** `AbortController` per effect
  run (74-80), signal passed to `api.get` (36), both catch (44) and
  `finally` (50) guarded by `!signal.aborted`. Stale list responses cannot
  overwrite newer ones. (The residual issue is request *volume* per
  keystroke — Finding 6 — not correctness.)
- **Per-keystroke filter edits reset `page` to 1** (`Filters.jsx:6`) —
  correct; separates from the `data.page` staleness in Finding 4.
- **Detail never renders with a null incident:** `loading` derived from
  `loadedId !== id` (34) plus the `error && !incident` full-screen branch
  (134-145) guard the article render (172, 183-192).
- **Comment double-submit is guarded** by `postingComment` (301) — though
  it does not guard against a concurrent status/comment overlap
  (Finding 2).
- **`IncidentForm` is purely controlled local state** initialized once from
  `initialData` (12-18); remount behaviour on edit is consistent, and
  Detail closes the form before reloading (86-87).

### Not verified / beyond scope

- No runtime reproduction (no client test runner exists); sequences above
  are derived from reading the code paths.
- The helper's Finding 7 was truncated in delivery (“discards the POST res…”);
  the remainder was reconstructed and verified against `IncidentList.jsx:
  82-93` and `incident.controller.js:11`.

### Status-of-fix priority (per helper, verified ones first)

1. Finding 1 — jail `loadDetail` (sequence + abort + id check).
2. Finding 2 — single `mutating` lock across Detail mutations.
3. Finding 3 — reload-failure must not wipe saved data.
4. Finding 4 — single pagination source + clamping (client and/or server).
5. Findings 5-7 — stale-on-error display, debounce, create visibility.

No client code was changed in this review.

### Follow-up: 

Findings 1 and 2 were fixed in commit fc7fec3 (AbortController + status lock). 

Findings 3-7 remain open and are listed as known limitations in the README
