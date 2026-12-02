# Sage Bambino

UK brushed stainless steel variant, plus the US Breville Bambino. No-flow and slow-drip diagnosis claims come from the US M26 and UK G21 booklets.

```json
{
  "schemaVersion": 1,
  "id": "sage-bambino",
  "name": "Sage Bambino",
  "category": "machines",
  "updatedAt": "2026-12-02",
  "variants": [
    {
      "id": "ses450bss4guk1",
      "sku": "SES450BSS4GUK1",
      "markets": [
        "GB"
      ],
      "name": "Sage Bambino",
      "brand": "Sage"
    },
    {
      "id": "bes450bss1bus1",
      "markets": [
        "US"
      ],
      "sku": "BES450BSS1BUS1",
      "name": "Breville Bambino",
      "brand": "Breville"
    }
  ],
  "sources": [
    {
      "id": "sage-gb-product",
      "url": "https://www.sageappliances.com/en-gb/product/bes450?sku=SES450BSS4GUK1",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-bambino",
      "url": "https://www.breville.com/en-us/product/bes450?sku=BES450BSS1BUS1",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-bambino-manual",
      "url": "https://assets.breville.com/BES450/BES450_USCM_IB_M26_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "sage-gb-bambino-manual-g21",
      "url": "https://assets.sageappliances.com/BES450/SES450_UK_UG1_G21_FA_WEB.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-02"
    },
    {
      "id": "breville-us-bambino-shower-screen-tutorial",
      "url": "https://breville.com/inspiration/en-us/tutorials/the-bambino/cleaning-guides/how-to-clean-the-shower-screen",
      "type": "manufacturer",
      "accessedAt": "2026-12-02"
    },
    {
      "id": "breville-us-support-no-flow-article",
      "url": "https://www.breville.com/en-us/support/article/ka0QU000002ZkrdYAC",
      "type": "manufacturer",
      "accessedAt": "2026-12-02"
    }
  ],
  "claims": [
    {
      "id": "portafilter-diameter",
      "variantId": "ses450bss4guk1",
      "statement": "Sage specifies a 54 mm portafilter.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "sage-gb-product",
          "locator": "Product features — 54 mm portafilter"
        }
      ]
    },
    {
      "id": "included-baskets",
      "variantId": "ses450bss4guk1",
      "statement": "Sage lists one-cup and two-cup filter baskets in both single-wall and dual-wall versions as included accessories.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "sage-gb-product",
          "locator": "Technical Specifications — Accessories — Included Accessories"
        }
      ]
    },
    {
      "id": "manual-milk-texturing",
      "variantId": "ses450bss4guk1",
      "statement": "Sage specifies a steam wand for manual milk texturing.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "sage-gb-product",
          "locator": "Product features — Manual hand-crafted microfoam"
        }
      ]
    },
    {
      "id": "us-basket-options",
      "variantId": "bes450bss1bus1",
      "statement": "Breville lists a 54 mm portafilter and single- and dual-wall filters for this US Bambino SKU.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-bambino",
          "locator": "Product features — 54 mm portafilter"
        }
      ]
    },
    {
      "id": "us-basket-use",
      "variantId": "bes450bss1bus1",
      "statement": "Breville recommends the single-wall basket for freshly ground whole beans and the dual-wall basket for pre-ground coffee.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "Filter Baskets, printed page 10"
        }
      ]
    },
    {
      "id": "us-grind-flow",
      "variantId": "bes450bss1bus1",
      "statement": "Breville explains that a coarser grind can make the shot flow too fast and an excessively fine grind can restrict flow.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "The Grind, printed page 11"
        }
      ]
    },
    {
      "id": "us-no-flow-causes",
      "variantId": "bes450bss1bus1",
      "statement": "For 'Water does not flow from the group head. No hot water.', the troubleshooting table lists four causes. The tank may be empty or not fully inserted and locked. The machine may need a clean and descale. Or the coffee may be ground too finely, overdosed or over-tamped, or the filter basket may be blocked, which sends the owner to the 'Espresso only drips' row.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 18, Troubleshooting — Water does not flow from the group head. No hot water."
        }
      ]
    },
    {
      "id": "us-drips-causes",
      "variantId": "bes450bss1bus1",
      "statement": "For 'Espresso only drips from the portafilter spouts or not at all', the table lists six causes and fixes. Too fine a grind: use a slightly coarser grind. Too much coffee: lower the dose. Too firm a tamp: tamp at 30–40 lb (15–20 kg). Empty tank: fill it. Tank not locked: push it down to lock. Blocked basket: use the pin on the end of the cleaning tool to unblock the hole(s). Machine needs cleaning: run a clean and descale cycle.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 18, Troubleshooting — Espresso only drips from the portafilter spouts or not at all"
        }
      ]
    },
    {
      "id": "gb-no-flow-and-drips",
      "variantId": "ses450bss4guk1",
      "statement": "The UK G21 booklet's troubleshooting table gives the same causes and fixes for 'Water does not flow from the group head. No hot water.' and 'Espresso only drips from the portafilter spouts or not at all', including a 15–20 kg tamp and the cleaning-tool pin for a blocked basket.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "sage-gb-bambino-manual-g21",
          "locator": "p. 20, Troubleshooting"
        }
      ]
    },
    {
      "id": "us-flow-timing",
      "variantId": "bes450bss1bus1",
      "statement": "As a guide, espresso should start to flow after 8–12 seconds. If it starts to drip but doesn't flow after 12 seconds, the grind is too fine. The extraction chart lists 'Flow drips or not at all' under over-extraction, and the fix is a coarser grind, a controlled dose and a 15–20 kg tamp. The manual also says a grind that looks like powder and feels like flour stops water flowing through the coffee even under pressure.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 12, Extracting Espresso"
        },
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 14, Extraction Tips — Over Extraction"
        },
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 11, The Grind"
        }
      ]
    },
    {
      "id": "us-dose-and-tamp",
      "variantId": "bes450bss1bus1",
      "statement": "The supplied baskets are designed for 8–11 g (1 cup) and 16–19 g (2 cup). Breville says to tamp firmly at about 30–40 lb (15–20 kg), with consistent pressure mattering more than the amount. After tamping, the top edge of the tamper cap should be level with the top of the basket.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 11, filter basket note and Coffee Dose and Tamping"
        }
      ]
    },
    {
      "id": "us-manual-preinfusion",
      "variantId": "bes450bss1bus1",
      "statement": "Pressing and holding the 1 CUP or 2 CUP button for more than a second starts the pump at pre-infusion pressure, and it continues while the button is held. Releasing the button starts the extraction. Pressing any button again stops it.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 12, Manual Pre-Infusion and Shot Volume"
        }
      ]
    },
    {
      "id": "us-factory-reset-volumes-only",
      "variantId": "bes450bss1bus1",
      "statement": "The manual's factory reset (hold 1 CUP and 2 CUP for 10 seconds in standby) is titled 'Reset Factory Espresso Volume Settings'. It resets the shot volumes, and the lights flash 3 times to confirm. The manual describes no other effect.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 17, Reset Factory Espresso Volume Settings"
        }
      ]
    },
    {
      "id": "us-hot-water-via-wand",
      "variantId": "bes450bss1bus1",
      "statement": "In ready mode, pressing the HOT WATER button starts hot water through the steam wand. Pressing any button stops it.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 13, Hot Water Operation"
        }
      ]
    },
    {
      "id": "us-basket-and-shower-screen-cleaning",
      "variantId": "bes450bss1bus1",
      "statement": "Breville says to rinse the baskets and portafilter under hot water right after use, and to use the steam wand cleaning tool if basket holes become blocked. The group head interior and shower screen should be wiped with a damp cloth to remove coffee particles. From time to time, run hot water through the machine with the basket and portafilter in place and no coffee. The extraction chart adds that keeping the basket clean prevents blockages.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 16, Cleaning the Filter Baskets and Portafilter; Cleaning the Shower Screen"
        },
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 14, After Extraction — Rinse Filter Basket"
        }
      ]
    },
    {
      "id": "shower-screen-removal-unknown",
      "statement": "Whether the Bambino shower screen is meant to be removed by the owner, and with what tool, is not documented in the sources checked.",
      "status": "unknown",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 16, Cleaning the Shower Screen (wipe only)"
        },
        {
          "sourceId": "breville-us-bambino-shower-screen-tutorial",
          "locator": "Page text: 'cleaning the shower head - it's simple yet important'; steps only in a video"
        }
      ],
      "note": "The manual only says to wipe the screen with a damp cloth. Breville's tutorial page has no text steps, only a 41-second video we couldn't read. Search results describe Allen-key screen removal for other Breville models (BES900XL), which isn't evidence for the Bambino. Don't tell owners to unscrew the screen."
    },
    {
      "id": "us-scale-reduces-flow",
      "variantId": "bes450bss1bus1",
      "statement": "The 2 CUP button flashing continuously means the machine needs a clean and descale. Breville warns that ignoring this isn't recommended, because hard-water mineral build-up in the inner components reduces brewing flow, brewing temperature, power and taste. The tank should never be removed or completely emptied during descaling.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 15, Clean & Descale Cycle and warnings"
        }
      ]
    },
    {
      "id": "us-loud-pump-no-water",
      "variantId": "bes450bss1bus1",
      "statement": "For 'Water doesn't come through (the machine makes a loud noise)', the US table lists one cause, an empty tank, and the fix is to fill it. The LEDs flash 6 times for 3 seconds when no water is detected in the tank.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 18, Troubleshooting — Water doesn't come through"
        },
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 10, Filling the Water Tank note"
        }
      ]
    },
    {
      "id": "gb-loud-pump-filter-soak",
      "variantId": "ses450bss4guk1",
      "statement": "The UK booklet lists two causes for 'Water doesn't come through (the machine makes a loud noise)'. The tank may be empty or below minimum, or the water filter may have been fitted without soaking. The fix is to soak the filter for 5 minutes before inserting it.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "sage-gb-bambino-manual-g21",
          "locator": "p. 22, Troubleshooting — Water doesn't come through"
        }
      ]
    },
    {
      "id": "us-thermal-cutout",
      "variantId": "bes450bss1bus1",
      "statement": "If the machine is on but stops operating, the safety thermal cutout may have activated because the pump overheated. Switch off with 1 CUP + HOT WATER for 0.5 seconds, unplug, and let it cool for about 30–60 minutes. If the problem persists, call Breville Support.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 19, Troubleshooting — Machine is on but ceases to operate"
        }
      ]
    },
    {
      "id": "gb-guarantee-two-years",
      "variantId": "ses450bss4guk1",
      "statement": "Sage guarantees the Bambino for domestic use for 2 years from purchase against defects in workmanship and materials. During that period it will repair, replace or refund at its discretion.",
      "status": "supported",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "sage-gb-bambino-manual-g21",
          "locator": "p. 23, 2 Year Limited Guarantee"
        }
      ]
    },
    {
      "id": "us-warranty-length-unverified",
      "variantId": "bes450bss1bus1",
      "statement": "The US warranty length for the BES450 is not stated in the US manual.",
      "status": "unknown",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "p. 2, Limited Product Warranty"
        }
      ],
      "note": "The M26 manual covers repair or replacement for defects 'within the warranty period' and sends owners to breville.com or the QR code for the length. We didn't find a length on the US product page. Don't state a US warranty length."
    },
    {
      "id": "internal-flow-fault-unknown",
      "statement": "No readable manufacturer source names an internal fault (pump, thermojet, valve or scale lodged downstream) as a cause of slow flow that persists after descaling, or gives a way for owners to tell such faults apart.",
      "status": "unknown",
      "verifiedAt": "2026-12-02",
      "evidence": [
        {
          "sourceId": "breville-us-support-no-flow-article",
          "locator": "Page shows 'Article is unavailable' (2026-12-02)"
        },
        {
          "sourceId": "breville-us-bambino-manual",
          "locator": "pp. 18–19, Troubleshooting (last step: call Breville Support)"
        }
      ],
      "note": "Breville's support articles ka0QU000002ZkrdYAC (en-us, en-au), ka0QU000002WDH7YAO (en-ca) and ka0QU000002WDFVYA4 (en-au) are all unavailable. Search snippets mention testing flow without the portafilter and short hot-water bursts, but these are unverified. Owner threads on Home-Barista (403), Coffee Forums UK (tollbit redirect) and JustAnswer (403) describe scale in valves or a clogged thermocoil but couldn't be read. A persistent slow flow after the manual's steps should go to support or the warranty."
    }
  ]
}
```
