# Breville / Sage Machine Descaler x6

The maker's own descaler in single-dose sachets: Breville in the US (BCC101), Sage in the UK (SCC101). It replaces the older 4-sachet Descaler (BES007 / SES007), which is out of stock on both stores as of 2026-12-08; no official page says it is a replacement. The Barista Express manuals name the maker's descaling powder; the Bambino and Barista Pro manuals say only "descaling agent" and include powder in the box.

```json
{
  "schemaVersion": 1,
  "id": "breville-machine-descaler",
  "name": "Machine Descaler x6",
  "category": "accessories",
  "updatedAt": "2026-12-08",
  "variants": [
    {
      "id": "bcc101neu0zna1-us",
      "markets": [
        "US"
      ],
      "name": "Breville Machine Descaler x6",
      "brand": "Breville",
      "sku": "BCC101NEU0ZNA1"
    },
    {
      "id": "scc101neu0zeu1-gb",
      "markets": [
        "GB"
      ],
      "name": "Sage Machine Descaler x6",
      "brand": "Sage",
      "sku": "SCC101NEU0ZEU1"
    }
  ],
  "sources": [
    {
      "id": "breville-us-descaler-x6",
      "url": "https://www.breville.com/en-us/product/bcc101neu0zna1",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "sage-gb-descaler-x6",
      "url": "https://www.sageappliances.com/en-gb/product/scc101neu0zeu1",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "redber-gb-descaler-x6",
      "url": "https://www.redber.co.uk/products/sage-the-machine-descaler-x6",
      "type": "merchant",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "origin-gb-descaler-x6",
      "url": "https://www.origincoffee.co.uk/products/sage-descaler-x6",
      "type": "merchant",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "bes870-us-manual",
      "url": "https://assets.breville.com/BES870/BES870_USCM_IB_O21.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "ses875-uk-manual",
      "url": "https://assets.sageappliances.com/BES875/SES875_UK_UG1_C21_FA_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "bes450-us-manual",
      "url": "https://assets.breville.com/BES450/BES450_USCM_IB_M26_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    },
    {
      "id": "bes878-us-manual",
      "url": "https://assets.breville.com/BES878/BES878_USCM_IB_Q26_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-08"
    }
  ],
  "claims": [
    {
      "id": "us-single-dose-removes-scale",
      "variantId": "bcc101neu0zna1-us",
      "statement": "Breville's US page describes the Machine Descaler x6 as single-dose sachets that remove hard-water scale.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "breville-us-descaler-x6",
          "locator": "Description and feature headings: 'New & easy to use single dose sachet design … Removes hard water scale'"
        }
      ]
    },
    {
      "id": "us-works-with-bambino-express",
      "variantId": "bcc101neu0zna1-us",
      "statement": "Breville's US page lists the Barista Express (BES870), Bambino Plus (BES500) and Bambino (BES450) under 'Works With'.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "breville-us-descaler-x6",
          "locator": "Works With section: 'the Barista Express® - BES870, the Bambino® Plus - BES500, the Bambino® - BES450' (list continues under View More)"
        }
      ],
      "note": "The Barista Pro (BES878) was not visible in the collapsed list; the Barista Pro manual's descale steps use a generic descaling agent (see bambino-pro-generic-agent)."
    },
    {
      "id": "gb-six-25g-sachets",
      "variantId": "scc101neu0zeu1-gb",
      "statement": "UK retailers sell the Sage Machine Descaler x6 as six 25 g sachets.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "origin-gb-descaler-x6",
          "locator": "Contents: '6 x 25g sachets'"
        },
        {
          "sourceId": "redber-gb-descaler-x6",
          "locator": "Details: 'Supplied as 6 descaler sachets.'"
        }
      ]
    },
    {
      "id": "express-manual-names-maker-powder",
      "statement": "The Barista Express manuals tell owners to dissolve one sachet of the maker's descaling powder in one litre of water for the descale.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "bes870-us-manual",
          "locator": "Printed p.24, Descaling: 'Dissolve one Breville Descaling powder sachet into 34 fl. oz (1L) of water.'"
        },
        {
          "sourceId": "ses875-uk-manual",
          "locator": "Printed p.16, Descaling: 'Fully dissolve one sachet of Sage descaling powder into one litre of cold tap water'"
        }
      ]
    },
    {
      "id": "bambino-pro-generic-agent",
      "statement": "The Bambino and Barista Pro manuals include descaling powder in the box and tell owners to add 'the descaling agent' to the water, without naming a brand.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {
          "sourceId": "bes450-us-manual",
          "locator": "p.8 accessories '6. Descaling powder'; p.15 'add the descaling agent to the water'"
        },
        {
          "sourceId": "bes878-us-manual",
          "locator": "p.20 descale steps: 'add the descaling agent to the water' (same wording as the Bambino manual)"
        }
      ]
    }
  ]
}
```
