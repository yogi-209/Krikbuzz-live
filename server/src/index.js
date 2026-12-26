import app from './app.js';
import { connectDatabase } from './db.js';
import { seedAdmin } from './seedAdmin.js';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { ensureDemoMatch, ensureFixtureMatches, deliverBall } from './services/matchService.js';
import Ball from './models/Ball.js';
import { setFanoutHandler } from './routes/matches.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDatabase();
    await seedAdmin();
    await ensureDemoMatch();
    await ensureFixtureMatches();
    const server = createServer(app);
    const wss = new WebSocketServer({ server, path: '/ws' });
    const fanCountByMatch = new Map();

    function broadcastFanCount(matchId) {
      const count = fanCountByMatch.get(matchId) || 0;
      const payload = JSON.stringify({ type: 'fan_count', matchId, count });
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN && client.matchId === matchId) client.send(payload);
      });
    }

    function fanout(matchId, message) {
      const payload = JSON.stringify(message);
      wss.clients.forEach((client) => {
        if (client.readyState !== WebSocket.OPEN || client.matchId !== matchId) return;
        if (message.type === 'ball' && !client.readyForLive) {
          client.pendingBalls = client.pendingBalls || new Map();
          client.pendingBalls.set(message.seq, message);
          return;
        }
        client.send(payload);
      });
    }
    setFanoutHandler(fanout);

    wss.on('connection', async (socket, request) => {
      const url = new URL(request.url, 'http://localhost');
      socket.matchId = url.searchParams.get('matchId') || 'demo';
      const requestedSince = Number.parseInt(url.searchParams.get('since') || '0', 10);
      const since = Number.isFinite(requestedSince) ? requestedSince : 0;
      socket.readyForLive = false;
      socket.lastDeliveredSeq = since;
      socket.pendingBalls = new Map();
      fanCountByMatch.set(socket.matchId, (fanCountByMatch.get(socket.matchId) || 0) + 1);
      broadcastFanCount(socket.matchId);
      socket.on('close', () => {
        fanCountByMatch.set(socket.matchId, Math.max(0, (fanCountByMatch.get(socket.matchId) || 1) - 1));
        broadcastFanCount(socket.matchId);
      });
      try {
        while (true) {
          const missed = await Ball.find({ matchId: socket.matchId, seq: { $gt: socket.lastDeliveredSeq } }).sort({ seq: 1 }).limit(100);
          if (!missed.length) break;
          missed.forEach((ball) => {
            socket.send(JSON.stringify({ ...ball.toObject(), type: 'ball', display: ball.wicket ? 'W' : String(ball.runs) }));
            socket.lastDeliveredSeq = Math.max(socket.lastDeliveredSeq, ball.seq);
          });
        }
        socket.readyForLive = true;
        const pending = [...socket.pendingBalls.values()].sort((a, b) => a.seq - b.seq);
        socket.pendingBalls.clear();
        pending.forEach((ball) => {
          if (ball.seq > socket.lastDeliveredSeq) {
            socket.send(JSON.stringify(ball));
            socket.lastDeliveredSeq = ball.seq;
          }
        });
      } catch (error) {
        console.error('WebSocket replay failed:', error.message);
      }
    });

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    setInterval(async () => {
      try {
        const ball = await deliverBall('demo');
        fanout('demo', ball);
      } catch (error) {
        console.error('Simulator failed:', error.message);
      }
    }, 2500);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

start();