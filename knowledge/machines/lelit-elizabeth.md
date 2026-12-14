# Lelit Elizabeth PL92T

```json
{
  "schemaVersion": 1,
  "id": "lelit-elizabeth",
  "name": "Lelit Elizabeth PL92T",
  "category": "machines",
  "updatedAt": "2026-12-14",
  "variants": [
    {
      "id": "lelit-elizabeth-us",
      "markets": [
        "US"
      ],
      "name": "Lelit Elizabeth",
      "brand": "Lelit",
      "sku": "PESEL01"
    },
    {
      "id": "lelit-elizabeth-gb",
      "markets": [
        "GB"
      ],
      "name": "Lelit Elizabeth",
      "brand": "Lelit",
      "sku": "PESEL01"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-product",
      "url": "https://www.lelit.com/product/elizabeth-pl92t/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "lelit-us",
      "url": "https://www.lelit.com/en-us/product/pesel01",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    },
    {
      "id": "lelit-gb",
      "url": "https://www.lelit.com/en-gb/product/pesel01",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    }
  ],
  "claims": [
    {
      "id": "group-compatibility",
      "statement": "LELIT specifies a LELIT58 commercial group compatible with its LELIT58 barista tools.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "technical features — LELIT58 commercial group"
        }
      ]
    },
    {
      "id": "included-baskets",
      "statement": "LELIT lists IMS single-dose (9–11 g), double-dose (14–18 g), and blind baskets.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "delivered with — IMS filters"
        }
      ]
    },
    {
      "id": "dual-boiler",
      "statement": "LELIT specifies separate coffee and steam/hot-water boilers that allow brewing and steaming simultaneously.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "DUAL BOILER"
        }
      ]
    },
    {
      "id": "on-sale-us",
      "variantId": "lelit-elizabeth-us",
      "statement": "Lelit's US store lists the Elizabeth (code PESEL01 in the page address) at $1,799.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-us",
          "locator": "H1 \"Elizabeth\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "lelit-elizabeth-gb",
      "statement": "Lelit's UK store lists the Elizabeth (code PESEL01 in the page address) at £1,079.96, reduced from £1,199.95, with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-gb",
          "locator": "H1 \"Elizabeth\", price block"
        }
      ]
    }
  ]
}
```
