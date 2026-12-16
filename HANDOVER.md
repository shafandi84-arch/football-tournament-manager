# Football Tournament Pro | Operator guide

Pilot build. Keep personal and customer data out of the demonstration. The demo is fictional and resets on reload.

| Audience | Entry |
|---|---|
| Original interactive demo | https://shafandi84-arch.github.io/football-tournament-manager/ |
| Public cup | https://football-tournament-api.shafandi84.workers.dev/app/fan?demo |
| Stadium | https://football-tournament-api.shafandi84.workers.dev/app/fan?demo&tv=1 |
| Read-only organizer demonstration | https://football-tournament-api.shafandi84.workers.dev/app/?demo |
| Organizer, registration and referee | https://football-tournament-api.shafandi84.workers.dev/app/ |

The shared sign-in routes by account role. Never send an administrator key to a customer. Keep privileged sessions on trusted devices. Use Sign out to invalidate the current session. Do not embed credentials or personal data in links. Pages is for demonstration. Use the Worker for staff and customer operations.

## First customer onboarding

1. Confirm organizer identity, agreed tournament and age categories, licence dates including timezone, permitted public fields and retention policy. Obtain any required permissions before using player records. Use separate tournament records for divisions needing independent fixtures.
2. Super Admin creates the tournament, selects it, sets expiry, then creates a named organizer account. Give the organizer only their own credentials via a private channel. Use unique random passwords of at least 14 characters. The organizer checks the selected name before entering data.
3. Keep publication off until approvals are complete. Use team aliases and business contact details suitable for public display. Do not put children’s names, contact details or account credentials in team names, announcements, graphics or branding URLs.
4. Rehearse the event using fictional records in a separate test environment. Verify public output, screens and printed materials before release.

## Organizer

- Tournament sets title, category label, fee in sen, venue, rules, announcement, status, deadline and publication. Browser time inputs use the device timezone. Fixtures display Malaysia time. Use a device set to Kuala Lumpur for Malaysian events.
- Registration accepts manual entries and CSV/XLSX templates. Import teams before players. Team names must match. Use unique jerseys per team. Maximum 1 MB and 1,000 rows per file. Each batch of up to 50 commits independently. On failure, remove the confirmed rows before retrying. Do not upload spreadsheets from untrusted sources.
- Team managers need a Super Admin account assignment. Choose an existing team or leave the team unassigned to allow one first registration. Managers see only their roster. Approve or reject submissions before generating fixtures. Finalize names and numbers first. Once generated, the schedule locks approval and roster edits. Closed status and the registration deadline restrict registration writes. Archive to freeze normal operations.
- In Scheduling, seed numbers correspond to the numbered team list. Use each once. Random draw shuffles those teams. League and groups play round robin. Combined formats use 1, 2, 4, 8 or 16 groups with at least two teams each. Top two cross to adjacent groups. Direct elimination accepts 2–32 teams. If needed, the first seeds get byes into the next round. Random draws shuffle before assigning byes. Choose Ranked cups for 2, 4 or 8 groups of exactly four. First-place teams enter Cup, runners-up Plate, third-place Bowl and fourth-place Shield. Each bracket has its own winner. The Cup winner is the overall champion. Rounds advance when the entire round finishes. The individual Cup, Plate, Bowl and Shield options still run standalone elimination competitions. Ties use points, optionally wins, goal difference, goals scored and draw order. Only unplayed schedules without events may regenerate. Print or download fixtures.
- Players records eligibility, attendance and suspension. Match centre records the lineup and events. Select a match, assign an official, and verify pitch and time. Each official signs in with their own account, selects an assignment and uses team plus jersey for events. First and second half start elapsed clocks. Record the score separately from events. Choose submitted to confirm. Organizers check the event sheet and approve. Shootouts require unequal penalty totals on a tied knockout. A walkover assigns 3–0. A correction is blocked if a later round has started. Recheck later fixtures and referee assignments after correction. Move a postponed match before resuming play.
- Fan zone and Stadium generate links and QR codes for the selected tournament. Publish only after review. Public rankings use team and jersey without player names. Unpublish from Tournament to stop new public reads. Public screens refresh every 90 seconds by default. Stadium rotates every 15 seconds. Existing viewers may retain older data until refresh.
- Finance records fees, expenses, sponsorship and other income in integer sen. Enter 18000 for RM180.00. No card details. For a mistake select the original entry, give a reason and confirm Reverse entry. The original stays visible and an offsetting entry references it. Enter the correct amount as a new transaction. Reconcile the register against actual receipts before reporting. Media previews the exact 1200 × 1200 PNG before download, in blocks of ten. Use a dark background and bright accent. Unreadable color combinations fall back to the standard palette. Public logo URLs must allow HTTPS image embedding. Broken logo links are hidden. Awards accepts custom titles. Use Print with Save as PDF, including the bulk participation option. Check spelling and privacy before distributing.
- Export private JSON from Overview. Store it in restricted encrypted storage. Sign out and remove temporary exports from shared devices.

