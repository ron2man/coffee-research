# Lelit Bianca PL162T

```json
{
  "schemaVersion": 1,
  "id": "lelit-bianca",
  "name": "Lelit Bianca PL162T",
  "category": "machines",
  "updatedAt": "2026-12-14",
  "variants": [
    {
      "id": "lelit-bianca-us",
      "markets": [
        "US"
      ],
      "name": "Lelit Bianca",
      "brand": "Lelit",
      "sku": "PESBN03"
    },
    {
      "id": "lelit-bianca-gb",
      "markets": [
        "GB"
      ],
      "name": "Lelit Bianca",
      "brand": "Lelit",
      "sku": "PESBN03"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-product",
      "url": "https://www.lelit.com/product/bianca-pl162t/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "lelit-us",
      "url": "https://www.lelit.com/en-us/product/bianca-pesbn03",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    },
    {
      "id": "lelit-gb",
      "url": "https://www.lelit.com/en-gb/product/bianca-pesbn03",
      "type": "manufacturer",
      "accessedAt": "2026-12-14"
    }
  ],
  "claims": [
    {
      "id": "manual-flow-control",
      "statement": "LELIT says rotating the group paddle changes the water flow during extraction.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "PADDLE WITH REGISTERED DESIGN"
        }
      ]
    },
    {
      "id": "group-compatibility",
      "statement": "LELIT specifies an L58E group compatible with LELIT58 barista tools.",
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
      "id": "simultaneous-brewing-and-steaming",
      "statement": "LELIT specifies separate boilers that allow brewing and steaming simultaneously.",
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
      "variantId": "lelit-bianca-us",
      "statement": "Lelit's US store lists the Bianca (code PESBN03 in the page address) at $2,999.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-us",
          "locator": "H1 \"Bianca\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "lelit-bianca-gb",
      "statement": "Lelit's UK store lists the Bianca (code PESBN03 in the page address) at £2,299.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-gb",
          "locator": "H1 \"Bianca\", price block"
        }
      ]
    }
  ]
}
```
