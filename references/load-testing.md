# Light load tests

Used by `architecture`, `site-review`, and `operate`. A light load test sends a known, modest amount of traffic to a few important endpoints to find out where they slow down and whether rate limits answer the way the design says. It is not a stress test and never an attack on a live service.

## When to run one

- Depth `full`, before the first launch, before a promotion or campaign that is expected to bring a spike, and after a big change to a critical flow (checkout, booking, sign-in, search).
- Depth `quick` and `standard` sites served as static files from a CDN do not need one.

## Rules

- **Never against production without the user's explicit yes.** Run against a local production build, or a preview or staging deploy with its own database. Read the host's rules about load testing first; some hosts treat heavy traffic as an attack, bill for it, or ask to be told before a test.
- **Test data only.** Load tests that create orders, bookings, or emails use test accounts and sandbox providers, and the test cleans up after itself. Turn off real email and payment calls on the target.
- **Start small, step up.** Begin with 5 to 10 connections for 10 to 30 seconds, then double until the target number or until latency or errors cross the limits below. Stop at the first sign of trouble.
- **Sign-in and other protected endpoints lock things.** Failed sign-ins can lock an account, block the testing IP at the host's firewall or the auth provider, or send alert emails. Aim them only at a throwaway test account that exists solely for the test (never a real or admin account), on a target where lockouts and blocks can be reset, and say beforehand how to unlock it. A managed auth provider's sign-in endpoint is its service, not the site's: do not load-test it; test the site's own rate limit in front of it instead.
- **Measure, then decide with numbers.** Record requests per second, the 50th and 97.5th or 99th percentile latency, error count, and non-2xx responses for each step.

## Picking the target

Write the target in `docs/architecture.md` (Non-functional, expected load), from the brief's audience or the campaign plan: for example "200 visitors in the first 10 minutes after the newsletter; about 20 checkout requests per minute at peak". Size the test at two to three times that, not at an invented "10,000 users".

Pass limits for a light test (adjust in the architecture document):

- 97.5th percentile latency under 1 second for pages and reads, under 2 seconds for writes such as checkout.
- No 5xx responses and no timeouts.
- Rate-limited endpoints answer 429 once the limit is crossed, with a `Retry-After` header, and normal endpoints keep answering.

## Tools

`autocannon` runs from `npx` on any machine with Node.js, so nothing has to be installed globally:

~~~sh
# a read endpoint: 10 connections for 20 seconds
npx autocannon -c 10 -d 20 --renderStatusCodes https://<preview-url>/api/products

# a fixed rate of 50 requests per second against the site's own sign-in route, to check the rate limit;
# load-test@example.test is a throwaway account on a preview, never a real one (see Rules)
npx autocannon -c 5 -d 10 -R 50 -m POST -H content-type=application/json \
  -b '{"email":"load-test@example.test","password":"wrong"}' --renderStatusCodes https://<preview-url>/api/sign-in

# machine-readable summary for the report
npx autocannon -c 10 -d 20 -j https://<preview-url>/api/products > load-products.json
~~~

The JSON summary holds `latency.p50`, `latency.p97_5`, `latency.p99`, `requests.average`, `errors`, `timeouts`, and `non2xx`.

For a flow with several steps (sign in, add to cart, pay in sandbox), a scripted tool such as k6 or Artillery fits better; check its current documentation and install method before suggesting it. Database-only questions (a slow query under concurrency) can use PostgreSQL's `pgbench` against a copy.

## Reading the results

- Latency rises steadily as connections double: the bottleneck is usually the database. Check the slow query log or the host's query performance page, add the missing index, and run the same step again.
- Errors appear suddenly: a connection pool, function concurrency, or a provider's rate limit was hit. Find the limit in the host's or provider's documentation and record it.
- Rate limits never answer 429: the limit is missing, counts the wrong key, or lives only in one server instance. That is an `audit-backend` finding.
- Serverless platforms add cold starts; the first seconds are slower. Report the steady part separately.

Record each run in `docs/operations.md` (or the release notes): date, target URL (preview, never a secret), tool and command, steps, results per step, the limit found, and what was changed.

## Version notes

2026-12-13, v0.29.3: added the lockout rule for sign-in and other protected endpoints; nothing was re-run.

Last checked: 2026-12-11 with `autocannon` 9.0.0 from npm, against a small local Node.js server. What ran: a read endpoint with a 15 ms simulated query served about 630 requests per second at 10 connections with a 97.5th percentile of 17 ms and only 200 responses; a sign-in endpoint limited to 20 attempts per second per IP, hit at 50 requests per second for 4 seconds, answered 77 times with 401 and 123 times with 429; the `-j` summary had the fields listed above. k6, Artillery, and `pgbench` were not run.
