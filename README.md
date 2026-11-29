# TodayZ V2
Static site and Vercel Node functions. Production environment: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Booking URL is currently linked directly in HTML. Never commit secrets. Import as Other framework, install npm dependencies, no build command. Existing Supabase tables and RLS required; verify service_role insert privileges. Test both forms with synthetic data and confirm rows in Table Editor. Before public launch configure durable rate limiting or CAPTCHA (honeypot and origin checks alone are insufficient), review privacy notice and terms, verify photo usage rights or replace with owned images, verify booking URL, and use commercial hosting plan. No email notifications or analyst login implemented.

## Analyst directory

1. Run `analyst-directory.sql` in the Supabase SQL Editor before deploying the updated Vercel site. It extends the existing application table and keeps application records private.
2. Review submissions under **Table Editor → analyst_applications**. Each new application starts as **pending**. Review the expertise, headshot and LinkedIn URL, then set **approval_status** to **approved** to publish the profile. Set it back to **pending** or **rejected** to remove the profile. Approvals show on the next page load.
3. Confirm the public card shows only the name, expertise, headshot and LinkedIn link. Older applications require the new profile details and explicit publication consent before they can appear.

The Table Editor is the review queue. The application form requires a publicly accessible HTTPS headshot URL.
