# Football Tournament Pro V1.0 · 17 December 2026

**Deployed and digitally verified. Physical venue testing and customer acceptance remain pending.** Additional spend RM0. Coach Azizi's Founder Licence remains disabled with no tournament or expiry assigned. No customer account, licence or record was changed by this release.

[Worker #37](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49943840873) and [Pages #48](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49943838934) passed for [759d499b9ee737df67bd31902cb9af116fc8ed41](https://github.com/shafandi84-arch/football-tournament-manager/commit/759d499b9ee737df67bd31902cb9af116fc8ed41). The subsequent package and register commit is documentation only. The Worker continues to report the deployed SHA.

[Demo](https://football-tournament-api.shafandi84.workers.dev/app/?demo) · [Final results](https://football-tournament-api.shafandi84.workers.dev/app/?demo&phase=final) · [Staff](https://football-tournament-api.shafandi84.workers.dev/app/) · [Release package](release/v1.0/README.md) · [Operating limits and recovery](HANDOVER.md)

## Phase position

Phases 1–6 remain deployed. Phase 7 passed nine automated test groups including role-specific Chrome sessions and isolated D1 workflows. Phase 8 delivered both handbooks, onboarding steps and unsigned venue and customer forms. Next conduct the physical rehearsal and obtain the customer's independent decision. Keep unconfirmed licences disabled.

- The commercial demo builds 16 teams, 240 unique players, 4 groups, 4 pitches and 40 matches in memory. Matchday shows 32 results, 4 live third-place matches and 4 scheduled finals. Final results show four winners. Fee receipts RM2,520 plus RM500 sponsorship less RM800 expenses give RM2,220 net. RM360 remains due.
- Chrome visited all 13 staff modules and six fan tabs in both languages at 360, 820 and 1366 px. No data API traffic occurred during the isolated walkthrough. Separate PDF tests checked long names, all eight poster formats and 16 individual participation pages per language. Fixture and roster tests verified event ownership and goal totals.
- A separate end-to-end isolated acceptance event used 16 teams, 144 players, 31 referee submissions and approvals, one champion, RM2,580 net and zero outstanding. The ranked-cup D1 drill covered 40 fixtures. No live customer login, load test or production restore was performed.
- Live read-only checks verified release SHA, database connection, hosted assets, both licence notices, the demo switch, the 240-player count, champion, all 13 navigation entries, media preview, public standings and Malay stadium display. Device widths are emulated. The acceptance forms remain unsigned.

## Module integration

| Module | Frontend | Backend | Test evidence | Outstanding acceptance |
|---|---|---|---|---|
| Overview | DEPLOYED | DEPLOYED | PASS 360, 390, 820, 1280 and 1366px layout checks | Accessibility review |
| Tournament | DEPLOYED | DEPLOYED | PASS creation, configuration and archive | Separate records per division |
| Registration | DEPLOYED | DEPLOYED | PASS 1,000 XLSX rows, quoted CSV, duplicate and mixed batch rollback | Real organizer rehearsal |
| Scheduling | DEPLOYED | DEPLOYED | PASS 392 synthetic draws and 32,500 fixtures plus byes and ranked cups | Confirm venue-specific rules |
| Match centre | DEPLOYED | DEPLOYED | PASS scoped referee, shootout, walkover, correction, standings | PASS two pitches and stale same-match protection in three Chrome sessions. Real venue NOT TESTED |
| Players | DEPLOYED | DEPLOYED | PASS eligibility and scoring events | Manual suspension decisions and print review |
| Fan zone | DEPLOYED | DEPLOYED | PASS privacy, publication states, team filters | Review free text before publishing |
| Stadium | DEPLOYED | DEPLOYED | PASS simulated rotation and cadence | Full-day physical display NOT TESTED |
| Media | DEPLOYED | DEPLOYED | PASS 8 distinct downloads and preview parity | Review customer content fit |
| Finance | DEPLOYED | DEPLOYED | PASS signed correction, duplicate guard, CSV and XLSX | Manual receipt reconciliation |
| Awards | DEPLOYED | DEPLOYED | PASS A4 PDF page counts and award writes | Physical print NOT TESTED |
| Branding | DEPLOYED | DEPLOYED | PASS mock HTTPS logo, missing asset and contrast fallback | Actual customer logo host NOT TESTED |
| Administration | DEPLOYED | DEPLOYED | PASS licences, account suspension, snapshot restore, 13-table clone and usage estimates | Account-wide quotas monitored in Cloudflare |

## Measured capacity and boundaries

The isolated ranked fixture reported 11,136 characters out of a 350,000-character operations limit and 18–19 D1 rows for the public batch. At that measured rate, 25 visible screens refreshing every 90 seconds for eight hours would use approximately 8,000 endpoint reads and 144,000–152,000 rows, excluding other requests. This is an estimate. Deployment capacity is not guaranteed. Use the actual event’s Admin estimator and the Cloudflare account dashboard. No production rollback was performed. The recovery drill tested logical reconstruction of the application schema, indexes and rows, session invalidation, foreign keys, account and roster isolation. It did not exercise Cloudflare Time Travel.


## Archived checkpoints

Earlier open items below describe previous builds. Use the V1.0 status above for current decisions.

# Commercial Release V1.0 · Acceptance in progress

Run [34](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49942222787) VERIFIED ef90843a0b88631ff82127af5284a7bca79abac8. PASS 8/8 including long-label A4 validation in BM and EN, all media formats and sixteen distinct certificates per language. Physical venue and customer acceptance NOT TESTED. Founder inactive. RM0 additional spend. Next verify the complete event and role-specific access in a single fixture.

# Football Tournament Pro · Release register

**Pilot deployed. Commercial acceptance remains open.** Work resumed at a67c77e39c44b5b7396803bd64b383efa395e92a after Worker #25. Additional spending RM0. Founder configuration remains inactive, with no agreed dates entered. [Operator and handover guide](HANDOVER.md).

## Release evidence

**VERIFIED** [Worker #33](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49874221304) and [Pages #43](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49874217865), c2eb1cf110c5878d2b1fa2d2848ab404924bc5af. Seven automated test groups passed, zero failures. Worker returned exact release SHA and D1 connected. Hosted assets matched the build. Read-only Chrome opened the staff login shell, demo dashboard, media preview, fan standings with 16 teams and Malay TV. Real customer sign-in and production load NOT TESTED. A documentation-only commit updates this record without changing the Worker.

## Phase position

1. Foundation and registration — DEPLOYED. Isolated XLSX and CSV workflows, cross-tournament permissions, manager first registration, rate limits, expiry, deadlines and atomic rollback tested. Each independent division uses its own scoped tournament record.
2. Operations — DEPLOYED. New direct elimination byes and ranked Cup, Plate, Bowl and Shield. Tested 2–32 direct entrants and 2, 4 and 8 equal four-team groups. Complete 16-team ranked event exercised through the API, including 40 games and four distinct champions.
3. Fan and player experience — DEPLOYED. Verified four public score states, assigned referee names, profile eligibility and jersey-only leaderboards. Six stadium transitions and refresh timing tested with a simulated browser clock.
4. Media, finance and awards — DEPLOYED. Eight 1200px PNG downloads matched their previews. Correcting a financial entry retains the original and creates an offset with a reason. CSV and UI totals reconciled. Sixteen certificates generated sixteen A4 pages.
5. Commercial controls — DEPLOYED. Identity scope, licence suspension, expiry, extension by renewal, export and role restrictions tested. Logical restore drill passed on ephemeral databases. Customer activation pending details.
6. UI — DEPLOYED. Desktop, tablet and mobile checks passed. BM includes staff navigation, registration, media and public tables. Some prompts, validation messages and technical terms remain in English.
7. Quality assurance — IN PROGRESS. Hosted deployment checks and isolated automation recorded below. No production load tests or authenticated production test data.
8. Demo and handover — IN PROGRESS. Fictional Under-12 cup, staff demo, fan and TV views and manuals delivered. Physical venue assessment and customer-specific branding remain unverified.

## Next unfinished work

Phase 7/8 pilot acceptance. Next test long multilingual team names and award labels in PNG and PDF outputs, finish residual BM prompts, and validate the physical venue screens and print setup before handover. Do not activate Coach Azizi without confirmed details. Preserve the deployed Worker SHA when committing documentation-only updates.

## Historical evidence

### Continuation from a67c77e

| Worker run | Commit | Outcome |
|---|---|---|
| 26 | 6b2ca0e99f67868464707525c724630cfafa7d5b | PASS isolated recovery |
| 27 | e08b18784014468d97e93e24a3e719da7cb5028c | PASS previews, contrast, stadium |
| 28 | c0c54990a373b4633b0aa2f44088de659f817aa0 | PASS byes and four cups |
| 29 | 63057f512b0c95546bec80a2aa9885b325e9ab9f | FAIL test fixture was private during public assertion. Deployment gated. |
| 30 | 7cea9b354b81529b0434e3a063a2d6717a8b4100 | PASS corrected fixture and tested private, live, submitted and approved states |
| 31 | 8f8412cbaab511cd8a5834b69750ca3dfd91fdb1 | PASS capacity and full ranked tournament |
| 32 | b8121d5d7e18aec05484e58b06d3f06e676b31d4 | PASS hosted Chrome, seven test groups, D1 and assets |

### Earlier milestones



**VERIFIED** Worker 7e308c1a7d2ee471bd1367c7bb961a33f2759435 · [Actions #25](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49863442971) · [Pages #34](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49863442132). Six suites PASS, zero failures. Worker health verified exact release and D1 connected. Live Malay stadium → staff login verified. Registry-only updates leave deployed Worker unchanged.

Runs 22–24 failed the bulk print check. The test explicitly forced screen media. After isolating the print layout and selecting print media at PDF generation, pdf-lib counted exactly 16 pages. PASS isolated browser, engine sweep, fictional cup, corrections, scheduling and Worker API. No live stress test, live customer sign-in or database rollback.

**Resume here** — Phase 7/8 pilot acceptance. First test full D1 backup and recovery in a disposable isolated database, including accounts, team rosters and licences beyond the tested operations snapshot. Next review external branding, all print/media templates and TV rotation, finish remaining BM strings and assess capacity before customer onboarding. Founder details still unconfirmed. See HANDOVER.md.

## Prior releases

Worker ccf8fef68337dffa4178a142c3196554a4afb3b8 · [Actions #21](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49862524311). PASS 6/6 including isolated Chrome and Miniflare tests. Worker deployment, SHA, D1 query, dashboard and hosted asset checks succeeded. PASS ledger recovery after subsequent expense, approved score preservation and Malay standings.

Superseded by #25. No customer licence activated.

## Execution history

2f93aa4a2eb310f5912c1388a2e40437b033b4a4, Run [19](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49861924724). PASS 6/6 including 392 synthetic draws and 32,500 fixtures, desktop KPI row and mobile layout. Worker SHA, assets and D1 verified. 

Previous release c8105507257b4f3e4334ecfe748ada842fd5a57f, Run [18](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49861579435). PASS 5/5 including browser licence activation, team approval, schedule generation, result approval and fee entry. Verified SHA, D1 and assets. Run 17 selector targeted hidden stats, corrected in 18. Synthetic sweep passed outside CI, now added to Actions. 

### Baseline and fixes
# Football Tournament Pro | V3
Baseline verified c661962938d6f7487682628a7bbf9b7f633c183f, Actions 49856741841. Phase 1 IN PROGRESS. RM0 additional expenditure.
Registration, administration, tournaments integrated in v2/registration.html and v2/worker.js. Run 8 passed the combined isolated suite, Worker deploy and DB probe. Browser and distributed-account coverage pending.
Overview, scheduling, match centre, players, fan zone, stadium, media, finance, awards and branding pending full integration. No commercial release.

Verified Worker and Pages deployment 61a773c048af017205cf35c136ed66d648f7c6d9 (API #9 49858503772, Pages #18). PASS isolated XLSX 1000 rows, concurrent and distributed login limits, roles, duplicate and expiry, Worker SHA, database and both Excel assets.
Phase 2 engine TESTED in JS for 16 teams, corrections, penalties, walkover and third place. Operations API and additional integration tests IN PROGRESS. UI wiring pending.

Run 10 FAIL schedule endpoint, fixed in 03a4879a13739651f669e44738f3eab17aa84f81. Run 11 PASS all 3 tests including operations and privacy. Deploy command succeeded but immediate SHA/DB check FAIL. Retrying propagation with same strict check. Phase 3 public matchday, stadium and fictional demo integrated. Staff controls pending.

Verified 03de1cc79b057fff72454a82a94a4c6ef900fca6, API #12 49859568368 and Pages #21. PASS 4 tests, production SHA, D1 and assets. Live fictional fan page opened. Phases 4–8 IN PROGRESS. New dashboard and browser integration suite awaiting execution.

Run #13 49860115314 VERIFIED 023347363d2affd5a7a1494f8d5d4f6f51d6da03. PASS 5/5 including 390px Chrome, language navigation, demo exports, certificate PDF, staff login and tournament creation on local D1. Phase 7 testing and Phase 8 handover IN PROGRESS.

Run #14 3a6505d1d0de51fd8d44ab7235f631b9e1baa543 PASS 5 isolated tests, deployment and SHA/DB. Immediate asset step FAIL (401). Browser subsequently opened live /app/, /app/?demo and /app/fan?demo&tv=1 including scheduling and RM 2220 net. Recheck all assets with retry. No real customer activated.

Run #15 FAIL in Chrome while rendering dashboard. Backend PASS suspension, resume, renewal, expired export, unpublish and simultaneous write controls. Fixed snapshot control rendering and separated unpublish action. Retry required.

Run #16 49861087692 VERIFIED 88a603975ee5f9c208de72aa834fedbd16b579d7. All 5 tests passed, production SHA and D1 verified. SheetJS, licence, QR and staff module byte checks passed. Phase 7 additional workflow coverage IN PROGRESS. See HANDOVER.md.
