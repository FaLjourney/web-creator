# Shipping and rates

Online stores and marketplaces that send physical goods need shipping costs at checkout, a way to create shipments, and tracking. Follow the same pattern as the payment layer: one interface, one adapter per provider, sandbox first, secrets on the server, webhooks verified and processed once. Check the provider's current documentation before writing code.

## Questions

1. Where are goods shipped from (one address, several warehouses, each seller's address in a marketplace) and to where (domestic, international)?
2. Which couriers do buyers expect? Any same-day or instant delivery?
3. How is the cost decided: live rates from couriers, a flat rate, free above an amount, or pickup only?
4. Who books the courier and prints labels: the seller by hand, or the site through an aggregator?
5. Are weights and dimensions known for every product?

## Options

| Need | Choice | Notes |
|---|---|---|
| Few orders, one origin, simple pricing | Flat rates or zones in the site's own table | No outside service; the owner updates the table |
| Live courier rates in Indonesia | A shipping aggregator API, for example Komerce's RajaOngkir API (cost calculation, origin and destination data) or Biteship (rates, orders, tracking) | One integration covers many couriers; check which couriers, sandbox, and pricing each offers |
| International live rates and labels | A multi-carrier API, for example Shippo or EasyPost | Customs data needed for international parcels |
| Courier booking, labels, and tracking | The aggregator's shipment and tracking endpoints, with webhooks for status updates | Store the courier's tracking number and status history |

## Design

- A `shipping/` module with an adapter per provider: `getRates(origin, destination, parcels)`, `createShipment(order)`, `getTracking(trackingNumber)`, `verifyWebhook(request)`, `parseWebhook(request)`.
- Rates shown at checkout are recalculated on the server when the order is created; the chosen rate (courier, service, price, estimated days) is copied onto the order, like prices.
- Address data: store structured fields the provider needs (province, city, district, postal code) and use the provider's own area IDs when it requires them, chosen from a search box rather than typed.
- Weight and dimensions per product (and per variant) are required fields; a missing weight blocks checkout instead of guessing.
- Shipment statuses (`created`, `picked_up`, `in_transit`, `delivered`, `returned`, `failed`) update from webhooks or a scheduled tracking job, and are shown to the buyer.
- Marketplaces: each seller's origin address; one shipment per seller per order.

## Tests that prove it

- The order total uses the rate recalculated on the server, not the one sent by the browser.
- A product without weight cannot be checked out (clear error).
- A tracking webhook sent twice records the status once; an unsigned webhook is rejected.
- The provider timing out at checkout shows a retry message and does not create the order with a zero shipping cost.

## Review checklist

- [ ] Shipping costs are recalculated on the server.
- [ ] Provider keys are server-side only.
- [ ] Webhooks are verified and idempotent.
- [ ] Buyers can see the courier, tracking number, and status.

## Version notes

Last checked: 2026-12-11. Komerce documents its RajaOngkir API (V2) for shipping cost calculation with city and province data, and Komship OpenAPI for shipments, tracking, labels, and webhooks; Biteship documents a rates API. Neither was called by the plugin.
