# Football Tournament Pro · V3 release register

**Pilot only. Commercial acceptance IN PROGRESS.** Phase 7 regression and Phase 8 handover. Additional spend RM0. No real Founder account or agreed expiry. See [operating guide](HANDOVER.md).

Status applies to the listed coverage only. Frontend and backend integration are in the same Worker deployment except fictional demo data which runs entirely in the browser. Every module remains IN PROGRESS for full commercial acceptance.

| Module | Frontend | Backend | Executed coverage | Remaining review |
|---|---|---|---|---|
| Overview | DEPLOYED | DEPLOYED | PASS mobile KPIs and computed champion | tablet and accessibility |
| Tournament | DEPLOYED | DEPLOYED | PASS creation, settings and archive lock | use a separate tournament per age division |
| Registration | DEPLOYED | DEPLOYED | PASS accounts, manager assignment, 1,000 XLSX rows, duplicates, scope, quoted CSV, templates and deadline | edge cases in mixed valid/invalid batches |
| Smart scheduling | DEPLOYED | DEPLOYED | PASS draw, pitch/rest, 392 synthetic tournaments and 32,500 fixtures | byes and separate consolation paths |
| Match centre | DEPLOYED | DEPLOYED | PASS referee restrictions, events, shootout, walkover, corrections, progression | simultaneous field rehearsal, correction of started downstream rounds intentionally blocked |
| Players | DEPLOYED | DEPLOYED | PASS eligibility profile, scorer events | manual suspension decisions, lineup print checks |
| Fan zone | DEPLOYED | DEPLOYED | PASS publication guard, jersey rankings, bracket and team filters | privacy review of free text and team aliases |
| Stadium | DEPLOYED | DEPLOYED | PASS live demo opens | TV rotation and readability over full day NOT TESTED |
| Media | DEPLOYED | DEPLOYED via operations | PASS demo PNG download | visual review of all templates |
| Finance | DEPLOYED | DEPLOYED | PASS ledger, balances, demo XLSX | CSV reconciliation and corrections |
| Awards | DEPLOYED | DEPLOYED | PASS demo PDF bytes, award writes | PASS 16 A4 pages for 16 teams, visual acceptance pending |
| Branding | DEPLOYED | DEPLOYED | PASS settings and demo sponsor | external logo and contrast verification |
| Administration | DEPLOYED | DEPLOYED | PASS activation, hold, expiry, renewal, account suspension, snapshot restore | PASS isolated 13-table logical restore, quota monitoring manual |

## Boundaries

Isolated test suites use synthetic data and local Miniflare on GitHub Actions. No production load or authentication stress tests. No customer credentials in the repo. Live capacity NOT TESTED. Partial BM translation. Do not treat successful tests as proof of every module. See HANDOVER.md for free-tier limits and backup scope. Preserve run history below.

## Latest verified release

**VERIFIED** Worker 7e308c1a7d2ee471bd1367c7bb961a33f2759435 · [Actions #25](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49863442971) · [Pages #34](https://github.com/shafandi84-arch/football-tournament-manager/actions/runs/49863442132). Six suites PASS, zero failures. Worker health verified exact release and D1 connected. Live Malay stadium → staff login verified. Registry-only updates leave deployed Worker unchanged.

Runs 22–24 failed the bulk print check. The test explicitly forced screen media. After isolating the print layout and selecting print media at PDF generation, pdf-lib counted exactly 16 pages. PASS isolated browser, engine sweep, fictional cup, corrections, scheduling and Worker API. No live stress test, live customer sign-in or database rollback.

**Run 31 VERIFIED** 8f8412cbaab511cd8a5834b69750ca3dfd91fdb1, Actions 49873604931 PASS 7/7. Isolated 16-team, 40-match ranked tournament used 11,136 operations characters and reported 19 rows read for the refresh batch. Next check live static routes in Chrome.

**Run 30 VERIFIED** 7cea9b354b81529b0434e3a063a2d6717a8b4100, Actions 49873296306. PASS 7/7 signed reversals, CSV, referee and public score states. Run 29 used a private test tournament when expecting public results, fixed by testing all states. Next measure fan reads and verify 40 fixtures end-to-end.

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
