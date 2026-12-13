# Privacy and legal basics

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A checklist for websites that collect personal data: what to ask, what to record, what to build, and when to send the user to an expert. **This is not legal advice.** It helps the user arrive at a lawyer or a privacy adviser with the facts in order, and it keeps the site from collecting what it does not need. Laws differ by country and change; every fact below carries the date it was checked.

Personal data is anything that identifies a person directly or together with other data: names, emails, phone numbers, addresses, photos, account IDs, order histories, IP addresses, and device identifiers in cookies.

## When to involve an expert

Recommend a legal or privacy adviser before launch, and record it in the brief's Assumptions until it is done, when any of these hold:

- Sensitive data: health, religion, ethnicity, sexual life, biometrics, genetic data, criminal records, children's data, or financial data beyond what the payment gateway handles. Which categories count as sensitive differs by country.
- The audience includes children.
- Users in many countries, or data stored or processed outside the user's own country.
- Large-scale tracking or profiling of behavior, or selling or sharing data with third parties for their own use.
- A marketplace or platform that handles other people's customers' data.

## Questions for the brief

`site-brief` asks these before any feature that collects personal data is built (sign-up, orders, booking, newsletters, uploads, forms that are stored, analytics with cookies), within its four-questions-per-message limit:

1. What personal data will the site collect, and from whom (customers, sellers, staff, children)?
2. Where do the site's users live? This decides which laws apply.
3. Which outside services will see the data (database host, email provider, form service, analytics, payment gateway)?
4. How long must data be kept (for example invoices for tax), and what can be deleted sooner?

The answers go to the brief: data and countries under **Features** and **Audience**, services under **Other integrations**. A site that stores personal data is `full` depth.

## docs/privacy.md

Written by `architecture` (or by `build-feature` for the first feature that collects personal data on a site without architecture), in the user's language with English headings:

~~~markdown
# Privacy: <site name>

## Data we collect
| Data | From whom | Why | Legal basis | Where it is stored (service, region) | Who can see it | Kept for | How it is deleted |
|---|---|---|---|---|---|---|---|

## Services that process the data
| Service | Purpose | Data it receives | Region | Terms or data processing agreement |
|---|---|---|---|---|

## Transfers outside the users' country
- Service, destination country, and what makes the transfer allowed (for example an adequacy decision or standard contractual clauses):

## Cookies and trackers
| Name or tool | Purpose | Essential? | Consent needed? |
|---|---|---|---|

## Requests from users
- Access or copy of their data:
- Correction:
- Deletion or account deletion:
- Withdrawing consent (newsletter, marketing):
- Who handles requests and how fast:

## Data breach plan
- Who decides, who is told, and the deadlines that apply:

## Laws considered
- Countries of users, laws, and the date checked:
- Children: the minimum age for the site's own consent in each country, and how a parent's consent is collected below it:
- Reviewed by an expert: not yet | yes (who, date)
~~~

## Checklist by feature

- **Forms** (contact, order, booking): only the fields the next step really needs; one sentence next to the form on what happens with the data; marketing consent is a separate, unticked checkbox; spam protection; the form service or inbox that receives the data is listed as a processor.
- **Accounts**: a way to delete the account (self-service, or a request path with a stated response time) that also removes or anonymizes the data that is not legally required; a way to get a copy of one's data on request; a plan for inactive accounts.
- **Orders and payments**: card data never touches the site (the gateway holds it); order and invoice data is kept as long as tax law requires, which the user confirms with their accountant; after that it is deleted or anonymized.
- **Newsletter and marketing email**: separate consent with the date and source recorded, an unsubscribe link in every message, and one-click unsubscribe for bulk senders (see `<plugin>/references/integrations/email.md`).
- **Analytics and cookies**: a cookieless tool where it serves the need (see `<plugin>/references/integrations/analytics.md`). Where non-essential cookies need consent (the EU, the UK, and other places with such rules), no tracker loads before consent, rejecting is as easy as accepting, and the choice can be changed later.
- **Uploads**: personal documents and photos go to private storage with access rules; remove location metadata from user photos that are shown publicly.
- **Logs and error tracking**: no passwords, tokens, or full personal data in logs; error context scrubbed (see `<plugin>/references/operations.md`).
- **Backups**: hold the same personal data as production; access-controlled, never in Git, and deleted on the stated schedule.

## Pages

