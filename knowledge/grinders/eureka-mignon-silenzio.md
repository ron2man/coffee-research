# Eureka Mignon Silenzio

```json
{
  "schemaVersion": 1,
  "id": "eureka-mignon-silenzio",
  "name": "Eureka Mignon Silenzio",
  "category": "grinders",
  "updatedAt": "2026-12-14",
  "variants": [
    {
      "id": "eureka-mignon-silenzio-us",
      "markets": [
        "US"
      ],
      "name": "Eureka Mignon Silenzio",
      "brand": "Eureka"
    },
    {
      "id": "eureka-mignon-silenzio-gb",
      "markets": [
        "GB"
      ],
      "name": "Eureka Mignon Silenzio",
      "brand": "Eureka",
      "sku": "JAG30167"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-reference",
      "url": "https://shop.eureka.co.it/product/mignon-silenzio-second-hand-2/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "clive-us",
      "url": "https://clivecoffee.com/products/eureka-mignon-silenzio-espresso-grinder",
      "type": "merchant",
      "accessedAt": "2026-12-14"
    },
    {
      "id": "redber-gb",
      "url": "https://www.redber.co.uk/products/eureka-mignon-silenzio-coffee-grinder-red",
      "type": "merchant",
      "accessedAt": "2026-12-14"
    }
  ],
  "claims": [
    {
      "id": "espresso-suitability",
      "statement": "Eureka lists both espresso and brew grind capacity for the original 50 mm Mignon Silenzio.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Technical Details — Burrs and Grind capacity"
        }
      ]
    },
    {
      "id": "grind-adjustment",
      "statement": "Eureka describes the original Silenzio's grind adjustment as stepless, with adjustments made by repositioning the lower burr.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Stepless Micrometric Regulation System"
        }
      ]
    },
    {
      "id": "dosing-controls",
      "statement": "Eureka describes manual and timer activation for the original 50 mm Silenzio.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Product description beneath Mignon Silenzio Second-hand (A-grade)"
        }
      ]
    },
    {
      "id": "on-sale-us",
      "variantId": "eureka-mignon-silenzio-us",
      "statement": "Clive Coffee (US) lists the Eureka Mignon Silenzio 55 at a regular price of $449 with an Add to Cart button; its availability field was blank on 2026-12-14.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "clive-us",
          "locator": "H1 \"Eureka Mignon Silenzio 55 Espresso Grinder\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "eureka-mignon-silenzio-gb",
      "statement": "Redber Coffee (UK) lists the Eureka Mignon Silenzio at £329.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "redber-gb",
          "locator": "H1 \"Eureka Mignon Silenzio Coffee Grinder - Red\", price"
        }
      ]
    }
  ]
}
```
