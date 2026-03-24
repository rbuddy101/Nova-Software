# Nova Front End Application

Electron desktop client for the Nova Software platform.

## What It Did

This was the main application customers interacted with. It provided the operational UI for running Nova locally, managing accounts, and launching automation against supported retailers.

From this app, users could:

- create and manage shopping tasks
- add billing and browser profiles
- manage proxies, settings, analytics, and captcha-related workflows
- run Amazon and Walmart purchasing tasks
- work with Best Buy and freebie-related modules
- request private items or SKUs
- connect to Nova Cloud workflows such as cloud accounts and server-side purchasing

In other words, this was the control panel for the Nova product. The backend and task engine did the heavy execution work, but this app was where users configured everything and started it.

## Scale And Impact

The Amazon and Walmart modules exposed through this client were not small hobby automations. At peak, Nova's purchasing stack was responsible for acquiring more than 50,000 Xbox and PS5 consoles and over $50 million in total inventory.

This desktop app was the front door to that system for thousands of active online users. Through shared websocket connectivity and synchronized alert delivery, users effectively operated inside a networked "hivemind" where restock signals, item intelligence, and opportunities could spread across the platform in real time.

## Main Areas

- `renderer/`: desktop UI, menus, and task/profile/settings screens
- `amazon/`, `Walmart/`, `bestbuy/`: retailer-specific login, request, and task helpers
- `freebie/`: freebie and deal-oriented client logic
- `new-task-manager.js`: local task orchestration and task lifecycle management
- `TaskEngine.js`: integration point with the separate Nova task engine
- `updater.js`: desktop auto-update flow

## Tech Snapshot

- Electron
- Node.js
- `electron-builder` packaging
- IPC integration with Go-based task workers
- Puppeteer and browser automation helpers

## Archive Note

This is a historical desktop application archive. It has been kept largely as-is to document how Nova exposed task creation, profile management, and multi-site automation to end users, with generated worker binaries and local build-only artifacts removed from the public snapshot.
