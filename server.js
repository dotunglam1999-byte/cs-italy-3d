const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { ITALY_MAP } = require('./public/map.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const MAX_PER_TEAM = 4;
const TARGET_KILLS = 40;
const MATCH_DURATION_SEC = 10 * 60;
const START_MONEY = 3200;

// Bảng giá và thông số vũ khí, lựu đạn, giáp giống CS / CF
const SHOP_CATALOG = {
  // Súng chính
  rifle_ak: { type: 'primary', price: 2700, bodyDmg: 34, headDmg: 105 },
  rifle_m4: { type: 'primary', price: 3100, bodyDmg: 29, headDmg: 92 },
  smg_p90: { type: 'primary', price: 1500, bodyDmg: 20, headDmg: 65 },
  shotgun: { type: 'primary', price: 2000, bodyDmg: 18, headDmg: 42 }, // Mỗi viên chùm (6 viên)
  sniper_awp: { type: 'primary', price: 4750, bodyDmg: 115, headDmg: 250 },

  // Súng lục
  pistol_usp: { type: 'secondary', price: 0, bodyDmg: 22, headDmg: 70 },
  pistol_deagle: { type: 'secondary', price: 700, bodyDmg: 45, headDmg: 110 },

  // Cận chiến
  knife: { type: 'melee', price: 0, bodyDmg: 55, headDmg: 100 },

  // Lựu đạn
  grenade_he: { type: 'grenade', key: 'he', price: 300, max: 1 },
  grenade_flash: { type: 'grenade', key: 'flash', price: 200, max: 2 },
  grenade_smoke: { type: 'grenade', key: 'smoke', price: 300, max: 1 },

  // Giáp & Trang bị
  armor_vest: { type: 'gear', price: 650 },
  armor_helmet: { type: 'gear', price: 1000 },
  medkit: { type: 'gear', price: 400 },
  ammo_refill: { type: 'gear', price: 150 }
};

const rooms = {};

function getOrCreateRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      id: roomId,
      players: {},
      grenades: {},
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

function createPlayerState(id, name, team, spawn) {
  return {
    id,
    name: (name || 'KỳThủ').substring(0, 15),
    team,
    x: spawn.x, y: spawn.y, z: spawn.z,
    yaw: spawn.yaw, pitch: 0,
    hp: 100,
    armor: 0,
    hasHelmet: false,
    money: START_MONEY,
    primary: null,
    secondary: 'pistol_usp',
    grenades: { he: 0, flash: 0, smoke: 0 },
    alive: true,
    kills: 0,
    deaths: 0,
    streak: 0
  };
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
    room.players[socket.id] = createPlayerState(socket.id, name, team, spawn);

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

  socket.on('move', (data) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const p = rooms[currentRoomId].players[socket.id];
    if (!p || !p.alive) return;
    p.x = data.x; p.y = data.y; p.z = data.z;
    p.yaw = data.yaw; p.pitch = data.pitch;
  });

  // Mua vật phẩm từ Cửa hàng (Phím B)
  socket.on('buyItem', (itemId) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    const p = room.players[socket.id];
    const item = SHOP_CATALOG[itemId];
    if (!p || !p.alive || !item) return;

    if (p.money < item.price) {
      socket.emit('shopMsg', { ok: false, msg: 'Không đủ tiền!' });
      return;
    }

    if (item.type === 'primary') {
      if (p.primary === itemId) {
        socket.emit('shopMsg', { ok: false, msg: 'Bạn đang cầm súng này rồi!' });
        return;
      }
      p.money -= item.price;
      p.primary = itemId;
    } else if (item.type === 'secondary') {
      if (p.secondary === itemId) {
        socket.emit('shopMsg', { ok: false, msg: 'Bạn đang có súng này rồi!' });
        return;
      }
      p.money -= item.price;
      p.secondary = itemId;
    } else if (item.type === 'grenade') {
      if (p.grenades[item.key] >= item.max) {
        socket.emit('shopMsg', { ok: false, msg: 'Đã mang tối đa loại lựu đạn này!' });
        return;
      }
      p.money -= item.price;
      p.grenades[item.key] += 1;
    } else if (itemId === 'armor_vest') {
      if (p.armor >= 100) {
        socket.emit('shopMsg', { ok: false, msg: 'Giáp đã đầy 100!' });
        return;
      }
      p.money -= item.price;
      p.armor = 100;
    } else if (itemId === 'armor_helmet') {
      if (p.armor >= 100 && p.hasHelmet) {
        socket.emit('shopMsg', { ok: false, msg: 'Đã có đủ Giáp & Mũ!' });
        return;
      }
      p.money -= item.price;
      p.armor = 100;
      p.hasHelmet = true;
    } else if (itemId === 'medkit') {
      if (p.hp >= 100) {
        socket.emit('shopMsg', { ok: false, msg: 'Máu đang đầy 100 HP!' });
        return;
      }
      p.money -= item.price;
      p.hp = Math.min(100, p.hp + 50);
    } else if (itemId === 'ammo_refill') {
      p.money -= item.price;
    }

    socket.emit('inventoryUpdate', {
      itemId,
      money: p.money,
      hp: p.hp,
      armor: p.armor,
      hasHelmet: p.hasHelmet,
      primary: p.primary,
      secondary: p.secondary,
      grenades: p.grenades
    });
  });

  // Áp dụng sát thương (dùng chung cho Súng, Dao và Lựu đạn)
  function applyDamage(room, attacker, victim, rawDmg, isHeadshot, weaponId) {
    if (!victim.alive || victim.team === attacker.team) return;

    let finalDmg = rawDmg;
    // Giáp giảm 45% sát thương vào thân; Mũ giảm 40% sát thương vào đầu (trừ AWP)
    if (isHeadshot) {
      if (victim.hasHelmet && weaponId !== 'sniper_awp') {
        finalDmg = Math.round(rawDmg * 0.6);
        victim.armor = Math.max(0, victim.armor - 20);
      }
    } else if (victim.armor > 0) {
      finalDmg = Math.round(rawDmg * 0.55);
      victim.armor = Math.max(0, victim.armor - Math.round(rawDmg * 0.35));
    }

    victim.hp = Math.max(0, victim.hp - finalDmg);

    io.to(attacker.id).emit('hitConfirm', { isHeadshot, hpLeft: victim.hp });
    io.to(victim.id).emit('tookDamage', { hp: victim.hp, armor: victim.armor });

    if (victim.hp <= 0) {
      victim.alive = false;
      victim.deaths += 1;
      victim.streak = 0;
      victim.armor = 0;
      victim.hasHelmet = false;

      attacker.kills += 1;
      attacker.streak += 1;
      const reward = 500 + (isHeadshot ? 200 : 0);
      attacker.money = Math.min(16000, attacker.money + reward);
      room.scores[attacker.team] += 1;

      io.to(attacker.id).emit('moneyUpdate', { money: attacker.money, streak: attacker.streak, isHeadshot });

      io.to(room.id).emit('playerKilled', {
        killerId: attacker.id,
        killerName: attacker.name,
        killerTeam: attacker.team,
        victimId: victim.id,
        victimName: victim.name,
        victimTeam: victim.team,
        isHeadshot,
        weapon: weaponId,
        scores: room.scores
      });

      if (room.scores[attacker.team] >= TARGET_KILLS) {
        finishMatch(room, attacker.team);
      } else {
        const roomIdSnap = room.id;
        const vicId = victim.id;
        setTimeout(() => {
          if (!rooms[roomIdSnap]) return;
          const v = rooms[roomIdSnap].players[vicId];
          if (!v || rooms[roomIdSnap].finished) return;
          const sp = getSpawnPoint(v.team, Math.floor(Math.random() * 4));
          v.x = sp.x; v.y = sp.y; v.z = sp.z; v.yaw = sp.yaw; v.pitch = 0;
          v.hp = 100;
          v.alive = true;
          v.money = Math.min(16000, v.money + 200);
          io.to(roomIdSnap).emit('playerRespawned', v);
        }, 3000);
      }
    }
  }

  // Bắn súng hoặc chém dao
  socket.on('shoot', ({ origin, tracers, hits, weapon, isHeavyKnife }) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    if (room.finished) return;

    const shooter = room.players[socket.id];
    const wCfg = SHOP_CATALOG[weapon];
    if (!shooter || !shooter.alive || !wCfg) return;

    if (tracers && tracers.length > 0) {
      socket.to(currentRoomId).emit('bulletTracers', { origin, tracers });
    }

    if (Array.isArray(hits)) {
      hits.forEach((h) => {
        if (!h || !h.hitId || !room.players[h.hitId]) return;
        const victim = room.players[h.hitId];
        if (!victim.alive || victim.team === shooter.team) return;

        let dmg = h.isHeadshot ? wCfg.headDmg : wCfg.bodyDmg;
        if (weapon === 'knife' && isHeavyKnife) dmg = 100;
        applyDamage(room, shooter, victim, dmg, h.isHeadshot, weapon);
      });
    }
  });

  // Ném lựu đạn (HE / Flash / Smoke)
  socket.on('throwGrenade', ({ granType, origin, velocity }) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    const p = room.players[socket.id];
    if (!p || !p.alive || !p.grenades[granType] || p.grenades[granType] <= 0) return;

    p.grenades[granType] -= 1;
    const granId = 'g_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    room.grenades[granId] = { ownerId: socket.id, type: granType };

    socket.emit('inventoryUpdate', {
      money: p.money, hp: p.hp, armor: p.armor, hasHelmet: p.hasHelmet,
      primary: p.primary, secondary: p.secondary, grenades: p.grenades
    });

    io.to(currentRoomId).emit('grenadeSpawned', { granId, granType, origin, velocity });
  });

  // Lựu đạn phát nổ
  socket.on('grenadeDetonate', ({ granId, pos }) => {
    if (!currentRoomId || !rooms[currentRoomId]) return;
    const room = rooms[currentRoomId];
    const g = room.grenades[granId];
    if (!g || g.ownerId !== socket.id) return;
    delete room.grenades[granId];

    const thrower = room.players[g.ownerId];
    io.to(currentRoomId).emit('grenadeEffect', { granType: g.type, pos });

    if (g.type === 'he' && thrower) {
      const RADIUS = 8.5;
      for (const id in room.players) {
        const vic = room.players[id];
        if (!vic.alive || (vic.team === thrower.team && vic.id !== thrower.id)) continue;
        const dist = Math.hypot(vic.x - pos.x, (vic.y + 1) - pos.y, vic.z - pos.z);
        if (dist <= RADIUS) {
          const dmg = Math.round(95 * (1 - dist / RADIUS));
          if (dmg > 0) {
            if (vic.id === thrower.id) {
              // Tự nổ trúng mình
              vic.hp = Math.max(0, vic.hp - Math.round(dmg * 0.5));
              io.to(vic.id).emit('tookDamage', { hp: vic.hp, armor: vic.armor });
            } else {
              applyDamage(room, thrower, vic, dmg, false, 'grenade_he');
            }
          }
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
    if (Object.keys(room.players).length === 0) delete rooms[currentRoomId];
  });
});

function finishMatch(room, winnerTeam) {
  room.finished = true;
  io.to(room.id).emit('matchEnded', { winner: winnerTeam, scores: room.scores });

  setTimeout(() => {
    if (!rooms[room.id]) return;
    room.scores = { CT: 0, T: 0 };
    room.timeLeft = MATCH_DURATION_SEC;
    room.finished = false;
    room.grenades = {};

    let ctIdx = 0, tIdx = 0;
    for (const id in room.players) {
      const old = room.players[id];
      const sp = getSpawnPoint(old.team, old.team === 'CT' ? ctIdx++ : tIdx++);
      room.players[id] = createPlayerState(old.id, old.name, old.team, sp);
    }
    io.to(room.id).emit('matchReset', {
      players: room.players,
      scores: room.scores,
      timeLeft: room.timeLeft
    });
  }, 8000);
}

setInterval(() => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    const snapshot = {};
    for (const id in room.players) {
      const p = room.players[id];
      snapshot[id] = {
        x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch,
        hp: p.hp, armor: p.armor, alive: p.alive, kills: p.kills, deaths: p.deaths,
        primary: p.primary, secondary: p.secondary
      };
    }
    io.to(roomId).emit('stateUpdate', snapshot);
  }
}, 50);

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
  console.log(`CS:CF Italy 3D Server running on port ${PORT}`);
});
