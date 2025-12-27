// server-files/packages/cast-rp/cast-save.js
const fs = require('fs');
const path = require('path');

const SAVE_FILE = path.join(__dirname, 'player_saves.json');

// true  = спавн на месте выхода
// false = спавн на фикс-точке
const SPAWN_AT_LAST_POSITION = true;

// если выключишь last position — сюда:
const DEFAULT_SPAWN_POS = new mp.Vector3(440.2, -981.2, 30.7);
const DEFAULT_SPAWN_HEADING = 90;
const DEFAULT_SPAWN_DIMENSION = 0;

let saves = {};
try {
  if (fs.existsSync(SAVE_FILE)) saves = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')) || {};
} catch (e) {
  console.log('[cast-save] load error:', e);
  saves = {};
}

function saveToDisk() {
  try { fs.writeFileSync(SAVE_FILE, JSON.stringify(saves, null, 2), 'utf8'); }
  catch (e) { console.log('[cast-save] write error:', e); }
}

function keyOf(player) {
  return String(player.socialClub || player.name || 'unknown').trim().toLowerCase();
}

function isValidCloth(c) {
  return c && c.drawable !== 65535 && c.drawable != null;
}

function isValidProp(p) {
  return p && p.drawable !== 255 && p.drawable != null;
}

// fallback (если клиент ещё не прислал)
function captureOutfitFromServer(player) {
  const clothes = [];
  for (let i = 0; i <= 11; i++) {
    const c = player.getClothes(i);
    if (!isValidCloth(c)) continue;
    clothes.push({
      component: i,
      drawable: Number(c.drawable) || 0,
      texture: Number(c.texture) || 0,
      palette: Number(c.palette) || 0,
    });
  }

  const props = [];
  for (let p = 0; p <= 7; p++) {
    const pr = player.getProp(p);
    if (!isValidProp(pr)) continue;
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
      ); // setClothes [web:1493]
    }
  }

  if (Array.isArray(outfit.props)) {
    for (const p of outfit.props) {
      // drawable = -1 означает снять проп
      const drawable = Number(p.drawable);
      if (drawable < 0) player.clearProp(Number(p.prop));
      else player.setProp(Number(p.prop), drawable, Number(p.texture)); // setProp [web:1493]
    }
  }
}

function savePlayer(player) {
  const k = keyOf(player);
  const pos = player.position;

  // приоритет: данные, которые прислал клиент
  const cached = player.__outfitCache;
  const outfit = cached?.outfit || captureOutfitFromServer(player);
  const model = Number(cached?.model || player.model || 0);

  saves[k] = {
    pos: { x: pos.x, y: pos.y, z: pos.z },
    heading: Number(player.heading) || 0,
    dimension: Number(player.dimension) || 0,

    money: Number(player.money) || 0,
    rp_name: String(player.getVariable('rp_name') || ''),

    model,
    outfit,
    updatedAt: Date.now(),
  };

  saveToDisk();
}

function restorePlayer(player) {
  const d = player.__restoreData;
  if (!d) return;

  // модель лучше выставить до одежды
  if (d.model) player.model = Number(d.model);

  let target = DEFAULT_SPAWN_POS;
  let heading = DEFAULT_SPAWN_HEADING;
  let dimension = DEFAULT_SPAWN_DIMENSION;

  if (SPAWN_AT_LAST_POSITION && d.pos) {
    target = new mp.Vector3(d.pos.x, d.pos.y, d.pos.z);
    heading = Number(d.heading) || 0;
    dimension = Number(d.dimension) || 0;
  }

  player.dimension = dimension;
  player.spawn(target); // spawn [web:1493]
  player.heading = heading;

  player.money = Number(d.money) || 0;
  player.setVariable('money', player.money);

  if (d.rp_name) player.setVariable('rp_name', d.rp_name);

  // Одежду лучше “дожать” несколько раз после спавна
  setTimeout(() => { try { applyOutfit(player, d.outfit); } catch (e) {} }, 300);
  setTimeout(() => { try { applyOutfit(player, d.outfit); } catch (e) {} }, 1500);
}

// ===== Клиент -> сервер: обновление одежды =====
// Клиент вызывает mp.events.callRemote('cast:outfit:update', model, clothesJson, propsJson) [web:1634]
mp.events.add('cast:outfit:update', (player, model, clothesJson, propsJson) => {
  try {
    const clothes = JSON.parse(String(clothesJson || '[]'));
    const props = JSON.parse(String(propsJson || '[]'));

    player.__outfitCache = {
      model: Number(model) || 0,
      outfit: { clothes, props },
      ts: Date.now()
    };
  } catch (e) {
    // игнор
  }
});

// ===== Join / Spawn / Quit =====
mp.events.add('playerJoin', (player) => {
  const k = keyOf(player);
  const data = saves[k];

  console.log(`[cast-save] join key=${k} found=${!!(data && (data.pos || data.outfit))}`);

  if (!data) return;

  player.__restored = true;
  player.__restoreData = data;

  setTimeout(() => {
    if (!player || !player.handle) return;
    restorePlayer(player);
  }, 250);
});

mp.events.add('playerSpawn', (player) => {
  // если кто-то “переспавнил” игрока — одежду всё равно вернём
  if (!player.__restoreData) return;
  setTimeout(() => {
    try { applyOutfit(player, player.__restoreData.outfit); } catch (e) {}
  }, 400);
});

mp.events.add('playerQuit', (player) => {
  try { savePlayer(player); } catch (e) { console.log('[cast-save] quit save error:', e); }
});

setInterval(() => {
  mp.players.forEach(p => { try { savePlayer(p); } catch (e) {} });
}, 30000);
