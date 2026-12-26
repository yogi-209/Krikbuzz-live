# Architecture

## Overview

React communicates with Express through REST APIs and a native WebSocket connection. MongoDB persists users, matches, deliveries, predictions and chat. The match simulator is an authoritative in-process service that writes each delivery before broadcasting it.

```text
React/Vite
  | REST
  v
Express API + JWT
  | Mongoose
  v
MongoDB

React
  | /ws replay and live delivery
  v
WebSocketServer
  ^
  | same delivery
Match Simulator
```

## Delivery order

1. The simulator creates a ball with an incremented match sequence.
2. The ball is persisted.
3. Match totals are updated.
4. The ball is faned out over WebSocket.

On reconnect, the server sends missed balls sorted by sequence and then switches the socket to live mode. Pending live balls are queued during replay to prevent a race from losing them.

## Database

- `User`: credentials and role
- `Match`: authoritative match and innings state
- `Ball`: one persisted delivery and extras
- `Prediction`: unique user/innings/over prediction
- `Chat`: persisted fan messages
- Fixture matches: live, upcoming or completed match records

## Authentication

Passwords are bcrypt-hashed. JWT bearer tokens carry user identity and role. Admin-only routes verify the database user role, not only the token claim.

## AI

Gemini receives only ball or stored-match context. API or quota failures use deterministic commentary and database-derived answers. The live simulator never waits for AI.
