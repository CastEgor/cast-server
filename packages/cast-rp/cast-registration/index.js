// cast-rp/cast-registration/index.js
// ВАЖНО: предполагается что у тебя есть castDB (как и было раньше)

function generateStaticId() {
  const a = Math.floor(100 + Math.random() * 900);
  const b = Math.floor(100 + Math.random() * 900);
  return `${a}-${b}`;
}

async function ensureStaticId(socialId) {
  for (let i = 0; i < 50; i++) {
    const code = generateStaticId();
    try {
      await castDB.query(
        'UPDATE players SET static_id=? WHERE social_id=? AND (static_id="" OR static_id IS NULL)',
        [code, socialId]
      );
      const row = await castDB.one('SELECT static_id FROM players WHERE social_id=?', [socialId]);
      if (row?.static_id) return row.static_id;
    } catch (e) {
      // duplicate по UNIQUE(static_id) — пробуем ещё раз
    }
  }
  throw new Error('Failed to generate unique static_id');
}

function isValidRpName(name) {
  if (typeof name !== 'string') return false;
  name = name.trim();
  if (name.length < 5 || name.length > 32) return false;

  const re = /^[A-ZА-ЯЁ][a-zа-яё]+ [A-ZА-ЯЁ][a-zа-яё]+$/u;
  return re.test(name);
}

async function loadPlayer(player) {
  const socialId = String(player.socialClub || player.serial || '');
  if (!socialId) return null;
  return await castDB.one('SELECT * FROM players WHERE social_id = ?', [socialId]);
}

// БАН-ПРОВЕРКА (по static_id)
async function checkBanAndKick(player, staticId) {
  staticId = String(staticId || '').trim();
  if (!staticId) return false;

  const ban = await castDB.one(
    'SELECT until_ts, reason FROM bans WHERE static_id=? ORDER BY id DESC LIMIT 1',
    [staticId]
  );

  if (!ban) return false;

  const now = Date.now();
  const until = Number(ban.until_ts);

  if (until === 0 || now < until) {
    player.kick(`Banned: ${ban.reason || ''}`);
    return true;
  }
  return false;
}

async function applySession(player, row) {
  // серверное поле (для админки)
  player.staticId = row.static_id || '';

  player.setVariable('rp_name', row.name);
  player.setVariable('money', Number(row.money));
  player.setVariable('faction_id', Number(row.faction_id));
  player.setVariable('rank_id', Number(row.rank_id));
  player.setVariable('rank_name', row.rank_name || '');
  player.setVariable('static_id', row.static_id || '');
  player.setVariable('admin_level', Number(row.admin_level || 0));

  // СПАВН ТУТ НЕ ДЕЛАЕМ ДЛЯ СОХРАНЁННЫХ
  if (player.__restored) return;

  // Для новых/без сохранения — можно оставить дефолтный спавн:
  player.dimension = 0;
  player.spawn(new mp.Vector3(440.2, -981.2, 30.7));
  player.heading = 90;
}

mp.events.add('checkRegistration', async (player) => {
  try {
    const row = await loadPlayer(player);
    if (!row) {
      player.call('showRegistration');
      return;
    }

    const socialId = String(player.socialClub || player.serial || '');
    if (!row.static_id) row.static_id = await ensureStaticId(socialId);

    if (await checkBanAndKick(player, row.static_id)) return;

    await applySession(player, row);

    player.call('cast:init', [{
      name: row.name,
      money: Number(row.money),
      factionId: Number(row.faction_id),
      rankName: row.rank_name || ''
    }]);
  } catch (e) {
    console.log('[REG] checkRegistration error:', e);
    player.call('cast:notify', ['Ошибка БД при входе']);
  }
});

mp.events.add('saveCharacter', async (player, name) => {
  try {
    name = String(name || '').trim();

    if (!isValidRpName(name)) {
      player.call('cast:notify', ['Имя должно быть формата: Имя Фамилия']);
      player.call('cast:registration:error', ['Неверный формат: Имя Фамилия']);
      return;
    }

    const socialId = String(player.socialClub || player.serial || '');
    if (!socialId) {
      player.call('cast:notify', ['Не найден socialClub/serial']);
      return;
    }

    const exists = await castDB.one('SELECT id FROM players WHERE social_id = ?', [socialId]);
    if (exists) {
      player.call('cast:notify', ['Аккаунт уже зарегистрирован']);
      return;
    }

    await castDB.query(
      'INSERT INTO players (social_id, name, money, faction_id, rank_id, rank_name) VALUES (?,?,?,?,?,?)',
      [socialId, name, 30000, 0, 0, '']
    );

    const row = await castDB.one('SELECT * FROM players WHERE social_id = ?', [socialId]);

    if (!row.static_id) row.static_id = await ensureStaticId(socialId);

    if (await checkBanAndKick(player, row.static_id)) return;

    await applySession(player, row);

    player.call('cast:init', [{
      name: row.name,
      money: Number(row.money),
      factionId: Number(row.faction_id),
      rankName: row.rank_name || ''
    }]);
  } catch (e) {
    mp.print(`[REG] saveCharacter error: ${e.message}`);
    player.call('cast:notify', ['Ошибка сохранения персонажа']);
  }
});
