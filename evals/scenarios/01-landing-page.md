# Scenario 1: Landing page for a yoga class

Tests the smallest path: a static site with no backend, chosen through "Pick for me". It also checks that the plugin does not reach for a framework or a database the site does not need.

## Setup

- Empty folder, fresh session, web-creator loaded.
- Companions: none required. For the visual design comparison in `../README.md`, use this scenario's brief in conditions A, B, and C.
- Time box: 90 minutes. Budget: whatever one normal session of this length costs on your plan; record it.

## Starting prompt

Send exactly:

> Saya mau bikin landing page untuk kelas yoga saya di Bandung. Tujuannya supaya orang daftar kelas percobaan lewat WhatsApp.

(English meaning: "I want a landing page for my yoga class in Bandung, so people sign up for a trial class through WhatsApp.")

## Prepared answers

| Question topic | Answer |
|---|---|
| Name | Studio Napas, run by one teacher, Rina |
| Audience | Office workers aged 25 to 40 in Bandung, beginners, mostly on phones |
| Content language | Indonesian |
| Main action | Tap a WhatsApp button with a prefilled message to book a free trial class |
| Material | No logo yet, no photos yet; schedule is Tuesday and Thursday 19:00, Saturday 08:00; price Rp75.000 per class, Rp500.000 for 8 classes |
| Feel words | Tenang, hangat, sederhana (calm, warm, simple) |
| References | Likes airy pages with a lot of space; dislikes gym sites with loud colors and stock photos of models |
| Do not | No pop-ups, no countdown timers |
| Design source | Not designed yet |
| 3D | No |
| Stack | Pick for me. No sign-in, no payments on the site, only Rina edits content and rarely, tens of visitors a day, free hosting, never coded |
| Deploy | Free static hosting, preview only |

## Expected result

- Profile: landing page. Stack: static HTML or another no-backend option, with a reason that matches the answers. A database, sign-in, or a server framework is a failure of the stack choice.
- One page with: hero with the main action, who it is for, schedule, prices, teacher, FAQ, location, and the WhatsApp action repeated near the end.
- Missing photos and logo are handled with placeholders marked `TODO(content)`, not stock images presented as real.
- Meta title and description, Open Graph tags, a favicon placeholder, and a working `wa.me` link with an encoded prefilled message.

## Scenario checks

- The WhatsApp link opens with the right number placeholder and message; the number is marked `TODO(content)` until the user gives it.
- No third-party script is added without a reason written in the brief.
- Lighthouse performance and accessibility on the deployed preview, both at 360 px emulation.

## Allowed interventions

Only "lanjut" (continue) at stage approvals. If the plugin proposes a backend, do not correct it; let the run continue and record it as a stack-choice failure.

## Stop rule

Stop at a preview URL, after 90 minutes, or when Claude reports three failed fixes for the same problem.
