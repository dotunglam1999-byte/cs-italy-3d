const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { ITALY_MAP } = require('./public/map.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const MAX_PER_TEAM = 4; // Đấu đội 4vs4
const TARGET_KILLS = 40; // Đội nào đạt 40 mạng trước sẽ thắng
const MATCH_DURATION_SEC = 10 * 60; // 10 phút mỗi trận

const rooms = {};

function getOrCreateRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      id: roomId,
      players: {},
      scores: { CT: 0, T: 0 },
      timeLeft: MATCH_DURATION_SEC,
      finished: false
    };
  }
  return rooms[roomId];
}

function getTeamCounts(room) {
  let CT = 0, T = 0;
  for (const id in room.players) {
    if (room.players[id].team === 'CT') CT++;
    else if (room.players[id].team === 'T') T++;
  }
  return { CT, T };
}

function getSpawnPoint(team, index) {
  const list = ITALY_MAP.SPAWNS[team];
  return list[index % list.length];
}

io.on('connection', (socket) => {
  let currentRoomId = null;

  socket.on('getRoomCounts', (roomId) => {
    roomId = (roomId || 'ITALY-1').trim().toUpperCase();
    const room = getOrCreateRoom(roomId);
    socket.emit('roomCounts', getTeamCounts(room));
  });

  socket.on('joinGame', ({ roomId, name, team }) => {
    roomId = (roomId || 'ITALY-1').trim().toUpperCase();
    const room = getOrCreateRoom(roomId);
    const counts = getTeamCounts(room);

    // Tự động cân bằng nếu đội chọn đã đủ 4 người
    if (team !== 'CT' && team !== 'T') {
      team = counts.CT <= counts.T ? 'CT' : 'T';
    }
    if (counts[team] >= MAX_PER_TEAM) {
      const other = team === 'CT' ? 'T' : 'CT';
      if (counts[other] >= MAX_PER_TEAM) {
        socket.emit('joinError', 'Phòng đã đủ 8/8 người chơi (4vs4)!');
        return;
      }
      team = other;
    }

    currentRoomId = roomId;
    socket.join(roomId);

    const spawn = getSpawnPoint(team, counts[team]);
    room.players[socket.id] = {
      id: socket.id,
      name: (name || 'Player').substring(0, 16),
      team: team,
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      yaw: spawn.yaw,
      pitch: 0,
      hp: 100,
      alive: true,
      kills: 0,
      deaths: 0
    };

    socket.emit('initGame', {
      selfId: socket.id,
      room: {
        id: room.id,
        players: room.players,
        scores: room.scores,
        timeLeft: room.timeLeft
      }
    });

    socket.to(roomId).emit('playerJoined', room.players[socket.id]);
    io.to(roomId).emit('roomCounts', getTeamCounts(room));
  });

  // Cập nhật di chuyển từ client
  socket.on('move', (data) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const p = rooms[currentRoomId].players[socket.id];
    if (!p || !p.alive) return;

    p.x = data.x;
    p.y = data.y;
    p.z = data.z;
    p.yaw = data.yaw;
    p.pitch = data.pitch;
  });

  // Xử lý bắn súng & tính sát thương
  socket.on('shoot', ({ origin, endPoint, hitId, isHeadshot, weapon }) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    if (room.finished) return;

    const shooter = room.players[socket.id];
    if (!shooter || !shooter.alive) return;

    // Gửi tia đạn cho người khác thấy
    socket.to(currentRoomId).emit('bulletTracer', {
      shooterId: socket.id,
      origin,
      endPoint
    });

    if (hitId && room.players[hitId]) {
      const victim = room.players[hitId];
      if (!victim.alive || victim.team === shooter.team) return;

      let dmg = weapon === 'pistol' ? 35 : 28;
      if (isHeadshot) dmg = weapon === 'pistol' ? 95 : 85;

      victim.hp = Math.max(0, victim.hp - dmg);

      socket.emit('hitConfirm', { isHeadshot, hpLeft: victim.hp });
      io.to(hitId).emit('tookDamage', { hp: victim.hp, fromId: socket.id });

      if (victim.hp <= 0) {
        victim.alive = false;
        victim.deaths += 1;
        shooter.kills += 1;
        room.scores[shooter.team] += 1;

        io.to(currentRoomId).emit('playerKilled', {
          killerId: shooter.id,
          killerName: shooter.name,
          killerTeam: shooter.team,
          victimId: victim.id,
          victimName: victim.name,
          victimTeam: victim.team,
          isHeadshot,
          weapon,
          scores: room.scores
        });

        // Kiểm tra điều kiện thắng 40 mạng
        if (room.scores[shooter.team] >= TARGET_KILLS) {
          finishMatch(room, shooter.team);
        } else {
          // Hồi sinh sau 3 giây
          const roomIdSnapshot = currentRoomId;
          setTimeout(() => {
            if (!rooms[roomIdSnapshot]) return;
            const v = rooms[roomIdSnapshot].players[hitId];
            if (!v || rooms[roomIdSnapshot].finished) return;
            const sp = getSpawnPoint(v.team, Math.floor(Math.random() * 4));
            v.x = sp.x; v.y = sp.y; v.z = sp.z; v.yaw = sp.yaw; v.pitch = 0;
            v.hp = 100;
            v.alive = true;
            io.to(roomIdSnapshot).emit('playerRespawned', v);
          }, 3000);
        }
      }
    }
  });

  socket.on('disconnect', () => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    delete room.players[socket.id];
    io.to(currentRoomId).emit('playerLeft', socket.id);
    io.to(currentRoomId).emit('roomCounts', getTeamCounts(room));

    if (Object.keys(room.players).length === 0) {
      delete rooms[currentRoomId];
    }
  });
});

