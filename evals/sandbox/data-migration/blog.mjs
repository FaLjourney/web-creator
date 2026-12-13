// Sandbox transform for the data-migration skill: a small, made-up WordPress-style blog export
// (blog-export.json) turned into new content records, media entries, and a redirect map.
// It shows the content, media, and URL rules of references/data-migration.md working together: every old public
// URL gets one decision (a 301 to its final new URL, or a 410 the owner chose), old slugs go straight to the final
// URL, internal links and media URLs in the content are rewritten, an unknown shortcode or a missing media file
// sends the post to quarantine, drafts move without a redirect, and the counts add up.
// It is not part of the plugin's runtime: a real project writes its own scripts in its own stack.
// Used by scripts/tests/data-migration-sandbox.test.mjs. Pure functions; no files are written.

const POST_STATUS = { publish: 'published', draft: 'draft', private: 'draft', trash: 'skip' };
const KNOWN_SHORTCODES = new Set(['gallery']);

const oldPath = (src, post, slug = post.slug) => src.permalink
  .replace('%year%', post.date.slice(0, 4))
  .replace('%monthnum%', post.date.slice(5, 7))
  .replace('%postname%', slug);
const newPostUrl = (slug) => `/journal/${slug}`;
const newTopicUrl = (slug) => `/journal/topics/${slug}`;
const newMediaUrl = (file) => `/media/${file}`;

export function migrateBlog(src) {
  const counts = {
    categories: { source: src.categories.length, created: 0, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 },
    posts: { source: src.posts.length, created: 0, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 },
    media: { source: src.attachments.length, created: 0, updated: 0, unchanged: 0, skipped: 0, quarantined: 0 },
  };
  const quarantine = [];
  const redirects = [];
  const unresolved = [];
  const drop = new Set(src.owner_decisions?.drop ?? []);

  const categories = src.categories.map((c) => {
    counts.categories.created++;
    redirects.push({ old: `/category/${c.slug}/`, new: newTopicUrl(c.slug), code: 301 });
    return { source_id: String(c.id), slug: c.slug, name: c.name };
  });

  const media = [];
  const mediaByUrl = new Map();
  const mediaById = new Map();
  for (const a of src.attachments) {
    if (!a.file) {
      counts.media.quarantined++;
      quarantine.push({ entity: 'media', source_id: String(a.id), reason: 'file missing in the export' });
      continue;
    }
    const entry = { source_id: String(a.id), path: newMediaUrl(a.file), alt: a.alt, needs_alt: !a.alt?.trim() };
    counts.media.created++;
    media.push(entry);
    mediaByUrl.set(a.url, entry);
    mediaById.set(a.id, entry);
  }
  const brokenMedia = new Set(src.attachments.filter((a) => !a.file).map((a) => a.url));

  // The final new URL of every post that will be public, so links and old slugs point straight to it.
  const finalUrl = new Map();
  for (const p of src.posts) {
    if (p.status !== 'publish' || drop.has(p.id)) continue;
    for (const slug of [p.slug, ...p.old_slugs]) finalUrl.set(src.site + oldPath(src, p, slug), newPostUrl(p.slug));
  }

  const posts = [];
  for (const p of src.posts) {
    const status = POST_STATUS[p.status];
    const publicUrls = p.status === 'publish' ? [p.slug, ...p.old_slugs].map((s) => oldPath(src, p, s)) : [];
    if (status === undefined) {
      counts.posts.quarantined++;
      quarantine.push({ entity: 'posts', source_id: String(p.id), reason: `unknown status "${p.status}"` });
      continue;
    }
    if (status === 'skip') { counts.posts.skipped++; continue; }
    if (drop.has(p.id)) {
      counts.posts.skipped++;
      for (const old of publicUrls) redirects.push({ old, new: '', code: 410 });
      continue;
    }
    const unknown = [...p.content.matchAll(/\[([a-z0-9_-]+)[^\]]*\]/gi)].map((m) => m[1]).filter((s) => !KNOWN_SHORTCODES.has(s));
    const missing = [...p.content.matchAll(/src="([^"]+)"/g)].map((m) => m[1]).filter((u) => brokenMedia.has(u) || (u.includes('/wp-content/uploads/') && !mediaByUrl.has(u)));
    // A gallery that names a media ID that was not migrated would otherwise write the text "undefined" into the body.
    const missingGallery = [...p.content.matchAll(/\[gallery ids="([\d,]+)"\]/g)].flatMap((m) => m[1].split(',')).filter((id) => !mediaById.get(Number(id))?.path);
    const reason = unknown.length ? `unknown shortcode [${unknown[0]}]` : missing.length ? `media file missing: ${missing[0]}` : missingGallery.length ? `gallery names media ${missingGallery[0]}, which was not migrated` : null;
    if (reason) {
      counts.posts.quarantined++;
      quarantine.push({ entity: 'posts', source_id: String(p.id), reason });
      unresolved.push(...publicUrls);
      continue;
    }
    let body = p.content
      .replace(/\[gallery ids="([\d,]+)"\]/g, (_, ids) => `<!-- gallery: ${ids.split(',').map((id) => mediaById.get(Number(id))?.path).join(', ')} -->`)
      .replace(/(src|href)="([^"]+)"/g, (m, attr, url) => {
        if (mediaByUrl.has(url)) return `${attr}="${mediaByUrl.get(url).path}"`;
        if (finalUrl.has(url)) return `${attr}="${finalUrl.get(url)}"`;
        return m;
      });
    counts.posts.created++;
    posts.push({ source_id: String(p.id), slug: p.slug, title: p.title, status, url: newPostUrl(p.slug), body });
    if (status === 'published') for (const old of publicUrls) redirects.push({ old, new: newPostUrl(p.slug), code: 301 });
  }
  return { categories, posts, media, redirects, quarantine, unresolved, counts };
}

// The redirect map as CSV with the header old,new,code (the format validate-data-migration.mjs reads).
// A field with a comma, a double quote, or a line break is quoted, and its quotes doubled (RFC 4180).
const csvField = (v) => (/[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
export function redirectsCsv(redirects) {
  return ['old,new,code', ...redirects.map((r) => [r.old, r.new, r.code].map(csvField).join(','))].join('\n') + '\n';
}
