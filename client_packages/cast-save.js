// packages/cast-save.js
const fs = require('fs');
const path = require('path');

const SAVE_FILE = path.join(__dirname, 'player_saves.json');
const pending = new Map();

let saves = {};
try {
  if (fs.existsSync(SAVE_FILE)) saves = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')) || {};
} catch (e) {
  saves = {};
}

function saveToDisk() {
  try {
    fs.writeFileSync(SAVE_FILE, JSON.stringify(saves, null, 2), 'utf8');
  } catch (e) {
    console.log('[cast-save] write error:', e);
  }
}

function keyOf(player) {
  // Уникальный ключ игрока — Social Club name
  // (если пусто — fallback на name)
  return String(player.socialClub || player.name || 'unknown').toLowerCase(); // socialClub [web:1541]
}

function captureOutfit(player) {
  const clothes = [];
  for (let i = 0; i <= 11; i++) {
    const c = player.getClothes(i); // getClothes [web:1493]
    clothes.push({
      component: i,
      drawable: Number(c.drawable) || 0,
      texture: Number(c.texture) || 0,
      palette: Number(c.palette) || 0,
    });
  }

  const props = [];
  for (let p = 1; p <= 3; p++) {
    const pr = player.getProp(p); // getProp [web:1493]
    props.push({
      prop: p,
      drawable: Number(pr.drawable) || 0,
      texture: Number(pr.texture) || 0,
    });
  }

  return { clothes, props };
}

function applyOutfit(player, outfit) {
  if (!outfit) return;

  if (Array.isArray(outfit.clothes)) {
    for (const c of outfit.clothes) {
      player.setClothes(
        Number(c.component),
        Number(c.drawable),
        Number(c.texture),
        Number(c.palette)
      ); // setClothes [web:1535]
    }
  }

  if (Array.isArray(outfit.props)) {
    for (const p of outfit.props) {
      player.setProp(
        Number(p.prop),
        Number(p.drawable),
        Number(p.texture)
      ); // setProp [web:1493]
    }
  }
}

function savePlayer(player) {
  const k = keyOf(player);
  const pos = player.position;

  const data = {
    pos: { x: pos.x, y: pos.y, z: pos.z },
    heading: Number(player.heading) || 0,
    dimension: Number(player.dimension) || 0,

    // по аналогии сохраняем деньги и rp_name
    money: Number(player.money) || 0,
    rp_name: String(player.getVariable('rp_name') || ''),

    // модель + форма
    model: Number(player.model) || 0,
    outfit: captureOutfit(player),
    updatedAt: Date.now(),
  };

  saves[k] = data;
  saveToDisk();
}

function restorePlayer(player) {
  const k = keyOf(player);
  const data = saves[k];
  if (!data || !data.pos) return false;

  pending.set(player.id, data);

  // модель до спавна
  if (data.model) {
    player.setModel(data.model); // setModel [web:1547]
  }

  player.dimension = Number(data.dimension) || 0;
  player.spawn(new mp.Vector3(data.pos.x, data.pos.y, data.pos.z));
  player.heading = Number(data.heading) || 0;

  return true;
}

// ВХОД
mp.events.add('playerJoin', (player) => {
  const ok = restorePlayer(player);
  if (!ok) {
    // если нет сохранения — ничего не меняем, твой основной index.js сам заспавнит
  }
});

// ПОСЛЕ СПАВНА — применяем форму/деньги/переменные
mp.events.add('playerSpawn', (player) => {
  const data = pending.get(player.id);
  if (!data) return;

  // деньги + HUD
  if (typeof data.money === 'number') {
    player.money = data.money;
    player.setVariable('money', player.money);
  }

  if (data.rp_name) player.setVariable('rp_name', data.rp_name);

  // форма/одежда/пропы
  applyOutfit(player, data.outfit);

  pending.delete(player.id);
});

// ВЫХОД
mp.events.add('playerQuit', (player) => {
  try { savePlayer(player); } catch (e) { console.log('[cast-save] quit save error:', e); }
});

// На всякий случай: автосейв раз в 30 сек (если краш/kill процесса)
setInterval(() => {
  mp.players.forEach(p => {
    try { savePlayer(p); } catch (e) {}
  });
}, 30000);