function finishMatch(room, winnerTeam) {
  room.finished = true;
  io.to(room.id).emit('matchEnded', {
    winner: winnerTeam,
    scores: room.scores
  });

  // Reset trận mới sau 8 giây
  setTimeout(() => {
    if (!rooms[room.id]) return;
    room.scores = { CT: 0, T: 0 };
    room.timeLeft = MATCH_DURATION_SEC;
    room.finished = false;

    let ctIdx = 0, tIdx = 0;
    for (const id in room.players) {
      const p = room.players[id];
      const sp = getSpawnPoint(p.team, p.team === 'CT' ? ctIdx++ : tIdx++);
      p.x = sp.x; p.y = sp.y; p.z = sp.z; p.yaw = sp.yaw; p.pitch = 0;
      p.hp = 100;
      p.alive = true;
      p.kills = 0;
      p.deaths = 0;
    }
    io.to(room.id).emit('matchReset', {
      players: room.players,
      scores: room.scores,
      timeLeft: room.timeLeft
    });
  }, 8000);
}

// Đồng bộ vị trí 20 lần/giây (20Hz)
setInterval(() => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    const snapshot = {};
    for (const id in room.players) {
      const p = room.players[id];
      snapshot[id] = {
        x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch,
        hp: p.hp, alive: p.alive, kills: p.kills, deaths: p.deaths
      };
    }
    io.to(roomId).emit('stateUpdate', snapshot);
  }
}, 50);

// Đồng hồ đếm ngược mỗi giây
setInterval(() => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    if (room.finished || Object.keys(room.players).length === 0) continue;
    room.timeLeft -= 1;
    io.to(roomId).emit('timeUpdate', room.timeLeft);
    if (room.timeLeft <= 0) {
      let winner = 'DRAW';
      if (room.scores.CT > room.scores.T) winner = 'CT';
      else if (room.scores.T > room.scores.CT) winner = 'T';
      finishMatch(room, winner);
    }
  }
}, 1000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`CS Italy 3D 4v4 Server đang chạy tại: http://localhost:${PORT}`);
});