# Oracle Dual Boiler (Breville / Sage)

The current dual-boiler Oracle. The original Oracle (BES980) is listed as discontinued on Breville US. Researched for the upgrade-from-Barista-Express decision and the aftermarket shower screen / portafilter fit question.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle-dual-boiler",
  "name": "Oracle Dual Boiler",
  "category": "machines",
  "updatedAt": "2026-12-05",
  "variants": [
    {"id": "bes995-us", "markets": ["US"], "name": "Breville Oracle Dual Boiler", "brand": "Breville", "sku": "BES995"},
    {"id": "ses995-gb", "markets": ["GB"], "name": "Sage Oracle Dual Boiler", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes995", "url": "https://www.breville.com/en-us/product/bes995", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "sage-uk-bes995", "url": "https://www.sageappliances.com/en-gb/product/BES995", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "breville-us-bes980", "url": "https://www.breville.com/en-us/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "ozbargain-981985", "url": "https://www.ozbargain.com.au/node/981985", "type": "owner-report", "accessedAt": "2026-11-25"},
    {"id": "breville-us-manual-d26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/as/kbfnncc88s95tnwrwb4vf/BES995_USCM_IB_D26_LR", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-uk-manual-e26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/at/nhfwqzjzns6sqn5cpxc5bt8x/SES995_UK_UG2_E26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-naked-58", "url": "https://www.breville.com/en-us/product/bea304wlw0zna1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-naked-58", "url": "https://www.sageappliances.com/en-gb/product/sea304wlw0zeu1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-au-support-loosening", "url": "https://www.breville.com/en-au/support/article/ka0QU000002knkXYAQ", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "pesado-oracle-guide", "url": "https://pesado585.com/blogs/news/oracle-shower-screen-upgrade", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "pesado-compat-guide", "url": "https://pesado585.com/pages/compatibility-guide", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-au-pesado-review", "url": "https://coffeenerd.com.au/blogs/news/pesado-hd-shower-screen-review-is-it-worth-it-for-your-breville", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-uk-which-pesado", "url": "https://uk.coffeenerd.com/blogs/news/which-pesado-hd-screen-is-right-for-you", "type": "merchant", "accessedAt": "2026-12-05"}
  ],
  "claims": [
    {
      "id": "dual-boilers-simultaneous",
      "statement": "The Oracle Dual Boiler's stainless steel dual boilers allow espresso extraction while steaming milk simultaneously.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes995", "locator": "'Powerful stainless steel dual boilers allow you to extract the perfect espresso while steaming milk simultaneously'"},
        {"sourceId": "sage-uk-bes995", "locator": "'powerful stainless steel dual boilers for simultaneous extraction and steaming'"}
      ]
    },
    {
      "id": "pid-triple-heating",
      "statement": "Breville and Sage say the Oracle Dual Boiler's 'triple heating system features PID temperature control'. The Sage page says it adjusts in 1-degree steps.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes995", "locator": "'The triple heating system features PID temperature control'"},
        {"sourceId": "sage-uk-bes995", "locator": "Triple heating / PID feature text"}
      ]
    },
    {
      "id": "grinder-auto-adjust",
      "statement": "The Oracle Dual Boiler has 'fully-integrated Baratza European Precision Burrs with 45 settings that adjust automatically for optimal results'.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes995", "locator": "Grinder feature text"},
        {"sourceId": "sage-uk-bes995", "locator": "Grinder feature text; 'Electronic Grind Adjust'"}
      ]
    },
    {
      "id": "auto-grind-dose-tamp",
      "statement": "The Oracle Dual Boiler automatically grinds, doses and tamps each puck into a 'Professional 58mm stainless steel portafilter' that 'holds a 22g dose'.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes995", "locator": "'it automatically grinds, doses & tamps each puck'; portafilter spec"},
        {"sourceId": "sage-uk-bes995", "locator": "'the machine automatically grinds, doses, and tamps each puck'; portafilter spec"}
      ]
    },
    {
      "id": "auto-milq",
      "statement": "The Oracle Dual Boiler's Auto MilQ 'delivers silky microfoam hands-free', with settings for dairy, soy, almond and oat. The Sage page also describes a Manual mode and a cool-touch steam wand.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [
        {"sourceId": "breville-us-bes995", "locator": "Auto MilQ feature text"},
        {"sourceId": "sage-uk-bes995", "locator": "Auto MilQ text; 'hands-on barista experience with Manual mode'; cool-touch steam wand"}
      ]
    },
    {
      "id": "original-oracle-discontinued-us",
      "statement": "Breville's US page for the original Oracle (BES980), which also had a dual boiler, auto grind/dose/tamp and Auto MilQ, says 'This model has been discontinued.'",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [{"sourceId": "breville-us-bes980", "locator": "Page notice 'This model has been discontinued'; feature text 'Stainless Steel Dual Boiler', 'automatically grinds, doses and tamps 22 grams'"}],
      "note": "UK status of the original Sage Oracle was seen only in search snippets (Sage page and John Lewis marking BES980 discontinued or unavailable) and was not fetched."
    },
    {
      "id": "owner-oracle-workflow",
      "statement": "In a November 2026 OzBargain thread about an Oracle deal, owners of the original Oracle said they 'Much prefer the workflow of the oracle over a dual boiler and separate grinder, its quicker and less mess', and called one-touch milk during extraction 'a game changer'. Others called the built-in grinder 'a bit meh' and kept an external grinder. One said the grinder is 'only a pain with multiple coffees' because grinds after the first come out coarser and need about one step finer. A six-year Barista Express owner in the thread asked whether to choose the Oracle or the Oracle Jet and got no direct answer.",
      "status": "supported",
      "verifiedAt": "2026-11-25",
      "evidence": [{"sourceId": "ozbargain-981985", "locator": "noise36 07/11/2026 09:51 and 16:25; 16k-zx81 07/11/2026 11:53 and 12:06; serpserpserp 07/11/2026 11:59 and 13:27; mirz 08/11/2026 (question)"}],
      "note": "These reports are about the original Oracle (BES980), not the Oracle Dual Boiler (BES995) or the Oracle Jet. They are owner opinions, not measurements."
    },
    {
      "id": "portafilter-lock-past-centre",
      "statement": "For espresso running out around the portafilter edge or the portafilter coming out during extraction, the Oracle Dual Boiler manual says to rotate the portafilter right 'until the handle is past the center' and that 'Rotating past the centre will not damage the silicone seal'. It also lists grounds on the basket rim and wet basket rims or portafilter lugs as causes.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 30, Troubleshooting: 'Espresso runs out around the edge of the portafilter and/or Portafilter comes out of the group head during an extraction'"},
        {"sourceId": "sage-uk-manual-e26", "locator": "p. 28, Troubleshooting: same row"}
      ]
    },
    {
      "id": "tamp-height-adjust",
      "statement": "The Oracle Dual Boiler manual gives owner steps for 'Adjusting tamping height from the grind collar': power off and unplug, pull the fan down with the grinder outlet tool's tamp adjust magnet, unscrew the tamp fan connector, loosen the grub screw with the hex key, then turn the connector clockwise (shorten) or anti-clockwise (lengthen). It recommends 'changing the tamp height connector by maximum 1 turn and rechecking the results' and says 'The connector must not be longer than 29.2 mm.'",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 27, 'ADJUSTING TAMPING HEIGHT FROM THE GRIND COLLAR', steps 1–8"},
        {"sourceId": "sage-uk-manual-e26", "locator": "pp. 24–25, 'ADJUSTING TAMPING HEIGHT FROM THE GRIND COLLAR', steps 1–8"}
      ],
      "note": "The manual doesn't say whether shortening or lengthening the connector raises or lowers the tamped puck. Don't state a direction for more headroom."
    },
    {
      "id": "naked-58-works-with-bes995",
      "statement": "Breville's US and Sage's UK pages for the Naked Portafilter 58mm both list the Oracle Dual Boiler (BES995) under 'Works With' and describe the part as compatible with 58mm Breville / Sage espresso machines.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-naked-58", "locator": "Details: 'Compatible with 58mm Breville espresso machines'; Works With: 'the Oracle® Dual Boiler - BES995'"},
        {"sourceId": "sage-gb-naked-58", "locator": "Details: 'Compatible with 58mm Sage espresso machines'; Works With: 'the Oracle™ Dual Boiler - BES995'"}
      ],
      "note": "Neither page says whether a basket is included."
    },
    {
      "id": "mv-hd-bes995-unlisted",
      "statement": "Whether the Pesado MV-HD shower screen set fits the new Oracle Dual Boiler (BES995).",
      "status": "unknown",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "coffeenerd-au-pesado-review", "locator": "'Compatible with: Dual Boiler (BES920), Oracle (BES980), Oracle Touch (BES990)'; no BES995"},
        {"sourceId": "coffeenerd-uk-which-pesado", "locator": "MV-HD compatible list: BES920, BES980, BES990; no BES995"},
        {"sourceId": "pesado-compat-guide", "locator": "Compatibility selector: 'No confirmed products were returned for this machine' (no model selected)"}
      ],
      "note": "No source read names BES995 either way. Don't assume the older Oracle fit list carries over."
    },
    {
      "id": "pesado-screen-headroom",
      "statement": "Pesado's Oracle shower screen upgrade guide says its HD screen is thicker than stock and 'sits slightly lower into the available space above the puck'. It advises keeping the dose appropriate for the basket, checking the puck for an indentation from the screen, setting the auto-tamper 'toward a shallower tamping position to create additional headroom', and, if the handle 'becomes unusually difficult to position after the upgrade', stopping 'rather than forcing it into place'.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "pesado-oracle-guide", "locator": "Sections on puck clearance, dose and tamp; quoted phrases"}
      ],
      "note": "A seller's guide. It refers only to 'the Breville Oracle' and names no model (BES980/990/985/995), no part numbers and no tamp adjustment amount."
    },
    {
      "id": "breville-support-aftermarket-cause",
      "statement": "A Breville support article that says 'This can happen on any espresso machine' lists four causes: the portafilter wasn't locked in far enough, a worn grouphead seal, an overdosed basket (grounds expand and 'increase pressure against the shower screen'), and 'Using an incompatible aftermarket portafilter or grouphead seal'.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-au-support-loosening", "locator": "Cause list beginning 'This can happen on any espresso machine and is typically caused by one of the following'"}
      ],
      "note": "The page loaded without its problem heading and names no models, and the fetch returned no fixes."
    }
  ]
}
```
