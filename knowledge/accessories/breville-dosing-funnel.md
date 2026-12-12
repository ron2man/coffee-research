# Breville / Sage Dosing Funnel 54

Breville's (US) and Sage's (UK) clip-on dosing funnel for 54 mm portafilters, first researched for the Smart Grinder Pro funnel-fit question. Fit comes from the instruction books and product pages. Smart Grinder Pro use is not supported by Breville, and owner reports conflict. No SKU is recorded because neither market page prints one as text.

```json
{
  "schemaVersion": 1,
  "id": "breville-dosing-funnel",
  "name": "Breville Dosing Funnel",
  "category": "accessories",
  "updatedAt": "2026-12-12",
  "variants": [
    {"id": "bea201-us", "markets": ["US"], "name": "Breville Dosing Funnel", "brand": "Breville"},
    {"id": "sea201-gb", "markets": ["GB"], "name": "Sage Dosing Funnel", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-funnel", "url": "https://www.breville.com/en-us/product/bea201neu0zna1", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "sage-gb-funnel", "url": "https://www.sageappliances.com/en-gb/product/sea201neu0zeu1", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "breville-us-funnel-ib-b22", "url": "https://breville-production-aem-assets.s3.us-west-2.amazonaws.com/BEA201/BEA201_USCM_WEBONLY_IB_B22_FA_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "sage-eu-funnel-ib-a22", "url": "https://breville-production-aem-assets.s3.us-west-2.amazonaws.com/BEA201/SEA201_EU_IB_WEBONLY_A22_FA_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "bestbuy-us-funnel-qa", "url": "https://www.bestbuy.com/site/questions/breville-the-dosing-funnel-clear/6594656", "type": "merchant", "accessedAt": "2026-12-12"},
    {"id": "scg-funnel-listing", "url": "https://www.seattlecoffeegear.com/breville-dosing-funnel-54mm", "type": "merchant", "accessedAt": "2026-12-12"},
    {"id": "scg-funnel-reviews", "url": "https://www.seattlecoffeegear.com/breville-dosing-funnel-54mm", "type": "owner-report", "accessedAt": "2026-12-12"}
  ],
  "claims": [
    {
      "id": "fits-54mm-not-58mm",
      "statement": "Breville's instruction books for the Dosing Funnel 54 show it fitting 54 mm portafilters (tick) and not 58 mm portafilters (cross).",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-us-funnel-ib-b22", "locator": "p. 1, pictorial: tick over '54mm' portafilter, cross over '58mm' portafilter"},
        {"sourceId": "sage-eu-funnel-ib-a22", "locator": "p. 1, same tick '54mm' / cross '58mm' pictorial"}
      ]
    },
    {
      "id": "not-for-group-head",
      "statement": "The instruction books warn against inserting the portafilter into the group head with the funnel attached, and give a removal sequence if the funnel gets stuck there: insert the portafilter into the stuck funnel, twist and pull it, and catch the funnel by hand.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-us-funnel-ib-b22", "locator": "p. 1, warning panel (prohibited symbol over group head); p. 2, Troubleshooting steps 1–3"},
        {"sourceId": "sage-eu-funnel-ib-a22", "locator": "p. 1, warning panel; p. 3, pictorial troubleshooting steps 1–3"}
      ]
    },
    {
      "id": "us-compat-barista-54mm",
      "variantId": "bea201-us",
      "statement": "Breville US describes the funnel as 'Compatible with Breville 54mm portafilters (BES870, BES878, BES880)' that 'Works in the grind cradle of the machines'. Its Works With list names the Barista Express (BES870), Barista Touch (BES880), Barista Express Impress (BES876), Barista Touch Impress (BES881) and Barista Pro (BES878), and no standalone grinder.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-us-funnel", "locator": "Description: 'Compatible with Breville 54mm portafilters (BES870, BES878, BES880)'; 'Works in the grind cradle of the machines'; Works With list"}
      ]
    },
    {
      "id": "gb-compat-54mm",
      "variantId": "sea201-gb",
      "statement": "Sage UK describes the funnel as 'Compatible with Sage 54mm portafilters' that 'Works in the grind cradle of the machines'. Its Works With list names the Barista Touch (BES880), Barista Pro (BES878), Bambino (BES450) and 'Baratza Encore ESP x the Bambino Plus - BEP500', and no Sage standalone grinder.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "sage-gb-funnel", "locator": "Description: 'Compatible with Sage 54mm portafilters.'; 'Works in the grind cradle of the machines'; Works With list"}
      ]
    },
    {
      "id": "support-not-for-standalone-grinders",
      "variantId": "bea201-us",
      "statement": "On Best Buy's US Q&A, asked whether the funnel works on the Smart Grinder Pro, an answer labelled Breville Consumer Support says: 'It is not compatible with the stand-alone grinders. It is compatible with Breville 54mm portafilters (BES870, BES878, BES880).'",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "bestbuy-us-funnel-qa", "locator": "Question by Tina (about 1 year ago), 'Does this work on the Breville Smart Pro grinder'; Breville Consumer Support answer"}
      ],
      "note": "Hosted on a retailer page, so recorded as merchant, but the answer is attributed to Breville Consumer Support. It gives no reason."
    },
    {
      "id": "support-bambino-yes",
      "variantId": "bea201-us",
      "statement": "On the same Best Buy Q&A, Breville Consumer Support answers that the Dosing Funnel is compatible with the Bambino BES450.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "bestbuy-us-funnel-qa", "locator": "Question by Joe (about 1 year ago), 'Does the Breville dosing funnel fit the Bambino?'; answer 'Yes ... compatible with the Bambino™ BES450'"}
      ],
      "note": "This covers the funnel on the Bambino's 54 mm portafilter, not any grinder cradle."
    },
    {
      "id": "scg-listing-claims-sgp-activation",
      "statement": "Seattle Coffee Gear's listing says the funnel is 'Designed to fit Breville's 54mm portafilters' and will 'still retain the posts needed to activate Barista Express, Barista Pro, Barista Touch, and Smart Grinder Pro cradles.'",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "scg-funnel-listing", "locator": "Product description: 'still retain the posts needed to activate ... Smart Grinder Pro cradles'"}
      ],
      "note": "Retailer copy, not a manufacturer statement or test. It contradicts Breville support's answer (support-not-for-standalone-grinders)."
    },
    {
      "id": "owner-sgp-58-cradle-works",
      "statement": "A Seattle Coffee Gear reviewer (Pamela H.) who has had a Smart Grinder Pro 'for a few years' says the funnel fits the 54 mm portafilter of their Bambino Plus and 'rests perfectly using the 58mm portafilter cradle'. Their workflow is to grind, rake, tap and tamp, then remove the funnel.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "scg-funnel-reviews", "locator": "Review 'I am happy!' by Pamela H. (no date shown): 'it rests perfectly using the 58mm portafilter cradle'"}
      ],
      "note": "A single owner. They name the 58 mm cradle, not the 50–54 mm one that Breville pairs with a 54 mm portafilter. Don't assume it is a typo."
    },
    {
      "id": "owner-does-not-fit-grinder-unnamed",
      "statement": "Another Seattle Coffee Gear reviewer (El L.) says the funnel 'worked better than expected' but doesn't fit the grinder with the portafilter attached, though it keeps the grinder base clean.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "scg-funnel-reviews", "locator": "Review 'Breville dosing funnel' by El L. (no date shown)"}
      ],
      "note": "The reviewer doesn't name the grinder or machine, so this can't be scoped to the Smart Grinder Pro."
    },
    {
      "id": "owner-touch-impress-not-detected",
      "statement": "Two owners report that a Barista Touch Impress doesn't recognise the portafilter with the funnel attached: Odeques on Best Buy (Breville support replied the funnel is 'only for use with the Barista Express, Barista Pro and Barista Touch') and Robert B. on Seattle Coffee Gear ('Does not work with touch impress'), who also says the tamper is too large to fit with the funnel on.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "bestbuy-us-funnel-qa", "locator": "Question by Odeques (about 10 months ago) and Breville Consumer Support answer"},
        {"sourceId": "scg-funnel-reviews", "locator": "Review 'Does not work with touch impress' by Robert B. (no date shown)"}
      ],
      "note": "Both reports are about the Barista Touch Impress, not the Smart Grinder Pro. Breville US lists the Touch Impress (BES881) under Works With, and an older Best Buy support answer said 'Yes' for it, so Breville's own answers conflict for that machine."
    },
    {
      "id": "sgp-cradle-fit",
      "statement": "Whether Breville's Dosing Funnel can be used in the Smart Grinder Pro's portafilter cradle.",
      "status": "disputed",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "bestbuy-us-funnel-qa", "locator": "Breville Consumer Support: 'not compatible with the stand-alone grinders'"},
        {"sourceId": "breville-us-funnel", "locator": "Works With list names no standalone grinder"},
        {"sourceId": "scg-funnel-listing", "locator": "'retain the posts needed to activate ... Smart Grinder Pro cradles'"},
        {"sourceId": "scg-funnel-reviews", "locator": "Pamela H.: 'rests perfectly using the 58mm portafilter cradle'"}
      ],
      "note": "Breville support says it isn't compatible and Breville's pages don't list any standalone grinder. A retailer says it activates Smart Grinder Pro cradles, and one owner uses it in the 58 mm cradle. Nobody reports on the 50–54 mm cradle. Tell readers Breville doesn't support it, and that the START button works without the portafilter switch (see breville-smart-grinder-pro/start-button-or-portafilter-switch)."
    },
    {
      "id": "dimensions",
      "statement": "The funnel's outer diameter, height and weight.",
      "status": "unknown",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-us-funnel", "locator": "No dimensions listed"},
        {"sourceId": "sage-gb-funnel", "locator": "No dimensions listed"},
        {"sourceId": "breville-us-funnel-ib-b22", "locator": "pp. 1–2: pictorial only, no dimensions"}
      ],
      "note": "The manufacturer catalog marks diameter, dimensions and weight unknown after checking the US, AU and EU manuals and the US, AU and GB pages. Best Buy's AI-generated answer ('0.04 pounds') is not evidence."
    }
  ]
}
```
