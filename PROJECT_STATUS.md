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
