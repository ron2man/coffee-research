# Lelit Anna (PID)

Compact single-boiler machine with a PID and a LELIT57 group. Researched as the cheapest PID single boiler near a £800 / $800 budget.

```json
{
  "schemaVersion": 1,
  "id": "lelit-anna",
  "name": "Lelit Anna",
  "category": "machines",
  "updatedAt": "2026-12-21",
  "variants": [
    {"id": "anna-pid-us", "markets": ["US"], "name": "Lelit Anna", "brand": "Lelit"},
    {"id": "anna-pid-gb", "markets": ["GB"], "name": "Lelit Anna", "brand": "Lelit"}
  ],
  "sources": [
    {"id": "sheet-us", "url": "https://assets.breville.com/Lelit/PESAN06/PESAN06+-+US.pdf", "type": "manufacturer", "accessedAt": "2026-11-29"},
    {"id": "sheet-gb", "url": "https://assets.breville.com/Lelit/PESAN06/PESAN08+-+UK.pdf", "type": "manufacturer", "accessedAt": "2026-11-29"},
    {"id": "lelit-us-page", "url": "https://www.lelit.com/en-us/product/anna-pesan06", "type": "manufacturer", "accessedAt": "2026-12-21"},
    {"id": "lelit-gb-page", "url": "https://www.lelit.com/en-gb/product/anna-pesan08", "type": "manufacturer", "accessedAt": "2026-12-21"}
  ],
  "claims": [
    {
      "id": "pid-boiler-group",
      "statement": "Lelit's Anna technical sheets for the US PL41TEM/110 (120 V 60 Hz) and the UK PL41TEMD-2G80 (220-240 V 50 Hz, Type G plug) list a 250 ml brass coffee boiler, a PID boiler temperature controller, a LELIT57 group compatible with LELIT57 barista tools, a 3-way solenoid valve, a manometer for coffee pressure and a multidirectional steam/hot-water wand. It ships with a LELIT57 two-way filterholder, 1-dose (7-9 g), 2-dose (14-18 g), pods and blind filters and a tamper.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {"sourceId": "sheet-us", "locator": "p. 1, 'TECHNICAL FEATURES' and 'DELIVERED WITH'"},
        {"sourceId": "sheet-gb", "locator": "p. 1, 'TECHNICAL FEATURES' and 'DELIVERED WITH'"}
      ],
      "note": "From the catalog copies (retrieved 2026-11-29). The sheets say LELIT57, not LELIT58, and give no portafilter diameter in mm; the catalog marks the diameter as unpublished. Don't call it a 58 mm machine."
    },
    {
      "id": "price-gb",
      "variantId": "anna-pid-gb",
      "statement": "Lelit's UK store lists the Anna at £509.95, marked 'Out of stock' with a 'Notify Me' option.",
      "status": "supported",
      "verifiedAt": "2026-12-21",
      "evidence": [{"sourceId": "lelit-gb-page", "locator": "H1 'Anna', price block"}],
      "note": "The page shows no model number; its images carry code PESAN06. The PID mention is in the page text."
    },
    {
      "id": "price-us",
      "variantId": "anna-pid-us",
      "statement": "Lelit's US store lists the Anna at $599.95, marked 'Out of stock' with a 'Notify Me' option.",
      "status": "supported",
      "verifiedAt": "2026-12-21",
      "evidence": [{"sourceId": "lelit-us-page", "locator": "H1 'Anna', price block"}],
      "note": "The page's image file names include PESAN06 and PL41TEM; no model number is printed as text."
    }
  ]
}
```
