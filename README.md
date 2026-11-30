# TodayZ V4 — founder-led research
Run migration-v4.sql in Supabase after V3 migration. Existing V3 environment variables remain. Add RESEND_API_KEY and RESEARCH_FROM_EMAIL (verified sender, e.g. TodayZ <research@todayz.in>) for notifications. Optional PUBLIC_SITE_URL defaults to https://www.todayz.in. Never commit secrets. No registration or fees. Existing analyst endpoints disabled; underlying schema retained. Old requests have no tracking token. New requests get a private bearer link; keep it confidential. Admin chooses whether to send email when saving; provider acceptance is not delivery confirmation. PDF reports limited to 2 MB. Before public launch test real Supabase inserts, tracking, auth, email and report delivery, configure durable rate limits/CAPTCHA, review legal terms and commercial hosting. No live tests performed. Back up existing database and commit before migration.

## Research request queue

Apply `migration-research-queue.sql` to the existing Supabase database before deploying the queue-enabled API. The first request submitted after the migration receives #1. Earlier requests keep their existing references and tracking links. A queue number is the order in which a request was received and stays fixed as its status changes.

## Public research milestones

1. Verify the queue migration is present. The private number is assigned by the request insert trigger and can differ from the public count.
2. Apply `migration-research-milestones.sql`. Before deployment, mark historical test requests in Supabase using their private references or IDs. For example, replace the placeholder with a known test reference and run `update public.research_requests set milestone_excluded = true where reference = 'TZ-REPLACE-WITH-TEST-REFERENCE';`. Repeat for each known test request, including tests before queue numbering (use their IDs when a reference is unavailable).
3. Set the server-only `RESEARCH_TEST_EMAILS` variable to the comma-separated email addresses designated for future live tests. Use those exact addresses to submit tests. The API persists the exclusion flag, so changing the list does not make previous tests public.
4. In staging, verify the public endpoint returns only `{"count": N}`, and verify a designated test submission gets a private queue number, confirmation email and tracking link without increasing the public count. Apply and verify the database requirements before deploying the updated API.

The public count includes all saved, non-excluded requests, including older requests without a queue number. Request status does not affect the count.
