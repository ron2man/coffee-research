# Bambino Plus

Covers the Breville US brushed stainless steel SKU and the Sage UK SKU. Steam and auto-milk diagnosis claims come from the US Y25 and UK K25 booklets. Owner reports on deeper faults are from Australia and are labelled as such.

```json
{
  "schemaVersion": 1,
  "id": "bambino-plus",
  "name": "Bambino Plus",
  "category": "machines",
  "updatedAt": "2026-11-29",
  "variants": [
    {
      "id": "bes500bss1bus1",
      "sku": "BES500BSS1BUS1",
      "markets": [
        "US"
      ],
      "name": "Breville Bambino Plus",
      "brand": "Breville"
    },
    {
      "id": "ses500bss4guk1",
      "sku": "SES500BSS4GUK1",
      "markets": [
        "GB"
      ],
      "name": "Sage Bambino Plus",
      "brand": "Sage"
    }
  ],
  "sources": [
    {
      "id": "breville-us-product",
      "url": "https://www.breville.com/en-us/product/bes500?sku=BES500BSS1BUS1",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-manual",
      "url": "https://assets.breville.com/BES500/BES500_USCM_IB_Y25_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-bambino-plus-sku",
      "url": "https://www.breville.com/en-us/product/bes500?sku=BES500BSS1BUS1",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-older-manual",
      "url": "https://www.williams-sonoma.com/netstorage/pdf/142739-Breville-Bambino-Plus-Manual.pdf",
      "type": "merchant",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "breville-us-q21-manual",
      "url": "https://assets.breville.com/Instruction-Booklets/USCM/BES500_USCM_IB_Q21_FA_WEB.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "sage-gb-manual-k25",
      "url": "https://assets.sageappliances.com/BES500/SES500_EU_UG8_K25_LR.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "breville-us-warranty-page",
      "url": "https://breville.com/us/en/support/warranty.html",
      "type": "manufacturer",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "sage-uk-guarantee-page",
      "url": "https://www.sageappliances.com/uk/en/support/sage-guarantee.html",
      "type": "manufacturer",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "scg-warranty-directory",
      "url": "https://www.seattlecoffeegear.com/pages/manufacturer-warranty-directory",
      "type": "merchant",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "scg-bambino-plus-guide",
      "url": "https://www.seattlecoffeegear.com/pages/product-resources/breville-the-bambino-plus-espresso-machine-product-guide",
      "type": "merchant",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "partselect-bes500-parts",
      "url": "https://www.partselect.ca/Models/BES500BSS1BUS1/Parts",
      "type": "merchant",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "breville-us-bes500-parts",
      "url": "https://www.breville.com/en-us/shop/espresso/parts/bes500",
      "type": "manufacturer",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "ozbargain-959258",
      "url": "https://www.ozbargain.com.au/node/959258",
      "type": "owner-report",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "ozbargain-963207",
      "url": "https://www.ozbargain.com.au/node/963207",
      "type": "owner-report",
      "accessedAt": "2026-11-29"
    },
    {
      "id": "hb-auto-steaming-failure",
      "url": "https://www.home-barista.com/repairs/breville-bambino-plus-auto-steaming-failure-t99079.html",
      "type": "owner-report",
      "accessedAt": "2026-11-29"
    }
  ],
  "claims": [
    {
      "id": "portafilter-diameter",
      "variantId": "bes500bss1bus1",
      "statement": "Breville lists a 54 mm portafilter assembly for this SKU.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-product",
          "locator": "Specifications — Included Accessories"
        }
      ]
    },
    {
      "id": "automatic-milk-texturing",
      "variantId": "bes500bss1bus1",
      "statement": "The machine offers automatic milk texturing at a selected temperature and texture.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 9, Bambino Plus Features — Automatic Hands Free Milk Texturing"
        }
      ]
    },
    {
      "id": "us-included-baskets",
      "variantId": "bes500bss1bus1",
      "statement": "Breville lists one- and two-cup single- and dual-wall baskets for this US Bambino Plus SKU.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-bambino-plus-sku",
          "locator": "Technical Specifications — Accessories"
        }
      ]
    },
    {
      "id": "us-cleaning-alert",
      "variantId": "bes500bss1bus1",
      "statement": "The Y25 booklet describes a group-head flush alert after 200 extractions since the last cleaning cycle. The 1 CUP and 2 CUP buttons flash in alternation.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, Cleaning Cycle"
        }
      ]
    },
    {
      "id": "us-prompted-cleaning-cycle",
      "variantId": "bes500bss1bus1",
      "statement": "For the prompted cleaning cycle, the Y25 booklet specifies a cleaning disc and tablet in the portafilter, a tank filled to MAX, and a 2 L container under both outlets. Hold both cup buttons for five seconds, then press either once both lights are steady. The cup buttons alternate during the flush, and the machine returns to ready mode when finished.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, To Perform a Cleaning Cycle, steps 1–9"
        }
      ]
    },
    {
      "id": "us-early-cleaning-entry",
      "variantId": "bes500bss1bus1",
      "statement": "The Y25 booklet documents entering cleaning mode before the alert by holding 2 CUP and STEAM for five seconds with the machine off and all lights dark.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, note after To Perform a Cleaning Cycle"
        }
      ]
    },
    {
      "id": "us-descale-alert",
      "variantId": "bes500bss1bus1",
      "statement": "The Y25 booklet describes a 15-second descale alert in which 1 CUP and STEAM flash as a group alternating with 2 CUP. Pressing any of these buttons dismisses the alert and returns the machine to ready mode.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, Descaling"
        }
      ]
    },
    {
      "id": "us-descale-setup",
      "variantId": "bes500bss1bus1",
      "statement": "Y25 directs owners to empty and reinstall the drip tray, remove the water filter before adding descaler, fill to the DESCALE line and add descaler, and place a 2 L container under the portafilter and steam wand. With the machine off and fully cooled, hold 1 CUP and STEAM for five seconds, then press either once both are steady.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English pp. 17–18, Descaling note and To Descale, steps 1–7"
        }
      ]
    },
    {
      "id": "us-descale-rinse-and-finish",
      "variantId": "bes500bss1bus1",
      "statement": "Keep the tank installed during active flow and do not drain it manually. At the automatic pause after the solution phase, refill the tank with fresh water to MAX and reinstall it. Empty the waste container and return it under both outlets. When 1 CUP and STEAM are steady, press either to start the rinse. Alternating 1 CUP and STEAM lights followed by standby signal completion.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, Descaling warning"
        },
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 18, To Descale, steps 7–11"
        }
      ]
    },
    {
      "id": "us-malfunction-support",
      "variantId": "bes500bss1bus1",
      "statement": "Breville instructs owners to stop using a malfunctioning machine and call Consumer Support.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 3, Important Safeguards, appliance inspection and malfunction bullet"
        }
      ]
    },
    {
      "id": "us-early-cleaning-coverage",
      "variantId": "bes500bss1bus1",
      "statement": "The Y25 and US/Canada Q21 booklets document the pre-alert cleaning shortcut. The Cleaning Cycle section of the older Breville booklet hosted by Williams Sonoma omits it.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "breville-us-older-manual",
          "locator": "English p. 15, complete Cleaning Cycle section"
        },
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 17, note after To Perform a Cleaning Cycle"
        },
        {
          "sourceId": "breville-us-q21-manual",
          "locator": "English p. 16, note after To Perform a Cleaning Cycle"
        }
      ],
      "note": "A difference in documentation does not establish hardware or firmware applicability across production runs."
    },
    {
      "id": "us-steam-wand-blocked-alert",
      "variantId": "bes500bss1bus1",
      "statement": "If the machine detects a blocked steam wand during milk texturing, it stops at once and the STEAM button light goes off. The MILK TEMP and MILK FOAM lights fully illuminate and flash until the blockage has been cleared.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 15, Steam Wand Blocked"
        },
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 18, Steam Wand Blocked"
        }
      ],
      "note": "The two sections in the same booklet word the clearing condition differently. P. 15 says the lights flash 'until a steam tip clean cycle has been complete' and refers to 'Cleaning the Steam Wand'. P. 18 says 'until a manual steam purge has been completed'."
    },
    {
      "id": "gb-steam-wand-blocked-alert",
      "variantId": "ses500bss4guk1",
      "statement": "The UK booklet describes the same blocked-wand alert. Texturing stops, the STEAM light goes off, and the milk temperature and milk foam lights flash until a manual steam purge has been completed. If the wand stays blocked, unscrew the tip with the cleaning tool and clear the holes.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "sage-gb-manual-k25",
          "locator": "English p. 17, Steam Wand Blocked and Cleaning the Steam Wand"
        }
      ]
    },
    {
      "id": "us-froth-temp-flash-fix",
      "variantId": "bes500bss1bus1",
      "statement": "The troubleshooting table lists 'Froth and temperature lights flashes together' as a steam function error, noting the water tank may be empty. The remedies are to press and hold the steam button for 3 seconds to purge the system, and to fill the tank.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 20, Troubleshooting — Froth and temperature lights flashes together"
        },
        {
          "sourceId": "sage-gb-manual-k25",
          "locator": "English p. 21, Troubleshooting — Froth and temperature lights flashes together"
        }
      ],
      "note": "The troubleshooting table says hold for 3 seconds, while the Steam Wand Purging section (p. 15) says hold STEAM for 5 seconds with the wand lowered to start a manual purge."
    },
    {
      "id": "us-manual-purge",
      "variantId": "bes500bss1bus1",
      "statement": "After texturing, the steam wand must be returned to the lowered position and allowed to purge automatically; not doing so could result in the wand blocking. To start a purge manually, with the wand lowered, press and hold STEAM for 5 seconds.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 15, Steam Wand Purging"
        }
      ]
    },
    {
      "id": "us-steam-tip-cleaning",
      "variantId": "bes500bss1bus1",
      "statement": "Blocked tip holes may reduce frothing performance. First purge manually to try to clear them. If the wand stays blocked, unscrew the tip with the steam tip cleaning tool (stored at the back of the machine, under the water tank), clear the holes with the tool, rinse the tip, screw it back on and purge.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English pp. 18–19, Cleaning the Steam Wand"
        }
      ]
    },
    {
      "id": "us-no-steam-causes",
      "variantId": "bes500bss1bus1",
      "statement": "For 'No steam', the troubleshooting table lists five causes. The machine may not have reached operating temperature, the tank may be empty or not locked in, the machine may need descaling, or the wand may be blocked. The fixes are to wait, fill or reseat the tank, descale, or clean the wand.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 21, Troubleshooting — No steam"
        }
      ]
    },
    {
      "id": "us-milk-too-hot",
      "variantId": "bes500bss1bus1",
      "statement": "For 'Milk too hot', the troubleshooting table gives only one cause, an incorrectly positioned jug. The fix is to make sure the jug sits correctly on the sensor and to adjust the milk temperature setting. The manual names no sensor fault.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 22, Troubleshooting — Milk too hot"
        }
      ]
    },
    {
      "id": "us-auto-milk-jug-on-sensor",
      "variantId": "bes500bss1bus1",
      "statement": "For auto texturing, the milk jug must rest on the milk temperature sensor on the drip tray, filled between MIN and MAX so the milk covers the wand tip. Texturing stops automatically at the selected temperature. Breville says to use only the supplied stainless steel jug.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 14, To Texture Milk and Note on milk jug"
        },
        {
          "sourceId": "breville-us-manual",
          "locator": "English p. 7, Components — I. Milk jug temperature sensor"
        }
      ]
    },
    {
      "id": "us-manual-texturing-fallback",
      "variantId": "bes500bss1bus1",
      "statement": "The machine supports manual milk texturing. The owner presses STEAM to start and stop with the jug held by hand, and judges temperature by touch (the jug is hot at about 60–65°C). Auto milk texturing and auto shut-off are disabled during manual texturing.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-manual",
          "locator": "English pp. 14–15, Manual Milk Texturing"
        }
      ]
    },
    {
      "id": "us-after-warranty-route",
      "variantId": "bes500bss1bus1",
      "statement": "Breville US's warranty page says that if the warranty has expired, or a product doesn't qualify for warranty service, owners may still buy replacement parts or have it repaired by one of Breville's authorised servicers. The page describes no discounted-replacement scheme.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-warranty-page",
          "locator": "Limited Product Warranty — 'In the event the warranty period for a product has expired…'"
        }
      ]
    },
    {
      "id": "us-warranty-length-unverified",
      "variantId": "bes500bss1bus1",
      "statement": "The US warranty length for the BES500 is not stated by Breville in the sources checked.",
      "status": "unknown",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "scg-warranty-directory",
          "locator": "Breville — '2 Years (Covers Bambino Plus, …)'"
        }
      ],
      "note": "The Y25 manual (p. 2) and Breville's US warranty page both say to check the product page for the length, but the BES500BSS1BUS1 product page didn't state one on 2026-11-29. Seattle Coffee Gear's warranty directory lists the Bambino Plus at 2 years. That retailer's Bambino Plus product guide and an aggregator say 1 year (search snippets only, not fetched). Do not state a US warranty length."
    },
    {
      "id": "gb-guarantee-two-years",
      "variantId": "ses500bss4guk1",
      "statement": "The UK booklet gives a 2-year limited guarantee from purchase against defects in workmanship and materials. During it, Sage will repair, replace or refund at its sole discretion.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "sage-gb-manual-k25",
          "locator": "English p. 22, 2 Year Limited Guarantee"
        },
        {
          "sourceId": "sage-uk-guarantee-page",
          "locator": "Guarantee period — '2 years from the date of original purchase'"
        }
      ],
      "note": "The Sage guarantee page says nothing about repairs, parts or replacement offers once the guarantee has ended."
    },
    {
      "id": "steam-tip-part-unverified",
      "statement": "A replacement steam wand tip and O-ring for the Bambino Plus could not be confirmed from a page that loaded fully.",
      "status": "unknown",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "partselect-bes500-parts",
          "locator": "BES500BSS1BUS1 parts list (HTTP 403)"
        },
        {
          "sourceId": "breville-us-bes500-parts",
          "locator": "Espresso parts page, no BES500 part numbers shown"
        }
      ],
      "note": "A search snippet attributes part SP0024830 (steam wand tip) and SP0024831 (O-ring) to PartSelect for BES500BSS1BUS1, marked special order, but the page returned 403. The Maxicoffee Sage tip page redirected to a category listing. Breville's US parts page doesn't list BES500 parts. Price and availability in the US and UK remain unverified."
    },
    {
      "id": "milk-temp-sensor-part-unknown",
      "statement": "Whether the milk temperature sensor is sold as a separate spare part, and its part number and price, is unknown.",
      "status": "unknown",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-bes500-parts",
          "locator": "Espresso parts page"
        },
        {
          "sourceId": "ozbargain-959258",
          "locator": "DJR9000, 15/05/2026"
        }
      ],
      "note": "No manufacturer or merchant parts listing for the sensor was found. The only evidence is one Australian owner's report that a part cost about A$50. A search for a drip tray assembly turned up SP0025060 (a tray, not confirmed to include the sensor; snippet only)."
    },
    {
      "id": "us-out-of-warranty-offer-unknown",
      "statement": "Whether Breville US or Sage UK offer a discounted replacement or a free repair for an out-of-warranty Bambino Plus is unknown.",
      "status": "unknown",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "breville-us-warranty-page",
          "locator": "Limited Product Warranty — after-expiry paragraph"
        },
        {
          "sourceId": "sage-uk-guarantee-page",
          "locator": "Guarantee page"
        }
      ],
      "note": "Both manufacturer pages are silent on goodwill offers. The only reports (a 40%-off replacement, a free solenoid repair) are from Australian owners. A Home-Barista post reporting a similar Australian offer for a Dual Boiler could not be opened. Owners can ask support, but no outcome should be promised."
    },
    {
      "id": "owner-auto-steam-cuts-out-au",
      "statement": "An Australian owner reports that their four-year-old Bambino Plus 'clunks out half way through auto steaming' despite trying cleaning.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "ozbargain-959258",
          "locator": "punkel, 14/05/2026 21:21"
        }
      ]
    },
    {
      "id": "owner-pressure-sensor-line-blocked-au",
      "statement": "An Australian owner names a blocked 'dead leg to the pressure sensor' as a cause of poor or no steam. This is an internal line, not the steam tip.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "ozbargain-959258",
          "locator": "Crowmanz, 15/05/2026 09:30"
        }
      ],
      "note": "Search snippets of a Home-Barista thread describe owners finding the tube to the sensor clogged with scale and clearing it, but the thread returned 403 and could not be read."
    },
    {
      "id": "owner-milk-temp-wire-broke-au",
      "statement": "An Australian owner of 3+ years reports that the auto-milk temperature thermocouple wire broke and needed a replacement part to fix.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "ozbargain-959258",
          "locator": "DJR9000, 15/05/2026 10:54"
        }
      ],
      "note": "The owner quotes about A$50 for the part. That is an AU price and must not appear in market-neutral text."
    },
    {
      "id": "owner-solenoid-fixed-free-au",
      "statement": "An Australian owner whose machine sent steam to the group head suspected a stuck internal 3-way solenoid valve. They report Breville fixed it free even though it was out of warranty, and offered free shipping.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "ozbargain-959258",
          "locator": "bboT, 14/05/2026 20:04; 15/05/2026 06:39; 12/06/2026 15:20"
        }
      ]
    },
    {
      "id": "owner-replacement-offer-au",
      "statement": "An Australian owner reports that Breville support offered a replacement Bambino Plus at 40% off RRP for a 5+ year-old unit that had started to fail. Another owner in the same thread reports their first unit developed a temperature problem after 5 years.",
      "status": "supported",
      "verifiedAt": "2026-11-29",
      "evidence": [
        {
          "sourceId": "ozbargain-963207",
          "locator": "wezza, 12/06/2026 15:19 and 15:55; CachePC, 12/06/2026 17:35"
        }
      ],
      "note": "Single-market anecdote (AU). Not evidence of policy in the US or UK; see us-out-of-warranty-offer-unknown."
    }
  ]
}
```
