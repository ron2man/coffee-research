# Lelit MaraX

```json
{
  "schemaVersion": 1,
  "id": "lelit-marax",
  "name": "Lelit MaraX",
  "category": "machines",
  "updatedAt": "2026-12-14",
  "variants": [
    {
      "id": "lelit-marax-us",
      "markets": [
        "US"
      ],
      "name": "Lelit MaraX",
      "brand": "Lelit",
      "sku": "PESMX02"
    },
    {
      "id": "lelit-marax-gb",
      "markets": [
        "GB"
      ],
      "name": "Lelit MaraX",
      "brand": "Lelit",
      "sku": "PESMX02"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-product",
      "url": "https://www.lelit.com/product/marax-pl62x/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "lelit-us",
      "url": "https://www.lelit.com/en-us/product/marax-pesmx02",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    },
    {
      "id": "lelit-gb",
      "url": "https://www.lelit.com/en-gb/product/marax-pesmx02",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    }
  ],
  "claims": [
    {
      "id": "group-compatibility",
      "statement": "LELIT specifies an L58E group with mechanical pre-infusion and compatibility with LELIT58 tools.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "technical features — L58E group"
        }
      ]
    },
    {
      "id": "included-baskets",
      "statement": "LELIT lists IMS baskets rated for 9–11 g, 14–18 g, and 18–21 g, plus an IMS blind basket.",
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
      "id": "operating-modes",
      "statement": "LELIT lists two selectable operating modes, Xmode coffee and Xmode steam.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "technical features — Mode setting button"
        }
      ]
    },
    {
      "id": "on-sale-us",
      "variantId": "lelit-marax-us",
      "statement": "Lelit's US store lists the MaraX (code PESMX02 in the page's image names) at $1,699.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-us",
          "locator": "H1 \"MaraX\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "lelit-marax-gb",
      "statement": "Lelit's UK store lists the MaraX (code PESMX02 in the page's image names) at £1,299.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-gb",
          "locator": "H1 \"MaraX\", price block"
        }
      ]
    }
  ]
}
```
