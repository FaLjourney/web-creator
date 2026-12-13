# Maps and locations

Most websites need a map only to show where the business is. Start with the lightest option; interactive maps with many markers, search by distance, or address autocomplete come with costs, keys, and usage rules.

## Options, lightest first

| Need | Choice | Notes |
|---|---|---|
| Show one location | A link to the place in a maps app ("Open in Google Maps"), plus the written address | No script, no key, no cookies; always include it even when a map is shown |
| Show one location on the page | A static image of the map (made once and saved as a file), or the map provider's embed | An embed loads the provider's scripts and may set cookies; load it after a click ("Show map") when `docs/privacy.md` needs consent. A saved map image is still the provider's map: a screenshot of Google or Mapbox maps is usually not allowed to be stored and reused, and even OpenStreetMap data needs its attribution kept in the image or next to it. Use the provider's static-map API under its terms, or render the image from OpenStreetMap data with the attribution, and record the source and license in the asset registry |
| Interactive map with markers (stores, listings) | MapLibre GL JS or Leaflet with a tile provider, or Google Maps JavaScript API, or Mapbox | Needs a tile source with terms that allow the traffic; keys restricted by domain |
| Address autocomplete, geocoding, distance search | A geocoding API (Google, Mapbox, or another provider) on the server, with results cached; distance search in the database (PostGIS, or a bounding-box query for small sets) | Billed per request; never call it on every keystroke without a debounce and a minimum length |

## Rules

- **Keys**: browser map keys are restricted to the site's domains and to the APIs used; server keys stay on the server.
- **Costs**: Google Maps Platform replaced its monthly credit with a free monthly usage threshold per product in March 2025 (for example 10,000 free Geocoding requests a month in most regions, at the time of checking). Record the products used and their free threshold in the Costs table of `docs/operations.md`, and set a budget alert in the provider's console.
- **OpenStreetMap tiles**: the public `tile.openstreetmap.org` server is best effort, with no guarantee, and forbids heavy use; it requires visible attribution, a valid Referer, and caching, and warns that access may be withdrawn, especially for commercial services. For a business site, use a tile provider with a plan instead.
- **Attribution**: keep the provider's attribution visible on the map, and on or next to a saved map image.
- **Performance**: an interactive map is heavy; load it when it scrolls into view or on a click, and never in the hero on phones.
- **Accessibility**: the address and directions exist as text; the map is never the only way to find the location.
- **Privacy**: asking for the visitor's location needs a clear reason and a click; never ask on page load.

## Tests that prove it

- The address, the "Open in maps" link, and opening hours work with JavaScript off.
- The map script is not requested until the visitor asks for the map (network panel), when consent is required.
- A browser key used from another domain is refused (key restriction in the console).

## Version notes

2026-12-13, v0.29.3: the static-image option now warns that a saved map image is the provider's content, with its own terms and attribution; the terms were not re-read on that date, so check the chosen provider's current terms before saving an image.

Last checked: 2026-12-11. Google's "March 2025 changes" page (free monthly usage per Core Services product instead of the 200 USD credit; Geocoding Essentials 10,000 free requests a month in most regions). The OSM Foundation tile usage policy (best effort, no SLA, attribution, valid Referer, an identifying User-Agent for apps, caching at least 7 days when headers cannot be read, no bulk downloading, and a warning for commercial services).
