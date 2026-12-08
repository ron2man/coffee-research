# Wacaco Exagram

A small 0.1 g coffee scale with a timer, 77 × 124 mm, narrow enough for compact drip trays. Sold by Wacaco directly (ships to the US and the UK) and by specialty retailers in both markets. Picked over the Timemore Black Mirror Basic 2, which was not found at a US retailer and is about 153 × 130 mm.

```json
{
  "schemaVersion": 1,
  "id": "wacaco-exagram",
  "name": "Wacaco Exagram",
  "category": "accessories",
  "updatedAt": "2026-12-08",
  "variants": [
    {
      "id": "exagram",
      "markets": [
        "US",
        "GB"
      ],
      "name": "Wacaco Exagram",
      "brand": "Wacaco",
      "sku": "EXAGRAM"
    }
  ],
  "sources": [
    {
      "id": "wacaco-exagram",
      "url": "https://www.wacaco.com/products/exagram",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "borough-gb-exagram",
      "url": "https://www.boroughkitchen.com/products/wacaco-exagram-coffee-scale",
      "type": "merchant",
      "accessedAt": "2026-12-08"
    }
  ],
  "claims": [
    {
      "id": "resolution-0-1g",
      "statement": "The Exagram reads in 0.1 g steps up to 999.9 g, then 1 g steps up to 2 kg.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "wacaco-exagram",
          "locator": "Specs, scale interval: 'd=0.1 g' (d=1 g for 1–2 kg)"
        }
      ]
    },
    {
      "id": "capacity-2kg",
      "statement": "The Exagram weighs from 0.3 g to 2 kg.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "wacaco-exagram",
          "locator": "Specs, weighing range: '0.3 g~2 kg'"
        }
      ]
    },
    {
      "id": "footprint-77x124",
      "statement": "The Exagram measures 77 × 124 × 24 mm.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "wacaco-exagram",
          "locator": "Specs, dimensions: '77 x 124 x 24 mm'"
        },
        {
          "sourceId": "borough-gb-exagram",
          "locator": "Specs: '12.4cm X 7.7cm X 2.4cm'"
        }
      ]
    },
    {
      "id": "built-in-timer",
      "statement": "The Exagram has a built-in timer with auto-start and auto-pause, running up to 29:59, and takes two AAA batteries (not included).",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "wacaco-exagram",
          "locator": "Specs: 'max. count uptime 29 minutes and 59 seconds'; features 'Auto-timer', 'Auto-pause timer'; power 2 × AAA, not included"
        }
      ]
    }
  ]
}
```
