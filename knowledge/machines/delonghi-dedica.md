# De'Longhi Dedica DeLuxe

UK and US EC685M variants. The reader's typical current entry machine. Supported: De'Longhi documents ground-coffee and E.S.E. pod brewing, and how to cool the machine after steaming. The manual itself couldn't be read.

```json
{
  "schemaVersion": 1,
  "id": "delonghi-dedica",
  "name": "De'Longhi Dedica DeLuxe",
  "category": "machines",
  "updatedAt": "2026-12-21",
  "variants": [
    {"id": "ec685m-gb", "sku": "EC685M", "markets": ["GB"], "name": "De'Longhi Dedica DeLuxe", "brand": "De'Longhi"},
    {"id": "ec685m-us", "sku": "EC685M", "markets": ["US"], "name": "De'Longhi Dedica Deluxe", "brand": "De'Longhi"}
  ],
  "sources": [
    {"id": "delonghi-gb-ec685m-support", "url": "https://www.delonghi.com/en-gb/s/EC685M", "type": "manufacturer", "accessedAt": "2026-12-13"},
    {"id": "delonghi-manual-5713234601", "url": "https://dls.delonghigroup.com/files/docs/5/EN-5713234601.pdf", "type": "manufacturer", "accessedAt": "2026-12-13"},
    {"id": "delonghi-us-ec685m-support", "url": "https://www.delonghi.com/en-us/manuals/dedica-deluxe-manual-espresso-machine-cappuccino-maker-stainless-steel-ec685m/p/EC685M", "type": "manufacturer", "accessedAt": "2026-12-21"},
    {"id": "delonghi-us-faq-82729", "url": "https://www.delonghi.com/en-us/faqs/Why-are-the-control-panel-lights-flashing-after-I-used-the-frother-on-my-Dedica/a/82729", "type": "manufacturer", "accessedAt": "2026-12-21"},
    {"id": "delonghi-gb-faq-82729", "url": "https://www.delonghi.com/en-gb/faqs/Why-are-the-control-panel-lights-flashing-after-I-used-the-frother-on-my-Dedica/a/82729", "type": "manufacturer", "accessedAt": "2026-12-21"},
    {"id": "delonghi-pdf-57132c8971", "url": "https://dls.delonghigroup.com/files/docs/5/EN-57132C8971.pdf", "type": "manufacturer", "accessedAt": "2026-12-21"}
  ],
  "claims": [
    {
      "id": "gb-ground-and-ese-supported",
      "variantId": "ec685m-gb",
      "statement": "De'Longhi's UK support page for the Dedica DeLuxe EC685M lists guides titled 'How to make an espresso using ground coffee' and 'How to make espresso coffee using E.S.E pods'.",
      "status": "supported",
      "verifiedAt": "2026-12-13",
      "evidence": [{"sourceId": "delonghi-gb-ec685m-support", "locator": "Support guides list — 'How to make an espresso using ground coffee'; 'How to make espresso coffee using E.S.E pods'"}]
    },
    {
      "id": "ese-filter-details-unknown",
      "statement": "Which filter the Dedica uses for E.S.E. pods, whether its ground-coffee filters are pressurised, and whether pods brew one at a time is not confirmed from a readable manufacturer document.",
      "status": "unknown",
      "verifiedAt": "2026-12-13",
      "evidence": [{"sourceId": "delonghi-manual-5713234601", "locator": "Not read: PDF exceeded the fetch size limit"}],
      "note": "Search snippets of EC685 manuals describe a separate pod filter marked on the bottom, pods conforming to the ESE standard, and 'only one coffee at a time' with pods, but no manual page could be opened. A second De'Longhi PDF (EN-57132C8997) turned out to be a print file, not a manual. Don't state filter names or the one-pod rule. The US variant wasn't checked."
    },
    {
      "id": "after-steam-cool-down",
      "statement": "De'Longhi's Dedica FAQ says that if both coffee buttons are blinking after using the frother, 'the temperature is too high to brew the espresso correctly'. To cool the machine, turn the steam dial to ON to let water out of the machine; when the water stops, turn the dial to 'O' and the machine is ready to brew again. The US EC685M support page also lists a guide titled 'How to quickly cool the boiler'.",
      "status": "supported",
      "verifiedAt": "2026-12-21",
      "evidence": [
        {"sourceId": "delonghi-gb-faq-82729", "locator": "FAQ 'Why are the control panel lights flashing after I used the frother on my Dedica?', full answer"},
        {"sourceId": "delonghi-us-faq-82729", "locator": "FAQ 'Why are the control panel lights flashing after I used the frother on my Dedica?', full answer"},
        {"sourceId": "delonghi-us-ec685m-support", "locator": "Support guides list, 'How to quickly cool the boiler' (title only)"}
      ],
      "note": "The FAQ names the Dedica but no model number. The UK and US pages carry the same text."
    },
    {
      "id": "heating-and-basket-unknown",
      "statement": "The Dedica DeLuxe's heating system, portafilter diameter and whether its supplied filters are pressurised are not confirmed from a readable De'Longhi source.",
      "status": "unknown",
      "verifiedAt": "2026-12-21",
      "evidence": [
        {"sourceId": "delonghi-us-ec685m-support", "locator": "Visible content: no heating system, heat-up time, pump pressure or filter details"},
        {"sourceId": "delonghi-pdf-57132c8971", "locator": "Not read: PDF returned no readable text"}
      ],
      "note": "A retailer-style guide calls the Dedica a thermoblock machine with pressurised baskets, but no manufacturer page confirming either was read. Don't state a thermoblock or a basket size."
    }
  ]
}
```
