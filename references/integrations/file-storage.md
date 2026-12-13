# File storage and uploads

Product photos, avatars, documents, and attachments uploaded by users live in object storage, not in the Git repository and not on the web server's disk (most hosts erase it on each deploy). Check the provider's current documentation before writing code.

## Choosing storage

| Situation | Choice |
|---|---|
| The site already uses Supabase | Supabase Storage: buckets with access rules like the database's row-level security |
| Large or heavily downloaded files (video, big images) | Cloudflare R2 (S3-compatible, no egress fees at the time of checking) or another S3-compatible store with a CDN |
| Next.js on Vercel without another backend | Vercel Blob |
| Laravel or Django on a server | The framework's storage layer pointed at an S3-compatible bucket, so files survive redeploys |

Files the owner adds while building (logos, hero images) belong in the project's assets, not in user storage.

## Rules

- **Private by default.** Buckets for user documents, invoices, and anything paid are private; files are served through short-lived signed URLs after an access check on the server. Public buckets only for files meant for everyone (product photos).
- **Upload directly to storage** with a signed upload URL or the provider's client library and the user's session, so large files do not pass through the server; the server issues the URL only after checking who may upload what.
- **Validate on the server**: allowed types (check the content, not only the file name), maximum size, and a maximum count per user. Reject SVG and HTML from users unless they are sanitized, because they can carry scripts.
- **Hold before publishing.** A file uploaded by one user and shown to others (a listing photo, a shared attachment, a document a seller sends a buyer) lands in a private quarantine location first, with status `pending` in its database record. It becomes visible only after the server checks pass and, for documents and archives that other people will download, a malware scan (the provider's scanning feature, or a scanning service or ClamAV in a background job). A file that fails is kept private and flagged, never served. A user's own private file that only they can read may skip the scan when the brief accepts that, recorded in `docs/decisions.md`.
- **Names and paths**: generate the stored name (for example `user_id/uuid.ext`); never use the uploaded file name as the path. Keep the original name in the database for display.
- **Images**: resize and convert (WebP or AVIF) through the provider's image transformation or at upload, strip location metadata from user photos, and always store width and height for layout.
- **Database record per file**: owner, path, type, size, created at, and what it belongs to, so files can be listed, cleaned up, and deleted with the account.
- **Deletion and backups**: deleting a record deletes the file (or a scheduled job removes orphans). Database backups usually do not include storage files; see "Backups" in `../operations.md`.

## Tests that prove it

- A user cannot read another user's private file by changing the path or ID (signed URL refused, access check denies).
- An oversized file and a disallowed type are rejected by the server, not only by the browser.
- A newly uploaded shared file is not reachable by another user until its status is `clean`; the EICAR test file is caught by the scan and stays private.
- Deleting the account removes the user's files (or queues them for removal) as `docs/privacy.md` says.

## Review checklist

- [ ] Private files are never in a public bucket or behind a permanent public URL.
- [ ] Type, size, and count are checked on the server.
- [ ] Files shown to other people pass a hold (and a scan for downloads) before they become visible.
- [ ] Stored names are generated, not taken from the upload.
- [ ] Files are part of the backup plan and of account deletion.

## Version notes

2026-12-13, v0.29.3: added the hold-and-scan step for files other people see. No scanning service was tried; the EICAR test file is the standard harmless test string that scanners detect.

Last checked: 2026-12-11. Supabase's backup documentation states that database backups do not include objects stored through the Storage API. Cloudflare markets R2 as S3-compatible object storage with no egress fees (its R2 product pages). Provider prices change; check them when choosing.
