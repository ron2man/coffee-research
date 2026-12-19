# Ceado Life WAM

```json
{
  "schemaVersion": 1,
  "id": "ceado-life-wam",
  "name": "Ceado Life WAM",
  "category": "grinders",
  "updatedAt": "2026-12-19",
  "variants": [],
  "sources": [
    {"id": "ceado-life-wam-page", "url": "https://www.ceado.com/en/products/life-wam", "type": "manufacturer", "accessedAt": "2026-12-19"},
    {"id": "wll-life-wam", "url": "https://www.wholelattelove.com/products/ceado-life-wam-coffee-grinder", "type": "merchant", "accessedAt": "2026-12-19"}
  ],
  "claims": [
    {
      "id": "height",
      "statement": "Ceado gives the Life WAM's dimensions as '150 x 200 x 390h mm', a height of about 15.4 in.",
      "status": "supported",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "ceado-life-wam-page", "locator": "Technical data, dimensions '150 x 200 x 390h mm'"}],
      "note": "The page does not say whether the height includes the hopper and lid."
    },
    {
      "id": "burrs",
      "statement": "Ceado specifies 50 mm blind flat burrs for the Life WAM.",
      "status": "supported",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "ceado-life-wam-page", "locator": "Technical data, 'ø 50 mm blind flat burrs'"}]
    },
    {
      "id": "hopper-capacity",
      "statement": "The Life WAM's hopper capacity is unclear: Ceado's page gives 'Approximately 300 g' in its technical data but says 'Includes a 250 g hopper' in its description.",
      "status": "unknown",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "ceado-life-wam-page", "locator": "Technical data vs product description"}],
      "note": "One source contradicting itself; no second source read."
    },
    {
      "id": "us-availability",
      "statement": "US sale of the Life WAM, and its US name and SKU, could not be confirmed.",
      "status": "unknown",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "wll-life-wam", "locator": "Not read: HTTP 429"}],
      "note": "No Ceado US distributor page found."
    }
  ]
}
```
