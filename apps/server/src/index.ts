/**
 * Chess Realms realtime server — Phase 0 stub.
 * Phase 5 adds matchmaking, authoritative move validation via chess-core, and server clocks (ADR-006).
 */
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const PORT = Number(process.env.PORT ?? 4000);
const http = createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }
  res.writeHead(404).end();
});

const io = new Server(http, { cors: { origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000' } });

io.on('connection', (socket) => {
  socket.emit('hello', { server: 'chess-realms', phase: 0 });
});

http.listen(PORT, () => console.log(`chess-realms server on :${PORT}`));
