# Oracle (original, Breville / Sage)

The original dual-boiler Oracle (BES980), now discontinued. Researched for the ageing-Oracle repair-or-replace decision.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle",
  "name": "Oracle",
  "category": "machines",
  "updatedAt": "2026-12-05",
  "variants": [
    {"id": "bes980-us", "markets": ["US"], "name": "Breville Oracle", "brand": "Breville"},
    {"id": "ses980-gb", "markets": ["GB"], "name": "Sage Oracle", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes980", "url": "https://www.breville.com/en-us/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-bes980", "url": "https://www.sageappliances.com/en-gb/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-manual-a25", "url": "https://assets.sageappliances.com/BES980/Documents/SES980_UK_UG2_A25_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-manual-aa26", "url": "https://assets.breville.com/BES980/BES980_USCM_IB_AA26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-guarantee", "url": "https://www.sageappliances.com/en-gb/support/guarantee", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-warranty", "url": "https://www.breville.com/en-us/support/warranty", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "singletrack-oracle-steam", "url": "https://singletrackworld.com/forum/off-topic/sage-oracle-steam-wand-problem/", "type": "owner-report", "accessedAt": "2026-12-05"}
  ],
  "claims": [
    {
      "id": "discontinued-us-gb",
      "statement": "Breville's US page and Sage's UK page for the original Oracle (BES980) mark the model as discontinued.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-bes980", "locator": "'This model has been discontinued' notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"},
        {"sourceId": "sage-gb-bes980", "locator": "Discontinued model notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"}
      ]
    },
    {
      "id": "overheat-message-is-grinder",
      "statement": "On the original Oracle, the 'Overheat Please Wait' alert 'Indicates if the grinder is used excessively and needs time to cool'. The US manual adds that auto grind, dose and tamp can't be used meanwhile and 3 beeps sound if you try.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 18, Alerts: 'Overheat Please Wait'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 27, Alerts: 'Overheat Please Wait'"}
      ],
      "note": "This alert is about the grinder, not the machine overheating or tripping the power."
    },
    {
      "id": "err-contact-service",
      "statement": "For an 'ERR' error message on the LCD, the original Oracle manual says a major fault has occurred and the machine cannot operate, and the only action is to contact Sage Customer Service Centre (US: Breville Consumer Support).",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 25, Troubleshooting: 'ERR error message on LCD'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 41, Troubleshooting: 'ERR error message' ('A fault has occured')"}
      ]
    },
    {
      "id": "on-but-ceases-or-steam-from-group",
      "statement": "For 'The machine is On but ceases to operate' and 'Steam pouring out of group head', the original Oracle manual says: 'Turn machine off. Wait for 60 minutes and turn machine back on.' If the problem persists, call customer service.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 26, Troubleshooting: both rows"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 42, Troubleshooting: both rows"}
      ]
    },
    {
      "id": "water-type-wet-steam",
      "statement": "For 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks', the original Oracle manual blames highly filtered, demineralised or distilled water, recommends cold, filtered water, and says to contact customer service if the problem persists.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 25, Troubleshooting: 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 41, Troubleshooting: same row"}
      ]
    },
    {
      "id": "no-row-for-tripping-or-buzz",
      "statement": "Neither the UK (A25) nor the US (AA26) original Oracle troubleshooting table has a row for tripping the power or a buzzing noise from the steam boiler at switch-on. The only noise row is the grinder: 'Motor starts but operates with a loud racket noise', caused by a foreign item, a blocked chute or moisture.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "pp. 24–26, Troubleshooting table; noise row on p. 24"},
        {"sourceId": "breville-us-manual-aa26", "locator": "pp. 40–42, Troubleshooting table; noise row on p. 40"}
      ],
      "note": "An absence in the manual: these faults have no owner fix published by the manufacturer."
    },
    {
      "id": "sage-uk-guarantee",
      "variantId": "ses980-gb",
      "statement": "Sage's UK guarantee page says the guarantee 'applies for 2 years from the date of original purchase' unless stated otherwise, is 'granted only to the first end-consumer', excludes consumable parts such as seals, and is 'provided in addition to your statutory consumer rights', with remedies 'from the seller free of charge in the event of a lack of conformity'. It publishes no out-of-guarantee repair charges.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-guarantee", "locator": "Guarantee period, coverage, exclusions and statutory rights sections"}
      ]
    },
    {
      "id": "breville-us-out-of-warranty",
      "variantId": "bes980-us",
      "statement": "Breville's US warranty page says that after the warranty expires 'consumers may still buy replacement parts or have products repaired by one of Breville's authorized servicers', and to contact Breville for details. It lists no fees.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "Out-of-warranty paragraph"}
      ]
    },
    {
      "id": "owner-uk-steam-noise-8yr",
      "variantId": "ses980-gb",
      "statement": "A UK owner (easily, 16 Sept 2026) says their roughly 8-year-old original Oracle's 'steam boiler is making a nasty noise as soon as the machine is turned on'. The noise stops when the steam wand is raised. Later the espresso 'seems like there's not enough pressure to form a proper puck'. Unplugging, a filter change, a cleaning cycle and descaling didn't help, and they weighed a DIY valve swap against booking a Sage repair. One reply (somafunk) says it 'Sounds suspiciously like' a 'faulty steam/solenoid valve that was easy enough to replace'. Another (FunkyDunc) says Sage replaced a steam wand on their Oracle for 'about £225', and that they sold it on eBay and bought a La Marzocco machine and a Niche Zero grinder.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "singletrack-oracle-steam", "locator": "Posts by easily 16/09/2026 8:53pm and 17/09/2026 11:49am, 8:35pm; somafunk 16/09/2026 9:22pm; FunkyDunc 16/09/2026 9:09pm"}
      ],
      "note": "Owner reports on a general-interest forum; the valve diagnosis is a reply's guess, not confirmed by a repair."
    }
  ]
}
```
