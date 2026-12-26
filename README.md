# Krikbuzz Live

A mobile-first real-time cricket match centre built for the AccioJob Full Stack Developer challenge.

## Technology

- React and Vite
- Express and Node.js
- MongoDB and Mongoose
- Native WebSockets
- JWT and bcrypt
- Gemini AI with deterministic fallbacks

## Features

- JWT signup, login, logout and admin roles
- Password reset with Resend email
- Demo match with persisted sequenced deliveries
- Real-time scoreboard and reconnect replay
- Full scorecard, playing XI and reserves
- Predictions and live leaderboard
- Moderated realtime fan chat
- Grounded Ask the Match and AI commentary
- Live, upcoming and completed match browser with fixture details

## Local setup

```sh
npm install --prefix server
npm install --prefix client
npm run dev:server
npm run dev --prefix client
```

Copy `server/.env.example` to `server/.env` and configure:

```text
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/krikbuzz
JWT_SECRET=a-long-random-secret
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=a-strong-password
APP_URL=http://127.0.0.1:5000
RESEND_API_KEY=
EMAIL_FROM=Krikbuzz Live <onboarding@resend.dev>
GEMINI_API_KEY=
```

Do not commit `server/.env`.

## API

- `GET /api/health`
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/matches`
- `GET /api/matches/:id`
- `GET /api/matches/:id/balls?since=<seq>`
- `POST /api/matches/:id/predictions`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat`
- `POST /api/matches/:id/ask`
- `POST /api/matches/:id/simulate`

WebSocket: `ws://host/ws?matchId=demo&since=<seq>`.

## Tests

```sh
npm test --prefix server
npm run lint --prefix client
npm run build
```

## AI

Gemini can be created at https://aistudio.google.com/app/apikey.
The app automatically falls back to factual deterministic commentary and grounded match answers if the API is unavailable or quota limited.
