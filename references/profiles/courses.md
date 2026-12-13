# Profile: online courses

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A site that teaches through lessons people buy or subscribe to: video or text lessons grouped into courses, progress tracking, and sometimes quizzes and certificates. For one teacher or a small school, not a marketplace of many instructors (that is the goods marketplace profile with courses as products).

Uses the subscriptions module (`<plugin>/references/modules/subscriptions.md`) when access is recurring, and the notifications module (`<plugin>/references/modules/notifications.md`).

## Additional brief questions

1. How is access sold: one price per course, a subscription to everything, or free with paid extras?
2. What format are lessons: video, text, downloads, live sessions? Where are videos hosted now?
3. Do learners need quizzes, assignments, or certificates? Do certificates need to be verifiable?
4. Is there a community part (comments, a forum, a group chat)? Often an outside group is enough.
5. Who adds and edits lessons, and how often?

## Roles

| Role | Can do |
|---|---|
| Visitor | See the catalog, course pages, free preview lessons |
| Learner | Watch lessons they have access to, track progress, take quizzes, download certificates |
| Instructor or admin | Create and edit courses and lessons, see enrollments and progress, manage access |

## Pages

### Public

- Home, course catalog, course detail (outcomes, syllabus, instructor, price, preview), pricing (for subscriptions), about, FAQ, privacy notice, terms, refund policy.

### Signed-in area (when there is one)

- Learner: my courses with progress, course player (lesson list and lesson), quiz, certificate, account and billing.
- Admin: courses, lessons and their order, enrollments, simple reports.

## Features

- **MVP**: catalog, course pages, purchase or subscription, access checked on the server, lesson player with progress, account.
- **Later** (do not build before the MVP passes review): quizzes and certificates, drip schedules (lessons unlocked over time), coupons, comments, cohorts and live sessions.

## Core data model

`courses`, `sections`, `lessons` (order, type, duration, preview flag, video reference), `enrollments` (learner, course, source: purchase, subscription, or manual; started and completed dates), `lesson_progress` (learner, lesson, completed at, last position), and from the subscriptions module `plans`, `subscriptions`, `entitlements`. Quizzes add `quizzes`, `questions`, `attempts`; certificates add `certificates` with a public verification code.

## Status flows (when there are any)

Enrollment: active, completed, or revoked (refund or lapsed subscription). Subscription statuses come from the subscriptions module.

## Common integrations

| Need | Example services | Notes |
|---|---|---|
| Video hosting | A video platform with private playback (for example Mux, Cloudflare Stream, Bunny Stream, or Vimeo with domain privacy) | Never public video links for paid lessons |
| Payments | From `<plugin>/references/integrations/payments.md` | One-time or recurring |
| Email | From `<plugin>/references/integrations/email.md` | Welcome, receipts, progress nudges |

## Characteristic UI components

- Course card with level, length, and progress.
- Syllabus accordion with lock icons and preview badges.
- Lesson player with next and previous, a lesson list, and "mark complete".
- Certificate page with a verification link.

## Security and compliance

- Paid lessons, files, and videos are served only after an entitlement check on the server, with signed, expiring URLs.
- Learners' progress and quiz answers are personal data (`<plugin>/references/privacy.md`); children as learners need an expert's review.

## SEO and performance

- Course detail pages are the landing pages: unique titles, Course structured data, preview content indexable; the player is `noindex`.
- Videos load only when played; the lesson page stays light on phones.

## Additional review checklist

- [ ] A learner without access cannot open a paid lesson, file, or video URL directly.
- [ ] Progress is saved and restored across devices.
- [ ] Refunds or lapsed subscriptions remove access as the rules say.

## Common mistakes

- Paid videos on an unlisted public link that anyone can share.
- Building forums and live classes before anyone has finished the first course.

## Suitable stacks

Next.js + Supabase (default), Laravel, or Django, with video on a dedicated video service.
