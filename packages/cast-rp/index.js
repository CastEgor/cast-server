require('./cast-save');

require('./cast-db');
require('./cast-registration');
require('./cast-factions');
require('./cast-phone');
require('./cast-tablet');
require('./cast-rp');
require('./cast-admin');
require('./cast-admin-commands');
require('./cast-admin-factions/index.js');
require('./cast-duty/index.js');
require('./cast-admin-veh/index.js');

const CHAT_RADIUS = 15;

// RP-имя
mp.events.addCommand('name', (player, fullText) => {
  const rp = String(fullText || '').trim();
  if (!rp.length) return player.outputChatBox('~y~Использование: /name Имя Фамилия');

  player.setVariable('rp_name', rp);
  player.outputChatBox(`~g~RP-имя: ${rp}`);
});

// Деньги
mp.events.addCommand('money', (player, fullText) => {
  const amount = parseInt(fullText);

  if (isNaN(amount) || amount < 0) {
    const current = player.money || 0;
    player.outputChatBox(`~b~Ваши деньги: ~g~${current} RUB`);
    return;
  }

  player.money = amount;
  player.setVariable('money', player.money);
  player.outputChatBox(`~g~Баланс установлен: ${amount} RUB`);
});

// Локальный чат 15м
mp.events.add('playerChat', (player, text) => {
  if (!text || text[0] === '/') return;

  const rpName = String(player.getVariable('rp_name') || '').trim();
  const nameToShow = rpName.length ? rpName : player.name;
  const msg = `${nameToShow}: ${text}`;

  const pos = player.position;

  mp.players.forEach(p => {
    if (p.dimension !== player.dimension) return;

    const dx = p.position.x - pos.x;
    const dy = p.position.y - pos.y;
    const dz = p.position.z - pos.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (dist <= CHAT_RADIUS || p === player) p.outputChatBox(msg);
  });
});
mp.events.addCommand('dumpclothes', (player) => {
  player.outputChatBox('--- CLOTHES 0..11 ---');
  for (let i = 0; i <= 11; i++) {
    const c = player.getClothes(i); // getClothes [web:1493]
    player.outputChatBox(`c${i}: drawable=${c.drawable} texture=${c.texture} palette=${c.palette}`);
  }

  player.outputChatBox('--- PROPS 0..7 ---');
  for (let p = 0; p <= 7; p++) {
    const pr = player.getProp(p); // getProp [web:1493]
    player.outputChatBox(`p${p}: drawable=${pr.drawable} texture=${pr.texture}`);
  }
});
