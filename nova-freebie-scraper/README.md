# Nova Freebie Scraper

Social-source scraper for Amazon deal discovery and alerting.

## What It Did

Nova Freebie Scraper watched social channels where Amazon deals were posted first, then turned those posts into structured deal data the rest of the Nova ecosystem could use.

Its core job was not generic web scraping. It was focused on finding Amazon freebies, heavy discounts, coupon deals, and time-sensitive offers from communities that posted them early.

The codebase includes scrapers and parsers for:

- Facebook groups and marketplace sources
- Telegram deal channels
- OfferUp and other resale-style monitoring experiments
- Amazon short links, coupon metadata, and deal status resolution

Once a post or message was detected, the scraper would resolve the link, extract product and promotion details, de-duplicate previously seen alerts, and emit the result through sockets or webhook-style notification paths.

## Why It Mattered

This project fed the discovery side of Nova's shared alert network. It helped turn public social chatter into actionable inventory intelligence that could be broadcast across thousands of connected users.

Within the broader Nova platform, that shared signal architecture behaved like a hivemind: valuable deals and restock clues found by one part of the system could be surfaced to the rest of the network almost immediately.

Those signals fed into a purchasing stack that, across Amazon and Walmart automation, moved 50,000+ Xbox and PS5 consoles and more than $50 million in inventory.

## Main Areas

- `facebook/`: Facebook group and marketplace scraping logic
- `telegram/`: Telegram Web scraping for deal channels
- `offerup/`: resale and collector-market monitoring experiments
- `requests/`: Amazon deal resolution, promo parsing, and metadata extraction
- `tls/`: HTTP client and request middleware helpers

## Tech Snapshot

- Node.js
- Playwright
- Socket-based event delivery
- Discord/webhook integrations
- Custom request resolvers for Amazon deal data

## Archive Note

This is an archived working codebase from the Nova stack. It remains useful as a record of how social deal monitoring fed Amazon-focused alerting and automation workflows, with local runtime-only files excluded where they did not add source value.
