# Development Changelog

This document is for the development team. It records which changes were added to the project, when they were added, and who made them.

Source for existing entries: Git history (`git log`). Times are local times from the developer environment.

Last manual update: 2026-09-24 - Anwar Bounasser

## Working Rule

For every relevant change, add an entry before pushing:

```md
### YYYY-MM-DD HH:mm - Author
- Commit: `abc1234`
- Area: Orders / Warehouse / WhatsApp / Shipping / Finance / Database / UI
- Change: Briefly describe what changed.
- Reason: Explain why the change was made.
- Notes: Risks, deployment details, migrations, or tests.
```

## Changes

### 2026-12-30 - Anwar Bounasser
- Commit: `Hide deactivated accounts from Team Status`
- Area: Dashboard / Users
- Change: Team Status no longer lists accounts whose profile is deactivated.
- Reason: User asked that deactivated accounts stop appearing there.
- Notes: Checked on localhost. No new `tsc`/`eslint` issues.

### 2026-12-29 - Anwar Bounasser
- Commit: `Show campaign funnel and failure reasons`
- Area: WhatsApp / Campaigns / UI
- Change: The campaign window shows a funnel (recipients, sent, delivered, read, replied, failed, not sent) and "Why messages failed" grouped by reason with counts, explanation and Meta's message. The campaign card shows the main failure reason. Failure parsing moved to `src/lib/whatsapp-failures.ts`, with new cases for header media, payment and phone format.
- Reason: User asked to see the full data and the cause of any error.
- Notes: Checked on localhost with the failed campaign (9,221 header media, 1 phone format). No new `tsc`/`eslint` issues.

### 2026-12-29 - Anwar Bounasser
- Commit: `Stop campaigns when sends are failing`
- Area: WhatsApp / Campaigns
- Change: The runner checks the header media before sending, sends 20 messages first and waits 30 s, then keeps checking recent failures (including the ones Meta reports later) and pauses with the reason. `Refresh from Meta` no longer overwrites an uploaded header file with Meta's temporary link. The webhook retries a `failed` status that arrives before the message is logged. Campaigns with more failures than sends show "Mostly failed".
- Reason: The 9,656-recipient campaign failed 9,222 times (header link returned 403) and did not stop.
- Notes: `campaign-runner` v8, `whatsapp-webhook` v12, `whatsapp-templates-sync` v6 deployed. `offer55%` header restored to the uploaded file. Auto-pause verified with a dry run (test campaign deleted). No real send tested. The number is limited to 2,000 customers per 24 h.

### 2026-12-29 - Anwar Bounasser
- Commit: `Show order date in the Out of Stock table`
- Area: Warehouse / UI
- Change: The Out of Stock table has a new "Order date" column (order `created_at`, date and time).
- Reason: User asked for the date there.
- Notes: No new `tsc`/`eslint` issues; not checked in the browser. Noticed: the list is limited to 200 orders while 379 are out of stock; not changed.

### 2026-12-29 - Anwar Bounasser
- Commit: `Evaluate staff checks once in activity log and event functions`
- Area: Database / Security policy / Performance
- Change: The `agent_activity_log` staff policy and `get_confirmation_status_events` / `get_delivery_status_events` now use `(SELECT is_staff(auth.uid()))` (migration `20261229120000`, applied live).
- Reason: Dashboard and Agent Monitoring queries were slow; approved by the user.
- Notes: Same access rules; row counts for admin, seller and anon identical before and after. Page query times went from 0.7-1.9 s to 0.05-0.24 s (database time).

### 2026-12-29 - Anwar Bounasser
- Commit: `Load analytics and dashboard pages in parallel`
- Area: Analytics / Dashboard / Performance
- Change: New shared helper `src/lib/fetch-all-pages.ts` (first page alone, then 8 at a time) replaces the one-page-after-another loops in Dashboard data, Delivery, Seller, My (seller product), Finance and Confirmation Analytics. `id` added as a tiebreaker on `orders` / `order_history` / `shipments` queries.
- Reason: Same slow loading as Confirmation Analytics on other pages.
- Notes: Build, `tsc` and lint unchanged; helper checked against 0 to 51,524 fake rows. Load time not measured in the browser. Still slow in the database, not changed: `agent_activity_log` policy and `get_confirmation_status_events` / `get_delivery_status_events` (per-row `is_staff`).

### 2026-12-29 - Anwar Bounasser
- Commit: `Evaluate staff RLS policies once per query`
- Area: Database / Security policy / Performance
- Change: "Staff manage orders" and "Staff manage order_history" now use `(SELECT is_staff(auth.uid()))`, so the check runs once per query instead of once per row (migration `20261229110000`, applied live).
- Reason: Analytics pages were slow; approved by the user.
- Notes: Same access rule. Row counts seen by an admin, a seller and anon were identical before and after. One `order_history` page went from 1.5-1.9 s to 4-63 ms (database time; page load not measured in the browser).

### 2026-12-29 - Anwar Bounasser
- Commit: `Load Confirmation Analytics pages in parallel`
- Area: Analytics / Performance / Database
- Change: Confirmation Analytics now fetches its `orders` and `order_history` pages 8 at a time instead of one after another (about 64 sequential requests before), with a stable `id` tiebreaker, and caches both for 5 minutes. Added partial index `idx_order_history_confirmation_events` (migration `20261229100000`, applied live).
- Reason: User reported the page takes long to show data.
- Notes: One history page took 1.5-1.9 s in the database, mostly because the RLS policy evaluates `is_staff(auth.uid())` per row. Writing it as `(select is_staff(auth.uid()))` brought it to 75 ms in a rolled-back test; that security policy change is proposed but NOT applied. Page load time was not measured in the browser (not logged in). No new `tsc`/`eslint` issues.

### 2026-12-25 - Anwar Bounasser
- Commit: data/config only (follow-up to `7f03cd1`)
- Area: Shipping / PostEx
- Change: The new PostEx account token was saved from the Integrations page (old token kept in `postex_old_api_token`, pickup code `001`). Verified with a marked test order `TEST-PX-01`: booked by the retry cron (tracking 20799490000001) and visible in the new merchant account. The next status sync tracked 400 parcels with 0 errors.
- Reason: Confirm the account switch works end to end.
- Notes: `TEST-PX-01` still has to be cancelled in PostEx and deleted from the CRM.

### 2026-12-25 - Anwar Bounasser
- Commit: see `Support switching PostEx merchant account`
- Area: Shipping / PostEx / Integrations
- Change: Prepares the switch to a new PostEx merchant account. Tracking, labels and load sheets fall back to the previous token (`postex_old_api_token`) for parcels booked on the old account. An order that already has a tracking number is never booked again, and a tracking error no longer marks a shipment `failed` (the booking retry could have created a second parcel). Saving the Integrations form now also writes the `postex_*` keys (they take priority over `carrier_*`, so the form alone had no effect), keeps the previous token, and clears the old account's address settings.
- Reason: User changed PostEx account; new orders must go to the new one.
- Notes: `carrier-status-sync` (v16) and `shipping-sync` (v17) deployed. The new token is saved by the user in the Integrations page; it was not yet saved when this entry was written. Not tested against PostEx. No new `tsc`/`eslint` issues.

### 2026-11-12 - Anwar Bounasser
- Commit: data fix only, no code change (follow-up to `5d684cc`)
- Area: Shipping / PostEx / Orders data
- Change: Rewrote `orders.customer_city` on 44 of the 48 confirmed+booked orders that PostEx kept rejecting with "city not found", using the exact names from PostEx's own city list (`carrier_city_cache`, `postex`). Most were spelling differences, not missing coverage. PostEx does serve Azad Kashmir but lists it as "MIRPUR (AJK)", "KOTLI (AJK)", "BHIMBER (AJK)", "MUZAFFARABAD (AJK)", "BAGH (AJK)". Other fixes: "Mingora (Swat)" → MINGORA, "Hunza" → HUNZA–NAGAR, "Ghanche" → KHAPLU, "Chuhar hamalli" → CHUHAR JAMALI, "TIMERGERA" → TIMARGARA, "Karachi sindh" → Karachi, "Pindi" → Rawalpindi, plus misc. typos and one Urdu-script city. Towns PostEx doesn't list were mapped to the nearest PostEx city/district, chosen from the address text: "KAHROR PACCA" → LODHRAN, "Pithorocity" → UMERKOT, "Chowk sarwar shaheed" → KOT ADDU, "Badyana" → PASRUR, "Dera Bugti" (address: Sui) → SUI, "Rawalpindi District" (address: Taxila) → TAXILA, "Other" (address: Mari Gas colony / Mirpur Mathelo) → MARI / MIRPUR MATHELO.
- Reason: User asked to change these cities to ones PostEx knows so the orders go through.
- Notes: Applied in one transaction that aborts unless exactly 44 rows change; each change has an `order_history` row (`field_changed = customer_city`, `action_type = city_autofix`, role `system`) with the old and new value. The edit bumps `orders.updated_at`, which is what lets `shipping-sync-retry` retry a data failure, so the cron booked all 44 with PostEx within two runs (13:15 and 13:20 UTC; the first run stopped at its 100 s limit with 4 left and the next run finished them). Left alone on purpose: AB-6651 (Musakhel), SU-440 (Qila Saifullah), SU-592 (Kohlu), SU-595 (Nushki). PostEx has no city for them or anywhere near, so they need a business decision (call the customer, cancel, or another courier). Future orders that arrive with the same spellings (Google-Maps style names from sheets) will fail the same way; a city alias map would prevent it but is not built.

### 2026-11-12 - Anwar Bounasser
- Commit: `5d684cc`
- Area: Shipping / PostEx / Edge Functions
- Change: `shipping-sync-retry` (the cron, every 5 minutes, that books confirmed orders with PostEx) no longer lets orders that fail on bad data starve new orders. Each run only handles 50 orders, sorted by the order's oldest `updated_at`. 48 orders with a city PostEx doesn't know (e.g. "Mirpur", "Bhimbar", "Hunza"; failing since 28 Aug) were retried and failed every 5 minutes, filling 48 of the 50 slots, so new confirmed orders got ~2 slots per run and 44 orders sat unbooked for hours. Now: orders that never got a shipment go first (oldest confirmation first), then retryable failures (oldest attempt first). A failure caused by data (city not found / not covered / empty, invalid items count, city not allowed) is only retried after the order was edited since the last attempt, e.g. an agent fixed the city. Also: the order query goes up to 1000 rows, 100 s time-box per run (leftovers go to the next run), one short retry on the per-trace rate limit, and a summary log line per run.
- Reason: User asked why orders weren't going to PostEx today.
- Notes: Deployed (function version 11). Simulated on live data first: old logic reached 2 of 44 unbooked orders, new logic 44 of 44. After deploy the 44 orders were booked within two runs and the queue went to 0. The 48 data-failure orders are still unbooked and need their city fixed (System Status → Failed sync modal). No schema changes. Seen in logs while investigating, not fixed: OpenAI has no credits (WhatsApp AI replies fail with 429); three Google Sheets (Youness Hamza "pakistan sheet" and "pakistan 3", Ayoub Mustapha "arjgey-vs_orders") have never imported, probably a wrong tab name in their config. The run that started at 12:25 booked 30 of the 44 and left 14 for the next run; I did not find why (the new logging should show it next time).

