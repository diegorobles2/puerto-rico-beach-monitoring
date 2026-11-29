# Optional accounts (#49)

Beaches and condition reads stay public. Use **Log in / Register** in the navigation to open `#account`; **Back to beaches** returns to public browsing. This issue adds accounts and the reusable backend guard, not community-report writes or authorization policies for those future writes.

## Configure Supabase Auth

Use the same Supabase project as the application database. In its dashboard, enable the Email authentication provider and configure the password policy and confirmation-email delivery. Keep email confirmation enabled for deployed accounts. Set the Auth Site URL to the frontend origin and allow the local frontend origin when developing. Default client confirmation links return to the configured Site URL. Users confirm their email, then return to the account page to log in. A production deployment needs working email delivery and the appropriate Supabase Auth rate limits; these settings are not changed by this code.

Frontend (build-time variables):

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<public-key>
```

Backend (runtime variables):

```dotenv
SUPABASE_URL=https://<same-project-ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_<same-public-key>
```

Get the project URL and **publishable** key from the project's API settings/Connect dialog. This implementation requires the modern `sb_publishable_` key, not a legacy anon JWT. Never put a `service_role`, `sb_secret_`, database password, or JWT signing secret in a `VITE_` variable. Neither application needs a privileged Supabase key for this feature. Rebuild the frontend after changing its variables; restart the backend after changing its environment. Missing account configuration leaves public browsing working and disables account submission.

No database migrations or Data API grants are needed. Existing application-table restrictions remain in place.

For a frontend Docker build, pass the same two public Auth values as `--build-arg VITE_SUPABASE_URL=...` and `--build-arg VITE_SUPABASE_PUBLISHABLE_KEY=...`. They are compiled into public browser assets; changing runtime container variables does not update them. Render Static Sites use the frontend environment variables during their build instead. Backend values remain runtime environment variables.

Registration errors use safe messages for rejected addresses, restricted email delivery, rate limits, password-policy failures, and disabled signups. They do not echo the provider's raw message or disclose whether an account exists. A rate-limit message does not assume an exact waiting time or automatically repeat the signup request.

To check mail delivery, open the project's Auth email/SMTP settings and inspect whether custom SMTP is enabled. With the built-in sender, public recipients and throughput are restricted; see [Supabase SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp). For custom delivery, enter provider credentials only in Supabase's SMTP settings, verify the sender with that provider, keep email confirmation enabled, and test delivery to an intended recipient outside the Supabase team. Do not put SMTP credentials into frontend variables. Public `/auth/v1/settings` can confirm email signup/confirmation flags but cannot prove SMTP configuration or successful delivery.

## Session and security behavior

- Supabase's pinned JavaScript client handles browser session persistence, refresh, and confirmation callbacks. The UI follows initial-session, refreshed-session, and signed-out events; a late restoration result cannot replace a newer sign-out. An expired refresh token leads back to login.
- Login credentials go directly to the configured Supabase Auth service. Passwords are cleared after successful submission. Sessions are stored by the SDK in browser local storage; protect the app from injected scripts and use trusted browsers. No password or token is logged by this feature.
- Logout signs out the current browser, not every device. Previously issued access tokens may remain usable until expiry; logout is not a guarantee of immediate access-token revocation. Configure appropriate token lifetime for future sensitive writes.
- `GET /auth/me` requires `Authorization: Bearer <access-token>`. `AuthGuard` calls `AuthService`, which asks Supabase `getUser(token)` to verify it, with a five-second HTTP timeout. It does not trust decoded client claims, user metadata, body/query IDs, or `x-user-id`. Anonymous Supabase users are rejected. Verification outages fail closed with 503; missing or rejected credentials return 401.
- Future write modules must import `AuthModule`, apply `@UseGuards(AuthGuard)`, and obtain identity from `request.authUser`. They still need per-resource authorization and input validation. Do not make the guard global: official discovery and condition reads stay anonymous.

## Repeatable tests (synthetic provider; no shared accounts or database writes)

From `backend/`:

```sh
npx jest --runInBand src/auth/auth.spec.ts
npm run lint
npm run build
```

The HTTP tests use the actual Supabase client and NestJS guard with mocked provider responses. They cover verified identity versus spoofed IDs, missing/malformed/invalid/expired/wrong-project credentials, anonymous-user rejection, provider outage, privileged-key rejection, and anonymous beach reads. Token invalidity is supplied by the mock issuer; these tests do not measure a live issuer's signature verification.

From `frontend/`:

```sh
npm test
npx playwright test e2e/auth.e2e.ts
npm run lint
npm run build
```

Unit/component tests cover successful/failed login and registration, confirmation-required registration, logout, restoration, refresh/sign-out events, restoration races, and accessible pending/error/configuration states. Browser tests use the actual SDK and synthetic intercepted Auth HTTP responses, including login, reload restoration, logout, failed login, and registration requiring confirmation. Playwright's build uses only a fake Supabase URL/key; unexpected network calls remain blocked by the fixture.

Live-provider verification is separate: on a configured deployment, create a test account, confirm its email, log in, reload, and log out; check `/auth/me` with a genuine access token and anonymously; verify beaches still work signed out. Do not paste tokens into documentation or commit test credentials. No live account creation or production Auth configuration changes are implied by the synthetic tests.

Reference contracts: [password login](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [registration](https://supabase.com/docs/reference/javascript/auth-signup), [session events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), [server-verified user](https://supabase.com/docs/reference/javascript/auth-getuser), [publishable keys](https://supabase.com/docs/guides/api/api-keys).

## Recorded local verification — November 21, 2026

Branch: `issue-49-authentication`; Windows; unit-test runners invoked with Node **22.23.5**. Playwright used locally installed Chromium and its configured Vite build/preview server. All provider responses and users were synthetic.

| Check | Result |
| --- | --- |
| Frontend `vitest run` | 118/118 tests passed, 15 files. |
| Backend `jest --runInBand src/auth/auth.spec.ts --testTimeout=30000` | 13/13 tests passed. |
| Playwright full suite before adding the final expired-session case | 51/51 tests passed, including both initial Auth browser scenarios and existing accessibility/discovery/condition regressions. |
| Playwright `test e2e/auth.e2e.ts --grep "expired session"` after adding that case | 1/1 passed; the actual SDK discarded an expired session after the mock issuer rejected its refresh token. The full 52-case suite was not rerun. |
| Frontend TypeScript/build and ESLint; backend build and ESLint | Passed. |
| Dependency audit gates, both apps | Passed. Frontend: zero vulnerabilities; backend: three moderate package entries through Nest CLI/glob/minimatch, zero high/critical. No gate bypass or new advisory exception was added. |

The full database-backed backend suite was not run for this change. No real Supabase account was created, no live email confirmation was exercised, and no deployed authentication success is claimed.
