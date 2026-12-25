# 2. Two sign-in providers behind one interface

**Context.** The brief names Supabase Auth. The app must also run on a laptop with no account, and sign-in must never be simulated.

**Decision.** `apps/api/src/auth/identity.ts` defines who owns passwords and email codes. `LocalIdentity` keeps them in the app's database (scrypt, hashed codes). `SupabaseIdentity` leaves them to Supabase Auth. `AuthService` keeps the rest in both cases: profiles, age and region checks, sessions, lockouts, authenticator codes and the audit trail.

**Why our own session cookie.** The browser gets one HttpOnly cookie and never a Supabase token or key. Players and staff keep separate sessions, a session can be ended at once, and the device list works the same everywhere.

**Why our own emails.** Supabase creates the code and our mailer sends it, so the message is bilingual and editable in the portal. Supabase's built-in mail service sends two messages an hour, and only to the project's own team.

**Details worth keeping.**
- Codes for new accounts use the `signup` type. Confirming through `magiclink` makes Supabase erase the password the player just chose.
- Supabase answers `email_not_confirmed` only after the password matched, so an unconfirmed player can still sign in and play solo.
- The Supabase account is created before our transaction starts, and removed again if the profile fails.
- Authenticator codes are ours, not Supabase MFA, because staff sign-in needs them too.

**Google, Apple and phone** stay disabled until their own accounts exist.
