# Synapse Supabase setup

This is the one-time dashboard setup that goes with the Phase 0 code.
Do these steps in order. You will need your Supabase project, a Brevo
account (free), and your Vercel project. Never share SMTP passwords or
API keys in chat, email, or GitHub. They go only into the dashboards
named below.

Production site: `https://synapse-theta-umber.vercel.app`

## 1. Custom SMTP, so confirmation email actually sends

Supabase's built-in email sender has a very low hourly limit. That limit
is what broke signups with "email rate limit exceeded". Custom SMTP
fixes it and makes Synapse send email from an address you control.

### Option A: Brevo (recommended)

1. Create a free account at brevo.com and verify your sender email
   address (Brevo walks you through this).
2. In Brevo, go to SMTP and API, then create an SMTP key. Note the
   SMTP login and key it shows you.
3. In Supabase, go to Authentication, then Emails, then SMTP Settings.
4. Turn on custom SMTP and fill in:
   - Host: `smtp-relay.brevo.com`
   - Port: `587`
   - Username: your Brevo SMTP login
   - Password: your Brevo SMTP key
   - Sender email: the address you verified in Brevo
   - Sender name: `Synapse`
5. Save. Supabase may send a test email. Confirm it arrives.

### Option B: Resend

1. Create an account at resend.com and add a sending domain or verified
   sender, following their guide.
2. Create an API key in Resend.
3. In Supabase SMTP Settings use host `smtp.resend.com`, port `465`,
   username `resend`, password set to your Resend API key, and your
   verified sender address.

## 2. Keep email confirmation ON

1. Supabase, Authentication, then Providers, then Email.
2. Make sure "Confirm email" is ON. New users must click the link in
   their inbox before they can log in. The app now handles this flow
   properly, with a resend button if the first email gets lost.

## 3. URL configuration

Supabase, Authentication, then URL Configuration:

- Site URL: `https://synapse-theta-umber.vercel.app`
- Redirect URLs, add all of these:
  - `https://synapse-theta-umber.vercel.app/auth/callback`
  - `https://synapse-theta-umber.vercel.app/reset-password`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/reset-password`

Without these, confirmation and reset links will bounce users to the
wrong place.

## 4. Rate limits

Supabase, Authentication, then Rate Limits. With custom SMTP in place,
raise the email sending limit to a sensible number for a small app,
for example 30 emails per hour. Keep the other limits at their
defaults unless you have a reason to change them.

## 5. Password policy and extra protection

Supabase, Authentication, then Providers, then Email, and the
password settings there:

- Minimum password length: `8`
- Required characters: lowercase letter, uppercase letter and digit (this matches what
  the app tells users: at least 8 characters, one lowercase letter, one uppercase letter,
  one number)

Then, if your Supabase plan offers them:

- Turn on leaked password protection (Authentication, then Password
  security, or similar). It blocks passwords known from data breaches.
- Turn on CAPTCHA (Authentication, then Bot and Abuse Protection)
  with hCaptcha or Cloudflare Turnstile. Note: the app does not send
  CAPTCHA tokens yet, so only enable this together with the matching
  code change. Ask before switching it on, otherwise logins will fail.

## 6. Apply the row level security policies

The file `supabase/migrations/20261227000000_phase0_rls_policies.sql`
in this repo contains the database rules that keep every user's notes,
chats, flashcards and images private to them.

1. Open that file and copy its full contents.
2. In Supabase, go to SQL Editor, then New query.
3. Paste, then click Run. It should finish with no errors.
4. It is safe to run again later. Each policy is dropped and recreated.

Assumptions baked into the SQL, inferred from the app code. Check them
against Table Editor and tell your developer if any differ:

- Tables: `notes`, `note_links`, `chat_conversations`,
  `chat_messages`, `flashcards`.
- `notes`, `chat_conversations` and `chat_messages` have a `user_id`
  column. `note_links` connects `source_note_id` to `target_note_id`.
  `flashcards` belong to a note through `note_id`.
- Images live in a storage bucket named `note-images`, stored under a
  folder named with the owner's user id.

If your existing policies have different names, the old ones may still
exist alongside the new ones. In that case, open Authentication, then
Policies, and delete any old policy that is more permissive than
"owner only" (for example anything using `true`).

## 7. Verify the image bucket

Supabase, Storage, then `note-images`:

- The bucket must be private, not public. The SQL in step 6 already
  forces this, plus a 5 MB file size limit and image types limited to
  PNG, JPEG, GIF and WebP. SVG is deliberately excluded because SVG
  files can carry script.
- Confirm the four `note_images_*_own` policies exist under Storage,
  then Policies.

## 8. Clean up test accounts

Supabase, Authentication, then Users. Delete any dummy or half-created
accounts from earlier signup testing, so the user list only holds real
accounts.

## 9. Environment variables

In Vercel, Project, then Settings, then Environment Variables, confirm
these three exist for Production (names only, never share the values):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`

For local development, copy `.env.example` to `.env.local` and fill in
the same names. `.env.local` is gitignored and must never be committed.

Also worth doing in Google AI Studio or Google Cloud: set a quota or
billing alert on the Gemini key, so a surprise bill is impossible.
The app now rate-limits AI calls per user, and this is the second
safety net.

## Order of operations for the Phase 0 launch

1. Set up SMTP (step 1) and URL configuration (step 3) first. These do
   not break the current live site.
2. Apply the RLS SQL (step 6) and verify the bucket (step 7).
3. Deploy the Phase 0 code through GitHub and Vercel as usual.
4. Test with a fresh dummy account: sign up, confirm from the inbox,
   land in the dashboard, create a note, log out, log back in, and try
   the forgot-password flow end to end.
5. Clean up dummy accounts (step 8).
