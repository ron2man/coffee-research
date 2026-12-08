# Oracle Dual Boiler (Breville / Sage)

The current dual-boiler Oracle. The original Oracle (BES980) is listed as discontinued on Breville US. Researched for the upgrade-from-Barista-Express decision, the aftermarket shower screen / portafilter fit question and the working-Oracle upgrade decision.

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle-dual-boiler",
  "name": "Oracle Dual Boiler",
  "category": "machines",
  "updatedAt": "2026-12-08",
  "variants": [
    {"id": "bes995-us", "markets": ["US"], "name": "Breville Oracle Dual Boiler", "brand": "Breville", "sku": "BES995"},
    {"id": "ses995-gb", "markets": ["GB"], "name": "Sage Oracle Dual Boiler", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes995", "url": "https://www.breville.com/en-us/product/bes995", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "sage-uk-bes995", "url": "https://www.sageappliances.com/en-gb/product/BES995", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "breville-us-bes980", "url": "https://www.breville.com/en-us/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-25"},
    {"id": "ozbargain-981985", "url": "https://www.ozbargain.com.au/node/981985", "type": "owner-report", "accessedAt": "2026-11-25"},
    {"id": "breville-us-manual-d26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/as/kbfnncc88s95tnwrwb4vf/BES995_USCM_IB_D26_LR", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "sage-uk-manual-e26", "url": "https://assets-dam.foodthinkers.com/ZKCA55LU/at/nhfwqzjzns6sqn5cpxc5bt8x/SES995_UK_UG2_E26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-08"},
    {"id": "breville-us-naked-58", "url": "https://www.breville.com/en-us/product/bea304wlw0zna1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-naked-58", "url": "https://www.sageappliances.com/en-gb/product/sea304wlw0zeu1", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-au-support-loosening", "url": "https://www.breville.com/en-au/support/article/ka0QU000002knkXYAQ", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "pesado-oracle-guide", "url": "https://pesado585.com/blogs/news/oracle-shower-screen-upgrade", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "pesado-compat-guide", "url": "https://pesado585.com/pages/compatibility-guide", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-au-pesado-review", "url": "https://coffeenerd.com.au/blogs/news/pesado-hd-shower-screen-review-is-it-worth-it-for-your-breville", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "coffeenerd-uk-which-pesado", "url": "https://uk.coffeenerd.com/blogs/news/which-pesado-hd-screen-is-right-for-you", "type": "merchant", "accessedAt": "2026-12-05"},
    {"id": "tomscoffeecorner-odb-review", "url": "https://tomscoffeecorner.com/sage-breville-oracle-dual-boiler-review/", "type": "professional-test", "accessedAt": "2026-12-08"},
    {"id": "coffeeblog-oracle-review", "url": "https://coffeeblog.co.uk/sage-oracle-review/", "type": "professional-test", "accessedAt": "2026-12-08"},
    {"id": "coffeekev-oracle-range", "url": "https://coffeekev.com/breville-oracle-range-review/", "type": "professional-test", "accessedAt": "2026-12-08"}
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
    },
    {
      "id": "auto-dial-in-motorised-grind",
      "statement": "The Oracle Dual Boiler manual describes an 'Auto Dial-In System' that 'monitors each espresso shot' and, if the shot 'was not ideal, it will make grind size adjustments automatically to improve your next espresso shot'; it can be turned off in settings. Grind size is motorised: 'Adjust your grind settings easily from fine to coarse via the touch screen.'",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 10, Features: 'AUTO DIAL-IN SYSTEM'; 'MOTORISED GRIND SIZE ADJUSTMENT'"},
        {"sourceId": "sage-uk-manual-e26", "locator": "p. 9, Features: 'AUTO DIAL-IN SYSTEM'; 'MOTORISED GRIND SIZE ADJUSTMENT'"}
      ]
    },
    {
      "id": "manual-mode-pressure-gauge",
      "statement": "The Oracle Dual Boiler manual describes a 'Manual Mode' reached by swiping up on the coffee drinks screen: 'View real-time feedback with the pressure gauge display and control your manual extraction by customising pre-infusion, blooming and extraction time.' It also lists low-pressure pre-infusion and an over-pressure valve.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 10, Features: 'MANUAL MODE'; 'Low Pressure Pre-Infusion'; 'Regulated Extraction Pressure'"},
        {"sourceId": "sage-uk-manual-e26", "locator": "p. 9, Features: same headings"}
      ]
    },
    {
      "id": "screen-and-milq-levels",
      "statement": "The Oracle Dual Boiler manual lists a '5.7 INCH HD TOUCH SCREEN' and Auto MilQ with adjustable temperatures from 45 °C to 75 °C (113 °F to 167 °F) and '9 texture levels'. The Oracle Jet manual lists a 5-inch screen and 8 texture levels.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 10, Features: '5.7 INCH HD TOUCH SCREEN'; 'AUTO MILQ'"},
        {"sourceId": "sage-uk-manual-e26", "locator": "p. 9, Features: '5.7 INCH HD TOUCH SCREEN'; 'AUTO MILQ'"}
      ],
      "note": "The Jet figures come from the Jet manuals (US E26 p. 10, UK H26 p. 10: '5 INCH HD TOUCH SCREEN', '8 texture levels'), recorded on the Oracle Jet card's sources."
    },
    {
      "id": "review-touch-successor-shared-burrs",
      "statement": "A hands-on reviewer (Tom's Coffee Corner, Oct 2025) writes that 'the new Oracle Dual Boiler is to me the replacement for the older Oracle Touch', noting that all original Oracle models were already dual boilers, and that 'The Jet and Dual Boiler share the same Baratza burrs, 58mm portafilter, and 12 ounce bean hopper'.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "tomscoffeecorner-odb-review", "locator": "Hands-on review (author's daily use, shot weights and drink volumes noted): introduction and grinder section; quoted phrases"}
      ],
      "note": "A reviewer's reading, not a manufacturer statement. The review doesn't compare the grinder to the Oracle Touch's."
    },
    {
      "id": "review-warmup-and-value",
      "statement": "The same hands-on review says 'the machine is ready after just 5 minutes, which is excellent for a dual boiler', that the portafilter and group take about 10 minutes to warm evenly, and rates it 'an A- for features, and a C- for value'. It also says the volume-based dosing means 'the doses can be inconsistent' (usually 18.5 g out, with outliers of 16 g or 20 g).",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "tomscoffeecorner-odb-review", "locator": "Hands-on review: heating / warm-up section; dosing section; verdict 'A- for features, and a C- for value'"}
      ],
      "note": "Informal observations from one reviewer's use, not a structured test."
    },
    {
      "id": "review-auto-dial-in-slow",
      "statement": "In a hands-on test of the Oracle Dual Boiler's Auto Dial-In, the reviewer was 'no closer to being dialled in after 4 shots' and noted it 'doesn't prompt you to purge the grinder in between'. The same review timed two milk drinks at 'four minutes and 32 seconds', about 40 seconds to steam milk, and 27–28 seconds for 200 ml of hot water.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "coffeeblog-oracle-review", "locator": "Hands-on review (auto dial-in shots, timed milk drinks): auto dial-in passage 'no closer to being dialled in after 4 shots'; workflow timing 'four minutes and 32 seconds'"}
      ],
      "note": "The review's Q&A labels '3 minutes for brew, and about 4 minutes and 45 seconds for steam' as the Jet, which contradicts its own comparison table; not recorded."
    },
    {
      "id": "review-dual-modes",
      "statement": "A hands-on reviewer (Coffee Kev, May 2026) says 'the most important feature of the Oracle Dual Boiler over the Oracle Jet, is the dual user modes' (auto and manual), and recommends the Dual Boiler for households making several drinks at once and the Jet for one or two drinks at a time.",
      "status": "supported",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "coffeekev-oracle-range", "locator": "Hands-on review (auto dial-in trials, timed milk drinks): verdict section; quoted phrase"}
      ],
      "note": "Written for new buyers; it doesn't address owners of an older Oracle."
    },
    {
      "id": "auto-off-range",
      "statement": "How short the Oracle Dual Boiler's auto-off can be set.",
      "status": "disputed",
      "verifiedAt": "2026-12-08",
      "evidence": [
        {"sourceId": "breville-us-manual-d26", "locator": "p. 10, Features: 'AUTO OFF' — 'between 5 min and 60 min'"},
        {"sourceId": "sage-uk-manual-e26", "locator": "p. 9, Features: 'AUTO OFF' — 'between 5 min and 60 min'"},
        {"sourceId": "coffeekev-oracle-range", "locator": "Hands-on review: complaint about a mandatory 5–20 minute auto-off"}
      ],
      "note": "The manuals say auto-off can be set between 5 and 60 minutes; the reviewer describes a mandatory 5–20 minute range. A firmware change could explain the difference; unresolved. Either way it is far shorter than the Oracle Touch's 0.5 to 8 hours (breville-oracle-touch/features-grind-dial-simultaneous)."
    }
  ]
}
```
