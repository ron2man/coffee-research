# Oracle Jet (Breville / Sage)

Automated machine with a built-in grinder and auto milk, heated by a ThermoJet rather than boilers. Researched for the upgrade-from-Barista-Express decision, the aftermarket shower screen / portafilter fit question, the ageing-Oracle repair-or-replace decision, the working-Oracle upgrade decision and the single-basket dial-in question.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle-jet",
  "name": "Oracle Jet",
  "category": "machines",
  "updatedAt": "2026-12-09",
  "variants": [
    {"id": "bes985-us", "markets": ["US"], "name": "Breville Oracle Jet", "brand": "Breville", "sku": "BES985"},
    {"id": "ses985-gb", "markets": ["GB"], "name": "Sage Oracle Jet", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes985", "url": "https://www.breville.com/en-us/product/bes985", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "sage-uk-bes985", "url": "https://prod-next.sageappliances.com/en-gb/product/bes985", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "breville-us-manual-e26", "url": "https://assets.breville.com/BES985/BES985_USCM_IB_E26.pdf", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "sage-uk-manual-h26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/at/54sg69czwjx8m7pckbw9sgj/SES985_UK_UG2_H26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "sage-eu-manual-f26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/at/tqm654snz6xgqs5nj8thx9b/SES985_EU_UG8_F26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-09"},
    {"id": "breville-us-naked-58", "url": "https://www.breville.com/en-us/product/bea304wlw0zna1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-naked-58", "url": "https://www.sageappliances.com/en-gb/product/sea304wlw0zeu1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-au-support-loosening", "url": "https://www.breville.com/en-au/support/article/ka0QU000002knkXYAQ", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-au-pesado-review", "url": "https://coffeenerd.com.au/blogs/news/pesado-hd-shower-screen-review-is-it-worth-it-for-your-breville", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-uk-which-pesado", "url": "https://uk.coffeenerd.com/blogs/news/which-pesado-hd-screen-is-right-for-you", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "pesado-jet-bundle", "url": "https://pesado585.com/products/breville-oracle-jet-58mm-extraction-bundle-mv-hd-high-diffusion-shower-screen-ep-basket-20g", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeeblog-oracle-review", "url": "https://coffeeblog.co.uk/sage-oracle-review/", "type": "professional-test", "accessedAt": "2026-12-08"},
    {"id": "tomscoffeecorner-jet-review", "url": "https://tomscoffeecorner.com/breville-oracle-jet-review/", "type": "professional-test", "accessedAt": "2026-12-09"}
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
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-bes985", "locator": "'Auto Queue': 'Seamlessly initiate the automatic steaming of your milk or extraction of your espresso'"}
      ],
      "note": "The page describes queued steps, not simultaneous operation, and doesn't say either way. Update 2026-12-05: a hands-on review says the Jet can't do both at once; see no-simultaneous-brew-steam-review. Update 2026-12-08: the US (E26) and UK (H26) manuals, p. 10, describe Auto Queue as sequencing one step after the other (see auto-queue-sequential) but still don't state outright that simultaneous operation is impossible."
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
    },
    {
      "id": "auto-queue-sequential",
      "statement": "The Oracle Jet manual describes 'Auto Queue' as a feature that 'allows to sequence the next function during selected milk based drinks': 'Brew coffee first and queue milk texturing' or 'Texture milk first and queue coffee brewing.'",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 10, Features: 'AUTO QUEUE'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 10, Features: 'AUTO QUEUE'"}
      ],
      "note": "The manual describes sequencing, one step after the other. Read together with no-simultaneous-brew-steam-review for the 'can't do both at once' point."
    },
    {
      "id": "thermojet-ready-seconds",
      "statement": "The Oracle Jet manual says the ThermoJet heating system is 'Ready to go in seconds', and that the ThermoJet heated group head 'can be customised in +/- 1 degree' increments (Fahrenheit in the US book, Celsius in the UK book). It lists PID temperature control.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 10, Features: 'THERMOJET HEATING SYSTEM', 'THERMOJET HEATED GROUP HEAD', 'PID TEMPERATURE CONTROL'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 10, Features: same headings"}
      ]
    },
    {
      "id": "barista-guidance-manual-grind",
      "statement": "On the Oracle Jet, 'Barista Guidance' detects an over- or under-extracted shot and 'helps you adjust the grind size to achieve a more ideal pour'. A hands-on review says 'It tells you what to change the grind size to, but it doesn't do it for you'.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 10, Features: 'BARISTA GUIDANCE'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 10, Features: 'BARISTA GUIDANCE'"},
        {"sourceId": "coffeeblog-oracle-review", "locator": "Hands-on review, Barista Guidance passage: 'It tells you what to change the grind size to, but it doesn't do it for you'"}
      ],
      "note": "Contrast with the Oracle Dual Boiler's Auto Dial-In, which changes the grind itself (breville-oracle-dual-boiler/auto-dial-in-motorised-grind)."
    },
    {
      "id": "grinder-burr-description",
      "statement": "The UK Oracle Jet manual describes a 'Fully-integrated hardened 40mm Baratza European precision burr grinder'. The US manual says 'Fully-integrated hardened precision conical burr grinder' without the size or the Baratza name. Both say it grinds, doses and tamps 22 grams into the 58mm portafilter.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 10, Features: 'AUTO GRIND DOSE & TAMP'"},
        {"sourceId": "breville-us-manual-e26", "locator": "p. 10, Features: 'AUTO GRIND DOSE & TAMP'"}
      ],
      "note": "The US product page (grinder-45-settings) does name Baratza European Precision Burrs."
    },
    {
      "id": "cold-coffee-modes",
      "statement": "The Oracle Jet manual lists 'Cold Brew' and 'Cold Espresso' features under 'Cold Coffee' (extraction at lower temperature).",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 10, Features: 'COLD COFFEE'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 10, Features: 'COLD COFFEE'"}
      ]
    },
    {
      "id": "review-hot-water-splash",
      "statement": "A hands-on review says of the Oracle Jet's hot water outlet: 'The force of this small jet of water creates a splash', and suggests making an Americano 'with water first; you'll still get splashes, but only hot water, not coffee.'",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "coffeeblog-oracle-review", "locator": "Hands-on review, hot water / Americano passage: 'The force of this small jet of water creates a splash'"}
      ],
      "note": "One reviewer's experience. An Australian owner in an idea-stage OzBargain thread also asked about Jet splashing with Americanos (not recorded as a claim)."
    },
    {
      "id": "baskets-in-box",
      "statement": "The Oracle Jet comes with a 'Single wall 1 Cup filter basket' and a 'Single wall 2 Cup filter basket'. The manual notes that the 2 Cup basket 'comes installed in the portafilter'.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 9, Components: items 11 and 12, footnote '* Single wall 2 cup filter basket comes installed in the portafilter'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 9, Components: items 11 and 12, same footnote"}
      ],
      "note": "Neither manual lists a dual-wall (pressurised) basket. A Seattle Coffee Gear guide says the 1 cup basket is pre-installed, which conflicts with both manuals."
    },
    {
      "id": "drink-settings-no-basket",
      "statement": "The Oracle Jet manual's Drink Settings list three items: 'Barista Guidance - Switch on for grind size recommendations during your extractions', 'Brew control settings - Switch between time or volumetric based brew output', and 'Temperature settings'. No basket-size or dose setting is listed.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 12, Guide and Settings: 'Drink Settings'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 23, Guide and Settings: 'Drink Settings'"}
      ],
      "note": "This is what the printed manuals list. A firmware update could add settings that aren't printed. The on-screen menu wasn't checked."
    },
    {
      "id": "shot-size-assumed-basket",
      "variantId": "ses985-gb",
      "statement": "The UK Oracle Jet manual's espresso range table ('ESPRESSO: HOT & COLD', 15 to 120 g in 1 g steps; 'SHOT SIZE GUIDE = Single = 30 g | Double = 45 g | Lungo = 70 g') gives an 'Assumed Basket' for each brew size: Ristretto (1:2.25, 22.5 g output, range 15-24 g) and Single (1:3, 30 g, range 25-32 g) assume the Single basket. Single+ (1:1.7, 35 g), Double (1:2.1, 45 g), Double+ (55 g), Lungo (70 g) and Lungo+ (90 g) assume the Double basket.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 19, 'RANGE TABLE', 'ESPRESSO: HOT & COLD' g table"},
        {"sourceId": "sage-eu-manual-f26", "locator": "p. 18, same 'RANGE TABLE' with 'Assumed Basket' column"}
      ],
      "note": "In the UK manual the table follows the Precision Scale Duo brew-by-weight pages (pp. 12-18), so it may describe brew-by-weight output targets. The US manual (E26, English pages 1-24) has no equivalent table, so it's unconfirmed whether US firmware uses the same sizes and basket assumptions."
    },
    {
      "id": "volumetric-dose-to-fan-review",
      "statement": "A hands-on review says the Oracle Jet's baskets 'are filled volumetrically, until the grounds reach the spinning tamper fan'. 'Once enough resistance is felt, the grinder stops, and the tamper fan polishes the puck.' Out of the box it was 'calibrated to make 22 gram pucks for the larger basket' and '12 gram pucks for the smaller basket'. After the reviewer adjusted the tamper fan depth, the dose went 'from 22 to 20 gram pucks'.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "tomscoffeecorner-jet-review", "locator": "Hands-on review, dose weighed per basket: 'How does the Auto Puck-Prep work?' and 'Setting the Dose' sections"}
      ],
      "note": "One reviewer's unit. Breville's manuals give only the 22 g figure. The UK size table's Single ratio (1:3 for 30 g) implies about 10 g. Tamp depth is a customer-service adjustment per the manual (tamp-height-via-service)."
    },
    {
      "id": "grind-number-direction",
      "statement": "The Oracle Jet manual's troubleshooting says that for 'Espresso flows out too quickly' (coffee ground too coarsely) you 'Adjust the grind size to a lower number to make the grind size slightly finer'. For 'Espresso only drips from the portafilter spouts, restricted flow' (ground too finely) you adjust 'to a higher number to make the grind size slightly coarser'.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 21, Troubleshooting: 'Espresso only drips…' and 'Espresso flows out too quickly'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 30, Troubleshooting: same rows"}
      ]
    },
    {
      "id": "tamping-fan-seating",
      "statement": "The Oracle Jet manual lists 'Tamping fan was removed for cleaning and not replaced' as the cause of 'Portafilter overfills' and of the grinder running continuously, with the fix 'Check that the tamping fan is properly assembled, in position, and mounted correctly to the drive shaft.' It says to stop auto grind, dose & tamp by rotating the portafilter to the left.",
      "status": "supported",
      "verifiedAt": "2026-12-09",
      "evidence": [
        {"sourceId": "breville-us-manual-e26", "locator": "p. 19, Troubleshooting: 'Portafilter overfills', 'Grinder Emergency stop', 'Grinder running continuously'"},
        {"sourceId": "sage-uk-manual-h26", "locator": "p. 28, Troubleshooting: same rows"}
      ],
      "note": "The manuals don't mention a wavy or uneven tamp surface."
    }
  ]
}
```
