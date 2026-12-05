# Oracle Jet (Breville / Sage)

Automated machine with a built-in grinder and auto milk, heated by a ThermoJet rather than boilers. Researched for the upgrade-from-Barista-Express decision, the aftermarket shower screen / portafilter fit question and the ageing-Oracle repair-or-replace decision.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle-jet",
  "name": "Oracle Jet",
  "category": "machines",
  "updatedAt": "2026-12-05",
  "variants": [
    {"id": "bes985-us", "markets": ["US"], "name": "Breville Oracle Jet", "brand": "Breville", "sku": "BES985"},
    {"id": "ses985-gb", "markets": ["GB"], "name": "Sage Oracle Jet", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes985", "url": "https://www.breville.com/en-us/product/bes985", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "sage-uk-bes985", "url": "https://prod-next.sageappliances.com/en-gb/product/bes985", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "breville-us-manual-e26", "url": "https://assets.breville.com/BES985/BES985_USCM_IB_E26.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-uk-manual-h26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/at/54sg69czwjx8m7pckbw9sgj/SES985_UK_UG2_H26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-naked-58", "url": "https://www.breville.com/en-us/product/bea304wlw0zna1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-naked-58", "url": "https://www.sageappliances.com/en-gb/product/sea304wlw0zeu1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-au-support-loosening", "url": "https://www.breville.com/en-au/support/article/ka0QU000002knkXYAQ", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-au-pesado-review", "url": "https://coffeenerd.com.au/blogs/news/pesado-hd-shower-screen-review-is-it-worth-it-for-your-breville", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-uk-which-pesado", "url": "https://uk.coffeenerd.com/blogs/news/which-pesado-hd-screen-is-right-for-you", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "pesado-jet-bundle", "url": "https://pesado585.com/products/breville-oracle-jet-58mm-extraction-bundle-mv-hd-high-diffusion-shower-screen-ep-basket-20g", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeeblog-oracle-review", "url": "https://coffeeblog.co.uk/sage-oracle-review/", "type": "professional-test", "accessedAt": "2026-12-05"}
  ],
  "claims": [
    {
      "id": "thermojet-not-boiler",
      "statement": "The Oracle Jet heats with a ThermoJet ('Digitally printed heating circuit'), not boilers.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "ThermoJet feature: 'Digitally printed heating circuit, up to 44.3% more energy efficient when compared to a Thermoblock heating system'"},
        {"sourceId": "sage-uk-bes985", "locator": "'ThermoJet® heating system' feature text"}
      ],
      "note": "Both pages give inconsistent efficiency figures (32% in the summary, 44.3% in the feature). Don't cite either."
    },
    {
      "id": "auto-grind-dose-tamp",
      "statement": "The Oracle Jet will 'Auto grind, dose & tamp' into a 'Professional 58 mm stainless steel portafilter' that 'holds a 22g dose'.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "'Auto grind, dose & tamp into the professional-style 58 mm portafilter'; 'Professional 58 mm stainless steel portafilter holds a 22g dose'"},
        {"sourceId": "sage-uk-bes985", "locator": "Same wording on the Sage UK page"}
      ]
    },
    {
      "id": "grinder-45-settings",
      "statement": "The Oracle Jet has a 'Fully-integrated high carbon hardened steel precision burr grinder with 45 grind settings', described as using Baratza European Precision Burrs.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "Grinder feature text and 'Auto grind, dose & tamp with Baratza European Precision Burrs'"},
        {"sourceId": "sage-uk-bes985", "locator": "Grinder feature text, '45 grind settings'"}
      ]
    },
    {
      "id": "auto-milq",
      "statement": "The Oracle Jet's Auto MilQ gives hands-free microfoam with settings for dairy, soy, almond and oat. The US page lists adjustable temperatures (104°F to 167°F) and 8 texture levels.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "Auto MilQ feature: 'Adjustable temperatures (104°F to 167°F) and 8 texture levels'"},
        {"sourceId": "sage-uk-bes985", "locator": "Auto MilQ: 'settings optimised for dairy, soy, almond and oat'"}
      ]
    },
    {
      "id": "simultaneous-brew-steam",
      "statement": "Whether the Oracle Jet can extract espresso and steam milk at the same time.",
      "status": "unknown",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "'Auto Queue': 'Seamlessly initiate the automatic steaming of your milk or extraction of your espresso'"}
      ],
      "note": "The page describes queued steps, not simultaneous operation, and doesn't say either way. The instruction booklet (SES985 EU UG8 C26) was not read. Update 2026-12-05: a hands-on review says the Jet can't do both at once; see no-simultaneous-brew-steam-review. No manufacturer source says so directly."
    },
    {
      "id": "no-simultaneous-brew-steam-review",
      "statement": "A hands-on review of the Oracle Jet and Oracle Dual Boiler lists the Jet's 'Slower workflow: you can't make espresso and steam milk simultaneously' and 'Faster ready time: seconds, not minutes, as it has on-demand thermojet heaters, not boilers'. It concludes that 'The real plus for the Oracle Dual Boiler is workflow, with the ability to pull shots and steam milk at the same time', and that the heating difference 'doesn't affect cup quality'.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "coffeeblog-oracle-review", "locator": "Hands-on review (milk drink timing on the Jet, auto dial-in shots): 'Sage Oracle Jet vs Sage Oracle Dual Boiler', 'Dual Boiler Vs Queuing' and 'Final Verdict' sections"}
      ],
      "note": "A reviewer's hands-on finding, not a manufacturer statement. The review's prices are UK RRP and are not recorded here."
    },
    {
      "id": "portafilter-lock-past-centre",
      "statement": "For espresso running out around the portafilter edge or the portafilter coming out during extraction, the Oracle Jet manual says to rotate the portafilter right 'until the handle is past the centre' and that 'Rotating past the centre will not damage the silicone seal'. It also lists grounds on the basket rim and wet basket rims or portafilter lugs as causes ('Wet surfaces reduce the friction required to hold the portafilter in place').",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 20, Troubleshooting: 'Espresso runs out around the edge of the portafilter and/or Portafilter comes out of the group head during an extraction'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 29, Troubleshooting: same row, 'past the centre'"}
      ]
    },
    {
      "id": "tamp-height-via-service",
      "statement": "The Oracle Jet manual gives no owner procedure for changing tamp height. Under 'Adjusting tamping height from the grind collar' it says: 'For tamper height adjustment reach out to customer service centre for instructions.'",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 17, 'ADJUSTING TAMPING HEIGHT FROM THE GRIND COLLAR'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 26, 'ADJUSTING TAMPING HEIGHT FROM THE GRIND COLLAR'"}
      ],
      "note": "The Oracle Dual Boiler manual, by contrast, prints owner steps (see breville-oracle-dual-boiler/tamp-height-adjust)."
    },
    {
      "id": "diffuser-plate-orientation",
      "variantId": "bes985-us",
      "statement": "The US Oracle Jet manual lists 'Water diffuser plate is not installed correctly' as a cause of water not flowing from the group head, with the fix 'Unscrew shower screen and ensure the water diffuser plate is facing the correct direction.'",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 20, Troubleshooting: 'Water does not flow from the group head'"}
      ],
      "note": "The GB manual (H26) 'Water does not flow' row on p. 29 lists empty tank, tank not locked and overheated pump, but not the diffuser plate. Other EU editions weren't checked."
    },
    {
      "id": "naked-58-us-works-with-jet",
      "variantId": "bes985-us",
      "statement": "Breville's US page for the Naked Portafilter 58mm says 'Compatible with 58mm Breville espresso machines' and lists 'the Oracle® Jet - BES985' under 'Works With', with the Oracle Dual Boiler (BES995), Dual Boiler (BES920) and Dynamic Duo (BEP920).",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-naked-58", "locator": "Details: 'Compatible with 58mm Breville espresso machines'; Works With: 'the Oracle® Jet - BES985'"}
      ],
      "note": "The page doesn't say whether a basket is included."
    },
    {
      "id": "naked-58-gb-jet-not-listed",
      "variantId": "ses985-gb",
      "statement": "Sage's UK page for the Naked Portafilter 58mm says 'Compatible with 58mm Sage espresso machines' but lists only 'the Oracle™ Dual Boiler - BES995' under 'Works With'. The Oracle Jet isn't named.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-naked-58", "locator": "Details: 'Compatible with 58mm Sage espresso machines'; Works With: one machine, BES995"}
      ],
      "note": "Not naming the Jet isn't a statement that it doesn't fit. The US page for the same part lists the Jet."
    },
    {
      "id": "mv-hd-not-jet",
      "statement": "Two Coffee Nerd retailer pages say the standard Pesado MV-HD shower screen set 'is not compatible with the Oracle Jet'. The UK page says it 'will not fit your machine due to a difference screw size' and that a Jet version is 'coming soon'. Both list the set as fitting the Dual Boiler (BES920), Oracle (BES980) and Oracle Touch (BES990).",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "coffeenerd-au-pesado-review", "locator": "'Important: the MV-HD is not compatible with the Oracle Jet'; verdict 'If you have an Oracle Jet, this upgrade is not suitable for your machine'"},
        {"sourceId": "coffeenerd-uk-which-pesado", "locator": "'Currently not compatible with: Oracle Jet'; 'this upgrade will not fit your machine due to a difference screw size'; 'this will be coming soon'"}
      ],
      "note": "Retailer statements, not Breville or Pesado. Some other retailer listings (search snippets only, not read) list the Jet as compatible."
    },
    {
      "id": "pesado-jet-kit",
      "statement": "Whether Pesado sells an Oracle Jet-specific shower screen kit with a different screw.",
      "status": "unknown",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "pesado-jet-bundle", "locator": "Not read: HTTP 429 on 2026-12-05"}
      ],
      "note": "Search snippets name a 'PSD-HD-BR58-JET' kit with a 'PSD-OJ-SCREW' compatibility screw and a 'Breville Oracle JET 58mm Extraction Bundle', but no Pesado page loaded (three 429 responses), so nothing is confirmed."
    },
    {
      "id": "breville-support-aftermarket-cause",
      "statement": "A Breville support article that says 'This can happen on any espresso machine' lists four causes: the portafilter wasn't locked in far enough, a worn grouphead seal, an overdosed basket (grounds expand and 'increase pressure against the shower screen'), and 'Using an incompatible aftermarket portafilter or grouphead seal'.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-au-support-loosening", "locator": "Cause list beginning 'This can happen on any espresso machine and is typically caused by one of the following'"}
      ],
      "note": "The page loaded without its problem heading and names no models, and the fetch returned no fixes. Use it only as Breville acknowledging aftermarket parts and overdosing as causes."
    }
  ]
}
```
