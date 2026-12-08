# Oracle Touch (Breville / Sage)

Discontinued dual-boiler Oracle with a touchscreen (BES990). Researched for the ageing-Oracle repair-or-replace decision and the working-Oracle upgrade decision.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle-touch",
  "name": "Oracle Touch",
  "category": "machines",
  "updatedAt": "2026-12-08",
  "variants": [
    {"id": "bes990-us", "markets": ["US"], "name": "Breville Oracle Touch", "brand": "Breville"},
    {"id": "ses990-gb", "markets": ["GB"], "name": "Sage Oracle Touch", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes990", "url": "https://www.breville.com/en-us/product/bes990", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-bes990", "url": "https://www.sageappliances.com/en-gb/product/bes990", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-manual-2021", "url": "https://assets.sageappliances.com/BES990/SES990_UK_IB_2021.pdf", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "breville-us-manual-v26", "url": "https://assets.breville.com/BES990/BES990_USCM_IB_V26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "sage-gb-guarantee", "url": "https://www.sageappliances.com/en-gb/support/guarantee", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-warranty", "url": "https://www.breville.com/en-us/support/warranty", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "coffeeblog-oracle-review", "url": "https://coffeeblog.co.uk/sage-oracle-review/", "type": "professional-test", "accessedAt": "2026-12-05"},
    {"id": "productreview-au-bes990", "url": "https://www.productreview.com.au/listings/breville-the-oracle-touch-bes990bss-brushed-stainless-steel", "type": "owner-report", "accessedAt": "2026-12-05"},
    {"id": "mse-oracle-touch-repair", "url": "https://forums.moneysavingexpert.com/discussion/6539273/out-of-manufacturer-warranty-sage-oracle-coffee-machine-do-i-have-rights-for-no-cost-repair", "type": "owner-report", "accessedAt": "2026-12-05"},
    {"id": "fixmycoffeemachine-oracle-touch", "url": "https://fixmycoffeemachine.com/machines/sage/oracle-touch/", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "tomscoffeecorner-odb-review", "url": "https://tomscoffeecorner.com/sage-breville-oracle-dual-boiler-review/", "type": "professional-test", "accessedAt": "2026-12-08"}
  ],
  "claims": [
    {
      "id": "discontinued-us-gb",
      "statement": "Breville's US page and Sage's UK page for the Oracle Touch (BES990) mark the model as discontinued. A hands-on review of the current range says Sage 'discontinued the original Oracle & Oracle Touch' and that 'The range is now Oracle Jet and the Oracle Dual Boiler.'",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-bes990", "locator": "Discontinued model notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"},
        {"sourceId": "sage-gb-bes990", "locator": "Discontinued model notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"},
        {"sourceId": "coffeeblog-oracle-review", "locator": "'Oracle Line-Up Update' section and Q&A: 'The range is now Oracle Jet and the Oracle Dual Boiler'"}
      ],
      "note": "Sage still lists the BES990 as current in some EU markets (DE, FR, IT, ES, NL, BE, SE, PL) and Breville in AU/NZ, per the catalog."
    },
    {
      "id": "operation-error-contact-service",
      "statement": "For an 'Operation Error' message on the touch screen, the Oracle Touch manual gives the cause 'A major fault has occurred and machine cannot operate' and the only action 'Contact Sage Customer Service' (US: 'Contact Breville Consumer Support').",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-2021", "locator": "p. 24, Troubleshooting: 'Operation Error message on the touch screen'"},
        {"sourceId": "breville-us-manual-v26", "locator": "p. 26, Troubleshooting: 'Operation Error'"}
      ]
    },
    {
      "id": "on-but-wont-operate",
      "statement": "For 'The machine is On but won't operate' and for 'Steam pouring out of group head', the Oracle Touch manual says: 'Turn machine off. Wait for 60 minutes and turn machine back on.' If the problem persists, call customer service.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-2021", "locator": "p. 25, Troubleshooting: 'The machine is On but won't operate'; 'Steam pouring out of group head'"},
        {"sourceId": "breville-us-manual-v26", "locator": "p. 27, Troubleshooting: same two rows, 'call Breville Consumer Support'"}
      ]
    },
    {
      "id": "water-type-wet-steam",
      "statement": "For 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks', the Oracle Touch manual gives the cause as using highly filtered, demineralised or distilled water, recommends cold, filtered water, and says to contact customer service only if the problem persists.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-2021", "locator": "p. 24, Troubleshooting: 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks'"},
        {"sourceId": "breville-us-manual-v26", "locator": "p. 26, Troubleshooting: same row"}
      ]
    },
    {
      "id": "no-steam-descale-gb",
      "variantId": "ses990-gb",
      "statement": "The UK Oracle Touch manual's 'No steam or hot water' and 'No steam' rows add 'You may have a blockage in scale. Please run the descale process.' alongside checking the machine is up to temperature and cleaning a blocked steam wand.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-2021", "locator": "p. 25, Troubleshooting: 'No steam or hot water'; 'No steam'"}
      ],
      "note": "The US V26 manual (p. 27) has the same rows without the descale line. Other editions not checked."
    },
    {
      "id": "no-row-for-tripping-or-buzz",
      "statement": "Neither the UK (2021) nor the US (V26) Oracle Touch troubleshooting table has a row for the machine tripping the power, overheating at switch-on, or a buzzing or growling noise. The only noise row is the grinder: 'Grinder Motor starts but operates with a loud clicking noise', caused by a foreign item, a blocked chute or moisture.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-2021", "locator": "pp. 23–25, Troubleshooting table; noise row on p. 23"},
        {"sourceId": "breville-us-manual-v26", "locator": "pp. 25–27, Troubleshooting table; noise row on p. 25"}
      ],
      "note": "An absence in the manual: these faults have no owner fix published by the manufacturer."
    },
    {
      "id": "sage-uk-guarantee",
      "variantId": "ses990-gb",
      "statement": "Sage's UK guarantee page says the guarantee 'applies for 2 years from the date of original purchase' unless stated otherwise, is 'granted only to the first end-consumer', excludes 'Consumable and removable parts, including but not limited to seals, filters', and is 'provided in addition to your statutory consumer rights': 'You are entitled by law to remedies from the seller free of charge in the event of a lack of conformity.' It publishes no out-of-guarantee repair charges.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-guarantee", "locator": "Guarantee period, coverage, exclusions and statutory rights sections; quoted phrases"}
      ]
    },
    {
      "id": "breville-us-out-of-warranty",
      "variantId": "bes990-us",
      "statement": "Breville's US warranty page says that once the warranty period has expired, 'consumers may still buy replacement parts or have products repaired by one of Breville's authorized servicers' and to 'contact Breville for further information'. It lists no out-of-warranty fees and points to the product page for warranty length.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "Out-of-warranty paragraph: 'In the event the warranty period for a product has expired'"}
      ]
    },
    {
      "id": "owner-au-overheat-trip-quotes",
      "statement": "Australian Oracle Touch owners on ProductReview report, in their own words: 'overheating and tripping the safety switch each time it is turned on' and a quote of 'another $1,229 to repair it again' (Sylvia lika, about 2 months before 2026-12-05); 'the actual casing is melting due to the heat' with 'a $900 quote' (A R., about 9 months); a first repair under warranty, then '$325 to $375 for the repair', then a '4th time quoted $990 which we refused' (Chajana, about 2 years); 'started tripping out my circuit breakers' (Ballz, about 3 years); power tripping from a boiler leak (Christine); 'electronics being damaged due to the steam' and 'about $1200 in repairs' (Moo); and a steam leak with corrosion after which 'Breville didn't offer any options other than disposing of the machine' (Col H).",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "productreview-au-bes990", "locator": "Reviews by Sylvia lika, A R., Chajana, Ballz, Christine, Moo, Col H; quoted phrases"}
      ],
      "note": "Australian Breville machines; amounts are AUD as shown on the page (one reviewer, Kathryn, quotes '$555 (USD)'). Dates are relative on the page. Owner reports, not a fault rate, and not evidence of UK or US repair prices."
    },
    {
      "id": "owner-uk-sage-repair-216",
      "variantId": "ses990-gb",
      "statement": "A UK owner (jpmbosco, 5 July 2024) says their Sage Oracle Touch, bought new 2 years 9 months earlier, 'went faulty' and Sage repaired it for £216. Replies said a Consumer Rights Act claim 'would have to be against the retailer', not Sage, and suggested a Section 75 claim where a credit card was used.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "mse-oracle-touch-repair", "locator": "Original post jpmbosco 5 July 2024 2:31PM; replies Mark_d 2:43PM, TadleyBaggie 4:57PM"}
      ],
      "note": "The fault isn't described. Forum replies are not legal advice."
    },
    {
      "id": "repairer-says-worth-it",
      "statement": "A UK independent repairer's Oracle Touch page answers whether repair is worth it with 'In most cases, absolutely', publishes no prices, says 'if we can't repair your machine, we don't charge you for the repair', gives a 100-day repair warranty, and lists its most common Oracle Touch repairs as controls and electronics 34%, pressure and internal water system 26%, heating and steam 18%, grinder and tamping 12%, water system 10%.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "fixmycoffeemachine-oracle-touch", "locator": "'Is it worth repairing' answer; repair breakdown percentages; no-fix-no-fee and 100-day warranty text"}
      ],
      "note": "A repairer with an interest in the answer; its percentages are its own records, not a measured failure rate."
    },
    {
      "id": "features-grind-dial-simultaneous",
      "statement": "The Oracle Touch manual's features page lists hands-free automatic grind, dose and tamp; a 'Grind size dial' ('Adjustable grind settings from fine to coarse'); 'Precision conical burrs'; automatic hands-free milk texturing; 'Simultaneous coffee & steam' from two stainless steel boilers dedicated to espresso and steam; dual pumps; electronic PID temperature control; low-pressure pre-infusion; programmable shot temperature; and Auto Off 'from 0.5 to 8 hours'.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-v26", "locator": "p. 10, 'Oracle Touch Features': 'GRIND SIZE DIAL', 'PRECISION CONICAL BURRS', 'SIMULTANEOUS COFFEE & STEAM', 'Dual Pumps', 'Auto Off'"},
        {"sourceId": "sage-gb-manual-2021", "locator": "p. 9, Features: 'GRIND SIZE DIAL', 'SIMULTANEOUS COFFEE & STEAM', 'Dual Pumps'"}
      ],
      "note": "The auto-off range was read in the US book only."
    },
    {
      "id": "burrs-vs-new-oracles",
      "statement": "Whether the Oracle Touch's grinder burrs are the same as the Baratza burrs used in the Oracle Jet and Oracle Dual Boiler, and whether the newer grinder gives a better cup.",
      "status": "unknown",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-v26", "locator": "p. 10, 'PRECISION CONICAL BURRS' (no burr maker or size named)"},
        {"sourceId": "tomscoffeecorner-odb-review", "locator": "Grinder section: Jet and Dual Boiler 'share the same Baratza burrs'; no comparison with the Touch"}
      ],
      "note": "No manufacturer or test source read compares the Touch's burrs or grind quality with the newer Oracles. Don't claim the new grinder is better or the same."
    }
  ]
}
```
