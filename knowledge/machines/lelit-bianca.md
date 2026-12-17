# Lelit Bianca PL162T

```json
{
  "schemaVersion": 1,
  "id": "lelit-bianca",
  "name": "Lelit Bianca PL162T",
  "category": "machines",
  "updatedAt": "2026-12-17",
  "variants": [
    {"id": "lelit-bianca-us", "markets": ["US"], "name": "Lelit Bianca", "brand": "Lelit"},
    {"id": "lelit-bianca-gb", "markets": ["GB"], "name": "Lelit Bianca", "brand": "Lelit"}
  ],
  "sources": [
    {"id": "manufacturer-product", "url": "https://www.lelit.com/product/bianca-pl162t/", "type": "manufacturer", "accessedAt": "2026-11-21"},
    {"id": "lelit-us", "url": "https://www.lelit.com/en-us/product/bianca-pesbn03", "type": "manufacturer", "accessedAt": "2026-12-14"},
    {"id": "lelit-gb", "url": "https://www.lelit.com/en-gb/product/bianca-pesbn03", "type": "manufacturer", "accessedAt": "2026-12-14"},
    {"id": "kaffeemacher-bianca", "url": "https://kaffeemacher.de/en/blogs/coffee-knowledge/lelit-bianca", "type": "merchant", "accessedAt": "2026-12-17"}
  ],
  "claims": [
    {"id": "manual-flow-control", "statement": "LELIT says rotating the group paddle changes the water flow during extraction.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "PADDLE WITH REGISTERED DESIGN"}]},
    {"id": "group-compatibility", "statement": "LELIT specifies an L58E group compatible with LELIT58 barista tools.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "technical features — L58E group"}]},
    {"id": "simultaneous-brewing-and-steaming", "statement": "LELIT specifies separate boilers that allow brewing and steaming simultaneously.", "status": "supported", "verifiedAt": "2026-11-21", "evidence": [{"sourceId": "manufacturer-product", "locator": "DUAL BOILER"}]},
    {"id": "on-sale-us", "variantId": "lelit-bianca-us", "statement": "Lelit's US store lists the Bianca (code PESBN03 in the page address) at $2,999.95 with an Add to cart button.", "status": "supported", "verifiedAt": "2026-12-14", "evidence": [{"sourceId": "lelit-us", "locator": "H1 \"Bianca\", price block"}]},
    {"id": "on-sale-gb", "variantId": "lelit-bianca-gb", "statement": "Lelit's UK store lists the Bianca (code PESBN03 in the page address) at £2,299.95 with an Add to cart button.", "status": "supported", "verifiedAt": "2026-12-14", "evidence": [{"sourceId": "lelit-gb", "locator": "H1 \"Bianca\", price block"}]},
    {"id": "heatup-measured-v3", "statement": "Kaffeemacher measured the Bianca V3 at '17 minutes to target temperature and warm portafilter' (93 °C ±1 °C), 'about 8 to 12 minutes faster than the average Faema E61' machine. It says Lelit deliberately heats the brew boiler above target to warm the portafilter faster. The first shot averaged 92.03 °C, rising to 93.16 °C over five shots, and it recommends a flush shot after longer downtime.", "status": "supported", "verifiedAt": "2026-12-17", "evidence": [{"sourceId": "kaffeemacher-bianca", "locator": "Scace 2 heat-up test (KM protocol, readings at 15/20/25 min): 'Technical specifications of the Lelit Bianca V3' table; 'Lelit is smart: 17 minutes heat-up time'; 'Temperature stability'"}], "note": "Typed merchant to match how Kaffeemacher is typed on other cards (a coffee shop and roaster). This page says it no longer sells machines and describes its own measurement. Measured on the V3 only, with no figures yet for the V4. Retailer and owner figures elsewhere range from about 10 to 35 minutes (snippets only, not recorded)."}
  ]
}
```
