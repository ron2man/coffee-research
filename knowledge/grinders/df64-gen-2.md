# DF64 Gen 2

```json
{
  "schemaVersion": 1,
  "id": "df64-gen-2",
  "name": "DF64 Gen 2",
  "category": "grinders",
  "updatedAt": "2026-12-14",
  "variants": [
    {
      "id": "df64-gen-2-us",
      "markets": [
        "US"
      ],
      "name": "Turin DF64 Gen 2",
      "brand": "Turin",
      "sku": "TDF64GEN2B-SS-124"
    },
    {
      "id": "df64-gen-2-gb",
      "markets": [
        "GB"
      ],
      "name": "Solo DF64 Gen 2",
      "brand": "Solo"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-reference",
      "url": "https://www.qikacoffee.com/coffee-grinder-df64-gen2-single-dose-product/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "espresso-outlet-us",
      "url": "https://espressooutlet.com/products/turin-df64-gen-2-single-dose-coffee-grinder",
      "type": "merchant",
      "accessedAt": "2026-12-14"
    },
    {
      "id": "bella-barista-gb",
      "url": "https://bellabarista.co.uk/products/the-solo-df64-gen-2-grinder-with-red-speed-burrs",
      "type": "merchant",
      "accessedAt": "2026-12-14"
    }
  ],
  "claims": [
    {
      "id": "brew-methods",
      "statement": "QIKA lists espresso, pour-over, and French press among the brewing methods supported by its DF64 Gen 2.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "The application scope and scenarios of the product — Multi-purpose grinding in DF64 Gen 2"
        }
      ]
    },
    {
      "id": "grind-adjustment",
      "statement": "QIKA describes the DF64 Gen 2 grind adjustment as stepless.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "More Product Features — Stepless Adjustment in DF64 Gen2"
        }
      ]
    },
    {
      "id": "burr-size",
      "statement": "QIKA specifies 64 mm flat burrs for its DF64 Gen 2.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Product specification table — Burr"
        }
      ]
    },
    {
      "id": "on-sale-us",
      "variantId": "df64-gen-2-us",
      "statement": "Espresso Outlet (US) lists the Turin DF64 Gen 2.7 (Black/Stainless Steel) at $399.00, marked in stock and ready to ship.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "espresso-outlet-us",
          "locator": "H1 \"Turin DF64 Gen 2.7 Single Dose Coffee Grinder\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "df64-gen-2-gb",
      "statement": "Bella Barista (UK) sells the DF64 Gen 2 under its own name, 'The Solo DF64 Gen 2 Grinder with Red Speed Burrs', at £399.00, in stock.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "bella-barista-gb",
          "locator": "H1 \"The Solo DF64 Gen 2 Grinder with Red Speed Burrs\", price block"
        }
      ]
    }
  ]
}
```