### 2026-11-10 - Anwar Bounasser
- Commit: `4e94469`
- Area: WhatsApp / Campaigns / Database
- Change: WhatsApp campaigns rebuilt so they cover the whole audience and send fast from the server.
  - Audience: the old runner used `.limit(5000)`, which PostgREST silently capped at 1,000 rows (the wizard showed "Orders matched 1000"), so campaigns reached about 10% of customers. The audience is now built in SQL (`campaign_matching_orders` / `campaign_audience_counts` / `campaign_prepare_recipients`): 10,211 orders → 9,655 unique recipients (one per phone + product, deduped on the normalized phone). Corrupted or too-short numbers are excluded up front. Date filters are whole days in Pakistan time ("To date" used to cut the day off at midnight).
  - Engine (`campaign-runner`): sending runs entirely on the server. A run claims recipients with `FOR UPDATE SKIP LOCKED`, sends a tick in parallel at the target rate (up to 80/s = 4,800/min, Meta's default per-number throughput), records the whole tick with one RPC (`campaign_record_results`), then re-invokes itself. The existing every-minute cron (`process_scheduled`) also revives any campaign still "sending" whose chain broke. `start` returns immediately. Rate-limit/5xx errors are retried (max 3); network timeouts are failed, not retried, and recipients stuck "processing" for 5 minutes are failed, never resent, so no customer gets a duplicate marketing message. 10 identical failures in a row pause the campaign (failed ticks are put back to pending) with the error shown; new Pause / Resume / Cancel actions.
  - Webhook: `refreshCampaignCounters` did 5 counts + 1 update per delivered/read event; it is now one SQL aggregate (`refresh_campaign_counters`, writes only on change). Added missing indexes on `whatsapp_campaign_recipients` (`meta_message_id`, `conversation_id`).
  - UI: complete confirmation/delivery status lists (including "Not shipped yet"), speed presets (Safe/Fast/Turbo/Max) with ETA and a warning when the audience exceeds the number's Meta daily tier, details dialog follows the live row, recipients tab is searchable/filterable/paginated (was capped at 500), Pause/Resume buttons, readable error messages from the function.
- Reason: User wants campaigns to work correctly with all the data, send from the server instead of depending on the tab, and be fast enough for up to 10,000 contacts.
- Notes: Migration `20261110100000_campaign_engine.sql` applied live; `campaign-runner` deployed (v7); `whatsapp-webhook` deployed (v11, `verify_jwt` still false). Verified with dry runs (`filters.__dry_run` skips Meta; `__dry_fail` simulates a failing template): 2,462 recipients in 35 s through the cron path, orphan revival, systemic pause with no recipient lost, pause/resume/cancel mid-run, plus 27 mocked-fetch checks of the send path. Test campaigns were deleted. A real send to Meta was not tested. Real limits of this number: throughput STANDARD (80 msg/s) and messaging tier TIER_2K (2,000 unique customers per 24 h), so 10,000 in one minute is not possible; 10,000 needs ~2 minutes and a higher tier. No new `tsc`/`eslint` issues (WhatsappCampaigns 26 → 25).

### 2026-11-10 - Anwar Bounasser
- Commit: `ff1d48c`
- Area: WhatsApp / Templates
- Change: The Edit Template modal (Content tab) has an "Upload from PC" button for Image/Video/Document headers, next to the media URL field. The file goes to the public `whatsapp-media` bucket (`templates/` folder), the URL is filled in automatically, and the live preview shows the image. Limits follow Meta: Image JPG/PNG up to 5 MB, Video MP4 up to 16 MB, Document PDF up to 50 MB. "Save" now rejects a missing or non-https header media link (e.g. `blob:` URLs).
- Reason: The only image-header template ("offer55%") was rejected by Meta because its media link was a `blob:` URL pasted from another site. Meta's `header_handle` is not a URL; it must be an asset handle from the Resumable Upload API.
- Notes: `whatsapp-templates-sync` (submit mode) now downloads the header file, uploads it to Meta through the Resumable Upload API, and sends the resulting handle as `header_handle`. The app id comes from `debug_token`, so no new setting. If any step fails it falls back to the old behavior (sending the URL) and logs the error. The upload flow was tested live with a 1x1 PNG (Meta returned a valid handle, no template created); a full template submission with a media header was not tested. Deployed (function version 5). The Supabase CLI now resolves to 3.1.0, which has no Windows binary here, so deploys use `npx -y supabase@2.118.0`. No new `tsc`/`eslint` issues. Not click-through tested (no login this session).

### 2026-10-09 - Anwar Bounasser
- Commit: `7b06bca`
- Area: Blacklist / UI / Database
- Change: New "Blacklist" page (`/blacklist`) in the sidebar for admin and general manager. It lists every blacklisted customer (auto + manual, minus admin-cleared ones) with name, phone, total/returned/delivered orders, source, reason, who added it and when, and last order date. The phone links to the Orders page filtered on that customer. It also has a search by name/phone (any format), an "Add by phone number" form with an optional reason, and a "Remove" button with a confirm step.
- Reason: User asked where to find the blacklist. Until now it only showed per order (banners/badges), with no overview.
- Notes: New RPC `list_customer_blacklist()` (migration `20261009120000_list_customer_blacklist.sql`, applied live) uses the same rule as the other blacklist functions and returns nothing for roles other than admin/general_manager. Tested live: admin gets 68 rows (all auto at launch), an agent gets 0. Route uses the same guard as `/adjustments`. No new `tsc`/`eslint` issues. Not click-through tested (no login this session).

### 2026-10-09 - Anwar Bounasser
- Commit: `d4440bd`
- Area: Orders / Confirmation / WhatsApp / Database
- Change: New customer blacklist, global across all sellers and keyed by `normalize_phone_key(phone)`.
  - Auto: a customer with >= 2 returned orders and 0 delivered is blacklisted automatically. It's computed live in `get_customer_blacklist_status()`, with no cron (68 customers matched at launch).
  - Manual: "Add customer to blacklist" (optional reason) for admin, general_manager, agent, follow_up and whatsapp_manager. "Remove" is admin/general_manager only. Removing stores a `cleared` override so the auto rule doesn't re-add that customer.
  - UI: red banner on Process Orders (agents), Order detail and the WhatsApp Inbox Customer Info card, plus a "Blacklist" badge next to the customer in the Orders list. Sellers see nothing; the RPC returns nothing for seller accounts.
  - WhatsApp guard: new BEFORE INSERT/UPDATE trigger `orders_blacklist_whatsapp_guard` on `orders`. A blacklisted customer's order is sent to an agent (`new` / `agent`, `whatsapp_status = handed_to_agent`) instead of entering WhatsApp confirmation. A WhatsApp confirmation (button, AI or Inbox "Confirm") is turned back into the agent flow, and any auto-booking set in the same update is undone. Orders already with agents stay where they were. Each block writes an `order_history` row (`blacklist_whatsapp_block`).
- Reason: Some customers order, get the parcel shipped and then refuse it. User asked for a blacklist with automatic + manual entries, a warning for agents (not auto-cancel), applied globally, and asked that WhatsApp never confirm these customers.
- Notes: Migrations `20261009100000_customer_blacklist.sql` and `20261009110000_blacklist_whatsapp_guard.sql` are applied live. RPC permissions were tested per role with a fake phone, and the trigger was tested in a rolled-back transaction (blacklisted insert, blacklisted WhatsApp confirm with booking, AI confirm on an agent order, normal customer unaffected); no test rows left behind. 0 blacklisted orders were in the WhatsApp flow at launch, so no backfill. No new `tsc`/`eslint` issues. Not click-through tested (no login this session). Known gap: when a blacklisted customer confirms in chat, the AI may still reply as if confirmed and the conversation shows "confirmed", even though the order is back with agents.

### 2026-10-07 - Anwar Bounasser
- Commit: `1e0bed7`
- Area: Products / UI
- Change: The Products page toolbar now shows "Total available: X pcs" next to the product count. It is the sum of the Available column across every product matching the current filters/search, on all pages, not just the visible one.
- Reason: User asked to see the total available quantity of all products at the top.
- Notes: Uses the same per-product `available` value as the column, so products with a negative Total Qty count as 0. No new `tsc`/`eslint` issues (27 pre-existing `any` warnings unchanged). Not click-through tested (no login this session). Noticed but not fixed: the `filtered` memo doesn't list `appliedWhatsapp` in its deps, so the WhatsApp filter only takes effect once another filter changes.

### 2026-10-03 - Anwar Bounasser
- Commit: `ed1f321`
- Area: Seller Analytics / UI
- Change: The seller's "My Analytics" page (`/seller-analytics`, `SellerProductAnalytics.tsx`) now has a UTM Source filter next to the product filter. Options come from the seller's own orders (`orders.source_ref`). Every KPI card, rate and the Product Performance table follow it, together with the product filter and the Created/Updated basis. "Clear filters" resets it too.
- Reason: User asked for the same UTM filter the admin Confirmation/Delivery Analytics pages already have.
- Notes: Applied on the shared product-filtered `base` set, so all metrics stay consistent. `source_ref` added to the page's order select. Orders with no UTM only appear under "All UTM Sources" (no separate "No UTM" option, same as Delivery Analytics). No new `tsc`/`eslint` issues. Not click-through tested (no login this session).

### 2026-09-30 - Anwar Bounasser
- Commit: `b843cb5`
- Area: WhatsApp / Backend
- Change: `whatsapp-media-proxy` now also lets accounts that have the `access_to_whatsapp_inbox` permission play voice notes, alongside `admin` and `whatsapp_manager`.
- Reason: The WhatsApp team reported voice notes still wouldn't play (e.g. AB-4820, AB-4510). Edge logs showed every proxy request returning 403. The person who actually works the inbox ("esha") has role `agent` plus the `access_to_whatsapp_inbox` permission, not the `whatsapp_manager` role, so the admin + whatsapp_manager check from `027e0d0` blocked her. The Meta side was fine: all affected voice notes resolved and downloaded normally with the app's token.
- Notes: Deployed live (function version 7). Sellers and other agents without the inbox permission are still blocked. The permission is read from `user_permissions`, the same table `AuthContext` uses for the Inbox nav item. The only `whatsapp_manager` account ("Echa wts manager", testwst@gmail.com) looks like a test account.

### 2026-09-25 - Anwar Bounasser
- Commit: `a656cc2`
- Area: Access Control / Confirmation / Follow-Up
- Change: `agent` (Confirmation) and `follow_up` accounts are now blocked from each other's pages. A `follow_up` account navigating to `/agent-dashboard`, `/agent-orders`, or `/agent-confirmed` gets redirected to `/follow-up/dashboard`; an `agent` account navigating to `/follow-ups`, `/follow-up/dashboard`, `/follow-up/queue`, or `/follow-up/control` gets redirected to `/agent-dashboard`.
- Reason: Investigating a Delivery Analytics follow-up breakdown, found a "confirmation"-purpose agent account (`merab confiramtion`, role `agent`) with 17 real follow_up_status changes logged against it — genuine actions, not a display bug. Root cause: these routes had no role gate at all, only a hidden nav link (`agentOnly`/`followUpOnly`/`adminOnly` flags control nav visibility, not route access) — any authenticated account could reach any of these pages directly by URL. User explicitly asked for confirmation and follow-up accounts to be walled off from each other.
- Notes: Same confinement pattern already used for `warehouse_manager`/`whatsapp_manager` in `AppRoutes`. No new `tsc`/`eslint` issues. Not click-through tested (no login credentials this session) — verified via type-check/lint only.

### 2026-09-25 - Anwar Bounasser
- Commit: `027e0d0`
- Area: WhatsApp / Backend
- Change: Voice notes sent by customers in WhatsApp Inbox showed "Audio unavailable" for almost the whole team. Root cause: `whatsapp-media-proxy` (the edge function that proxies audio downloads from Meta so the browser can play them) required the caller to have the literal `admin` role — but only 3 accounts in the whole system are admins, while WhatsApp Inbox itself (`/agent-whatsapp`, `/whatsapp/inbox`) has no such restriction. Now the proxy allows `admin` OR `whatsapp_manager` (the two roles that own WhatsApp Inbox operationally).
- Reason: User reported audio playback broken for customer voice messages; verified live that the Meta access token and media resolution work fine (direct test downloaded 3 real voice notes successfully) — the block was purely the role check. User explicitly asked to scope this to admin + whatsapp_manager only, not every role that can open the page (e.g. not seller).
- Notes: Deployed the edge function live in two steps (first an over-broad "any authenticated user" version while narrowing down the fix, then tightened to admin + whatsapp_manager per user's explicit scope) — the version actually committed/pushed here is the final, tightened one (function version 6 in Supabase). No `tsc`/`eslint` changes (Deno edge function, `@ts-nocheck`).

### 2026-09-24 - Anwar Bounasser
- Commit: `f73012d`
- Area: Dashboard / UI
- Change: The "hide data" (eye icon) toggle previously masked everything on the Dashboard — including plain order counts and confirmation/delivery rates, not just money. Now only actual PKR/USD amounts mask; counts and rates always stay visible. The top "Hero KPIs" row (Total Orders/Confirmed/Delivered/Revenue) had no masking at all despite Revenue showing real figures — added a `sensitive` flag so only that card's amount masks. `SectionKPI`/`SparkMiniChart`/`RadialGauge` (used in the Confirmation/Delivery Performance breakdowns further down) never show money — masking removed from them entirely. `FinancialKPI` (Delivered/Paid/Pending Amount) still masks the PKR/USD figure but no longer masks its percentage/label text.
- Reason: User asked for the hide toggle to only hide money figures, with numbers and rates staying visible. First pass touched `SectionKPI`/`FinancialKPI`/etc., but the 4 cards the user was actually looking at turned out to be a separate, unmasked "Hero KPIs" block — root-caused after the user reported the toggle still did nothing at all, even for Revenue.
- Notes: Verified the dev server serves the new masking logic via a direct fetch of the transformed module (`sensitive`/`masked` present). No new `tsc`/`eslint` issues.

### 2026-09-23 - Anwar Bounasser
- Commit: `19988e3`
- Area: Products / UI
- Change: The product page's "Delivered" KPI card now also shows the delivered revenue in $ (e.g. "= 80 pcs · 1234.5 $"), alongside the existing piece count.
- Reason: User asked for the dollar value of what's been delivered, next to the pcs count added earlier.
- Notes: Added `deliveredRevenue` to `stats` (sum of `total_amount` for delivered orders), converted via the same `pkrToUsd` helper already used on Total Sales / Avg. Order Value. No new `tsc`/`eslint` issues.

### 2026-09-19 - Anwar Bounasser
- Commit: `b16bcd2`
- Area: WhatsApp / Automation
- Change: `whatsapp-automation-runner`'s `startNewRuns()` dedup guard lets a new run start whenever the previous run for that (automation, order) pair ended in `failed` — intentional, so a transient failure gets retried. But `sweepDeliveryStatusChanges()` re-matches any `order_history` event within a rolling 2h lookback on every ~1-minute tick, so a *permanently*-failing send (bad data, not a transient issue) kept getting a brand new run started every single minute, forever. Added a cap: once an (automation, order) pair has failed 3 times, stop retrying automatically.
- Reason: User spotted order AB-3923 with the same "Out for Delivery" template appearing to send repeatedly in the Inbox. Investigated live: the order's phone number is corrupted (`+923002123800.03074133019` — looks like two numbers concatenated), so Meta rejected every attempt with the same "phone number is malformed" error, and the automation had already retried it 12+ times in about 10 minutes.
- Notes: Deployed live; verified the retry loop for AB-3923 stopped within ~2 minutes of deploy (previously ticking every ~1 minute). The order's phone number itself still needs a human to correct — no way to know the real number from the corrupted value, flagged to Anwar. Also spotted (not touched) a number of other orders with malformed-looking phone numbers (`+92/xxx`, embedded spaces) — likely handled fine by existing normalization, but worth a dedicated audit if Anwar wants one.

### 2026-09-18 - Anwar Bounasser
- Commit: `e8396ee`
- Area: Orders / Agent
- Change: `CreateOrderModal.tsx` (used from the main Orders page) calls the same `create_manual_order_with_items` RPC as `AgentCreateOrderModal.tsx` but was missing the `is_upsell: totalQty > 1` fix applied there on 2026-09-17 — so an order created via this modal with more than one unit never counted as an upsell. Now sends it too.
- Reason: User reported order AB-4451 (quantity 2, created by an agent) wasn't flagged as upsell despite the earlier fix. Investigated live: AB-4451 was created through the OTHER create-order modal (reachable by at least one agent, not just admins/sellers) — a second caller of the same RPC that the first fix never touched.
- Notes: Bulk-corrected 13 orders (AB-4451 + 12 others) with the same live pattern — `quantity > 1`, `is_upsell = false`, created via `action_type='manual_create'` — each logged to `order_history` (`manual_status_correction`). Verified live: 0 remaining after the fix. No new `tsc`/`eslint` issues.

### 2026-09-17 - Anwar Bounasser
- Commits: `d9747a9`, `132bb3a`, `e5f5ee3`, `4966e08`, `413f8f7`, `b6dabbd`
- Area: Analytics / Dashboard / Performance
- Change: Full performance audit of the Analytics/Dashboard section (user reported the system feels heavy, especially there), then fixed the 6 concrete findings in order: (1) `FinanceAnalytics.tsx`'s `orders`/`invoices`/`sourcing_requests` queries had no pagination at all — now paginated. (2) `AgentMonitoring.tsx`'s activity-log query, same fix, plus trimmed `select("*")` to the columns actually used. (3) `Finance2.tsx`'s per-invoice `get_invoice_summary` N+1 (one RPC call per invoice) — added a 5-minute `staleTime` + disabled `refetchOnWindowFocus` so it stops re-firing all N calls on every mount/focus (didn't touch the N+1 shape itself — a proper batch RPC would mean re-deriving ~28KB of financial logic in SQL, too risky for the current invoice count of 13). (4) Set a 30s default `staleTime` on the app's global `QueryClient` (it had none, so every query anywhere defaulted to `staleTime: 0`). (5) `useDashboardData.ts`'s trend-chart computation ran up to 4 `.filter()` passes over the full orders array per day bucket (up to 240 full scans for a 60-day range) — rewritten to one bucketing pass, verified against the old logic with a 60,000-case synthetic test (0 mismatches). (6) `AgentDashboard.tsx`'s 3-query dependent waterfall had `staleTime: 0` (+ `refetchOnMount: "always"` on two of the three) forcing a full re-run on every mount/focus — now falls back to the global 30s default; also parallelized its sequential 200-row `.in()` chunk loops.
- Reason: User asked where the system's performance problems are, especially in Analytics. Investigated via a thorough Explore-agent audit across 9 files plus live row counts, then fixed each finding one at a time as directed.
- Notes: All 6 changes are read-path only (pagination, caching config, in-memory computation) — confirmed via `git diff` that none touch any insert/update/delete/write-RPC call, so there's no data-loss risk. Two items — `Finance2`'s N+1 shape and `AgentDashboard`'s waterfall structure — were deliberately left as architecture (not bugs) since a real fix would mean a new RPC re-deriving complex existing logic; flagged to Anwar, who chose the safe caching-only fix over the riskier rewrite for both. Combined `tsc --noEmit` clean; combined `eslint` across all 6 files = 19 problems, matching the sum of each file's pre-existing baseline exactly (0 new).

### 2026-09-17 - Anwar Bounasser
- Commit: (live data correction, no code change)
- Area: Orders / Database
- Change: Bulk-corrected `order_items` on 71 orders where it had drifted from the authoritative `orders` row (product name, quantity, and/or price) — the exact same class of staleness as the AB-4264 fix earlier this session, just orders confirmed before that fix (`agent_submit_order`'s order_items sync) existed.
- Reason: User spotted order YH-243 showing inconsistent quantity/total across different views (Edit Order modal showed qty 1 / 6500 PKR; Order History clearly showed an agent upsold it to qty 2 / 13000 PKR on 2026-09-14, before the sync fix shipped). Checked how widespread this was and found 70 other affected orders.
- Notes: Each correction logged to `order_history` (`action_type='manual_status_correction'`, `field_changed='order_items_sync'`) with the old vs new `product x qty @ price` string, for traceability. Verified live: 0 remaining mismatches across the table afterward.

### 2026-09-17 - Anwar Bounasser
- Commit: `63fe492`
- Area: Products / UI
- Change: The product page's "Delivered" KPI card now also shows `= X pcs` (delivered units, summed by quantity) alongside the delivered order count.
- Reason: User pointed out the "Delivered 32" figure only counts orders, not pieces — an order with quantity 2 or 3 should count for more than one unit. The piece count (`realDelivered`) was already computed a few lines above (it already drives the Inventory bar's "Delivered" figure) — just not shown on this card.
- Notes: No new `tsc`/`eslint` issues.

### 2026-09-17 - Anwar Bounasser
- Commit: `caa9fba`
- Area: Orders / Agent
- Change: `create_manual_order_with_items()` (used when an agent creates a brand-new order via the "Create Order" modal, not confirming an existing one) never set `orders.is_upsell`. Now sets it when the order's total quantity is more than 1.
- Reason: User asked for agent-created orders with quantity > 1 to count as upsell too, matching `agent_submit_order()`'s confirm-flow behavior (which flags `is_upsell` when the confirmed quantity exceeds the order's original quantity — there's no "original quantity" for a brand-new order, so total qty > 1 is the equivalent signal).
- Notes: Migration `20260917100000_manual_order_is_upsell.sql` applied live. No new `tsc`/`eslint` issues.

### 2026-09-17 - Anwar Bounasser
- Commit: `19bc247`
- Area: Orders / Shipping
- Change: The Orders page's "Sub Status" filter dropdown builds its option list from shipments, but was picking `normalized_status` OR `carrier_status` per row (preferring `normalized_status`) even though the filter itself matches on either column. Now collects both from every shipment row.
- Reason: User reported the dropdown should show all of PostEx's real sub-statuses. Verified live: 76 distinct raw `carrier_status` values exist (PostEx's city-specific transit/departure/return messages, attempt reasons, etc.) vs only 8 `normalized_status` values — since most rows have `normalized_status` set, the dropdown was showing almost none of the real ones.
- Notes: Also dropped the old "most recent 3000" sampling limit — the `shipments` table is only a few thousand rows, so a plain unrestricted select reliably covers every value going forward too. No new `tsc`/`eslint` issues.

### 2026-09-17 - Anwar Bounasser
- Commit: `26fa9e0`
- Area: Orders / Confirmation
- Change: The "Confirmed Orders" portal's order list and search box only ever covered orders where the currently logged-in agent is `agent_id`/`original_agent_id`, or has an `order_history` entry — i.e. "orders I personally handled," not a global search. Added a DB-backed fallback (same pattern as the WhatsApp Inbox search): when the personal list has no local match for the typed query, it now searches every agent's orders by order ID / customer name / phone.
- Reason: Confirmation team reported that searching a customer's phone number after a callback sometimes shows no order, even though it exists. Root-caused: with 6 active confirmation agents (3,319 decided orders total, verified live), a callback landing with a different agent than the one who originally confirmed the order is routine — and that agent's search was scoped to their own orders only.
- Notes: Clean `tsc --noEmit`. `eslint` +1 (`any` on the new search-results state, matching this file's existing convention for order objects). No RLS/ownership change — editing an order found this way already worked at the DB level before this fix (this repo's `orders` table has no RLS), only *finding* it was the gap.

### 2026-09-15 - Anwar Bounasser
- Commit: `532b7aa`
- Area: Orders / Shipping
- Change: `AgentConfirmedOrders.tsx`'s edit-order save handler had the same bug just fixed in `agent_submit_order()` — it only updated `orders.product_name/price/quantity`, never `order_items`, so courier label generation and other `order_items`-preferring screens kept showing the customer's OLD product after an agent edited an already-confirmed order here. Now syncs `order_items` too (same single-item guard as the `agent_submit_order` fix).
- Reason: User asked to make sure the AB-4264 product-mismatch class of bug couldn't happen again — audited every place in the codebase that writes `orders.product_name` and found this second, separate write path with the identical gap (`Orders.tsx`'s `EditOrderModal` and `WhatsappInbox.tsx`'s pricing editor were already checked and found to correctly sync both tables).
- Notes: Clean `tsc --noEmit`. `eslint` on this file went from 12 to 15 problems (+3) — all three are `order_items as any` casts, the same unavoidable pattern already used at every other `order_items` write site in this codebase (that table isn't in the generated Supabase types).

### 2026-09-15 - Anwar Bounasser
- Commit: `3b8785a`
- Area: Orders / Shipping / Database
- Change: `agent_submit_order()` only ever updated `orders.product_name/price/quantity/total_amount`, never `order_items` — so any consumer that prefers `order_items` over the flat columns (`shipping-sync`/`mnp-shipping-sync`'s `buildOrderDetail()`, which feeds the courier's printed shipping label; `WhatsappInbox.tsx`'s `getOrderItems()`; `Orders.tsx`'s `mapOrderProducts()`) kept showing the customer's ORIGINAL product after an agent changed it during confirmation. Now syncs `order_items` right after a successful `orders` update, but only when the order has exactly one item row (the common case; a genuine multi-product order's items don't map cleanly onto this RPC's single product/price params, so those are left untouched).
- Reason: User spotted a real printed PostEx shipping label for order AB-4264 showing "Cable type C x 1" even though the order's confirmation history clearly showed the agent had changed the product to "GEDI Luxury" (with a price change from 3600 to 8000) during confirmation.
- Notes: Verified live — `orders.product_name` was correctly "GEDI Luxury" but `order_items` still had "Cable type C"/3600, confirming the label-generation code was reading the stale table. Manually corrected AB-4264's `order_items` row to match (logged as a `manual_status_correction` in `order_history`) — the already-printed physical label itself still needs a manual reprint, this only fixes the data going forward. `total_price` on `order_items` is a generated column; the fix updates `product_name`/`quantity`/`unit_price` only.

### 2026-09-15 - Anwar Bounasser
- Commit: `6db32f2`
- Area: WhatsApp / Shipping / Database
- Change: (1) The Inbox's "Out for Delivery" filter pill was matching `delivery_status === "out_for_delivery"`, a value that never actually occurs in this dataset — the real value is `with_courier`. Fixed to match reality. (2) `carrier-status-sync` (PostEx)'s `normalizeStatus()` only recognized the exact text "out for delivery", but PostEx's real raw status for that stage is "Enroute for Delivery" — a different phrase entirely, so it silently fell through to generic in_transit/"shipped" instead of "with_courier". Broadened the match (substring, same style `mnp-carrier-status-sync` already uses).
- Reason: User reported the new "Out for Delivery" filter showed nothing, then asked whether it covered PostEx or only M&P. Investigated live: `with_courier` was 100% M&P (28/28) before the fix — PostEx orders that were genuinely out for delivery were miscategorized as "shipped" because of the wording mismatch.
- Notes: Deployed the fixed `carrier-status-sync` live and manually triggered a sync run (345 shipments updated) instead of waiting for the next scheduled cycle. Verified live before/after: PostEx `with_courier` went 0→39, M&P stayed at 28 — both couriers now correctly represented (67 conversations total under the filter). `mnp-carrier-status-sync` was already using a substring match and needed no change.

### 2026-09-15 - Anwar Bounasser
- Commit: `178c929`
- Area: WhatsApp / UI
- Change: Full redesign of the WhatsApp Inbox into a persistent 3-column workspace (conversation list / chat / customer & order panel), replacing the old 2-column layout with an info dialog. New order-status-based primary filter pills (All/Confirmation/Order Shipped/Out for Delivery/Failed Attempt), with everything previously in the filter bar (Unread/Needs Review/Follow Up/AI On-Off/With-No Order/24h Window/Old Conversations) moved into an "advanced filters" popover rather than removed. AI On/Off and "Force AI reply now" moved from large header buttons into a small overflow menu (still fully functional); "Force to Agent" now lives only in a new Quick Actions card. New right panel: Customer Info (with total/delivered/customer-since, computed via a lightweight frontend-only query), Recent Orders, Quick Actions (Mark Resolved/Add Note/Force to Agent/Send Template), Notes, and Tags (reusing the existing `whatsapp_conversations.labels` column). Message bubbles now show a quoted-reply preview when a customer swipes-to-reply on WhatsApp. Composer simplified to match WhatsApp Web (merged camera+paperclip into one attach control, round send button, dropped the AI-suggest/quick-reply/inline-template icons).
- Reason: User supplied a detailed spec asking for a premium WhatsApp-Web-style redesign of the Inbox, then iterated with direct feedback removing several elements (Create Order and Call Customer from Quick Actions, the amber "Follow Up" list badge, the Tags card's add-tag input, and the extra composer icons) to keep the UI tight.
- Notes: No backend changes — no new tables/columns/RPCs. Two new client-side read queries against the existing `orders` table (bulk order-status lookup for the filter pills, per-customer history for the Customer Info card) plus reuse of the existing `labels` column for Tags and the existing `payload.context.id` (already stored verbatim by the webhook) for quoted replies. Clean `tsc --noEmit`; `eslint` on `WhatsappInbox.tsx` at 45 problems (43 errors, 2 warnings) — one fewer than this file's established 46-problem baseline (removed more dead code than was added). Could not visually verify via login (no credentials this session) — verified via tsc/eslint/dev-server console only.

### 2026-09-14 - Anwar Bounasser
- Commit: `b2b7f11`
- Area: WhatsApp / Database / Storage
- Change: Created the "whatsapp-media" Supabase Storage bucket (public, 50MB file size limit — the project's global storage cap) and added its RLS policies (staff upload/delete, public read), mirroring the existing "sourcing-images" bucket's policy shape but scoped to `is_staff()`.
- Reason: User-reported — sending an image from the WhatsApp Inbox failed with "Bucket not found". `WhatsappInbox.tsx`'s `uploadAndSend()` has always uploaded to a bucket named `whatsapp-media`, but that bucket was never actually created in this project, so every image/document/audio attachment send was broken from the start (not a regression).
- Notes: Bucket created live via the Storage API (Management API doesn't expose bucket creation — used the project's own `/storage/v1/bucket` endpoint with the service_role key). Verified live: bucket + all 3 policies exist. Public read is required so Meta's servers can fetch the media URL when relaying it to WhatsApp.

### 2026-09-14 - Anwar Bounasser
- Commit: (live action via Meta Graph API, no code change)
- Area: WhatsApp / Meta
- Change: Subscribed our own Meta app ("Wts app", id `2177621296111590` — the same app that received webhooks for the pre-disable number) to the reconnected WhatsApp Business Account (`1557929905757846`, currently named "Iraq Offers" in Meta) via `POST /{waba_id}/subscribed_apps`. That WABA had only ever been subscribed to an unrelated app called "bader app" (id `1518186273053951`) — so Meta was sending every inbound message and delivery/read status event for the new number to that other app instead of to our `whatsapp-webhook` edge function.
- Reason: User reported outbound template sends looked fine in the DB (`status='sent'`, valid `meta_message_id`) but never reached recipients, and no customer replies were arriving at all since the reconnect. Investigated via the Graph API directly: `GET /{waba_id}/subscribed_apps` showed only "bader app" subscribed; `GET /{phone_number_id}` also surfaced `code_verification_status: EXPIRED` and `verified_name: "Iraq Offers"` (flagged separately to Anwar — those need fixing in Meta Business Suite directly, not via this codebase).
- Notes: Verified live — before the fix, 0 inbound messages had been recorded since the 08:08:13 reconnect despite 15+ outbound sends; a real test message sent right after subscribing landed in `whatsapp_messages` (`direction='in'`, `status='received'`) within ~2 minutes, confirming the webhook now reaches our system. "bader app" was not removed from the subscription (Meta allows multiple), so this only added our app — no risk to whatever that app was doing. Outbound messages sent before the fix stayed at `status='sent'` (their delivered/read events already fired to "bader app" and won't replay) — only applies retroactively going forward.

### 2026-09-14 - Anwar Bounasser
- Commit: `5708f48`
- Area: WhatsApp / UI
- Change: Restyled the Inbox to look closer to real WhatsApp Web/Desktop. (1) Conversation list rows: bigger avatar (40px→48px), bigger name/preview/timestamp text, more row padding, taller pill-shaped search bar. (2) Chat area: added a subtle dotted wallpaper texture (was flat/blank black before), a fully-rounded "Today" date pill, slightly roomier message bubbles. (3) Stage/Refine filter bar: dropped the bordered "settings panel" card and the "STAGE"/"REFINE" section labels in favor of one flowing row of rounded-full pill tabs (a thin divider keeps Stage vs Refine distinct without a boxed section), matching WhatsApp's own Chats/Unread/Groups tab bar style.
- Reason: User compared the Inbox directly against real WhatsApp screenshots multiple times and asked for it to look "100% like WhatsApp" — the flat chat background, boxed/labeled filter panel, and smaller list sizing were the concrete gaps identified each round.
- Notes: Pure styling changes, no behavior/data changes. Clean `tsc --noEmit`; `eslint` on `WhatsappInbox.tsx` unchanged at 46 problems (44 errors, 2 warnings) — same pre-existing baseline, 0 new. Could not visually verify via login (no credentials); checked via `tsc`/`eslint`/dev-server console (no errors).

### 2026-09-14 - Anwar Bounasser
- Commit: `c5a6af7`
- Area: WhatsApp / Database / UI
- Change: (1) WhatsApp Inbox conversation list now renders only 50 conversations at a time with a "Load More" button (+50 per click), instead of rendering the full list up front. (2) Increased padding/gaps across the Stage/Refine filter bar (outer container, pill groups, individual buttons, count badges) for a less cramped, more professional look. (3) Fixed `is_legacy` classification: it was only set once at the WhatsApp reconnect cutover and never re-evaluated, so a conversation whose first message was on the old (disabled) number but whose latest message came in on the new number stayed stuck under "Old Conversations" instead of showing as active.
- Reason: (1)-(2) user requested after comparing the Inbox to a real WhatsApp dashboard — wanted it to stay light with a large conversation count and look more polished. (3) user-reported: a customer messaged on the old number, then messaged again on the new number, and the conversation still showed as "Old" — the flag needs to reflect where the conversation currently is, not where it started.
- Notes: Migration `20260914120000_whatsapp_legacy_reactivation.sql` applied live — backfilled 11 conversations that already had post-cutover messages, and added a trigger (`trg_whatsapp_message_unlegacy`) that flips `is_legacy` to false on any new non-note message, so this self-corrects going forward without touching `whatsapp-webhook`/`whatsapp-send`. Verified live: stale count went from 11 to 0 after backfill. Clean `tsc --noEmit`; `eslint` on `WhatsappInbox.tsx` unchanged at 46 problems (44 errors, 2 warnings) — same pre-existing baseline, 0 new.

### 2026-09-14 - Anwar Bounasser
- Commit: `13c0f9a`
- Area: Dashboard / WhatsApp / Database
- Change: (1) Dashboard's `deliveryPool` (Delivery Rate denominator) in "Updated" mode is now event-aware via a new `get_delivery_status_events()` RPC — same fix already applied to Total Orders, extended to the shipped-pool's non-delivered members (shipped/failed_attempt/etc, which have no `delivered_at` so previously fell back to generic `updated_at`). (2) New "Old Conversations" toggle on WhatsApp Inbox — every conversation that existed before the WhatsApp number reconnect is flagged `is_legacy=true` (one-time cutover) and hidden from the default inbox view. (3) Conversation list shows a real last-message preview (text/"You: …"/"🎤 Voice message"/"📷 Photo"/etc, matching WhatsApp's own convention) instead of the order id, via a new read-only `get_conversation_last_messages()` RPC — deliberately not wired through `whatsapp-send`/`whatsapp-webhook` (the live AI/automation path) to keep this cosmetic addition zero-risk to that pipeline. (4) Voice messages render with a custom WhatsApp-style player (waveform bars, play/pause, timer) instead of the native browser `<audio controls>`.
- Reason: (1) user-reported the Delivery Rate gauge should also be exact in Updated mode, following the same pattern as the Total Orders fix. (2)-(4) requested after comparing the Inbox directly against real WhatsApp Web/Desktop screenshots — biggest gaps were the list showing the order id instead of a message preview, and the native audio player.
- Notes: Migrations `20260914080000_delivery_status_events_rpc.sql`, `20260914090000_whatsapp_conversations_legacy_flag.sql`, `20260914100000_conversation_last_message_rpc.sql` applied live. Delivery Rate verified live: Today/Updated pool 81→67, rate 6%→7%. `is_legacy` cutover applied to all 4,542 existing conversations (confirmed zero new conversations existed yet on the reconnected number at cutover time, so no live conversation was mis-flagged). Clean `tsc --noEmit`; `eslint` unchanged (same pre-existing issue counts on all touched files, 0 new).

### 2026-09-14 - Anwar Bounasser
- Commit: (live actions only, no code change)
- Area: WhatsApp / Meta
- Change: Resubmitted the 5 templates actually referenced by the app's automations (New Order CONFIRMATION US, Failed Attempt, Out for Delivery, Shipped Orders v2, Shipped Orders v2 – M&P) to Meta for approval under the reconnected WhatsApp Business Account, via the existing `whatsapp-templates-sync` edge function (`mode: "submit"`). Ran a `mode: "refresh"` afterward and found only those 5 plus Meta's default `hello_world` actually exist on the new account; reset the other 7 local template rows (confermation, confirmation + gift, confirmation_v2, new order 2, folow_up_confirmation, terrt, Shipped Orders v1) from a stale `sync_status='APPROVED'` (leftover from the disabled account) to `LOCAL` ("Draft") so the Templates page stops showing them as approved when they don't exist on the current account.
- Reason: User asked to resubmit the production templates for approval on the new account, then flagged that the Templates page still showed old-account templates as "Approved," which needed correcting to reflect the real current state.
- Notes: 4 of 5 resubmitted templates were approved by Meta within minutes (New Order CONFIRMATION US, Failed Attempt, Shipped Orders v2, hello_world); Out for Delivery and Shipped Orders v2 – M&P remained Pending as of this entry. The 4 `whatsapp_automations` rows referencing these templates (Failed Attempt, New order confirmation, Shipped order, Out for Delivery Notification) are still `paused` — not reactivated yet, pending Anwar's go-ahead once the remaining 2 templates clear.

### 2026-09-14 - Anwar Bounasser
- Commit: `82552f1`
- Area: Follow Ups / Database
- Change: `get_follow_ups_data()` staleness threshold raised from 2 to 3 days for orders still in transit (shipped/in_transit/out_for_delivery/with_courier) with no follow-up action taken yet. Failed attempts/returns, and any order someone has already worked (a real `follow_up_status`), still show immediately regardless of days — only the "just sitting there, untouched, 2 days in normal transit" case is delayed.
- Reason: User-reported — the queue was surfacing orders that were still normally in transit, not actually stuck, too early.
- Notes: Verified live: orders matching "shipped/in-transit, still Pending, past the threshold" went from 47 (2-day rule) to 11 (3-day rule). `get_follow_ups_count()` (badge/tab count elsewhere) uses a broader, pre-existing definition unrelated to this threshold — flagged to Anwar as a separate possible inconsistency, not touched here.

### 2026-09-14 - Anwar Bounasser
- Commit: (manual data correction, no code change)
- Area: Orders / WhatsApp / Database
- Change: 41 orders stuck at `confirmation_status='new_wts'` (WhatsApp-routed, never worked — `agent_submit_order` only accepts `new`/`no_answer`/`postponed`, so these were unclaimable by any agent) bulk-corrected to `confirmation_status='new'`, `confirmation_channel='agent'`, each with an `order_history` entry (`action_type='manual_status_correction'`).
- Reason: Tezly Pakistan's WhatsApp Business Account was disabled by Meta on 2026-09-12 ("breach of Terms of Acceptable Use" — live DB confirms all 115+ template sends since then failed with "Business account has been locked."). With WhatsApp fully down, these orders needed to move to manual agent confirmation instead of sitting unreachable.
- Notes: Helped draft the Meta "Request review" appeal and support-chat message (external, not in this repo). WhatsApp routing at order-intake time (`product.whatsapp_confirmation_enabled` in `import-sheets` and other creation paths) was NOT disabled — new eligible orders keep landing in `new_wts` every few minutes as long as the account stays locked; Anwar was asked whether to temporarily route new orders straight to agents too, no decision yet as of this entry.

### 2026-09-12 - Anwar Bounasser
- Commit: `9e607fd`
- Area: Database / Integrations
- Change: `import-sheets` edge function now rescales each resolved item's unit/total price to match the sheet's own "Total Amount" column when it disagrees with the naive `quantity * Price` computation, instead of storing the sheet's raw per-unit Price as `orders.price` unchanged. `orders.total_amount` was already Total-Amount-driven; `orders.price`/`order_items.unit_price`/`order_items.total_price` were not, so a bundle-priced row (e.g. qty 2 at "Price" 7800 but sheet Total 12480 — a 2-for-12480 deal) stored a per-unit price that implied 15600 wherever anything downstream did `price * quantity`.
- Reason: User-reported from a seller's Google Sheet screenshot — "bghit price li kaytla3 3ndna f system... ithaz mn Total Amount machi mn Price" (wants the system's price derived from the sheet's Total Amount, not its Price column).
- Notes: Deployed live. Verified against the screenshot's real rows: 200 pcs Pin Wire Connector (qty 2, sheet Price 7800, Total 12480) → new unit price 6240; In 1 Woodworking Edge Trimmer (qty 3, Price 6500, Total 13650) → 4550; Diamond-Studded Watch (qty 2, Price 8000, Total 12800) → 6400. Rows where Price already matched Total (qty 1, or already-consistent bundles) are untouched (rescale only applies when `parsedTotal !== computedTotal`). Going forward only — existing already-imported orders not retroactively corrected. Clean `tsc --noEmit` (edge functions aren't in the main tsconfig, expected no output).

### 2026-09-12 - Anwar Bounasser
- Commit: `0570758`
- Area: Orders / Database
- Change: New admin-only "Lock delivery status" toggle in Edit Order (next to the Delivery field). New `orders.delivery_status_locked` column (default false); `carrier-status-sync` (PostEx) and `mnp-carrier-status-sync` (M&P) now skip updating an order's `delivery_status`/`order_history` when locked, though the shipment's own tracking fields (`carrier_status`, `raw_tracking_response`, etc.) still sync for reference. Toggle persists through the same `order_history` audit trail as every other Edit Order field.
- Reason: AB-2734's manual correction to "delivered" (see 2026-09-12 entry below) got silently reverted 4 minutes later by the automated M&P sync — the courier's own raw tracking feed carries two contradictory events 1.5 minutes apart ("Delivered" immediately followed by "Re-Attempt Advice"), and the sync always trusts whichever the courier's current status field says on its next poll, with no way to say "the courier's own data on this one is wrong, stop touching it."
- Notes: Migration `20260912090000_delivery_status_lock.sql` applied live; both edge functions redeployed. Clean `tsc --noEmit`; `eslint` unchanged (same 49 pre-existing issues across all touched files — Orders.tsx already had 48 `any`-type errors before this change — 0 new).

### 2026-09-12 - Anwar Bounasser
- Commit: `e112b85`
- Area: Follow Ups / Analytics
- Change: (1) New "Claims Delivered" follow-up status — requires a proof note, does NOT touch `orders.delivery_status` (flags the order for admin to verify with the courier and correct manually, same as the AB-2734 fix below). (2) "Refused" now picks from a preset reason list (Changed Mind, Price Too High, Wrong/Damaged Product, Quality Problem, Bought Elsewhere, No Money at Delivery, Family Member Refused, Other) instead of free text. (3) New "Substatus" column on Follow Ups showing that reason/proof note inline (reuses `follow_up_note`). (4) "Refused" in Delivery Analytics' Outcome by Follow-Up Status is now clickable too, opening a reason breakdown popup (top 5 + Load More, dialog scrolls) — mirrors the No Answer attempt-count popup from the previous entry. Added `follow_up_note` to Delivery Analytics' orders fetch to support it.
- Reason: Requested live while auditing a PostEx delivery report against the portal — confirmation-side `cancel_reason` has degenerated into a mess of typo'd/duplicate free-text values over time (see live sample: "he didnt want" / "low quality" / "quality issue" / "not convienced" / "not convinced" all meaning roughly the same thing), so the delivery-refusal reason gets a structured picker from the start instead of repeating that.
- Notes: No migration — none of `order_follow_ups.follow_up_status`/`orders.follow_up_note` have CHECK constraints, both are free text already read generically by `get_follow_ups_data()`. Clean `tsc --noEmit`; `eslint` unchanged on both files (same pre-existing issues, 0 new).

### 2026-09-12 - Anwar Bounasser
- Commit: (manual data correction, no code change)
- Area: Orders / Database
- Change: Order AB-2734 manually corrected from `delivery_status='failed_attempt'` to `delivered` (`shipping_status='Delivered to Customer'`, `delivered_at=now()`), with an `order_history` row logging it as `action_type='manual_status_correction'`, `changed_by_role='admin'`.
- Reason: User-verified with PostEx that the order had actually been delivered; our courier sync had stopped updating it after 2026-09-01 (order_history shows its last `carrier_status_sync` event set it to `failed_attempt` that day) while a follow-up agent kept retrying a no_answer that had already resolved (3 attempts, 2026-09-02 through 2026-09-08).
- Notes: A broader live audit found 54 more orders at `failed_attempt` with no courier sync in 7+ days (up to 32 days stale), and 153 total across all non-terminal delivery statuses (pending/booked/shipped/dispatched/with_courier too) — flagged to Anwar as orders likely needing the same manual verification, not yet acted on individually.

### 2026-09-12 - Anwar Bounasser
- Commit: `c150253`
- Area: Analytics
- Change: The "No Answer" row in Delivery Analytics' "Outcome by Follow-Up Status" is now clickable, opening a popup that breaks down how many of those orders are on their 1st, 2nd, 3rd… No Answer (counted from `order_history` across the order's whole lifetime, not just the selected period). Reuses the existing Failed Attempt popup's Dialog pattern.
- Reason: Requested — "no answer khasha tkon clickable fach nclicker 3liha i3tiwni kola no answer chhal no anwer 1 o 2" (wanted to see the attempt-number breakdown behind the aggregate No Answer count).
- Notes: Verified live against the ~1033 orders currently at follow_up_status='no_answer': 335 on attempt 1, 229 on 2, 208 on 3, 136 on 4, 125 on 5 (sums to the total exactly; 5 is the current max, code caps display at "5+" for future growth). Clean `tsc --noEmit`; `eslint` unchanged (same 4 pre-existing issues, 0 new). Not visually tested in-browser (no login credentials in this session) — dev server verified to boot with a clean console.

### 2026-09-11 - Anwar Bounasser
- Commit: `670133c`
- Area: Dashboard / Analytics / Database
- Change: Extended the event-aware Total Orders fix (see `b30a187` below) to the main Dashboard (`useDashboardData.ts`, used by both admin and seller accounts) and the seller-facing My Analytics page (`SellerProductAnalytics.tsx`). Total Orders, the Cancelled/Wrong Number/Unreachable breakdown, and the Dashboard's "Dropped Orders" 7-day trend line all used the generic `orders.updated_at` in Updated mode, inflating them with unrelated delivery-side touches (570 vs a real 127 on a live "Today" check). New `get_confirmation_status_events()` RPC (`SECURITY DEFINER`) exposes only `order_id`/`new_value`/`created_at` for `field_changed='confirmation_status'` — full access for staff, only a seller's own orders' events for a seller — since both pages are seller-reachable and `order_history` itself is staff-only via RLS (a direct table query would have silently returned empty for a seller and left the bug unfixed for them). Also aligned My Analytics' Product Performance "New" count to `created_at`, matching the page's own top-level KPI (was `updated_at`, a pre-existing inconsistency between the two).
- Reason: User-reported live, screenshot by screenshot, across the Dashboard ("hta f dashbord updated today khass ikono ri order li treataw fl confiramtion fase") and My Analytics ("gad had data hna hta hiya bnafs logic") after the Seller Analytics fix below.
- Notes: Migration `20260911100000_confirmation_status_events_rpc.sql` applied live. Verified live for the seller account driving nearly all of today's admin-wide activity: Dashboard Total 570→127 (admin) / 500→125 (that seller's own view, both pages agree); My Analytics Total 500→~126, Cancelled 15, Wrong Numbers 1, Unreachable 0, Confirmed unchanged at 24 (already `confirmed_at`-based); Confirmation Rate 5%→~19%. Clean `tsc --noEmit`; `eslint` clean (0 new issues) on all touched files.

### 2026-09-11 - Anwar Bounasser
- Commit: `b30a187`
- Area: Analytics
- Change: The admin Seller Analytics page's "Total Orders" KPI (and the New/Confirmed/No Answer/Postponed/Cancelled cards under it, plus the "Orders" column on the Product Performance and Seller Leaderboard tables) is now event-aware in Updated mode. It used the generic `orders.updated_at`, so any unrelated delivery-side touch (a courier sync, a shipping status change) made an order count as "treated in confirmation today" — Total Orders showed 397 for a live "Today" check while its own breakdown cards only summed to 118. Each order now counts under whichever confirmation_status transition actually happened in the window: `order_history` (field_changed='confirmation_status') gives the latest event matching that order's current status, confirmed orders keep using `confirmed_at` (unchanged, the trusted column used elsewhere), and only untracked legacy rows fall back to `updated_at`. The Product/Seller "Orders" column (the Conf. Rate denominator) uses the same rule.
- Reason: User-reported live — "Total Orders khass ikono number of order threated today fl confirmation" (Total Orders should be the count of orders actually treated in confirmation today), after screenshotting a Today/Updated view where Total (397) didn't match the visible breakdown (118).
- Notes: A parallel `shipments.booked_at` fallback fix for the "Shipped" column (`orders.shipped_at` was found to be stale, stuck at 2026-09-10 while orders kept shipping) was implemented, verified live, then reverted at the user's request before push — `orders.shipped_at` alone stays the source for "Shipped" for now. Verified live: Today/Updated/no filters — Total 116, New 0, Confirmed 23, No Answer 70, Postponed 6, Cancelled 15 (sum 114 + 2 orders in other statuses not shown as cards = 116, matches exactly). Per-product spot check: Anti-Spy Detector Orders 25→10 (Confirmed 8, rate 32%→80%), Mini camera 59→33, telescope 150→47. Clean `tsc --noEmit`; `eslint` clean (0 new issues).

### 2026-09-11 - Anwar Bounasser
- Commit: `d665b2b`
- Area: WhatsApp / Database
- Change: Redesigned the WhatsApp Overview page. New cards: Templates sent today (name, send count, success rate — only templates actually sent, computed from `whatsapp_messages.payload._template_name`/`payload.template.name`), Replies sent by agent today, Confirmed via WhatsApp today + Booked since + booked rate (`confirmation_channel='whatsapp'` + `confirmation_status='confirmed'`, booked = reached the same courier-pipeline status set Delivery Analytics uses), New orders into WhatsApp today (`whatsapp_conversations` created today), Reply rate + Avg first response time (per-conversation: first inbound today → first outbound after it), and a Confirmation-phase/Delivery-phase filter (based on the linked order's current `confirmation_status`) that scopes the message-level cards. Kept Unanswered Now, but switched it from a single `.limit(2000)` query ordered by `last_inbound_at` to full pagination — with 2627 conversations carrying an inbound message, the old cap was silently excluding ~627 of the oldest ones from the count (561 → 815 once counted completely). Added a 7-day trend line chart (New WA orders / Replies / Confirmed), reusing the real-UTC day-bucketing approach from `useDashboardData.ts` to stay correct across the PKT boundary. New `whatsapp_messages.sent_by` column (nullable, FK to `auth.users`) so manual replies can be attributed to the agent who sent them; `whatsapp-send` edge function now captures the caller's `user.id` from the JWT it was already validating and writes it on the real-send insert (stays NULL for `isInternalCall` automation/campaign sends, which aren't a human reply).
- Reason: Requested — the old page's 8 cards (In WhatsApp, Escalated, Canceled, Follow Up, etc.) didn't answer the questions the team actually has day to day: which templates are landing, who's replying, how WhatsApp confirmations are converting, and whether the team is keeping up.
- Notes: Migration `20260911090000_whatsapp_messages_sent_by.sql` applied live; `whatsapp-send` redeployed. Every number verified against live production SQL before and after implementation (templates: out_for_delivery 17/18, new_order_confirmation_us 8/9, failed_attempt 3/3; confirmed-via-WA today 6, booked 6; new orders 9; reply rate 4/10; avg first response 0.7 min; phase split 2 confirmation / 38 delivery). Replies-by-agent will read 0 until agents send a reply after this deploy (no historical `sent_by` data, by design — not backfilled). Clean `tsc --noEmit`; `eslint` clean on all touched files. Could not click-test the rendered page in-browser (no `whatsapp_manager` login credentials in this session) — dev server verified to boot with a clean console up to the login screen; Anwar confirmed the live data server-side via direct SQL cross-check instead.

### 2026-09-10 - Anwar Bounasser
- Commit: `df96fbf`
- Area: Analytics
- Change: Reworked the whole of Delivery Analytics so "Updated" mode measures what actually happened in the window (from event timestamps), not the order's generic `updated_at`. KPI cards: each order is bucketed once by the LAST delivery status it reached in the window (booked→printed→dispatched today counts only under Dispatched), so the delivery buckets add up to Total; Total = distinct orders with a real delivery status change OR a confirmation in the window (brand-new untouched orders excluded); Confirmed stays its own axis. Follow-Up Effectiveness: "Needs Follow-Up" = orders whose delivery_status changed TO failed_attempt in the window; Coverage counts real `pending → status` transitions by a follow-up agent (from `order_history` + `old_value`); Rescue Rate denominator = orders that got a `re_attempted`/`pushed_delivery` action in the window; Stale Re-Attempts stays a live backlog alarm; the per-agent table and "Outcome by Follow-Up Status" are driven by follow-up actions in the window, not by `filteredOrders` (updating `order_follow_ups` doesn't bump `orders.updated_at`, so the old code missed ~2/3 of each agent's real work). "Outcome by Follow-Up Status" now shows each status's share of all follow-up outcomes. Delivery by Agent recovers the confirming agent from `order_history` when `agent_id`/`original_agent_id` were cleared, and buckets the rest as "Unassigned" instead of dropping it — the Delivered column now sums to the KPI count.
- Reason: A long live audit — the user checked each section against the Follow Ups queue and the raw data. Many sections were gated on `orders.updated_at` (which follow-up work and same-day confirmations don't reliably move), or double-counted an order across every stage it touched, or silently dropped orders with no agent attribution.
- Notes: New `fetchAllConfirmedByEvents` query. Every change verified live via SQL against production. Clean `tsc --noEmit`; `eslint` problem count unchanged on the file.

### 2026-09-10 - Anwar Bounasser
- Commit: `4a12aa7`
- Area: Confirmation Agent / Orders / Database
- Change: Orders are now auto-flagged as an "upsell" when a confirmation agent increases the total quantity during confirmation (1→2, 2→3, adding a second line, …). New `orders.is_upsell` boolean column + partial index; `agent_submit_order` RPC gains a `p_is_upsell` param applied stickily (`p_is_upsell OR is_upsell`) so a later retry lowering the quantity doesn't erase it. The confirmation flow also writes an `is_upsell` row to `order_history` (action_type `upsell`, `changed_by` = the agent) the first time it flips. The "Upsell" filter on the Orders page — previously dead (every order hard-coded to `upsell=false`, "Yes" always returned zero) — now queries the real column.
- Reason: Requested — the team wanted quantity upgrades made during confirmation tracked and filterable.
- Notes: Migration `20260910120000_order_upsell_flag.sql` applied live (DROP + CREATE of `agent_submit_order` because adding a parameter changes the signature). No historical backfill — only 8 quantity increases exist app-wide and none this month (recent quantity edits are agents correcting 2→1 downward, not upsells), so it's going-forward only. Clean `tsc --noEmit`; `eslint` unchanged problem count on all touched files.

### 2026-09-10 - Anwar Bounasser
- Commit: `9b866da`
- Area: Orders / Analytics
- Change: The admin Orders page "Updated At" date filter is now event-aware. It used the generic `orders.updated_at` column, so "Confirmation = Confirmed + Updated = Today" also returned orders confirmed weeks ago whose delivery status merely changed today, and "Agent = X + Updated = Today" returned every order X owns that anyone touched today. Now, when a specific Confirmation/Delivery status or an Agent is also selected, "updated in the window" means that thing actually happened in the window: Agent → `order_history` where `changed_by` = X (ownership ignored, since reassignment is common); Confirmation=confirmed → `confirmed_at`; Delivery=delivered/paid → `delivered_at`; Delivery=shipped → `shipped_at`; any other status → `order_history` (field_changed + new_value). With nothing status/agent-specific it stays the plain "row changed" filter. Also wired the previously-dead "Upsell" filter to the new `orders.is_upsell` column.
- Reason: User-reported — filtering a confirmation agent + "Updated = Today" surfaced stale confirmations whose only change today was on the delivery side; wanted "only the actions that came from her today".
- Notes: Verified live — "sidra hanif + Today" went from 40 rows to 20 (her actual confirmation actions today); "Confirmed + Today" from 52 to 9; "Cancelled + Today" from 5 to 4. Filters without an "Updated At" range are completely unaffected. Clean `tsc --noEmit`; `eslint` unchanged problem count.

### 2026-09-09 - Anwar Bounasser
- Commit: `174c22a`
- Area: Confirmation Agent
- Change: The product name in an order's line items is now a searchable dropdown in edit mode, letting the agent swap it for a different product from the seller's catalog directly (previously required removing the item and adding a new one). Picking a different product carries over that product's own price; qty stays as-is. Added an opt-out `showAllOption` prop to the shared `SearchableSelect` component for this plain-picker use case (defaults to true, every existing filter-dropdown usage unaffected).
- Reason: Requested for the products edit view on the confirmation agent's claimed-order screen.
- Notes: Clean `tsc --noEmit`; `eslint` shows the same pre-existing problem count on both touched files as before this change (0 new). Not visually tested in-browser (no agent login credentials available in this session) — verified via type-check and code trace only.

### 2026-09-09 - Anwar Bounasser
- Commit: `6290a68`
- Area: Confirmation Agent
- Change: The "Hold this order" button (added in `d353d69` just before this) was hidden for retry orders (no_answer/postponed) — reported not showing on a postponed order. Removed the status exclusion; it now shows on every claimed order.
- Reason: User-reported — the button wasn't appearing on a postponed order screen.
- Notes: Holding a retry order is a harmless no-op (they already never force-release), so this simplifies the UI without changing behavior for those orders. Clean `tsc --noEmit`, clean dev server console.

### 2026-09-09 - Anwar Bounasser
- Commit: `d353d69`
- Area: Confirmation Agent
- Change: Added a "Hold this order" button on the confirmation agent's claimed-order screen. A NEW order is normally auto-released (and the agent bumped to the next one) after 15 minutes with no status change; holding it downgrades that to the same "warn, don't force-release" behavior retry orders (no_answer/postponed) already get, so it stays claimed until the agent actually submits a status.
- Reason: Requested — some customers need a genuinely long call and the order was being pulled away mid-conversation.
- Notes: Button is available from the moment the order is claimed (not just once the 12-minute warning appears), and resets to unheld on every newly claimed order via the existing `clearActiveOrderState()`. Clean `tsc --noEmit`; `eslint` shows the same pre-existing problem count as before this change (0 new). Not visually tested in-browser (no agent login credentials available in this session) — verified via type-check and code trace only.

### 2026-09-07 10:20 - Anwar Bounasser
- Commit: `eacca79`
- Area: Analytics
- Change: Added a UTM Source filter (`orders.source_ref`) to Confirmation Analytics and Delivery Analytics, next to the existing Product filter.
- Reason: Requested for admin's Confirmation and Delivery Analytics pages.
- Notes: Both pages compute several independent populations (main KPIs, agent attribution/breakdown, daily trend pool, Failed Attempt popup, No Answer breakdown) that each apply their own seller/product/date filtering separately rather than sharing one filtered list — the same structural pattern behind the Agent-filter bug fixed earlier this session (one section silently ignoring a filter the rest of the page respected). Added the UTM filter to every one of those populations in both files (4 in Confirmation Analytics, 6 in Delivery Analytics), not just the main list. Verified real `source_ref` data exists (`tiktok`: 253, `facebook`: 236, `Agent Created`: 20, `google`: 1). Clean `tsc --noEmit`; `eslint` shows the same pre-existing 9 problems on these two files as before this change (0 new).

### 2026-09-07 09:45 - Anwar Bounasser
- Commit: `5e592ae`
- Area: Analytics / Seller
- Change: Fixed three issues found during a full correctness audit of the seller-facing "My Analytics" page. (1) The "Confirmed" KPI card's badge and the "Confirmation Rate" pill's sub-label both showed a plain confirmed/total percentage, while the big rate number next to them used the shared `confirmationRatePercent` formula (excludes untouched "new" leads from the denominator) — same card showed two different numbers for "the rate" (e.g. 66.7% vs 68.0%). Unified both to the same adjusted rate. (2) The Cancellation Rate pill reused the "green = high = good" color/label scale from Confirmation/Delivery Rate, so a seller with a 75%+ cancellation rate would have seen it badged green "Excellent" — added an inverted scale for this one pill. (3) The "shipped" pool (denominator of Delivery Rate) was date-filtered by generic `orders.updated_at` instead of the dedicated `shipped_at` event column, so any unrelated edit to an already-shipped order could count it as "shipped" in whatever period that edit fell in.
- Reason: User asked for a full audit of the page ("dir full analytics, chof wach kayhsab mzyan"), following the confirmation/delivery attribution work done earlier this session on the admin-facing analytics pages.
- Notes: Verified live via SQL against a real seller's data — the shipped-date bug was significant: for "This Month", the old logic counted 945 orders as shipped vs the real 277 via `shipped_at`. Clean `tsc --noEmit`; `eslint` on this file was already clean before and after. Also widened the existing "Delivered At" date filter on the Orders page (`Orders.tsx`, commit `7c44e47`) from admin/general_manager-only to also include sellers — the underlying query needs no explicit seller_id filter since RLS ("Sellers view own orders": seller_id = auth.uid()) already scopes it to the caller's own rows.

### 2026-09-05 07:10 - Anwar Bounasser
- Commit: `33798f4`
- Area: WhatsApp Manager
- Change: Added a pencil-edit control next to the customer name in the order info dialog header. Saves to both `whatsapp_conversations.customer_name` and `orders.customer_name` together.
- Reason: Requested the ability to correct a customer's name directly from the WhatsApp Manager.
- Notes: Updating only one of the two columns would leave the customer showing under different names on the WhatsApp Inbox vs Orders/Analytics, so both are written in the same save. Clean `tsc --noEmit`; `eslint` on this file shows one new `catch (error: any)` matching the same pattern already used by every other save handler in this file (43 pre-existing `any` errors before this change). Not visually tested in-browser (no login credentials available in this session) — verified via type-check and code review only.

### 2026-09-05 06:30 - Anwar Bounasser
- Commit: `f2e938f`
- Area: Follow Up / Analytics / Database
- Change: Rebuilt every KPI on the Follow-Up agent's own dashboard (`FollowUpDashboard.tsx`). Fixed an unpaginated `get_follow_ups_data()` call that silently capped the agent's own data at 1000 of ~1800+ qualifying orders (PostgREST's default response limit). Replaced history-based multi-agent ownership detection with the permanent `orders.follow_up_assigned_to` field (follow-up orders are never reassigned — confirmed live, 1589/1591 touched orders have exactly one agent ever) via a new RPC `get_my_follow_up_portfolio()`, fully decoupled from the live work-queue RPC. Total Assigned / Treated / Delivered / Saved Orders / Last 7 Days now read from that permanent portfolio plus real `order_history` events, so they can never shrink just because an order resolves and drops out of today's queue (304 of one agent's real orders were invisible to her own dashboard before this). Pending / Status Breakdown now read from the live queue instead, so an order delivered on the first attempt with zero follow-up work no longer shows as "Pending" or distorts the chart. "Delivered" is now a true performance KPI — only counts orders with a meaningful action from her AND a real delivery transition that happened after it, no credit for orders delivered without her involvement. Added a one-time backfill (204 orders) recovering `follow_up_assigned_to` for legacy rows that predate the auto-assignment feature. Added period-reactive percentages to each KPI card. Also fixed the matching pagination gap in `FollowUpControl.tsx` and rebuilt `DeliveryAnalytics.tsx`'s Follow-Up Effectiveness table on the same one-row-per-(agent, order) `order_history` model so admin and the agent's own dashboard can no longer disagree.
- Reason: User reported the agent's own dashboard totals contradicting admin's Follow-Up Effectiveness numbers for the same agent, then requested a full architectural review of what population/date column backs each KPI, followed by an explicit business rule (assignment is permanent, ownership must never come from history) and a stricter definition of "Delivered" as an agent performance metric rather than raw portfolio delivery.
- Notes: Migration `20260905063000_follow_up_permanent_portfolio_rpc.sql` applied live, plus a one-time data backfill (204 rows, verified zero ambiguous multi-agent cases before running). Verified end-to-end via live SQL across multiple date presets (Today/This Month/Last Month/Maximum) — Total Assigned/Active Follow-Ups/Pending/Treated/Delivered/Saved all-time figures stay constant across presets as expected, and each period's Treated/Delivered/Saved exactly equal their all-time counterparts under the "Maximum" preset. Clean `tsc --noEmit` and `eslint` across all touched files, clean dev server console.

### 2026-09-04 14:01 - Anwar Bounasser
- Commit: `95a014e`
- Area: Analytics / Agent Dashboard / Database
- Change: Fixed per-agent confirmation attribution across Confirmation Analytics, an agent's own dashboard, and the "Your Ranking" leaderboard. An order attempted by several agents over its life (very common in this workflow — released back to the pool and reattempted) was only ever credited to one agent (ownership fields or a single collapsed "latest action") instead of each agent keeping credit for their own distinct action — e.g. agent A's No Answer stayed credited to A even after agent B later confirmed the same order, or vice versa. Rebuilt on a one-row-per-(agent, order) model throughout: `ConfirmationAnalytics.tsx`'s new `agentActionsInPeriod` (feeding the Agent Performance Breakdown), `statusActionsInPeriod` (the page's own KPIs/Cancel Reasons/Confirmation & Delivery by Product — previously disagreed with the breakdown once agent-filtered), `DailyConfirmationReport.tsx`'s `agentRows` (now built from a dedicated `agentActions` prop), `AgentDashboard.tsx` (an agent's own numbers), and DB function `get_agent_rankings()`. Added a consistent fallback across all of these: an order with zero confirmation_status history from anyone (created already-confirmed via WhatsApp/import/manual flows) still counts, credited to whoever owns it. Also fixed "No Answer — Attempts Breakdown" silently ignoring the Agent filter entirely.
- Reason: User-reported and then user-specified exact desired semantics through several rounds of live verification — agent A marks No Answer, agent B later confirms the same order, both must keep their own correct credit simultaneously, and every section on the page must show consistent numbers for whichever agent is selected.
- Notes: Migrations `20260904090000_fix_agent_rankings_multi_agent_attribution.sql` and `20260904100000_agent_rankings_untracked_fallback.sql` applied live. Verified end-to-end against live data throughout — admin's per-agent Confirmation Analytics view, an agent's own AgentDashboard, and `get_agent_rankings()` now return byte-for-byte identical total/confirmed counts for every agent checked (sidra hanif, esha) — previously off by up to 22%. Surfaced "Echa wts manager", an agent whose WhatsApp-driven confirmations never wrote order_history and was therefore entirely invisible in the ranking before this fix. Clean `tsc --noEmit` and `eslint` (no new issues) across all touched files, clean dev server/browser console.

### 2026-09-04 07:58 - Anwar Bounasser
- Commit: `cc83778`
- Area: Dashboard / Database
- Change: Clicking a person's card in the Team Status panel (admin / general_manager only) now opens a dialog showing their last 30 days of online time — one row per day, relative bar + duration. New RPC `get_user_online_history(user_id, days)` just reads `user_online_daily` over a wider date range than the existing `get_online_hours_today`; no new tracking, the trigger added earlier today already populates day-level rows.
- Reason: Follow-up request — wanted to see an individual's online-time history, not just today's total, from the Team Status panel.
- Notes: Migration `20260903160000_online_time_history_rpc.sql` applied live. Verified the RPC's auth gate (throws "Not authorized" without a real admin/general_manager session), clean `tsc --noEmit`, clean dev server/browser console.

### 2026-09-03 14:43 - Anwar Bounasser
- Commit: `764b303`
- Area: Database / Dashboard
- Change: Added daily online-time tracking per account. `user_presence` only ever held each user's current state (overwritten every 30s heartbeat, no history), so a trigger on it now accumulates the elapsed time between consecutive heartbeats into a running daily total (`user_online_daily`, keyed by user_id + Asia/Karachi day — correctly keeps growing across multiple login/logout sessions in the same day, resets only on a new day). A single gap is capped at 90s so a stale heartbeat after a dropped connection doesn't inflate the total. New admin/general_manager-only RPC `get_online_hours_today()` feeds a "Xh Ym today" line under each person's card in the Team Status panel.
- Reason: Asked how long a specific agent had been online today, which the system had no way to answer (presence was point-in-time only) — requested it be added properly for every account, visible to admin.
- Notes: Migration `20260903150000_track_daily_online_time.sql` applied live. Verified end-to-end against real heartbeats from live users while building it (values growing in lockstep with the 30s heartbeat interval) and the RPC's auth gate (confirmed "Not authorized" without a real admin/general_manager session). No client-side heartbeat changes needed — reuses the existing `usePresence.ts` hook as-is.

### 2026-09-03 13:47 - Anwar Bounasser
- Commit: `300ef64`
- Area: Database / Orders / Warehouse / Follow Ups / WhatsApp / Analytics / Dashboard / Users
- Change: Added a new "General Manager" role — custom cross-section access, not a full admin clone. Full: Follow Ups, Warehouse, Adjustments. Orders and the Dashboard minus seller identity/money (no Seller filter, no Revenue card, no Financial Overview, no Top Sellers leaderboard, no System Status panel, admins hidden from the Team Status panel). WhatsApp Inbox only (not Automations/Campaigns/Templates). Analytics limited to Confirmation, Delivery (both with the Seller filter hidden) and Agent Monitoring — not Seller/Finance analytics. No access to Users, Settings, Products, Confirmations, or Sourcing. Also removed the "Follow-Up Overview" dashboard section entirely for every role (admin included) — unrelated cleanup done in the same pass.
- Reason: Requested a role for oversight staff who need broad day-to-day visibility across ops (orders, follow-ups, warehouse, delivery/confirmation performance) without seller-identifying data, financial figures, or admin-level system access (users/settings/system health).
- Notes: Migrations `20260903100000_add_general_manager_role.sql` (enum value) and `20260903100100_general_manager_staff_access.sql` (is_staff()) applied live; `manage-users` edge function redeployed so an account can be created with this role from Users → role dropdown. Implemented via explicit per-page role checks rather than the permissions table, since most of the target pages (Warehouse, FollowUps, the 3 analytics pages, Adjustments) aren't permission-gated at all today, and the one permission that is (`access_to_analytics`) also covers Finance/Seller analytics, which this role must not see. Verified: clean `tsc --noEmit` and `eslint` across all 16 touched files (zero new issues, all pre-existing warnings), clean dev server/browser console, live DB confirmation of the new enum value and `is_staff()`. Could not verify the live click-through experience directly — no login credentials available in the dev environment — asked Anwar to create a test account and confirm each section live.

### 2026-09-03 09:19 - Anwar Bounasser
- Commit: `2a29753`
- Area: Warehouse
- Change: Made the QR/barcode camera scanner (`QrScannerDialog`) continuous instead of single-shot — it used to close itself right after the first successful decode; now it stays open and keeps scanning tickets one after another until the operator closes it ("Done" button). Added a 2.5s debounce per code so a ticket sitting in frame doesn't get re-fired multiple times a second, and a "Scanned: <code>" confirmation line for visual feedback per scan.
- Reason: Requested — the real dispatch workflow is scanning many tickets back to back, and reopening the camera dialog after every single one was slow and annoying.
- Notes: No migrations. Verified clean `tsc --noEmit` and clean dev server logs; live continuous-scan behavior needs a real camera to confirm, asked Anwar to re-test.

### 2026-09-03 07:04 - Anwar Bounasser
- Commit: `7b986b0`
- Area: Warehouse
- Change: Fixed the scan success/error beep never being audible. It was started inside `performDispatch`, which runs after `await`ing the dispatch RPC — by then the browser no longer treats it as inside the original user gesture, so `AudioContext.resume()` stayed silently suspended. Added `ensureScanAudioUnlocked()`, called synchronously from the real click/submit handlers (Scan form submit, camera button, Auto Dispatch toggle) so the AudioContext starts running while still inside the gesture; the later async beep now actually plays.
- Reason: Reported the scan flow worked (dispatch + camera scan both fine after the earlier crash fix) but no sound was ever heard on scan.
- Notes: No migrations. Verified clean `tsc --noEmit` and clean dev server logs; audio playback itself can't be verified from this environment (no speaker/audio capture here), asked Anwar to re-test live.

### 2026-09-03 06:52 - Anwar Bounasser
- Commit: `32424fd`
- Area: Warehouse
- Change: Fixed the new camera QR/barcode scanner (`QrScannerDialog`, added earlier today) crashing the entire app to a blank page when the camera failed to initialize. `html5-qrcode`'s constructor throws a raw string synchronously if its target DOM element isn't ready yet, which wasn't caught — an uncaught error with no error boundary anywhere in this app unmounts the whole React tree. Wrapped the whole start sequence in try/catch and added a short retry loop that waits for the target element before constructing the scanner.
- Reason: Reported clicking the camera button showed a fully black page (no dialog, no title, no cancel button) instead of a normal error — traced to this uncaught synchronous exception rather than a permissions/camera issue.
- Notes: No migrations. Verified clean `tsc --noEmit` and clean dev server/build logs; could not reproduce the live camera failure directly (no camera in this environment) so asked Anwar to re-test. Flagged separately (not fixed here, out of scope) that this app has zero React error boundaries anywhere — any future uncaught error in any component will still blank the whole page the same way; a background task was queued for that as a follow-up.

### 2026-09-03 06:45 - Anwar Bounasser
- Commit: `4b8a52d`
- Area: Warehouse
- Change: Added camera-based QR/barcode scanning to the Ready to Dispatch and Returns scan inputs (new `QrScannerDialog` component, `html5-qrcode`) so a phone camera can scan the courier's own ticket QR instead of relying on a hardware scanner reading the printed barcode. Added an "Auto Dispatch" toggle on Ready to Dispatch: when on, a recognized scan dispatches the order immediately with no confirm dialog, and plays an audible beep on success / buzz on failure (Web Audio API, no asset files) so the scanning operator gets feedback without watching the screen.
- Reason: Reported that PostEx's printed barcode is sometimes visually compressed/hard to scan; the courier's ticket already carries a clean QR with the tracking number, so the fix was to let warehouse staff scan that QR from a phone camera instead. The Auto Dispatch mode + sound was a follow-up request to make continuous scanning during dispatch faster, without a confirm click per order.
- Notes: An earlier version of this change also generated and printed our own QR ticket per order — removed after confirmation that it was redundant (courier's ticket already has a working QR). `qrcode` npm package added then removed for the same reason; `html5-qrcode` is the only new runtime dependency. No DB/migration changes — the scanned QR value is matched against `order_id`/`tracking_number`/`system_id` using the exact same lookup already used by manual scan input. Verified: clean `tsc --noEmit`, clean `eslint` (no new issues beyond the file's pre-existing `any` usage), clean dev server + browser console. Could not verify the live camera scan / audio / auto-dispatch flow directly — needs an authenticated session and a real camera, both unavailable in this environment; asked Anwar to test live.

### 2026-09-02 07:31 - Anwar Bounasser
- Commit: `75cf2b4`
- Area: Orders / Integrations / Database
- Change: Added UTM source tracking. `import-sheets` now reads a "UTM Source" column (default L, configurable per sheet in Integrations' Column Mapping) from each seller's Google Sheet and stores it on `orders.source_ref`. Manually-created orders from an agent are tagged `source_ref = 'Agent Created'`. Added a "UTM Source" filter + column to the admin Orders page.
- Reason: Admin needed to see which channel (Facebook/TikTok ads, or an agent typing the order in directly) each order actually came from — the sheet already had this data per order, it just wasn't being captured.
- Notes: Migrations `20260902110000_capture_utm_from_sheet_import.sql` and `20260902120000_tag_agent_created_orders_source.sql` applied live; `import-sheets` deployed. `orders.source_ref` was an existing, previously-unused column, reused for this rather than adding a new one — cleared 23 stale unrelated values (old debug/test markers like `duplicated_from:X`, `mnp-label-test-...`) that predated this reuse so the new filter only shows real sources. Verified live: a real order (AB-3082) came through the sheet import with `source_ref='facebook'` correctly captured right after deploy.

### 2026-08-31 12:42 - Anwar Bounasser
- Commit: `beeb902`
- Area: WhatsApp Automations
- Change: Added a "Sub Status" filter (multi-select) to the "Delivery Status Changed" trigger, matched against `orders.shipping_status` (raw carrier text like "Out-for-Delivery"), usable alongside or instead of the existing "Becomes" delivery-status filter. Since `shipping_status` changes aren't logged to `order_history` (unlike `delivery_status`), added a separate polling sweep (`sweepSubStatusChanges`) so automations relying on sub-status alone still fire.
- Reason: Requested to trigger the new "Out for Delivery" WhatsApp template specifically when the carrier sub-status becomes "Out-for-Delivery" — the coarse delivery_status often doesn't change at that moment, so the existing "Becomes" filter alone couldn't express this.
- Notes: Deployed `whatsapp-automation-runner` (twice — once for the initial single-value version, once after switching to multi-select). Verified live end-to-end: created a temporary test automation, invoked the function directly against a real order with a matching `shipping_status` (fired correctly, run completed) and one with a non-matching value (correctly did not fire), then deleted the test automation and its run — no real customer message was sent.

### 2026-08-31 10:56 - Anwar Bounasser
- Commit: `bedf833`
- Area: Invoices / Database
- Change: Fixed "Failed to finalize invoice" — the `notify_seller_invoice_ready` trigger built its notification message with `... || NEW.period_start || ... || NEW.period_end || ...`; since every invoice auto-created by the finalize flow starts with a NULL period, the whole concatenation collapsed to NULL and violated `seller_notifications.message`'s NOT NULL constraint, rolling back the entire invoice UPDATE. Also hardened `notify_admin_invoice_payout_due` against a NULL `net_payable` the same way.
- Reason: Admin reported every invoice finalize attempt failing. Root cause confirmed live by reproducing the exact Postgres error (23502 NOT NULL violation) on a real invoice (HG-INV-001), then re-testing successfully after the fix.
- Notes: Migration `20260831100000_fix_invoice_finalize_null_period.sql` applied live to Supabase. No invoice calculation logic (subtotal/fees/net_payable) was touched — only how the notification message text is built when period_start/period_end are unset.

### 2026-08-28 15:04 - Anwar Bounasser
- Commit: `c0fcfcf`
- Area: Follow Ups / Database
- Change: Switched the follow-up auto-assignment function (`assign_follow_up_agent_for_order`) from load-based ordering to pure round-robin (whichever eligible agent was assigned an order longest ago wins the next one).
- Reason: The old load-based ordering picked the agent with the lowest lifetime assigned-order count, which almost never decreases (delivered/returned orders still count), so once one agent built a historical lead the other got 0% of new assignments for an extended stretch — confirmed live: all 491 orders assigned in the last 7 days went to a single agent (MEERAB got none).
- Notes: Migration `20260828150000_follow_up_round_robin_assignment.sql` applied live to Supabase. Verified end-to-end on a real order (temporarily unassigned, re-ran the function, confirmed it picked the other agent, then restored the original assignment — no live data left altered). Did not touch the 598 already-unassigned backlog orders (599 pre-date both current agents' `assignment_started_at` gate by design; 597 of those are already delivered/returned and don't need follow-up).

### 2026-08-28 15:04 - Anwar Bounasser
- Commit: `6b94684`
- Area: Follow Ups
- Change: Fixed the "FU Updated" date filter, which was falling back to `order_updated_at` for orders with no `order_follow_ups` row, flooding results with orders Follow Up never actually touched.
- Reason: Live-verified 37% of "FU Updated today" matches (57 of 154) were this fallback noise, not real follow-up activity — defeats the purpose of using this filter to audit what Follow Up did on a given day.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-28 14:11 - Anwar Bounasser
- Commit: `d3d2215`
- Area: Orders / Edit Order
- Change: The admin "Edit Order" modal now sets `delivered_at`/`confirmed_at` when it changes delivery_status to "delivered" or confirmation_status to "confirmed" — it was previously only updating the status column itself.
- Reason: Orders edited this way silently disappeared from every `delivered_at`/`confirmed_at`-based analytics chart (Dashboard's Delivered sparkline, Delivery/Seller Analytics' Updated mode) even though their status genuinely changed — found live via AB-2772, which an admin marked delivered but never appeared in the Delivered sparkline.
- Notes: No migration or deploy needed — frontend-only change. Backfilled `delivered_at` for the 2 live orders already affected (AB-2772, AB-2302) using their `order_history` delivery_status-change timestamp as evidence.

### 2026-08-28 14:11 - Anwar Bounasser
- Commit: `9db79cb`
- Area: Agent Orders
- Change: The agent-facing "Call" button on the confirmation screen now triggers a real `tel:` navigation instead of only copying the phone number to the clipboard (still copies it too, as a fallback).
- Reason: Agent asked for a way to call the customer directly from the PC without retyping the number. A `tel:` link hands off to whatever calling app is registered on the PC (e.g. Windows Phone Link paired with the agent's phone) — this only works if such an app is set up locally, it's not a full VOIP/click-to-call integration.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-28 11:05 - Anwar Bounasser
- Commit: `3b97abc`
- Area: Orders
- Change: Added an admin-only "Updated At" date range filter to the Orders page filter panel, next to Date Range (created) and Delivered At.
- Reason: Admin needed to filter orders by when they were last updated, not just when they were created or delivered.
- Notes: No migration or deploy needed — frontend-only change. Verified the PKT date-boundary logic against live data (SQL count vs. the exact REST query the frontend sends both returned 325 for "Today").

### 2026-08-27 11:38 - Anwar Bounasser
- Commit: `694c47a`
- Area: Delivery Analytics
- Change: Added a Delivery Sub-Status Breakdown section, a clickable Failed Attempt KPI card with a drill-down popup (by reason/courier/city), a Follow-Up Effectiveness section (coverage, rescue rate, stale re-attempts, per-agent table, outcome-by-status breakdown), a new Courier filter applied page-wide, and a premium visual redesign (KPI cards, section headers/cards, page header, filter bar, trend chart).
- Reason: Admin needed a way to see where delivery problems are concentrated and whether the Follow Up team is actually working/rescuing failed deliveries, plus a courier-level filter and a more polished look for the page.
- Notes: No migration or deploy needed — frontend-only change. All new KPIs/tables were verified against live data via direct SQL replication of their exact logic before shipping (Failed Attempt breakdown sums to the KPI total, Follow-Up rescue rate correctly excludes refused/area_restricted triage outcomes from the denominator, courier options match real carrier data). The visual redesign is styling-only — no data/logic changes.

### 2026-08-27 09:03 - Anwar Bounasser
- Commit: `d8c8535`
- Area: WhatsApp Inbox
- Change: Added "Delivery Company" as its own labeled field on the order card (next to City/Created), instead of only showing the courier name as a small suffix on the Tracking Number label.
- Reason: The follow-up/confirmation team needs to see which courier an order is with at a glance, not just as secondary text buried in the tracking field.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-26 21:35 - Adil
- Commit: `3a9852b`
- Area: Shipping / M&P Status Synchronization
- Change: Mapped M&P statuses `Failed Delivered`, `Failed Delivery`, `Failed to Deliver`, and `Delivery Failed` to `failed_attempt` before applying the generic delivered-status rule.
- Reason: M&P uses `Failed Delivered` (tracking tag 16) for an unsuccessful delivery, but the previous text matcher saw the word `deliver` and incorrectly marked these shipments as delivered.
- Notes: Deployed `mnp-carrier-status-sync` and `mnp-shipping-sync`. Re-synchronized AB-2085, AB-2088, HG-40, AB-2121, and AB-2188; all five now have `delivery_status = failed_attempt`, `normalized_status = failed_attempt`, and no `delivered_at` value. PostEx behavior was not changed.

### 2026-08-26 08:28 - Anwar Bounasser
- Commit: `bbffdd6`
- Area: Orders
- Change: Fixed the Delivery=Pending filter on the Orders page, which always returned zero results.
- Reason: Orders that haven't shipped yet store `delivery_status` as NULL, not the literal string `"pending"` (the UI only displays NULL as "Pending" for readability), so `eq('delivery_status','pending')` never matched a row. The filter now uses `IS NULL` when "Pending" is selected.
- Notes: No migration or deploy needed — frontend-only change. Audited the other Orders filters (Confirmation, Delivery's other statuses, Product, Sub Status, Courier, Channel) while investigating — all use real, non-null DB values and work correctly. Also confirmed the "Upsell = Yes" filter is a pre-existing dead filter (the app never sets `upsell = true` anywhere) — left as-is per the user's decision, not a new bug.

### 2026-08-25 10:01 - Anwar Bounasser
- Commit: `e98fed0`
- Area: Warehouse / Label Printing
- Change: Added a "Print Picking List" button to the Confirm Label Print dialog (Not Printed tab). It opens an A4-formatted sheet totaling the quantity needed per product across every shipment in the current filtered print batch.
- Reason: Before printing shipping labels, the warehouse team needs a single sheet listing each product and how many units to pull from stock for that batch, instead of reading it off each order individually.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-25 07:39 - Anwar Bounasser
- Commit: `31115f7`
- Area: Orders / Edit Order
- Change: The Edit Order modal's product dropdown now fetches the order's actual seller's real product catalog for admin/agent editors, instead of a hardcoded mock list (`productNames` in `src/lib/data.ts` — leftover demo data like "Ceramic Tagine", "Berber Rug").
- Reason: When an admin/agent edited an order and tried to change its product, the dropdown showed unrelated fake demo products that don't exist in the seller's real catalog.
- Notes: No migration or deploy needed — frontend-only change. Added `sellerId` to the `Order` type (`src/lib/data.ts`) and threaded it through the Orders page mapping so `EditOrderModal` can scope the products query correctly.

### 2026-08-25 06:21 - Anwar Bounasser
- Commit: `6e978b8`
- Area: Dashboard / Team Status
- Change: The Team Status panel now includes Warehouse Manager and WhatsApp Manager roles (badges "WH" and "WA"), previously only agent/admin/follow_up were queried.
- Reason: Warehouse and WhatsApp managers were invisible in the online/offline team widget even when active.
- Notes: No migration or deploy needed — frontend-only change. Verified live against `user_presence` data that both roles now compute the correct online/idle/offline status.

### 2026-08-24 21:52 - Anwar Bounasser
- Commit: `323cf74`
- Area: Delivery Analytics
- Change: Reworked Delivery Analytics status KPI counts so Updated-mode delivery stages use delivery-status history events, Failed Attempt counts only real transitions into `failed_attempt`, Returned counts only real transitions into `return_received`, and Delivered uses the `delivered_at` timestamp for actual delivered orders.
- Reason: The Yesterday/Updated view was showing inflated or misleading status counts because some cards were based on current status plus `updated_at`, while others needed exact status-change timing.
- Notes: Frontend-only change. `npm run build` passed with existing Browserslist, Tailwind ambiguous duration, CSS import order, and chunk-size warnings.

### 2026-08-24 15:43 - Anwar Bounasser
- Commit: `7057000`
- Area: Follow Ups
- Change: Added a "Delivery Company" (courier) filter dropdown to the Follow Ups page toolbar, next to the existing Delivery status filter.
- Reason: With two active couriers (PostEx and M&P), the follow-up team needs to filter the queue down to one courier's orders.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-24 13:45 - Anwar Bounasser
- Commit: `6c95264`
- Area: Warehouse
- Change: Added a product filter and row selection to the Out of Stock tab, plus a "Print list" action that opens a printable customer contact sheet (order, customer name, phone, city, address, product, quantity, amount) for the selected orders.
- Reason: When a product runs out of stock for multiple orders at once, the warehouse team needs to hand confirmation agents a list of affected customers so they can re-confirm the order before a restock happens.
- Notes: No migration or deploy needed — frontend-only change.

### 2026-08-24 10:26 - Adil
- Commit: `fe29c04`
- Area: Shipping / M&P City Aliases
- Change: Updated the M&P city sync to preserve existing city aliases during cache refreshes and restored all M&P aliases with carrier-scoped SQL.
- Reason: The M&P city refresh deletes and reloads the cache; without preserving aliases, manual mappings disappear after a refresh.
- Notes: Migration `20260824100500_restore_mnp_aliases_scoped.sql` was applied live to Supabase and `mnp-shipping-sync` was deployed. The scoped migration also removes these M&P aliases from non-M&P carrier cache rows.

### 2026-08-24 09:56 - Adil
- Commit: `db700ab`
- Area: Shipping / Carrier Configuration UI
- Change: Added a mapped alias table to City Coverage and improved the Fallbacks tab with search and suggested carrier city matches for manual alias mapping.
- Reason: The team needs to see which carrier city aliases already exist and which unmatched fallback cities still need manual review.
- Notes: No database data was changed by this UI update. `npm run build` passed with existing CSS, Browserslist, and bundle-size warnings.

### 2026-08-24 09:51 - Adil
- Commit: `fbefd99`
- Area: Shipping / Carrier Routing
- Change: Added additional M&P city aliases for highly likely spelling variants: `BUNER DISTRICT` -> `BUNER`, `BAHAWALNAGAR` -> `BAWALNAGAR`, `CHARSADDA` -> `CHARSADA`, `ABBOTTABAD` -> `ABOTTABAD`, `SWAT` -> `SWAT (MINGORA CITY)`, `DERA ISMAIL KHAN` -> `D.I. KHAN`, and `ABDUL HAKEEM` -> `ABDUL HAKIM /TULAMBA`.
- Reason: These destinations appear to be supported by M&P under different spellings, so future orders should route to M&P instead of falling back to PostEx.
- Notes: Migration `20260824095100_add_more_mnp_city_aliases.sql` was applied live to Supabase. Ambiguous cities such as `Kulachi`, `Bela`, `Jamshoro`, `MALAKAND`, `Digri`, `Minchinabad`, and `Turbat` were intentionally not mapped.

### 2026-08-24 09:25 - Adil
- Commit: `978569d`
- Area: Shipping / Carrier Routing
- Change: Added M&P city aliases for `DERA GHAZI KHAN` -> `D.G. KHAN` and `BAHAWALPUR` -> `BHAWALPUR`.
- Reason: M&P supports these destinations under different spellings, so orders should route to M&P instead of falling back to PostEx.
- Notes: Migration `20260824103000_add_mnp_city_aliases.sql` was applied live to Supabase.

### 2026-08-24 09:05 - Adil
- Commit: `51bbc87`
- Area: Shipping / Carrier Routing
- Change: Added carrier city aliases and unmatched-city logging. The carrier router now matches destination cities against both `city_name` and `aliases`, logs fallback cases to `carrier_city_unmatched`, and the Carrier Configuration page shows unresolved city fallbacks with an action to add the input city as an alias.
- Reason: M&P may use different city spellings, for example `SARGODAH` while imported orders use `Sargodha`. Without aliases, those orders fall back to PostEx even when M&P can serve the city.
- Notes: Migration `20260824085000_carrier_city_aliases_unmatched.sql` was applied and `carrier-shipping-sync` was deployed. Existing M&P city `SARGODAH` now has alias `SARGODHA`.

### 2026-08-24 08:40 - Adil
- Commit: `9c0a35b`
- Area: M&P Shipping / Tracking
- Change: M&P status `Out-For-Delivery` is now correctly recognized as `out_for_delivery` instead of being incorrectly mapped to `delivered`.
- Reason: M&P sends this status with hyphens. The previous normalization only recognized `out for delivery` with spaces.
- Notes: Functions `mnp-carrier-status-sync` and `mnp-shipping-sync` were deployed. Existing incorrectly marked orders should be corrected on the next M&P status sync.

### 2026-08-24 08:30 - Adil
- Commit: `9bb261b`
- Area: Documentation / Team Workflow
- Change: Created `DEVELOPMENT_CHANGELOG.md` as the team changelog and populated it with existing Git changes.
- Reason: The three developers need a readable overview of who changed what and when.
- Notes: This document is not updated automatically. Developers must maintain it when pushing changes.

### 2026-08-23 15:22 - Adil
- Commit: `966d044`
- Area: M&P Shipping
- Change: Retried and adjusted M&P destination-reached status sync.

### 2026-08-23 15:18 - Adil
- Commit: `f0ac369`
- Area: M&P Shipping
- Change: Kept the M&P substatus `Destination Reached` visible.

### 2026-08-23 15:15 - Adil
- Commit: `9432aba`
- Area: M&P Shipping
- Change: Mapped M&P status `Destination Reached` internally to `shipped`.

### 2026-08-23 15:08 - Anwar Bounasser
- Commit: `b346d75`
- Area: WhatsApp / Shipping
- Change: Use the M&P-specific shipped template for M&P shipments.

### 2026-08-23 13:41 - Adil
- Commit: `6418537`
- Area: M&P Tracking
- Change: Read wrapped M&P tracking responses correctly.

### 2026-08-23 13:36 - Adil
- Commit: `f73a136`
- Area: M&P Tracking
- Change: Support M&P tracking array responses.

### 2026-08-23 13:32 - Adil
- Commit: `3cf897e`
- Area: M&P Tracking
- Change: Fixed M&P tracking status updates.

### 2026-08-23 13:26 - Adil
- Commit: `efdbb4a`
- Area: M&P Labels / Status Sync
- Change: Fixed M&P label and status sync logic.

### 2026-08-22 15:04 - Anwar Bounasser
- Commit: `26ef559`
- Area: Orders
- Change: Added a courier filter to the admin Orders page.

### 2026-08-22 13:07 - Anwar Bounasser
- Commit: `8bf3f0b`
- Area: Warehouse
- Change: Added a delivery courier filter to Not Printed, Ready to Dispatch, and Out of Stock.

### 2026-08-22 11:47 - Anwar Bounasser
- Commit: `d61c7ca`
- Area: WhatsApp Inbox
- Change: Show the assigned Follow-up Agent in the order card.

### 2026-08-22 10:22 - Anwar Bounasser
- Commit: `af83159`
- Area: Follow Ups
- Change: Excluded already-returned orders from the stale re-attempt warning.

### 2026-08-22 10:13 - Anwar Bounasser
- Commit: `916ae7b`
- Area: Follow Ups
- Change: Flag stale re-attempted orders and pin them to the top.

### 2026-08-21 20:58 - Adil
- Commit: `41d57b8`
- Area: M&P Labels
- Change: Fixed M&P label PDF handling.

### 2026-08-21 20:31 - Adil
- Commit: `6ce6eb6`
- Area: M&P Tracking
- Change: Improved error handling for M&P tracking.

### 2026-08-21 17:45 - Adil
- Commit: `f09682e`
- Area: Shipping Router
- Change: Added carrier fallback routing. If the active carrier does not cover a city, the shipment can fall back to PostEx.

### 2026-08-21 17:31 - Adil
- Commit: `4c13eac`
- Area: Shipping
- Change: Merged M&P carrier routing into `main`.

### 2026-08-21 17:24 - Adil
- Commit: `aac0e20`
- Area: Settings / Carriers
- Change: Added a configuration page for carrier routing.

### 2026-08-21 17:13 - Adil
- Commit: `a85b850`
- Area: M&P Tracking
- Change: Fixed parsing of the M&P tracking response.

### 2026-08-21 17:11 - Adil
- Commit: `fee9ca3`
- Area: M&P Cities
- Change: Fixed parsing of the M&P city response.

### 2026-08-21 11:28 - Anwar Bounasser
- Commit: `4fd9ed3`
- Area: Delivery Analytics
- Change: Reworked Delivery Analytics KPIs to follow the SellerAnalytics event-date pattern and fixed missing `confirmed_at`.

### 2026-08-21 10:26 - Anwar Bounasser
- Commit: `8be7a85`
- Area: Analytics / Dashboard
- Change: Fixed Confirmation Analytics attribution, the dead handling-time metric, and My Dashboard claimed orders.

### 2026-08-21 09:26 - Adil
- Commit: `e7eb0e9`
- Area: Shipping
- Change: Reverted the previous M&P carrier routing and label change.

### 2026-08-21 09:25 - Adil
- Commit: `eacf482`
- Area: Shipping
- Change: Added M&P carrier routing and labels.

### 2026-08-21 08:57 - Anwar Bounasser
- Commit: `cd9ff7c`
- Area: Order Attribution
- Change: Fixed confirmed-order attribution so the user who actually confirmed the order receives credit.

### 2026-08-21 08:23 - Anwar Bounasser
- Commit: `4a68834`
- Area: WhatsApp Inbox
- Change: Show the shipment tracking number in the WhatsApp Inbox order card.

### 2026-08-21 07:58 - Anwar Bounasser
- Commit: `dbce1ae`
- Area: WhatsApp Inbox / Follow Up
- Change: Added combinable Stage/Refine filters and a Follow Up overview stat.

### 2026-08-20 15:54 - Anwar Bounasser
- Commit: `54f2d05`
- Area: Follow Up
- Change: Scoped the Follow Up badge/filter to `failed_attempt` instead of `shipped`.

### 2026-08-20 15:43 - Anwar Bounasser
- Commit: `fb33485`
- Area: AI / WhatsApp
- Change: Prevented the AI from reopening the address flow on already-shipped orders through stale buttons.

### 2026-08-20 14:28 - Anwar Bounasser
- Commit: `68b9542`
- Area: Manual Orders
- Change: Added phone number validation for manual order creation.
