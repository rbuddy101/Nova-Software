# Nova Task Engine

High-speed execution engine from the Nova Software stack.

## What It Did

Nova Task Engine was the runtime that executed fast purchasing logic outside the desktop UI. It received tasks over IPC, prepared sessions and clients, listened for restock signals, and ran checkout logic against supported targets.

Originally, it served as the task engine behind the Nova front end. Over time it was adapted into a more specialized drop bot, especially for Scotty Cameron releases, where timing, restock detection, and captcha handling mattered more than a typical retailer flow.

Before Scotty Cameron moved major releases to raffle mode, this engine was used to automate hundreds of thousands of dollars in putter purchases. The code reflects that evolution: part general retail task runner, part purpose-built release bot.

## Scale And Impact

As part of the broader Nova stack, this execution layer helped support an automation network that moved more than $50 million in inventory, including 50,000+ Xbox and PS5 console purchases across the Amazon and Walmart modules.

It also operated inside a real-time shared signal environment. Thousands of users could be online simultaneously, consuming and contributing to websocket-driven alerts that made the platform behave less like isolated tasks and more like a coordinated purchasing hivemind.

## Main Areas

- `main.go`: startup, IPC handling, worker initialization, and task dispatch
- `ace/`: Scotty Cameron monitoring, restock handling, carting, checkout, and release timing logic
- `shopify/`: Shopify-oriented request and checkout flows
- `autosolve/`: AYCD AutoSolve integration for hCaptcha solving
- `nhttp/`: custom HTTP client and worker instance management
- `notifications/` and `utils/`: status reporting and helper logic

## Notable Behavior

- spins up multiple HTTP worker instances for concurrent task execution
- accepts task and restock messages over IPC
- prepares sessions ahead of scheduled drops
- stores short-lived restock and captcha state on disk
- supports both general Shopify-style flows and a later Scotty Cameron-specific path

## Tech Snapshot

- Go 1.17
- Node.js bridge scripts
- AYCD AutoSolve integration
- IPC messaging between desktop and worker processes
- custom HTTP client infrastructure for high-frequency checkout attempts

## Archive Note

This repository preserves the task engine in its later historical form, including the Scotty Cameron adaptation that followed its original use with the Nova desktop application. Generated worker binaries and machine-specific files have been omitted from the public snapshot.
