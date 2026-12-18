# Lelit MaraX

```json
{
  "schemaVersion": 1,
  "id": "lelit-marax",
  "name": "Lelit MaraX",
  "category": "machines",
  "updatedAt": "2026-12-18",
  "variants": [
    {
      "id": "lelit-marax-us",
      "markets": [
        "US"
      ],
      "name": "Lelit MaraX",
      "brand": "Lelit"
    },
    {
      "id": "lelit-marax-gb",
      "markets": [
        "GB"
      ],
      "name": "Lelit MaraX",
      "brand": "Lelit"
    }
  ],
  "sources": [
    {
      "id": "manufacturer-product",
      "url": "https://www.lelit.com/product/marax-pl62x/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {
      "id": "lelit-us",
      "url": "https://www.lelit.com/en-us/product/marax-pesmx02",
      "type": "manufacturer",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "lelit-gb",
      "url": "https://www.lelit.com/en-gb/product/marax-pesmx02",
      "type": "manufacturer",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "lelit-extended-guide",
      "url": "https://www.seattlecoffeegear.com/cdn/shop/files/MaraX_ExtendedGuidePL62.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "spec-sheet-gb",
      "url": "https://assets.breville.com/Lelit/PCGWI02/UK+Tech+Sheets/MaraX.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-11-28"
    },
    {
      "id": "coffeetime-3734",
      "url": "https://coffeetime.freeflarum.com/d/3734-mara-x-v1-help-weird-behaviour-long-heat-up",
      "type": "owner-report",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "coffeetime-3667",
      "url": "https://coffeetime.freeflarum.com/d/3667",
      "type": "owner-report",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "clive-temp-sensors",
      "url": "https://support.clivecoffee.com/en/lelit-mara-x-cleaning-the-temperature-sensor",
      "type": "merchant",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "clive-fill-probe",
      "url": "https://support.clivecoffee.com/en/lelit-mara-x-cleaning-the-fill-probe",
      "type": "merchant",
      "accessedAt": "2026-12-18"
    },
    {
      "id": "clive-element-test",
      "url": "https://support.clivecoffee.com/en/lelit-mara-x-testing-the-heating-element",
      "type": "merchant",
      "accessedAt": "2026-12-18"
    }
  ],
  "claims": [
    {
      "id": "group-compatibility",
      "statement": "LELIT specifies an L58E group with mechanical pre-infusion and compatibility with LELIT58 tools.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "technical features — L58E group"
        }
      ]
    },
    {
      "id": "included-baskets",
      "statement": "LELIT lists IMS baskets rated for 9–11 g, 14–18 g, and 18–21 g, plus an IMS blind basket.",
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
      "id": "operating-modes",
      "statement": "LELIT lists two selectable operating modes, Xmode coffee and Xmode steam.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-product",
          "locator": "technical features — Mode setting button"
        }
      ]
    },
    {
      "id": "on-sale-us",
      "variantId": "lelit-marax-us",
      "statement": "Lelit's US store lists the MaraX (code PESMX02 in the page's image names) at $1,699.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-us",
          "locator": "H1 \"MaraX\", price block"
        }
      ]
    },
    {
      "id": "on-sale-gb",
      "variantId": "lelit-marax-gb",
      "statement": "Lelit's UK store lists the MaraX (code PESMX02 in the page's image names) at £1,299.95 with an Add to cart button.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [
        {
          "sourceId": "lelit-gb",
          "locator": "H1 \"MaraX\", price block"
        }
      ]
    },
    {
      "id": "warmup-time",
      "statement": "Lelit says the MaraX needs at most 24 minutes to heat up after switch-on, whichever Xmode or temperature setting is selected. It is ready when the machine-ready and water lights and the lit frame of the ON/OFF switch are all steadily on.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 9, '6. First start-up': 'This operation requires maximum 24 minutes'"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 14, Note: 'The warmup does not depend on which Xmode or temperature is selected'"
        },
        {
          "sourceId": "lelit-gb",
          "locator": "product description: 'in just 24 minutes'"
        },
        {
          "sourceId": "lelit-us",
          "locator": "product description: 'in just 24 minutes'"
        },
        {
          "sourceId": "spec-sheet-gb",
          "locator": "p. 1, intro: 'in just 24 minutes'"
        }
      ]
    },
    {
      "id": "warmup-pressure-profile",
      "statement": "Lelit's chart shows the boiler at 1–3 bar (126–138 °C) during warm-up, about 1.5 bar (126–128 °C) for 120 s after use, and under 1 bar (112–118 °C) when unused. Its gauge table gives 0–3.2 bar for warm-up, 0.4–2 bar for temperature keeping and 1–2.5 bar during coffee extraction.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "note": "p. 15 also warns that in Xmode Steam (factory setting) the machine uses the HX temperature as its reference, so the steam gauge may oscillate. The guide's EC declaration is dated 30/09/2022, and it doesn't say whether these values also apply to earlier (V1) units.",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 14, pressure chart 'WARMUP / USE / UNUSED / USE'"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 15, table 'WARM UP / TEMPERATURE KEEPING / COFFEE EXTRACTION'"
        }
      ]
    },
    {
      "id": "xmode-heating-behaviour",
      "statement": "In Xmode Coffee the software turns the heating element off during brewing; in Xmode Steam (the factory setting) the element stays on while brewing. To see which mode is set, switch the machine off and on: if the power button LED blinks, Xmode Coffee is active.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 13, '11. Functioning modes', 'On Xmode Coffee MaraX'"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 14, table row 'During coffee brewing'"
        }
      ]
    },
    {
      "id": "steam-boost",
      "statement": "Lifting and lowering the group lever turns the heating element on for a steam boost of more than 1.2 bar for 120 seconds. Lelit says to do this about 30 seconds before using the steam wand.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 11, '9. Steam and hot water', last paragraph"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 14, 'Steam boost'"
        }
      ]
    },
    {
      "id": "standby",
      "statement": "After 30 minutes without use the MaraX goes into standby: the switch frame flashes and the other pilot lights go off. Lifting and lowering the group lever restarts it. To disable standby, switch the machine on with the lever lifted.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 12, '10. Standby mode' and 'Disable or enable Standby function'"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 24, '18. Most common problems', problem 1"
        }
      ]
    },
    {
      "id": "pilot-light-sensor-faults",
      "statement": "Lelit's pilot-light table lists three fault patterns. NTC1 temperature sensor disconnected or damaged: thermometer and water lights flash, switch light on. NTC2 disconnected or damaged: same two lights flash, switch light off. Both sensor faults say 'Contact the service centre'. Boiler filling over the maximum time: all three lights flash. For that one, check the tank position and blockages, restart, then contact the service centre if it persists.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 23, '17. Pilot lights and states', last three rows"
        }
      ]
    },
    {
      "id": "no-heat-checklist",
      "statement": "For 'The machine does not heat, and the pressure does not increase', Lelit lists six steps: check the power cord, the water level, the tank position, that the water-presence light is firmly on, switch off and on, then contact the reseller if the manometer shows no pressure after 10 minutes. For no steam, it says to switch off and on and wait 10 minutes. If the gauge shows no pressure, contact the reseller; if it shows pressure, clean the steam tip.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 26, '18. Most common problems', problem 10"
        },
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 25, problem 7 'No steam from the steam wand'"
        }
      ]
    },
    {
      "id": "annual-descale-technician",
      "statement": "Lelit says the hydraulic circuit should be descaled every year by a specialised technician, after the reseller or technician has checked the machine's state, to avoid ruining internal components.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 22, '16. Annual cleaning'"
        }
      ]
    },
    {
      "id": "owner-slow-heatup-top-probe",
      "statement": "One Coffee Time owner (PC202) with a four-year-old MaraX V1 reported a 40+ minute warm-up with pressure not going over 1 bar. It heated properly only after being switched off and on after 15–20 minutes, never ran the 2.5–3 bar heat-up, and steamed at 0.5–1 bar. Descaling, a new SSR, cleaning the bottom probe and a precautionary new safety valve made no difference. Their 2 November 2026 update says the fault was the top temperature probe.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "note": "One owner, no location stated. Read in full via https://coffeetime.freeflarum.com/api/posts?filter[discussion]=3734 (11 posts). Replies suggested checking the level probe and temperature sensors for scale and checking wiring. One replier said these probes can't really be tested with a multimeter, and another said both boiler temperature probes can fail. The owner said steam mode worked 'perfectly'.",
      "evidence": [
        {
          "sourceId": "coffeetime-3734",
          "locator": "post 1 (2026-04-28) and post 11 (2026-11-02); API: https://coffeetime.freeflarum.com/api/discussions/3734"
        }
      ]
    },
    {
      "id": "owner-overfill-level-probe",
      "statement": "One Coffee Time owner (ST30B) with a 2020 MaraX reported changed start-up times, worsening wet steam, and at start-up the pump running on while water filled the drip tray. Cleaning the water-level probe, replacing the anti-calc valve and fitting a probe from one UK shop did not fix it. A genuine Lelit part from another shop did ('Dry steam returns!').",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "note": "One owner. Read in full via https://coffeetime.freeflarum.com/api/posts?filter[discussion]=3667 (9 posts). A replier said the boiler was likely overfilling because the probe wasn't detecting the level. The shops named are Bella Barista (the non-fixing probe) and Espresso Underground (the Lelit part).",
      "evidence": [
        {
          "sourceId": "coffeetime-3667",
          "locator": "post 1 (2026-02-16), posts 4-5 and post 9 (2026-03-23); API: https://coffeetime.freeflarum.com/api/discussions/3667"
        }
      ]
    },
    {
      "id": "retailer-sensor-cleaning",
      "statement": "Clive Coffee's repair guide says a dirty sensor could be why a MaraX boiler fails to hold a steady temperature or pressure. The machine has two sensors: a steam-mode sensor in the boiler and a coffee-mode sensor in the heat exchanger. Both are cleaned with the panels off and the machine unplugged and cool.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "note": "US retailer's support guide (Clive Coffee). It does not mention V1/V2 or the NTC1/NTC2 names.",
      "evidence": [
        {
          "sourceId": "clive-temp-sensors",
          "locator": "intro and steps 3 and 9, 'Lelit Mara X: Cleaning the Temperature Sensors'"
        }
      ]
    },
    {
      "id": "retailer-fill-probe",
      "statement": "Clive Coffee's guide says a dirty fill probe could be why the MaraX boiler over-pressurises or the pump runs until the boiler overflows. It says to drain the boiler before the next operation after cleaning, to stop the problem recurring.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "evidence": [
        {
          "sourceId": "clive-fill-probe",
          "locator": "intro and closing note, 'Lelit Mara X: Cleaning the Fill Probe'"
        }
      ]
    },
    {
      "id": "retailer-element-test",
      "variantId": "lelit-marax-us",
      "statement": "Clive Coffee's guide says to drain, unplug and cool the MaraX before testing the element with a multimeter. It says a working element shows continuity at about 10–20 Ω; no continuity, or a reading well above 20 Ω, means it is likely faulty.",
      "status": "supported",
      "verifiedAt": "2026-12-18",
      "note": "US retailer (sells 120 V machines). The page does not state a voltage, so the values are scoped to the US variant.",
      "evidence": [
        {
          "sourceId": "clive-element-test",
          "locator": "steps 'Drain and power down' and 'Interpret the reading'"
        }
      ]
    },
    {
      "id": "element-resistance-gb",
      "variantId": "lelit-marax-gb",
      "statement": "The expected heating-element resistance for the 230 V GB MaraX is not established.",
      "status": "unknown",
      "verifiedAt": "2026-12-18",
      "note": "Clive Coffee's 10–20 Ω figure comes from a US retailer and its page states no voltage. Lelit's extended guide and the GB spec sheet give no element wattage or resistance (catalog 'power' field is unknown).",
      "evidence": [
        {
          "sourceId": "clive-element-test",
          "locator": "'Interpret the reading' (no voltage stated)"
        },
        {
          "sourceId": "spec-sheet-gb",
          "locator": "p. 1 (no power or element data)"
        }
      ]
    },
    {
      "id": "v1-v2-heating-differences",
      "statement": "Whether the V1 (about 2020–2022) and V2 MaraX differ in heat-up logic, probes or controller is not established.",
      "status": "unknown",
      "verifiedAt": "2026-12-18",
      "note": "The extended guide read (EC declaration dated 30/09/2022) and Lelit's US and GB product pages don't mention V1 or V2. The Coffee Time V1/V2 thread (d/417) was seen only in search results.",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 28, EC declaration date; no version notes"
        },
        {
          "sourceId": "lelit-gb",
          "locator": "product page (no V2 mention)"
        }
      ]
    },
    {
      "id": "sensor-naming-map",
      "statement": "Which physical sensor Lelit calls NTC1 or NTC2, and how these match owners' 'top' and 'bottom' probes, is not established.",
      "status": "unknown",
      "verifiedAt": "2026-12-18",
      "note": "Lelit's pilot-light table names NTC1 and NTC2 without locating them. Clive names a boiler (steam-mode) and an HX (coffee-mode) sensor. The owner in thread 3734 says 'top temperature probe' and 'bottom pressure probe'.",
      "evidence": [
        {
          "sourceId": "lelit-extended-guide",
          "locator": "p. 23, '17. Pilot lights and states'"
        },
        {
          "sourceId": "clive-temp-sensors",
          "locator": "steps 3 and 9"
        },
        {
          "sourceId": "coffeetime-3734",
          "locator": "posts 1 and 11"
        }
      ]
    }
  ]
}
```
