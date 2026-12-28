# Connect Supabase

About 15 minutes. Your demo copy stays on this computer, untouched, and you can go back to it at any time.

## 1. Create the project
1. Sign in at <https://supabase.com/dashboard> and choose **New project**. It must be a new, empty one: the app refuses a project that already holds other tables.
2. Let it generate a **database password** and save it in your password manager.
3. Choose a **region**. It can't be changed later. For players in the UAE, South Asia (Mumbai) is the nearest on Supabase's list: measured from the development PC on 25 December 2026, one round trip took 37 ms to Mumbai and 138 ms to Ireland or Frankfurt. The region is also where personal data is stored, so ask your lawyer before real players join (row 3 of the [regulatory register](regulatory-register.md)).

## 2. Fill in `.env`
The file is in the project folder. Never put these values in a chat, an email or Git.

| Line | Where to find it |
| --- | --- |
| `SUPABASE_URL` | **Connect** button, or Settings: the Project URL |
| `SUPABASE_SECRET_KEY` | **Settings > API Keys**: a secret key, which starts with `sb_secret_` |
| `DATABASE_URL` | **Connect > Session pooler**. Paste it as it is and keep `[YOUR-PASSWORD]` in it. |
| `DATABASE_PASSWORD` | The password from step 1, between the quotes |

## 3. Add the certificate
Open **Database settings > SSL Configuration > Download Certificate** and put the file in this project's `supabase` folder. It lets the app prove it is talking to Supabase and nobody else.

## 4. Two settings in the dashboard
1. **Authentication > Sign In / Providers**: turn off **Allow new users to sign up**. Players still register on your site. This only closes a side door that would skip the age and region checks. Under **Email**, set **Email OTP expiration** to 1800 seconds and **Email OTP length** to 6. New projects can start at 8, and the app then refuses to send codes.
2. **Authentication > Rate Limits**: turn on **Enable IP address forwarding**, so limits count per player and not for the whole site.

## 5. Check it
Run `npm run supabase:check`. The app can stay open. It creates the tables, tries sign-up, code, password and reset with a throwaway account, and deletes that account. Every line should say OK.

## 6. Make yourself the admin
1. Start the app and register on the player site.
2. Open <http://localhost:3000/mailbox> for your code and enter it.
3. Run `npm run admin:grant -- you@company.com`. The app can stay open. It works once, for the first admin only.
4. Sign in to the portal, then turn on two-step sign-in on the player site under Settings, Security. Online the portal asks for it by itself.

Register on the site, not with **Add user** in the dashboard. An account added there has no player profile, so it cannot sign in, and its email stays taken until you delete it.

## What changes
- There are **no demo players** in the Supabase project, because their passwords are published in this repository. Charts start empty.
- Pages are slower from your computer, because each query travels to the project's region. Hosting the API in the same region fixes that.
- **Codes still arrive in the local mailbox**, which only this computer can open. Real players need an email provider first.
- Google, Apple, phone sign-in and photo uploads are still not connected.

## Go back to the demo copy
Set `LUSH_DB=local` in `.env` and start again. Remove the line to return to Supabase. Automated tests always use their own throwaway database.
