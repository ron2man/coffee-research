# ECM Synchronika II

```json
{
  "schemaVersion": 1,
  "id": "ecm-synchronika-ii",
  "name": "ECM Synchronika II",
  "category": "machines",
  "updatedAt": "2026-12-17",
  "variants": [
    {"id": "ecm-synchronika-ii-us", "markets": ["US"], "name": "ECM Synchronika II", "brand": "ECM"},
    {"id": "ecm-synchronika-ii-gb", "markets": ["GB"], "name": "ECM Synchronika II", "brand": "ECM"}
  ],
  "sources": [
    {"id": "manufacturer-product", "url": "https://www.ecm.de/en/products/synchronika-ii/", "type": "manufacturer", "accessedAt": "2026-11-21"},
    {"id": "clive-us", "url": "https://clivecoffee.com/collections/ecm/products/ecm-synchronika-ii-espresso-machine", "type": "merchant", "accessedAt": "2026-12-14"},
    {"id": "bella-barista-gb", "url": "https://bellabarista.co.uk/products/2020-ecm-synchronika-dual-boiler-espresso-machine", "type": "merchant", "accessedAt": "2026-12-14"},
    {"id": "ecm-manual", "url": "https://www.ecm.de/wp-content/uploads/2026/04/Synchronika-II-2505-web.pdf", "type": "manufacturer", "accessedAt": "2026-12-17"}
  ],
  "claims": [
    {"id": "water-supply", "statement": "ECM specifies that the machine can switch between its water tank and a direct water connection.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "Technical Data — Hardware — Switchable water tank / direct water connection"}]},
    {"id": "included-baskets", "statement": "ECM lists a 7 g single basket, a 14 g double basket, and a blind basket.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "Included in the box — baskets"}]},
    {"id": "group-heating", "statement": "ECM specifies heating cartridges in the brew group.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "Technical Data — Hardware — Brew group with heating cartridges (Core Heat)"}]},
    {"id": "on-sale-us", "variantId": "ecm-synchronika-ii-us", "statement": "Clive Coffee (US) lists the ECM Synchronika II at a regular price of $3,599 with an Add to Cart button; its availability field was blank on 2026-12-14.", "status": "supported", "verifiedAt": "2026-12-14", "evidence": [{"sourceId": "clive-us", "locator": "H1 \"ECM Synchronika II Espresso Machine\", price block"}]},
    {"id": "on-sale-gb", "variantId": "ecm-synchronika-ii-gb", "statement": "Bella Barista (UK) lists the ECM Synchronika II new and in stock at £2,679.00 including tax.", "status": "supported", "verifiedAt": "2026-12-14", "evidence": [{"sourceId": "bella-barista-gb", "locator": "H1 \"ECM Synchronika II Espresso Machine\", price block"}]},
    {"id": "heatup-manual", "statement": "ECM's manual says 'The heat-up time for an espresso is around 6:30 minutes and the heat-up time for steaming is around 15:00 minutes', and that the machine is heated once the preset temperature appears on the PID display. It advises leaving the portafilter clamped in the group so it stays warm, or warming a cold portafilter with a flush.", "status": "supported", "verifiedAt": "2026-12-17", "evidence": [{"sourceId": "ecm-manual", "locator": "p. 53, section 9.1 'Preparing the machine', steps 3–4 and note"}], "note": "From the English translation of the German manual (a 230 V edition, tagged AU in the catalog). A US 115 V edition wasn't checked and may differ."}
  ]
}
```
