# Niche Zero

```json
{
  "schemaVersion": 1,
  "id": "niche-zero",
  "name": "Niche Zero",
  "category": "grinders",
  "updatedAt": "2026-12-19",
  "variants": [
    {"id": "niche-zero-gb", "markets": ["GB"], "name": "Niche Zero", "brand": "Niche"},
    {"id": "niche-zero-us", "markets": ["US"], "name": "Niche Zero", "brand": "Niche"}
  ],
  "sources": [
    {
      "id": "manufacturer-reference",
      "url": "https://www.nichecoffee.co.uk/products/niche-zero",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {"id": "niche-calibration", "url": "https://www.nichecoffee.co.uk/blogs/exploring-coffee/how-to-calibrate-your-grinder-for-optimum-performance", "type": "manufacturer", "accessedAt": "2026-11-27"},
    {"id": "niche-manual", "url": "https://cdn.shopify.com/s/files/1/0081/2076/2450/files/Niche_Zero_IFU.pdf?v=1617928737", "type": "manufacturer", "accessedAt": "2026-11-27"},
    {"id": "niche-shipping", "url": "https://www.nichecoffee.co.uk/policies/shipping-policy", "type": "manufacturer", "accessedAt": "2026-11-28"},
    {"id": "coffeetime-3204", "url": "https://coffeetime.freeflarum.com/api/discussions/3204", "type": "owner-report", "accessedAt": "2026-12-14"},
    {"id": "niche-conical-vs-flat", "url": "https://www.nichecoffee.co.uk/blogs/exploring-coffee/conical-vs-flat-burr-grinders-which-are-the-best", "type": "manufacturer", "accessedAt": "2026-12-17"},
    {"id": "coffeeblog-expensive-grinder", "url": "https://coffeeblog.co.uk/worth-buying-expensive-coffee-grinder/", "type": "owner-report", "accessedAt": "2026-12-17"},
    {"id": "niche-zero-page-catalog", "url": "https://www.nichecoffee.co.uk/products/niche-zero", "type": "manufacturer", "accessedAt": "2026-11-28"}
  ],
  "claims": [
    {
      "id": "brew-methods",
      "statement": "Niche Coffee specifies that the Niche Zero can grind for both espresso and filter coffee.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "One grinder to brew them all"
        }
      ]
    },
    {
      "id": "grind-adjustment",
      "statement": "Niche Coffee specifies a stepless grind adjustment dial.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Tech specs — Grinding performance — Grind settings"
        }
      ]
    },
    {
      "id": "burr-size",
      "statement": "Niche Coffee specifies 63 mm conical burrs.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Tech specs — Materials — Burrs"
        }
      ]
    },
    {
      "id": "sold-gb-us",
      "statement": "Niche Coffee lists the Niche Zero for shipping to the United Kingdom and the USA.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-shipping", "locator": "Niche Coffee Shipping Rates > Niche Zero > United Kingdom and Northern Ireland; USA"}]
    },
    {
      "id": "calibration-zero-point",
      "statement": "Niche Coffee defines the zero point as the position where the burrs touch. It says a misaligned zero point 'results in coarser grinds than the setting would indicate'.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-calibration", "locator": "'What calibration does (and why it matters)'"}]
    },
    {
      "id": "calibration-when",
      "statement": "Niche Coffee recommends recalibrating after any disassembly or deep clean, every 3 to 6 months as regular maintenance (more often if you grind a lot), and whenever you feel the settings have slipped.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-calibration", "locator": "'When to calibrate'"}]
    },
    {
      "id": "calibration-steps",
      "statement": "Niche's calibration steps: start with a freshly brushed-out grinder and screw the bean funnel on hand tight. Rotate only the bottom bezel ring until the indicator lines up with the calibrate mark beyond the coarse end, then rotate the funnel anti-clockwise to the grind setting you want. Niche warns not to grind with the indicator left at the calibrate mark.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-calibration", "locator": "'Step-by-step - calibrating the Niche Zero' and the WARNING that follows"}]
    },
    {
      "id": "manual-grind-mismatch",
      "statement": "The Niche Zero manual's troubleshooting table gives 'calibration may be incorrect' as the cause when the grind size does not match the selected setting. The fix is to check calibration and follow the recalibration instructions.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-manual", "locator": "p. 7, troubleshooting table"}]
    },
    {
      "id": "retention-manufacturer",
      "statement": "Niche Coffee describes the Niche Zero as having 'virtually zero retention'. This is the manufacturer's description, not a measurement on the card.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-calibration", "locator": "'When to calibrate', bullet 'After a deep clean'"}]
    },
    {
      "id": "post-clean-discard",
      "statement": "After a clean, Niche Coffee says to run about 18 g of coffee through the grinder and throw those grounds away.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "niche-calibration", "locator": "'Caring for your Niche Zero', last bullet"}]
    },
    {
      "id": "owner-second-shot-faster",
      "statement": "One owner (Lelit Bianca V3 in low-flow mode, Niche Zero) reported that the second of two back-to-back shots runs much faster than the first. They flush and wait a few minutes between shots, warm the machine fully, believe their prep is identical and have swapped the order of the shots. In a later reply, another owner asked whether they purge the Niche before use and said they purge '2 or 3g' at the start of the day. No fix from the original poster was visible.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "coffeetime-3204", "locator": "Opening post (mkelly789, 2025-02-27) and reply 22 (Rob1, 2026-10-27)"}]
    },
    {
      "id": "burr-type-profile-manufacturer",
      "statement": "Niche Coffee, which sells both a conical (Niche Zero) and a flat-burr (Niche Duo) grinder, says 'neither conical nor flat burrs are definitively better'. It says flat burrs 'produce greater flavour separation' and a uniform particle size, while conical burrs 'produce a more traditional body with blended flavours' and a bimodal particle distribution. For espresso, it says flat burrs 'are typically less forgiving than conical burrs and require more accuracy when dialling in'. It says flat-burr grounds are exceptionally consistent 'when the burrs are accurately aligned and truly parallel'.",
      "status": "supported",
      "verifiedAt": "2026-12-17",
      "evidence": [{"sourceId": "niche-conical-vs-flat", "locator": "'What's the difference between conical and flat burrs?', 'Is a conical or flat burr better for espresso?' and 'Conical vs flat burr grinders - which are the best?' (post dated 2024-07-25)"}],
      "note": "Manufacturer characterisation, not a measurement or blind test."
    },
    {
      "id": "reviewer-no-clarity-body-difference-vs-df64",
      "statement": "One reviewer, Coffee Kev, wrote: 'When I taste-tested the Niche Zero against the DF64, for example, I wasn't able to detect any difference in clarity or body.' He wrote it in reply to the common view that flat burrs are better for clarity and conical burrs for body.",
      "status": "supported",
      "verifiedAt": "2026-12-17",
      "evidence": [{"sourceId": "coffeeblog-expensive-grinder", "locator": "Niche Zero section, heading 'What About The Flat Burrs Vs Conical Burrs Argument?'"}],
      "note": "Author is Kev ('Coffee Kev', coffeeblog.co.uk and coffeekev.com), founder of the Cworks.co.uk coffee company. The page carries affiliate links. A single reviewer's tasting impression with no stated blinding or measurement, so it is typed owner-report, the lower tier. The same page is listed as a competitor for this idea."
    },
    {
      "id": "height",
      "statement": "Niche Coffee lists the Niche Zero's height as 311 mm (about 12.2 in).",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [{"sourceId": "niche-zero-page-catalog", "locator": "Tech specs > Dimensions and weight"}],
      "note": "From the catalog copy of the product page retrieved 2026-11-28."
    }
  ]
}
```