- **Privacy notice**: what is collected, why, which services receive it, where it is stored, how long it is kept, the user's rights and how to use them, a contact, and the date of the last update. Written from `docs/privacy.md`, in the content language.
- **Terms of service**: needed for accounts, sales, marketplaces, and user-posted content: what the service is, payment and refund rules, prohibited use, and who is responsible for what.
- Both are drafted from the facts and marked `TODO(content): review by a legal adviser` until the user confirms a review or accepts the risk in `docs/decisions.md`. Never copy another site's policy text.

## Legal basis, transfers, and children

Every row of "Data we collect" names its legal basis, because the privacy notice must state it and because consent is not the only one, nor always the right one. Under the GDPR (Article 6) the bases are consent, a contract with the person, a legal obligation, vital interests, a public task, and legitimate interests; an order form usually rests on the contract, invoices kept for tax on a legal obligation, and a newsletter on consent. The UU PDP has a similar list. Choosing the basis is the adviser's call; the plugin records the proposal and marks it for review.

A transfer happens whenever a service in another country receives the data, which includes most hosting, email, and analytics providers. The GDPR (Chapter V) allows a transfer outside the EEA only to a country with an adequacy decision, under safeguards such as standard contractual clauses, or under a narrow exception; the UU PDP also restricts transfers abroad. Record each one in "Transfers outside the users' country".

Children: under the GDPR (Article 8) a child's own consent to an online service counts from 16, or from a lower age a member state sets, never below 13; below it a parent consents. The UU PDP requires the consent of a parent or guardian for children's data. A site whose audience includes children goes to an adviser before launch (see "When to involve an expert").

**Verify against the regulation text before launch.** The facts in this section and the two below come from the GDPR text and, for Indonesia, from summaries; the adviser confirms them for the user's case.

## Data breach

When personal data may have leaked: stop the leak (rotate keys, close the hole), find out what data and whose, then notify as the law requires, with the user and their adviser deciding the wording. Deadlines as recorded on 2026-12-11, to verify against the regulation text before launch:

- Indonesia: the implementing regulation for the PDP Law (GR 33/2026) sets 3 × 24 hours to notify the data subjects and the agency, according to law-firm summaries; the regulation's own text was not read.
- GDPR: 72 hours to notify the supervisory authority, unless the breach is unlikely to put people at risk (Article 33), and, when it is likely to put them at high risk, the affected people themselves without undue delay (Article 34).

Record the incident in Findings in `docs/operations.md`.

## Laws by region

Examples to tell the user which law likely applies; not a complete list.

| Users in | Main rules | Notes (checked 2026-12-11) |
|---|---|---|
| Indonesia | Law No. 27 of 2022 on Personal Data Protection (UU PDP) and Government Regulation 33 of 2026 | From law-firm summaries, to verify against the regulation text before launch: GR 33/2026 was issued on 16 July 2026 and takes effect on 16 January 2027; consent must be informed and can be withdrawn at any time, a privacy notice is required for every legal basis, breach notification within 3 × 24 hours, and a data protection officer only for some activities. The supervising agency had not yet been set up when this was checked. |
| EU and EEA | GDPR, and the ePrivacy rules on cookies | A legal basis for every use of data; consent for storing or reading anything on the device that is not strictly necessary, cookie or not; 72-hour breach notification to the authority, and to the people affected when the risk to them is high; transfers outside the EEA only with an adequacy decision or safeguards; a child's own consent from 13 to 16 depending on the country; rights of access, correction, deletion, and portability. |
| United Kingdom | UK GDPR and PECR | Close to the EU rules for websites; cookie consent applies. |
| California, United States | CCPA as amended by the CPRA | Applies to businesses above size or data thresholds; check whether the user's business meets them. |
| Elsewhere | The local data protection law | Look up the current law and mark the item for an expert. |

## Version notes

Last checked: 2026-12-11. Indonesian facts come from law-firm summaries of GR 33/2026 (Rödl & Partner, November 2026; RSM Indonesia, September 2026), not from the regulation's text; an adviser should confirm them. GDPR deadlines and cookie rules are long-standing.

2026-12-13, v0.29.3: added legal bases, transfers, and children's consent (GDPR Articles 6, 8, 33, 34 and Chapter V, which are stable text), the data-subject notification at high risk, a "Legal basis" column and a transfers section in the `docs/privacy.md` template, and "verify against the regulation text before launch" on every deadline that comes from a summary. The Indonesian children and transfer statements are general UU PDP rules taken from memory of the law, not re-read on that date; they carry the same verify label.
