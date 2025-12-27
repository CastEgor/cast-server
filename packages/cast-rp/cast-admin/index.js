function isAdmin(player, lvl = 10) {
  return Number(player.getVariable('admin_level') || 0) >= lvl;
}

// Принимаем 812948, 812-948, "812-948 ", "#812-948" и т.п.
function normStaticId(v) {
  let s = String(v || '').trim();
  // убираем всё, кроме цифр
  s = s.replace(/[^\d]/g, '');
  if (s.length === 6) s = `${s.slice(0, 3)}-${s.slice(3)}`;
  return s;
}

// Поиск ОНЛАЙН игрока по static_id (например "812-948")
function getTargetByStaticId(staticId) {
  staticId = normStaticId(staticId);
  if (!staticId) return null;

  let found = null;
  mp.players.forEach(p => {
    if (normStaticId(p.getVariable('static_id')) === staticId) found = p;
  });
  return found;
}

async function getStaticIdBySocial(socialId) {
  socialId = String(socialId || '').trim();
  if (!socialId) return null;

  const row = await castDB.one('SELECT static_id FROM players WHERE social_id=? LIMIT 1', [socialId]);
  const sid = row?.static_id ? String(row.static_id) : '';
  return normStaticId(sid) || null;
}

async function isBannedByStatic(staticId) {
  staticId = normStaticId(staticId);
  if (!staticId) return { banned: false };

  const row = await castDB.one(
    'SELECT until_ts, reason FROM bans WHERE static_id=? ORDER BY id DESC LIMIT 1',
    [staticId]
  );

  if (!row) return { banned: false };

  const until = Number(row.until_ts || 0);
  if (until === 0) return { banned: true, reason: row.reason || 'Banned', untilTs: 0 };

  const now = Date.now();
  if (now < until) return { banned: true, reason: row.reason || 'Banned', untilTs: until };

  return { banned: false };
}

// Проверка бана при подключении
mp.events.add('playerJoin', async (player) => {
  try {
    const socialId = String(player.socialClub || player.serial || '');
    if (!socialId) return;

    const staticId = await getStaticIdBySocial(socialId);
    if (!staticId) return;

    const ban = await isBannedByStatic(staticId);
    if (!ban.banned) return;

    player.call('cast:notify', [`Бан: ${ban.reason}`]);
    setTimeout(() => {
      try { player.kick(); } catch (e) {}
    }, 500);
  } catch (e) {
    console.log('[ADMIN] ban check error:', e);
  }
});

// Выдать деньги по STATIC_ID (онлайн)
mp.events.add('admin:giveMoney', async (player, staticId, amount) => {
  try {
    if (!isAdmin(player, 10)) return;

    staticId = normStaticId(staticId);
    amount = Math.floor(Number(amount));

    if (!staticId) return player.call('cast:notify', ['Неверный static_id']);
    if (!Number.isFinite(amount) || amount === 0) return player.call('cast:notify', ['Неверная сумма']);

    const target = getTargetByStaticId(staticId);
    if (!target) return player.call('cast:notify', ['Игрок офлайн или static_id неверный']);

    const cur = Number(target.getVariable('money') || 0);
    const next = Math.max(0, cur + amount);

    target.setVariable('money', next);
    await castDB.query('UPDATE players SET money=? WHERE static_id=?', [next, staticId]);

    target.call('cast:hud:money', [next]);
    player.call('cast:notify', [`Деньги выданы: ${amount}₽ игроку static ${staticId}`]);
  } catch (e) {
    console.log('[ADMIN] giveMoney error:', e);
  }
});

// Телепорт по координатам (как было)
mp.events.add('admin:tpXYZ', (player, x, y, z) => {
  if (!isAdmin(player, 10)) return;

  x = Number(x); y = Number(y); z = Number(z);
  if (![x, y, z].every(Number.isFinite)) return player.call('cast:notify', ['Неверные координаты']);

  player.position = new mp.Vector3(x, y, z);
});

// Кик по STATIC_ID (онлайн)
mp.events.add('admin:kick', (player, staticId) => {
  if (!isAdmin(player, 10)) return;

  staticId = normStaticId(staticId);
  const target = getTargetByStaticId(staticId);
  if (!target) return player.call('cast:notify', ['Игрок офлайн или static_id неверный']);

  target.kick();
});

// Бан по STATIC_ID (minutes=0 => навсегда)
mp.events.add('admin:ban', async (player, staticId, minutes, reason) => {
  try {
    if (!isAdmin(player, 10)) return;

    staticId = normStaticId(staticId);
    if (!staticId) return player.call('cast:notify', ['Неверный static_id']);

    minutes = Math.floor(Number(minutes));
    if (!Number.isFinite(minutes) || minutes < 0) minutes = 0;

    reason = String(reason || '').slice(0, 120);

    const now = Date.now();
    const untilTs = minutes === 0 ? 0 : now + minutes * 60_000;

    await castDB.query(
      'INSERT INTO bans (static_id, until_ts, reason, created_at) VALUES (?,?,?,?)',
      [staticId, untilTs, reason, now]
    );

    player.call('cast:notify', [`Бан выдан static ${staticId}`]);

    const target = getTargetByStaticId(staticId);
    if (target) {
      target.call('cast:notify', ['Вы забанены']);
      setTimeout(() => {
        try { target.kick(); } catch (e) {}
      }, 500);
    }
  } catch (e) {
    console.log('[ADMIN] ban error:', e);
  }
});
