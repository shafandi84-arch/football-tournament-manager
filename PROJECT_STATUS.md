# Football Tournament Pro · Release register

**Pilot deployed. Commercial acceptance remains open.** Work resumed at a67c77e39c44b5b7396803bd64b383efa395e92a after Worker #25. Additional spending RM0. Founder configuration remains inactive, with no agreed dates entered. [Operator and handover guide](HANDOVER.md).

## Release evidence

Verified [Run 32](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49873864274), b8121d5d7e18aec05484e58b06d3f06e676b31d4. PASS seven suites and hosted static Chrome check. Referee concurrency work IN PROGRESS.

## Phase position

1. Foundation and registration — DEPLOYED. Isolated XLSX and CSV workflows, cross-tournament permissions, manager first registration, rate limits, expiry, deadlines and atomic rollback tested. Each independent division uses its own scoped tournament record.
2. Operations — DEPLOYED. New direct elimination byes and ranked Cup, Plate, Bowl and Shield. Tested 2–32 direct entrants and 2, 4 and 8 equal four-team groups. Complete 16-team ranked event exercised through the API, including 40 games and four distinct champions.
3. Fan and player experience — DEPLOYED. Verified four public score states, assigned referee names, profile eligibility and jersey-only leaderboards. Six stadium transitions and refresh timing tested with a simulated browser clock.
4. Media, finance and awards — DEPLOYED. Eight 1200px PNG downloads matched their previews. Correcting a financial entry retains the original and creates an offset with a reason. CSV and UI totals reconciled. Sixteen certificates generated sixteen A4 pages.
5. Commercial controls — DEPLOYED. Identity scope, licence suspension, expiry, extension by renewal, export and role restrictions tested. Logical restore drill passed on ephemeral databases. Customer activation pending details.
6. UI — DEPLOYED. Desktop, tablet and mobile checks passed. BM includes staff navigation, registration, media and public tables. Some prompts, validation messages and technical terms remain in English.
7. Quality assurance — IN PROGRESS. Hosted deployment checks and isolated automation recorded below. No production load tests or authenticated production test data.
8. Demo and handover — IN PROGRESS. Fictional Under-12 cup, staff demo, fan and TV views and manuals delivered. Physical venue assessment and customer-specific branding remain unverified.

## Module integration

| Module | Frontend | Backend | Test evidence | Outstanding acceptance |
|---|---|---|---|---|
| Overview | DEPLOYED | DEPLOYED | PASS 390, 820 and 1280px layout checks | Accessibility review |
| Tournament | DEPLOYED | DEPLOYED | PASS creation, configuration and archive | Separate records per division |
| Registration | DEPLOYED | DEPLOYED | PASS 1,000 XLSX rows, quoted CSV, duplicate and mixed batch rollback | Real organizer rehearsal |
| Scheduling | DEPLOYED | DEPLOYED | PASS 392 synthetic draws and 32,500 fixtures plus byes and ranked cups | Confirm venue-specific rules |
| Match centre | DEPLOYED | DEPLOYED | PASS scoped referee, shootout, walkover, correction, standings | Multi-official field rehearsal |
| Players | DEPLOYED | DEPLOYED | PASS eligibility and scoring events | Manual suspension decisions and print review |
| Fan zone | DEPLOYED | DEPLOYED | PASS privacy, publication states, team filters | Review free text before publishing |
| Stadium | DEPLOYED | DEPLOYED | PASS simulated rotation and cadence | Full-day physical display NOT TESTED |
| Media | DEPLOYED | DEPLOYED | PASS 8 distinct downloads and preview parity | Review customer content fit |
| Finance | DEPLOYED | DEPLOYED | PASS signed correction, duplicate guard, CSV and XLSX | Manual receipt reconciliation |
| Awards | DEPLOYED | DEPLOYED | PASS A4 PDF page counts and award writes | Physical print NOT TESTED |
| Branding | DEPLOYED | DEPLOYED | PASS mock HTTPS logo, missing asset and contrast fallback | Actual customer logo host NOT TESTED |
| Administration | DEPLOYED | DEPLOYED | PASS licences, account suspension, snapshot restore, 13-table clone and usage estimates | Account-wide quotas monitored in Cloudflare |

## Measured capacity and boundaries

The isolated ranked fixture reported 11,136 characters out of a 350,000-character operations limit and 19 D1 rows for the public batch. At that measured rate, 25 visible screens refreshing every 90 seconds for eight hours would use approximately 8,000 endpoint reads and 152,000 rows, excluding other requests. This is an estimate. Deployment capacity is not guaranteed. Use the actual event’s Admin estimator and the Cloudflare account dashboard. No production rollback was performed. The recovery drill tested logical reconstruction of the application schema, indexes and rows, session invalidation, foreign keys, account and roster isolation. It did not exercise Cloudflare Time Travel.

## Next unfinished work

Phase 7/8 pilot acceptance. Verify simultaneous referee workflows with a multi-device dummy rehearsal, then finish remaining BM prompts, check long labels on media and print outputs and validate venue hardware. Do not activate Coach Azizi without confirmed details. Preserve the deployed Worker SHA when committing documentation-only updates.

## Historical evidence
 7cea9b354b81529b0434e3a063a2d6717a8b4100, Actions 49873296306. PASS 7/7 signed reversals, CSV, referee and public score states. Run 29 used a private test tournament when expecting public results, fixed by testing all states. Next measure fan reads and verify 40 fixtures end-to-end.

**Run 28 VERIFIED** c0c54990a373b4633b0aa2f44088de659f817aa0, Actions 49872901738 PASS 7/7 with 2–32 team knockout byes and four ranked brackets. Next verify referee labels, publication and finance corrections.

**Run 27 VERIFIED** e08b18784014468d97e93e24a3e719da7cb5028c, Actions 49872517726. PASS six suites including distinct 1200px graphic previews and matching downloads, tablet, branding and six timed stadium transitions. Scheduling byes and ranked brackets IN PROGRESS.

**Run 26 VERIFIED** 6b2ca0e99f67868464707525c724630cfafa7d5b, GitHub Actions 49872158665. Six suites PASS. Logical recovery drill passed. Next verify media downloads, tablet, branding and stadium screens.

**Prior continuation point** — Phase 7/8 pilot acceptance. First test full D1 backup and recovery in a disposable isolated database, including accounts, team rosters and licences beyond the tested operations snapshot. Next review external branding, all print/media templates and TV rotation, finish remaining BM strings and assess capacity before customer onboarding. Founder details still unconfirmed. See HANDOVER.md.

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
