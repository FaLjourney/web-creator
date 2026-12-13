# Profile: Portfolio

In this file, `<plugin>` is the web-creator plugin folder, the one that holds `references/`, `skills/`, and `scripts/`. Put that folder's full path in its place before reading a file or running a command.

A personal or studio site to show work and win clients or jobs.

## Additional brief questions

1. What kind of work (design, photos, code, writing, video), and how many pieces are shown?
2. Target readers: recruiters, clients, or a community?
3. Long case studies per project, or a gallery only?

## Pages

Home (short introduction and selected work), work list with filters, work detail or case study, about, CV (optional, PDF download), contact, 404.

## Features

- **MVP**: work list and detail, about, contact.
- **Later**: blog, work filters, dark mode, page transition animations.

## Core data model

`PROJECT` (title, slug, summary, role, year, tags, images, case study content, links).

## Characteristic UI components

ProjectCard, ProjectGrid, CaseStudyLayout, ImageGallery with a keyboard-usable lightbox, TagFilter, ContactCTA.

## SEO and performance

`Person` structured data, Open Graph per piece of work, large images optimized and lazy loaded, animations that respect `prefers-reduced-motion`.

## Additional review checklist

- [ ] Every work image has alt text describing its content.
- [ ] The gallery can be navigated with the keyboard.
- [ ] Contact is reachable in one click from every page.

## Suitable stacks

Static HTML for a few pages; Astro when there are many projects or a blog; Next.js only when app features are planned or the user already works with React. The rule is in "Sites without a backend" in `<plugin>/references/stacks/README.md`.
