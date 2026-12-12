# Breville / Sage Smart Grinder Pro

First researched for the standalone-grinder guide for Barista Express and Pro owners. Updated 2026-11-28 for the 'too coarse at the finest setting' troubleshooter. Updated 2026-12-12 for the dosing-funnel fit question: the START button and the portafilter switch, pausing to settle, grinding into the container. The espresso range, baskets, upper-burr procedure and cleaning come from Breville's manuals. The number of upper-burr positions and the factory default come from a review, an editorial guide and an owner report. The default is disputed.

```json
{
  "schemaVersion": 1,
  "id": "breville-smart-grinder-pro",
  "name": "Smart Grinder Pro",
  "category": "grinders",
  "updatedAt": "2026-12-12",
  "variants": [
    {"id": "bcg820-us", "sku": "BCG820BSSXL", "markets": ["US"], "name": "Breville Smart Grinder Pro", "brand": "Breville"},
    {"id": "bcg820-gb", "sku": "BCG820BSSUK", "markets": ["GB"], "name": "Sage Smart Grinder Pro", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bcg820", "url": "https://www.breville.com/en-us/product/bcg820", "type": "manufacturer", "accessedAt": "2026-11-24"},
    {"id": "sage-uk-bcg820", "url": "https://www.sageappliances.com/en-gb/product/BCG820", "type": "manufacturer", "accessedAt": "2026-11-24"},
    {"id": "coffeegeek-sgp-review", "url": "https://coffeegeek.com/reviews/fullreview/breville-smart-grinder-pro-full-review/", "type": "professional-test", "accessedAt": "2026-11-28"},
    {"id": "scg-express-vs-sgp", "url": "https://www.seattlecoffeegear.com/blogs/scg-blog/crew-comparison-breville-barista-express-vs-smart-grinder-pro", "type": "merchant", "accessedAt": "2026-11-24"},
    {"id": "ozbargain-899121", "url": "https://www.ozbargain.com.au/node/899121", "type": "owner-report", "accessedAt": "2026-11-24"},
    {"id": "breville-us-bes878", "url": "https://www.breville.com/en-us/product/bes878", "type": "manufacturer", "accessedAt": "2026-11-24"},
    {"id": "breville-na-manual-l26", "url": "https://assets.breville.com/BCG820/BCG820_USCM_IB_L26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "sage-uk-manual-b22", "url": "https://assets.sageappliances.com/BCG820/SCG820_UK_UG1_B22_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-12"},
    {"id": "breville-us-adjust-burrs-page", "url": "https://www.breville.com/en-us/my-products/producthub/bcg820/customizing-your-machine/how-to-adjust-the-conical-burrs", "type": "manufacturer", "accessedAt": "2026-11-28"},
    {"id": "breville-us-grinder-parts", "url": "https://www.breville.com/en-us/shop/coffee-grinders/parts/bcg820", "type": "manufacturer", "accessedAt": "2026-11-28"},
    {"id": "sage-uk-grinder-parts", "url": "https://www.sageappliances.com/en-gb/shop/coffee-grinders/parts", "type": "manufacturer", "accessedAt": "2026-11-28"},
    {"id": "coffeesnobs-1007258", "url": "https://coffeesnobs.com.au/forum/equipment/grinders/1007258-breville-smart-grinder-pro-grind-too-course", "type": "owner-report", "accessedAt": "2026-11-28"},
    {"id": "roasty-sgp-settings", "url": "https://www.roastycoffee.com/breville-smart-grinder-pro-settings/", "type": "professional-test", "accessedAt": "2026-11-28"},
    {"id": "ricambi-sp0027464", "url": "https://www.ricambi.com.au/breville-barista-express-upper-burr-from-pdc-1926", "type": "merchant", "accessedAt": "2026-11-28"},
    {"id": "home-barista-used-sgp", "url": "https://www.home-barista.com/grinders/problems-with-used-breville-smart-grinder-pro-t48957-20.html", "type": "owner-report", "accessedAt": "2026-11-28"}
  ],
  "claims": [
    {
      "id": "sixty-settings-conical",
      "statement": "Breville (US) and Sage (UK) both list 60 grind settings and stainless steel conical burrs for the Smart Grinder Pro, covering espresso to French press. Neither page states a burr diameter.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "breville-us-bcg820", "locator": "'With 60 unique settings, this programmable conical burr grinder...'; spec 'Stainless Steel Conical Burrs'"},
        {"sourceId": "sage-uk-bcg820", "locator": "'60 grind settings'; 'Stainless Steel Conical Burrs'"}
      ]
    },
    {
      "id": "portafilter-cradles",
      "statement": "The Smart Grinder Pro comes with two portafilter cradles, a small one for 50–54 mm portafilters and a large one for 58 mm, and can grind directly into a portafilter.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "breville-us-bcg820", "locator": "Accessories: 'Portafilter Cradle–Small 50-54mm', 'Portafilter Cradle–Large 58mm'"},
        {"sourceId": "sage-uk-bcg820", "locator": "Accessories: 'Portafilter Cradle–Small 50-54mm', 'Portafilter Cradle–Large 58mm'; 'Grind directly into a portafilter'"}
      ]
    },
    {
      "id": "timed-dosing-us",
      "variantId": "bcg820-us",
      "statement": "Breville describes Dosing iQ with grind time adjustable and programmable in 0.2-second increments, and a choice between 'shots' for espresso and 'cups' for French press or filter.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "breville-us-bcg820", "locator": "'Precision Digital Time allows you to adjust and program grind time in 0.2 second increments'; \"'cups' for French Press or Filter and 'shots' for Espresso\""}
      ]
    },
    {
      "id": "burr-group-shared-with-barista-express",
      "statement": "CoffeeGeek's review (Mark Prince, 1 Nov 2023) says the Smart Grinder Pro uses a 40 mm conical burr and a burr group that 'first showed up in the Dose Control Pro and Barista Express espresso machine', 'the same one that was in the Barista Express espresso machine'. Seattle Coffee Gear's 2016 comparison also found the Barista Express burrs were 'conical stainless steel like the Smart Grinder Pro'.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "coffeegeek-sgp-review", "locator": "'The main conical burr (40mm) and vane system sits below this top carrier'; 'New burr group, the same one that was in the Barista Express espresso machine'"},
        {"sourceId": "scg-express-vs-sgp", "locator": "Published Jul 8, 2016: 'We still checked out the burrs and found they were conical stainless steel like the Smart Grinder Pro!'"}
      ],
      "note": "Breville does not state this itself. It applies to the Barista Express only; see burr-group-shared-with-barista-pro."
    },
    {
      "id": "burr-group-shared-with-barista-pro",
      "statement": "Whether the Smart Grinder Pro uses the same burrs as the Barista Pro's built-in grinder.",
      "status": "unknown",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "breville-us-bes878", "locator": "Heading 'Baratza European Precision Burrs with 30 grind settings'"},
        {"sourceId": "breville-us-bcg820", "locator": "Spec 'Stainless Steel Conical Burrs' (no Baratza mention, no size)"}
      ],
      "note": "Breville markets the Barista Pro grinder with Baratza burrs but not the Smart Grinder Pro. No source compares the two. Don't extend the Express burr-sharing claim to the Pro."
    },
    {
      "id": "espresso-limitations-review",
      "statement": "CoffeeGeek's reviewer calls the Smart Grinder Pro 'a clumpy, clumpy grinder for espresso' that 'retains a lot of grinds', says 'you should never, ever single dose a Smart Grinder Pro', and notes that the adjustment doesn't lock positively into each click.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "coffeegeek-sgp-review", "locator": "Espresso section: 'This is a clumpy, clumpy grinder for espresso.'; 'It also retains a lot of grinds.'; 'You should never, ever single dose a Smart Grinder Pro.'"}
      ]
    },
    {
      "id": "owner-not-an-upgrade",
      "statement": "In an OzBargain thread (March 2025) where a Barista Express owner asked about a standalone grinder, one owner said the Smart Grinder Pro 'wont be an upgrade from the built in grinder you have in barista express'. Others suggested a DF54 or a Eureka Mignon at a similar price.",
      "status": "supported",
      "verifiedAt": "2026-11-24",
      "evidence": [
        {"sourceId": "ozbargain-899121", "locator": "laydownyourtongs, 28/03/2025 16:37; voo123, 25/03/2025 15:33 (DF54); laydownyourtongs, 25/03/2025 14:33 ('Eureka Mignon Manual, or DF54')"}
      ],
      "note": "This is owner opinion, not a measurement. It is the only comment in the thread that directly says the Smart Grinder Pro is no upgrade."
    },
    {
      "id": "espresso-range-and-start",
      "statement": "Breville's coffee chart puts espresso at grind settings 1–30 and recommends grind size setting 12 as the starting point for espresso, moving coarser or finer to adjust the flow together with the dose.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 10, Coffee Chart 'GRIND SETTING 1 – 30' (Espresso) and Step 3: 'we recommend selecting Grind Size setting 12 as a starting point'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 6, chart 'GRIND SIZE 1-30'; p. 7, 'we recommend selecting Grind Size setting 12 as a starting point'"}
      ]
    },
    {
      "id": "basket-guidance-us",
      "variantId": "bcg820-us",
      "statement": "Breville's North American manual says to use single-wall filter baskets when grinding fresh beans and the 1–30 espresso settings, and, with dual-wall filters, to start at grind setting 30 and go finer only if needed.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 9, 'Use single wall filter baskets when grinding fresh coffee beans. Use the finer 1–30 settings in the ESPRESSO range.'; p. 10, chart: 'If using Dual Wall Filters, we recommend starting at grind setting 30 and moving to a finer grind if needed.'"}
      ],
      "note": "The UK quick-start (B22, p. 6) carries the single-wall sentence but not the dual-wall starting point."
    },
    {
      "id": "upper-burr-extends-range",
      "statement": "Breville says some coffees need a wider grind range and the adjustable upper burr extends it. The procedure is to empty the hopper and grind out, remove the upper burr, move it one number coarser or finer, refit and lock it, then check the extraction, making only one adjustment at a time.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 14, Adjusting Conical Burrs: 'the ability to extend this range with an adjustable upper burr. We recommend making only one adjustment at a time.'; step 9 'Move adjustable top burr, 1 number, coarser or finer'; step 16 'Check your extraction'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 10, Adjusting Conical Burrs, same text and steps 1–15"},
        {"sourceId": "breville-us-adjust-burrs-page", "locator": "'Some coffees require a wider grind range to achieve optimal flavor. The adjustable upper burr lets you extend that range'"}
      ]
    },
    {
      "id": "upper-burr-ten-positions",
      "statement": "The upper burr carrier has 10 numbered positions, and a lower number moves the grind range finer.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "coffeegeek-sgp-review", "locator": "'can be adjusted in 10 different steps'; 'rotate the burr carrier counter clockwise half a centimeter (it's all well marked)'"},
        {"sourceId": "roasty-sgp-settings", "locator": "'a set of numbers (1-10) on the top burr's inside ring'; 'the lower the number, the finer the grind range'"},
        {"sourceId": "coffeesnobs-1007258", "locator": "Volante, 3 Feb 2025 10:24: 'The top burr has ten fixed settings'; moving from 6 to 4 made it finer"}
      ],
      "note": "Breville's manuals show the numbered ring with FINE and COARSE arrows (NA p. 14) but don't state the count in text. Roasty Coffee is an editorial guide, not a lab test."
    },
    {
      "id": "upper-burr-factory-default",
      "statement": "The factory position of the upper burr: Breville's North American manual says 6, but CoffeeGeek's reviewer says 5.",
      "status": "disputed",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 14, step 8 caption: 'Default setting is 6'"},
        {"sourceId": "coffeegeek-sgp-review", "locator": "'Out of the factory, it's set at 5, but can be adjusted in 10 different steps.'"},
        {"sourceId": "roasty-sgp-settings", "locator": "'Most machines come set to 6.'"},
        {"sourceId": "coffeesnobs-1007258", "locator": "Volante, 3 Feb 2025: theirs came at 6"}
      ],
      "note": "The manufacturer, an editorial guide and one owner say 6. CoffeeGeek's 2023 review says 5. The UK B22 quick-start shows the steps without the 'Default setting' panel. Tell readers to note their own position before moving it rather than assume a number."
    },
    {
      "id": "owner-upper-burr-6-to-4",
      "statement": "An owner of about 18 months whose shots ran 'too quick and weak' at the finest dial setting with new beans moved the upper burr from 6 to 4, re-tuned grind time and size, and kept that setup.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "coffeesnobs-1007258", "locator": "Volante, 27 Jan 2025 15:59 (problem, asks about adjusting the 'zero' point); 3 Feb 2025 10:24 (moved 6 to 4)"}
      ],
      "note": "A single owner report from Australia. They moved two steps at once, against the manual's one-step advice."
    },
    {
      "id": "tight-dial-run-while-turning",
      "statement": "If the grind size dial is tight, Breville says to run the grinder while turning the dial to release coffee grounds caught between the burrs.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 10, Note: 'If the Grind Size Dial is tight, run the grinder ... while turning the Grind Size Dial. This will release coffee grounds caught between the burrs.'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 7, same note"}
      ]
    },
    {
      "id": "clean-burrs-for-consistency",
      "statement": "Breville says regular burr cleaning helps the burrs grind consistently, 'especially important when grinding for espresso coffee'. The procedure is to remove the upper burr and brush the upper burr, lower burr and grind outlet.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 15, Cleaning Conical Burrs, steps 1–13"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 11, Cleaning Conical Burrs"}
      ]
    },
    {
      "id": "bean-freshness-us",
      "variantId": "bcg820-us",
      "statement": "Breville's US coffee tips recommend beans between 5 and 20 days after the 'roasted on' date, storing them in an airtight container rather than the hopper, and a 2-second purge before each use.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 16, Coffee Making Tips: 'Use coffee beans between 5 and 20 days after the ‘roasted on’ date'; 'Do not store beans in the bean hopper'; 'Run grinder for 2 seconds to purge'"}
      ]
    },
    {
      "id": "upper-burr-kit-pdc-split",
      "statement": "An Australian Breville parts retailer lists upper burr SP0027464 'from 1926 PDC (2019 Week 26 onwards)' for several Breville machines and the Smart Grinder Pro BCG820BTR4JAN1. It says the PDC batch date is on the model sticker under the machine.",
      "status": "supported",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "ricambi-sp0027464", "locator": "Product page 'Breville Barista Express Upper Burr FROM PDC 1926 - SP0027464': compatibility list includes 'BCG820BTR4JAN1'; 'MAKE SURE ITS FROM 1926 PDC (2019 Week 26 onwards)'"}
      ],
      "note": "Merchant listing in AU only, so use it for the PDC split and part identity, not price. The older pre-1926 part is listed elsewhere as SP0001801 (not fetched). Breville US lists an 'upper burr kit' among grinder parts but showed no BCG820 entry."
    },
    {
      "id": "burr-wear-signs",
      "statement": "How long the Smart Grinder Pro burrs last and how to tell worn burrs from a range that needs the upper-burr adjustment.",
      "status": "unknown",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "pp. 14–17: adjustment, cleaning and troubleshooting, with nothing on wear"},
        {"sourceId": "coffeegeek-sgp-review", "locator": "No burr-life figure; unit 'still working great today after about 400lbs through it' (overall durability)"}
      ],
      "note": "Checked all catalog manuals (NA L26, UK B22, IE 2021, EU F23, SE A21, PL E23, AU B23), the US and UK product pages and the US and UK parts pages. None gives a burr life or wear sign. Owner threads on wear (Home-Barista) returned 403."
    },
    {
      "id": "burr-contact-at-finest-upper",
      "statement": "Whether the finest upper-burr positions combined with the finest dial settings can make the burrs touch.",
      "status": "unknown",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 14: no warning about burr contact"},
        {"sourceId": "home-barista-used-sgp", "locator": "Thread not readable (HTTP 403); a search snippet mentions noise when set fully fine without beans"}
      ],
      "note": "Breville gives no warning. The only lead is an unread owner thread, so the writer may advise listening for burr contact but must not state it as Breville guidance."
    },
    {
      "id": "burr-kit-us-gb-availability",
      "statement": "The part number, price and availability of a Smart Grinder Pro burr kit from Breville US or Sage UK.",
      "status": "unknown",
      "verifiedAt": "2026-11-28",
      "evidence": [
        {"sourceId": "breville-us-grinder-parts", "locator": "Grinder parts lists 'Upper burr kit' with no model, part number or price"},
        {"sourceId": "sage-uk-grinder-parts", "locator": "Category page; no SCG820 parts or SKUs shown"}
      ],
      "note": "PartSelect (US) returned 403. Retailer naming for SP0008611 conflicts ('inner' vs 'outer' burr). A separate lower burr part was not confirmed."
    },
    {
      "id": "start-button-or-portafilter-switch",
      "statement": "The grinder can be started either by pressing and releasing the START|PAUSE|CANCEL button or by pushing the portafilter handle once against the portafilter activation switch. Manual grinding works the same way with press-and-hold on either one. The switch is not the only way to start a grind.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 7, Components K 'Portafilter Activation Switch: Activates or cancels grinder with a press of the portafilter'; p. 11, Automatic Grinding: 'Press and release either the START|PAUSE|CANCEL button or push the handle of your portafilter once'; p. 12, Manual Grinding"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 5, Components K 'Portafilter Activation Switch'; p. 8, Automatic Grinding, same 'either ... or' text; p. 9, Manual Grinding"}
      ]
    },
    {
      "id": "pause-to-settle",
      "statement": "Pressing START|PAUSE|CANCEL during grinding pauses it for 10 seconds, which Breville says lets you 'collapse or settle the coffee in the portafilter'. Pressing again within that time grinds the rest of the dose.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 12, Pause Function"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 8, Pause Function"}
      ]
    },
    {
      "id": "overfill-is-normal",
      "statement": "Breville says it is normal for the correct amount of coffee to appear overfilled in the portafilter, because untamped coffee is about three times the volume of tamped coffee.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 11, Automatic Grinding note; p. 17, Troubleshooting 'Portafilter overfills'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 12, Troubleshooting 'Portafilter overfills'"}
      ]
    },
    {
      "id": "grind-into-container",
      "statement": "To grind into the grinds container or a coffee filter, Breville says to slide the cradle out from under the grind outlet, then slide the grinds container (cap open) or filter directly under the outlet.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 10, 'Grinding into a grinds container or coffee filter': 'Remove cradle by sliding out from under the grind outlet'; 'Slide in grinds container with cap open'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 7, 'Grinding into grinds container or coffee filter', steps 1–2"}
      ]
    },
    {
      "id": "container-lid-us",
      "variantId": "bcg820-us",
      "statement": "Breville's North American manual says you can grind into the grinds container without the lid, but recommends keeping the lid on to prevent coffee grinds from escaping.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 11: 'You can grind into grinds container without the lid. However, we recommend keeping the lid on to prevent coffee grinds from escaping.'"}
      ],
      "note": "Not found in the UK B22 quick-start (pp. 6–9 checked)."
    },
    {
      "id": "cradle-max-two-shots",
      "statement": "With a portafilter cradle inserted, the maximum number of shots the grinder will dose is 2.",
      "status": "supported",
      "verifiedAt": "2026-12-12",
      "evidence": [
        {"sourceId": "breville-na-manual-l26", "locator": "p. 9, Note: 'Maximum number of shots with the cradle inserted is 2.'"},
        {"sourceId": "sage-uk-manual-b22", "locator": "p. 6, Note: 'Maximum number of shots with the cradle inserted is 2.'"}
      ]
    }
  ]
}
```
