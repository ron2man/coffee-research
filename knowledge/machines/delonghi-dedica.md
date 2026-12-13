# De'Longhi Dedica DeLuxe

UK EC685M variant. The reader's typical current entry machine. Supported claim: De'Longhi documents both ground-coffee and E.S.E. pod brewing. The manual itself couldn't be read.

```json
{
  "schemaVersion": 1,
  "id": "delonghi-dedica",
  "name": "De'Longhi Dedica DeLuxe",
  "category": "machines",
  "updatedAt": "2026-12-13",
  "variants": [
    {
      "id": "ec685m-gb",
      "sku": "EC685M",
      "markets": ["GB"],
      "name": "De'Longhi Dedica DeLuxe",
      "brand": "De'Longhi"
    }
  ],
  "sources": [
    {
      "id": "delonghi-gb-ec685m-support",
      "url": "https://www.delonghi.com/en-gb/s/EC685M",
      "type": "manufacturer",
      "accessedAt": "2026-12-13"
    },
    {
      "id": "delonghi-manual-5713234601",
      "url": "https://dls.delonghigroup.com/files/docs/5/EN-5713234601.pdf",
      "type": "manufacturer",
      "accessedAt": "2026-12-13"
    }
  ],
  "claims": [
    {
      "id": "gb-ground-and-ese-supported",
      "variantId": "ec685m-gb",
      "statement": "De'Longhi's UK support page for the Dedica DeLuxe EC685M lists guides titled 'How to make an espresso using ground coffee' and 'How to make espresso coffee using E.S.E pods'.",
      "status": "supported",
      "verifiedAt": "2026-12-13",
      "evidence": [
        {
          "sourceId": "delonghi-gb-ec685m-support",
          "locator": "Support guides list — 'How to make an espresso using ground coffee'; 'How to make espresso coffee using E.S.E pods'"
        }
      ]
    },
    {
      "id": "ese-filter-details-unknown",
      "statement": "Which filter the Dedica uses for E.S.E. pods, whether its ground-coffee filters are pressurised, and whether pods brew one at a time is not confirmed from a readable manufacturer document.",
      "status": "unknown",
      "verifiedAt": "2026-12-13",
      "evidence": [
        {
          "sourceId": "delonghi-manual-5713234601",
          "locator": "Not read: PDF exceeded the fetch size limit"
        }
      ],
      "note": "Search snippets of EC685 manuals describe a separate pod filter marked on the bottom, pods conforming to the ESE standard, and 'only one coffee at a time' with pods, but no manual page could be opened. A second De'Longhi PDF (EN-57132C8997) turned out to be a print file, not a manual. Don't state filter names or the one-pod rule. The US variant wasn't checked."
    }
  ]
}
```
