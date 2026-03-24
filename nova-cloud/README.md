# Nova Cloud

Amazon-focused backend service from the Nova Software stack.

## What It Did

Nova Cloud was the highly scalable server-side purchasing service that let users attach Amazon accounts, choose the products they wanted, and have the backend attempt checkout automatically when those items restocked.

It was built to stay online continuously, react to incoming stock signals in real time, and turn shared restock intelligence into immediate Amazon checkout attempts across a large account pool.

This project handled the parts of the product that needed to run continuously and at scale:

- loading customer Amazon profiles and saved product targets from the database
- listening for restock pings and matching them to active accounts
- maintaining account session data, carts, cookies, and checkout CSRF values
- distributing requests across multiple `Proteus` HTTP worker instances and proxy pools
- attempting add-to-cart and checkout flows using several Amazon-specific strategies
- sending cloud logs, login failures, test results, and checkout notifications back to users

In practice, this was the always-on Amazon cloud module behind the Nova product. Instead of relying only on a local desktop task, users could keep cloud accounts ready on the backend and let the service react the moment inventory appeared.

## Scale And Impact

This service sat inside a larger Nova network that, across its Amazon and Walmart automation, purchased 50,000+ Xbox and PS5 consoles and more than $50 million in total inventory.

At peak usage, thousands of users were connected to shared websocket infrastructure at the same time. That architecture let alerts, restock detections, and purchase signals behave like a distributed hivemind: once stock was detected anywhere in the network, the backend could fan that information out and act on it immediately.

## Main Areas

- `amazon/`: Amazon add-to-cart, buy box, turbo checkout, cart clearing, login testing, and order confirmation logic
- `database/`: account, cart, item, analytics, and CSRF persistence
- `nhttp/`: custom HTTP client and `Proteus` worker management
- `notifications/`: Discord, Matrix, and cloud event notifications
- `amazon.go`: the main orchestration layer that loads accounts, listens for messages, and dispatches restock-driven checkout attempts

## Tech Snapshot

- Go 1.17
- MongoDB via `mongoose` and Go MongoDB libraries
- Gin for server endpoints
- IPC messaging between Go and Node processes
- websocket and notification integrations

## Archive Note

This is historical production code preserved for reference. It has not been modernized or refactored into a current backend service, and generated worker binaries plus environment-specific files have been omitted from the public snapshot.
