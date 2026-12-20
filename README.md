# NSUT Circulars

Every official notice, datesheet and circular posted on the NSUT IMS notice board, in one searchable list. PDFs open in one tap.

Unofficial and student-built. It reads only the public notice board (`notifications.php`). It never asks for a login, and it stores no personal data.

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org)
[![AutoSync](https://img.shields.io/badge/AutoSync-every_30_min-brightgreen)](.github/workflows/sync_notices.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B)](LICENSE)

## What it does

- **Search the whole archive.** Fuzzy search runs in the browser across every circular back to 2016 (about 10,400). Press <kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd> to focus it.
- **Filter by what matters.** Category cards (Exams & datesheets, Academics, Hostels, Placements, Sports & NSS) show how many circulars match the current view. Press one to narrow the list.
- **See who is posting.** The "Posted per day" chart covers the last 30 days. Click a day to show only that day's circulars. The department list ranks who posted in the current view, and clicking a department filters to it.
- **Know what is new.** A dot marks every circular that arrived since your last visit. The line under the title says how many arrived.
- **Read in place.** PDFs stream through `/api/document`, which adds the referer the IMS portal requires. You can download, open in a new tab or copy a shareable link.
- **Check IMS now.** Fetches the live notice board on demand, for circulars posted since the last archive sync. Anything new is kept in `localStorage`.
- **Install it.** It's a PWA with an offline fallback and add-to-home-screen support on Android and iOS.

## How the data stays fresh

```mermaid
flowchart LR
    IMS["IMS notice board<br>(notifications.php)"] --> S["scripts/scrape_notices.ts / .py"]
    GH["GitHub Actions (every 30 min)"] -.-> S
    PH["Termux worker on a phone"] -.-> S
    S --> FULL["public/data/notices.json<br>(full archive)"]
    S --> RECENT["public/data/notices-recent.json<br>(newest 1,500)"]
    RECENT -->|first paint| UI["Circulars page"]
    FULL -->|loaded in background| UI
    UI -->|Check IMS now| LIVE["/api/notices/live"] --> IMS
```

Each sync commits the two JSON files as an `AutoSync:` commit. Vercel then redeploys. Every notice records `scrapedAt`, the time the scraper first saw it. IMS itself publishes only a date, so this is the closest thing to an arrival time.

## Layout

```
src/
  app/
    page.tsx                  the circulars screen (state, filters, layout)
    layout.tsx                font, footer, install prompt, service worker
    globals.css               design tokens and every component style
    api/document/             PDF proxy for IMS documents
    api/notices/live/         on-demand scrape of the live notice board
    api/telegram/webhook/     Telegram bot: browse, search and receive circular PDFs
    api/whatsapp/webhook/     WhatsApp bot: same, over the Cloud API
  components/notices/         SearchField, CategoryCounts, NoticeList, ArrivalsChart,
                              DepartmentList, NoticeModal (the viewer)
  lib/notices/                types, formatting and category rules, scraper
  lib/search/fuse_indexer.ts  Fuse.js index
scripts/                      scrapers and the Termux worker
public/data/                  the archive the site serves
```

## API

| Route | What it does |
| --- | --- |
| `GET /api/notices/live` | Scrapes the live notice board. Edge-cached for 60 s. Returns `{ success, count, notices }`. |
| `GET /api/document?url=<encoded IMS url>` | Streams an IMS document with the portal's referer, so it can be previewed in the page. |
| `POST /api/telegram/webhook` | Telegram bot commands: `/notices`, `/exams`, `/hostels`, `/academics`, `/placements`, `/latest`, `/search <words>`. |
| `POST /api/whatsapp/webhook` | WhatsApp Cloud API bot with the same catalogue. |

## Develop

```bash
git clone git@github.com:punitr2007/ims_app.git
cd ims_app
npm install
npm run dev              # http://localhost:3000

npm run scrape:notices   # newest notices
npm run scrape:archive   # full history
npm run build
```

### Phone worker (Termux)

```bash
cd ~/Projects/ims_app
chmod +x scripts/phone_notices_worker.sh
./scripts/phone_notices_worker.sh            # one run
# crontab -e
15,45 * * * * /data/data/com.termux/files/home/Projects/ims_app/scripts/phone_notices_worker.sh >/dev/null 2>&1
```

## Notice

This is an independent student project and is not affiliated with NSUT. Every circular and document belongs to Netaji Subhas University of Technology and is served from imsnsit.org. The site reads only the public notice board.

MIT licensed. Maintained by [Punit Ranjan](https://github.com/punitr2007).