## Super Admin and licences

Administration shows accounts, tournament totals, licence states and recent tournament audit records. Create, renew or extend by setting the agreed expiry. Suspend temporarily, resume, or revoke. Revocation requires a fresh activation to restore editing. Suspend an account to invalidate its sessions. A named organizer account maps to one tournament. Create additional scoped accounts only for separately authorized events. Expired licences retain authorized report and export access. Unpublish remains available.

The inert [Founder configuration](v2/founder.json) is for Coach Azizi only after confirmation. One agreed tournament, RM0 software fee, no preset expiry or active account. Record approved details privately, never in this public repository. The developer owns the software and IP. The organizer owns the tournament data. Disclose and obtain approval for any future domain or hosting charges.

## Backup and recovery

Before significant changes export private JSON, registration sheets and financial reports. Administration → Snapshot operations replaces the single per-tournament operations snapshot. It covers settings, fixtures, events, profile flags, ledger and awards. Restore operations replaces these records, increments the revision and disables publication. Compare restored results, fees and assignments before republishing. It excludes base tournament fields, team and player registration, accounts, audit log and licences. There is no general JSON restore.

For database-wide recovery, stop writes, confirm affected tournaments, preserve a current export and identify the last good UTC minute. Cloudflare [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) offers seven days on Free. Obtain explicit approval for a whole-database rollback, which affects every tournament in football-tournament-db. Use Cloudflare’s documented recovery flow for that database only. Verify tournament counts, user access, licences and results, reconcile later changes and invalidate stale sessions before reopening. GitHub Actions now runs a logical restore drill against an independent disposable Miniflare database. It verifies schema, indexes, row digests, foreign keys, account and licence boundaries and old session invalidation. It never exports production records. No production recovery drill has been performed.

## Deployment and capacity

Changes under v2 on main trigger deploy-football.yml. It builds pinned SheetJS and QR assets, runs JS engine, Chrome and Miniflare tests, deploys only football-tournament-api with DB binding football-tournament-db, then checks SHA, D1 and hosted files. Preserve existing secrets. GitHub Pages deploys separately. Confirm Pages and Worker runs for the intended SHA. A failed post-deployment check can leave new code live. Check the Worker root JSON commit before retrying. Roll back code via a reviewed revert of the affected change without dropping D1 tables. Additive tables are created on first use. Only isolated tests initialize schema.sql.

[Workers Free](https://developers.cloudflare.com/workers/platform/limits/) lists 100,000 requests per day and 10 ms CPU per HTTP request. [D1 Free](https://developers.cloudflare.com/d1/platform/pricing/) lists 5 million rows read and 100,000 rows written per day with 5 GB total storage. Check Cloudflare dashboard analytics before events. These are platform quotas, not reserved capacity. At a 90-second interval a visible fan tab requests roughly 40 refreshes per hour. Actual CPU and D1 usage per tournament vary. No production load tests. [GitHub Pages restrictions](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) apply.

## Pilot limitations

The isolated import tests cover 1,000 fictional players. They do not prove production throughput. Scheduling is capped at 32 approved teams and 16 pitches. Operations use one revision-checked document per tournament capped below 350,000 JS characters. Large events require capacity review. No automatic migration from the original browser-only demo. Use separate tournament records for independent divisions. Suspension decisions remain manual. The official must reconcile goals and events. The interface has partial BM coverage. Finance and awards require manual review. Tests do not establish that every interaction, access boundary or device is production ready. See PROJECT_STATUS.md before onboarding.
