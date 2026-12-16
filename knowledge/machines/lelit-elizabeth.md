# Lelit Elizabeth PL92T

```json
{
  "schemaVersion": 1,
  "id": "lelit-elizabeth",
  "name": "Lelit Elizabeth PL92T",
  "category": "machines",
  "updatedAt": "2026-12-16",
  "variants": [
    {
      "id": "lelit-elizabeth-us",
      "markets": [
        "US"
      ],
      "name": "Lelit Elizabeth",
      "brand": "Lelit"
    },
    {
      "id": "lelit-elizabeth-gb",
      "markets": [
        "GB"
      ],
      "name": "Lelit Elizabeth",
      "brand": "Lelit"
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
      "accessedAt": "2026-12-16"
    },
    {
      "id": "manual-pl92t",
      "url": "https://cdn.shopify.com/s/files/1/0654/9015/7800/files/Elizabeth.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "guarantee-gb",
      "url": "https://www.lelit.com/en-gb/support/guarantee",
      "type": "manufacturer",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "warranty-us",
      "url": "https://www.lelit.com/en-us/support/warranty",
      "type": "manufacturer",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "coffeetime-3757",
      "url": "https://coffeetime.freeflarum.com/api/discussions/3757",
      "type": "owner-report",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "coffeetime-3760",
      "url": "https://coffeetime.freeflarum.com/api/posts?filter[discussion]=3760",
      "type": "owner-report",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "coffeetime-3489",
      "url": "https://coffeetime.freeflarum.com/api/posts?filter[discussion]=3489",
      "type": "owner-report",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "coffeetime-143",
      "url": "https://coffeetime.freeflarum.com/api/posts?filter[discussion]=143",
      "type": "owner-report",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "scg-elizabeth-guide",
      "url": "https://www.seattlecoffeegear.com/pages/product-resources/lelit-elizabeth-espresso-machine-product-guide",
      "type": "merchant",
      "accessedAt": "2026-12-16"
    },
    {
      "id": "manualslib-pl92t",
      "url": "https://www.manualslib.com/manual/3316004/Lelit-Pl92t.html?page=8",
      "type": "manufacturer",
      "accessedAt": "2026-12-16"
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
    },
    {
      "id": "manual-fast-shot-causes",
      "statement": "Lelit's Elizabeth PL92T user manual lists four causes for 'The coffee is dispensed too quickly and without cream': the grind is too coarse, the quantity of coffee is insufficient, the coffee has not been pressed enough, and the coffee is old or unsuitable. The fixes are to grind finer, increase the amount of coffee, press more firmly and replace the coffee.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "p. 26, '09. Solving the most common problems', item 2"
        }
      ],
      "note": "Older manual edition: its cover lists 12 kg and 31x27x38 cm, while the current GB technical sheet (PL92T-2G82) lists 15.3 kg and 32x38x38 cm. The troubleshooting table has no entry for bitter taste."
    },
    {
      "id": "manual-ideal-extraction",
      "statement": "The PL92T manual gives as ideal parameters for espresso: 7 ± 0.5 g of ground coffee, 25 seconds to brew 30 ml, 88/92 °C when brewing and 80 °C in the cup, and 8/10 bar pressure during extraction.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "p. 20, 'Coffee varieties', 'The ideal parameters to obtain this type of coffee are'"
        }
      ],
      "note": "Per single espresso (about 30 ml). The same manual suggests 7 g for one cup and 14 g for two (p. 14, F.2 note). Older manual edition, see manual-fast-shot-causes."
    },
    {
      "id": "manual-gauge-green-zone",
      "statement": "The PL92T manual says that to prepare a good espresso the coffee pump pressure gauge must be in the green zone while dispensing is in progress.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "p. 15, note after F.8"
        }
      ]
    },
    {
      "id": "manual-coffee-temp-range",
      "statement": "In the PL92T manual edition read, the coffee boiler temperature can be set from 80 °C to 110 °C. The programming menu lists seven parameters (coffee boiler temperature, steam boiler temperature, brewing time, pre-infusion, steam boiler on/off, Celsius/Fahrenheit, dose counter), and none of them is a temperature offset.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "pp. 17-18, '06. Programming menu parameters', items 1-7"
        }
      ],
      "note": "Older edition. Owners describe an advanced menu with an offset (EC) on current firmware, which this edition doesn't cover. See offset-default."
    },
    {
      "id": "manual-probe-alarms",
      "statement": "The PL92T manual lists coffee-boiler temperature probe faults as display alarms: 01 (probe in short circuit) and 02 (probe faulty or disconnected). Both disable all machine functions, and the manual says to contact the service center. It has no entry for a probe that reads incorrectly without an alarm.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "p. 27, '7 Alarms shown on the display', alarms 01 and 02"
        }
      ]
    },
    {
      "id": "offset-default",
      "statement": "The factory value and meaning of the Elizabeth's brew temperature offset (EC) on current firmware are not confirmed by a manufacturer source.",
      "status": "unknown",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manualslib-pl92t",
          "locator": "Not read: HTTP 403"
        },
        {
          "sourceId": "coffeetime-143",
          "locator": "post 14 (pierrox, 2024-04-08)"
        }
      ],
      "note": "The manual edition read (manual-pl92t) has no offset parameter. The manualslib.com copy that a search snippet shows with a factory settings page returned 403. On Coffee Time, owners cite EC values of 10 (DaveC), 8 and 12 (a Lelit Insider video), and none reports a measured offset (thread 143, posts 14-18). In thread 3760 (post 6), delta76 says the boiler defaults to about 10 °C above the group target. That is owner hearsay only."
    },
    {
      "id": "backflush-gauge-pressure",
      "statement": "The correct pressure gauge reading during a backflush with the blind filter is not stated by Lelit.",
      "status": "unknown",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "manual-pl92t",
          "locator": "pp. 24-25, 'Backflushing' steps a-j"
        },
        {
          "sourceId": "coffeetime-3489",
          "locator": "post 8 (ADMIR089, 2025-09-16)"
        }
      ],
      "note": "The manual's backflush steps give no gauge value. One owner asked whether 11 bar during a backflush is correct, and the thread holds no answer. The manual's 8/10 bar applies during extraction (manual-ideal-extraction). The catalog records pump pressure / OPV as unpublished in the technical sheets."
    },
    {
      "id": "owner-fast-bitter-thread",
      "variantId": "lelit-elizabeth-gb",
      "statement": "A UK owner (dontrok1) four days into an Elizabeth after a Bambino Plus reported shots that were burnt and bitter rather than sour: 18 g in, 36 g out, set to 93 °C, 14 s total including 3 s pre-infusion, on a DF54 with stock burrs and a medium-roast blend, with a very dry puck. They suspected the machine ran near 110 °C. Replies from jhf, dfk41, Tal, dndrich and Clodius said to grind (much) finer toward roughly 30-35 s, and Tal and Clodius also questioned the beans (Tal: burnt flavour associated with stale coffee). delta76 said the boiler runs about 10 °C above the group target and suggested trying 90 °C. The owner did not report back.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "coffeetime-3757",
          "locator": "post 1 (dontrok1, 2026-05-17)"
        },
        {
          "sourceId": "coffeetime-3760",
          "locator": "posts 1-14 (2026-05-19 to 2026-05-25); grind replies in posts 2, 4, 5, 7, 13; offset in post 6"
        }
      ],
      "note": "One owner, two copies of the same question. Post 3 of thread 3760 wasn't in the API output."
    },
    {
      "id": "owner-bitter-after-good-days",
      "variantId": "lelit-elizabeth-gb",
      "statement": "A different owner (ADMIR089) of a new Elizabeth PL92T reported very good shots for 2-3 days at factory settings (LCC 94-95 °C, firmware TR1). From day 4-5 the shots turned very bitter with nothing changed, at 20, 25 and 30 s and at 85-93 °C, with no visible channelling on a bottomless portafilter. They used beans from a local roaster, a medium-to-dark 80/20 Arabica-Robusta blend, and asked whether a faulty sensor could be the cause. Replies asked about roast level, bean age (Clodius: 7-30 days from roast, try other medium single origins), storage, and resetting the machine. No reply diagnosed a sensor fault.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "coffeetime-3489",
          "locator": "posts 1-8 (2025-09-15 to 2025-09-16)"
        }
      ],
      "note": "The owner never reported a resolution in the posts read."
    },
    {
      "id": "owner-brew-boiler-swing-factory",
      "statement": "One owner (JGW911) who enabled the TR01 setting to show actual boiler temperatures reported the brew boiler dropping to about 80 °C after drawing water and overshooting to about 97 °C before settling at the 90 °C target under factory settings. They said the machine 'seems much better behaved' after applying the advanced settings from the forum admin's videos.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "coffeetime-143",
          "locator": "post 20 (JGW911, 2025-07-25)"
        }
      ],
      "note": "A single owner report of a display reading, not a measurement at the group."
    },
    {
      "id": "guarantee-gb-claim-route",
      "variantId": "lelit-elizabeth-gb",
      "statement": "In Great Britain Lelit gives a voluntary 2-year manufacturer guarantee from original purchase. Claims go to Lelit Customer Support directly and are not available through retailers. Lelit repairs or replaces at its discretion and gives no refunds. A Dead on Arrival claim must be made within 30 calendar days of delivery. The guarantee doesn't affect the buyer's statutory remedies from the seller.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "guarantee-gb",
          "locator": "Sections 1, 3, 7 and 8 (catalog copy retrieved 2026-11-28, 'Updated: August 20, 2026')"
        }
      ]
    },
    {
      "id": "warranty-us-claim-route",
      "variantId": "lelit-elizabeth-us",
      "statement": "In the US, LELIT gives a 12-month limited warranty from purchase. To claim, the owner contacts LELIT Consumer Support with proof of purchase (a retailer receipt showing model, payment and date).",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "warranty-us",
          "locator": "Terms of Warranty Coverage, item 1; 'WARRANTY CLAIM PROCESS' (catalog copy retrieved 2026-11-28)"
        }
      ]
    },
    {
      "id": "merchant-scg-dial-in",
      "statement": "Seattle Coffee Gear's Elizabeth guide says a shot under 25 seconds will typically be under-extracted and taste sour or thin, a shot over 35 seconds calls for a coarser grind, and the manometer should be the primary dialling-in tool alongside shot time and taste.",
      "status": "supported",
      "verifiedAt": "2026-12-16",
      "evidence": [
        {
          "sourceId": "scg-elizabeth-guide",
          "locator": "Dialing in section"
        }
      ],
      "note": "Retailer guide. It doesn't address bitterness or an offset."
    }
  ]
}
```
