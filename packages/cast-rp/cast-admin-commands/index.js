// packages/cast-rp/cast-admin-commands/index.js

function isAdmin(player, lvl = 1) {
  return Number(player.getVariable('admin_level') || 0) >= lvl;
}

function notify(player, msg) {
  try { player.call('cast:notify', [String(msg)]); } catch (e) {}
  try { player.outputChatBox(String(msg)); } catch (e) {}
}

function normStaticId(v) {
  let s = String(v || '').trim();
  s = s.replace(/[^\d]/g, '');
  if (s.length === 6) s = `${s.slice(0, 3)}-${s.slice(3)}`;
  return s;
}

function getOnlineBySessionId(id) {
  id = Number(id);
  if (!Number.isFinite(id)) return null;
  return mp.players.at(id);
}

function getOnlineByStaticId(staticId) {
  staticId = normStaticId(staticId);
  if (!staticId) return null;

  let found = null;
  mp.players.forEach(p => {
    if (normStaticId(p.getVariable('static_id')) === staticId) found = p;
  });
  return found;
}

// аргумент может быть "0" (session id) или "812-948" / "812948" (static)
function resolveTargetOnline(arg) {
  const s = String(arg || '').trim();
  if (!s) return null;

  // если есть '-' или 6 цифр — считаем static
  const st = normStaticId(s);
  if (st) return getOnlineByStaticId(st);

  // иначе session id
  return getOnlineBySessionId(s);
}

async function getStaticIdBySocial(socialId) {
  socialId = String(socialId || '').trim();
  if (!socialId) return null;
  const row = await castDB.one('SELECT static_id FROM players WHERE social_id=? LIMIT 1', [socialId]);
  return row?.static_id ? normStaticId(row.static_id) : null;
}

async function ensurePlayerRowByStatic(staticId) {
  staticId = normStaticId(staticId);
  if (!staticId) return null;
  return await castDB.one('SELECT * FROM players WHERE static_id=? LIMIT 1', [staticId]);
}

// -------------------- BAN CHECK ON JOIN (по static_id) --------------------
mp.events.add('playerJoin', async (player) => {
  try {
    const socialId = String(player.socialClub || player.serial || '');
    if (!socialId) return;

    const staticId = await getStaticIdBySocial(socialId);
    if (!staticId) return; // ещё не зарегистрирован

    const ban = await castDB.one(
      'SELECT until_ts, reason FROM bans WHERE static_id=? ORDER BY id DESC LIMIT 1',
      [staticId]
    );

    if (!ban) return;

    const now = Date.now();
    const until = Number(ban.until_ts || 0);

    if (until === 0 || now < until) {
      notify(player, `Бан: ${ban.reason || 'Banned'}`);
      setTimeout(() => { try { player.kick(); } catch (e) {} }, 500);
    }
  } catch (e) {
    mp.print(`[ADMINCMD] join ban check error: ${e.message}`);
  }
});

// -------------------- HELP / INFO --------------------
mp.events.addCommand('ahelp', (player) => {
  if (!isAdmin(player, 1)) return;
  player.outputChatBox('!{FFFF00}/myid /mystatic /a /admins /tp /goto /gethere /kick /ban /unban /setmoney /givemoney /setleader /setadmin');
});

// показать session id и static id
mp.events.addCommand('myid', (player) => player.outputChatBox(`ID: ${player.id}`));
mp.events.addCommand('mystatic', (player) => player.outputChatBox(`STATIC: ${String(player.getVariable('static_id') || '-')}`));

// чат админов
mp.events.addCommand('a', (player, fullText, ...msgParts) => {
  if (!isAdmin(player, 1)) return;
  const msg = String((msgParts || []).join(' ')).trim();
  if (!msg) return;

  const lvl = Number(player.getVariable('admin_level') || 0);
  mp.players.forEach(p => {
    if (Number(p.getVariable('admin_level') || 0) >= 1) {
      p.outputChatBox(`!{00BFFF}[A${lvl}] ${player.name}: !{FFFFFF}${msg}`);
    }
  });
});

// список админов онлайн
mp.events.addCommand('admins', (player) => {
  const list = [];
  mp.players.forEach(p => {
    const lvl = Number(p.getVariable('admin_level') || 0);
    if (lvl >= 1) list.push(`${p.name}(A${lvl})`);
  });
  player.outputChatBox(list.length ? `Admins: ${list.join(', ')}` : 'Admins: none');
});

// -------------------- TELEPORT --------------------
mp.events.addCommand('tp', (player, fullText, x, y, z) => {
  if (!isAdmin(player, 1)) return;
  x = Number(x); y = Number(y); z = Number(z);
  if (![x, y, z].every(Number.isFinite)) return player.outputChatBox('Use: /tp x y z');
  player.position = new mp.Vector3(x, y, z);
});

mp.events.addCommand('goto', (player, fullText, targetArg) => {
  if (!isAdmin(player, 1)) return;
  const target = resolveTargetOnline(targetArg);
  if (!target) return notify(player, 'Игрок офлайн или неверный ID/static_id');
  player.position = target.position;
});

mp.events.addCommand('gethere', (player, fullText, targetArg) => {
  if (!isAdmin(player, 1)) return;
  const target = resolveTargetOnline(targetArg);
  if (!target) return notify(player, 'Игрок офлайн или неверный ID/static_id');
  target.position = player.position;
});

// -------------------- KICK / BAN --------------------
mp.events.addCommand('kick', (player, fullText, targetArg, ...reasonParts) => {
  if (!isAdmin(player, 1)) return;

  const target = resolveTargetOnline(targetArg);
  if (!target) return notify(player, 'Игрок офлайн или неверный ID/static_id');

  const reason = String((reasonParts || []).join(' ') || 'Kicked').slice(0, 80);
  notify(player, `Кик: ${target.name}. Причина: ${reason}`);
  target.kick(reason);
});

// /ban <id|static> <minutes(0=forever)> <reason...>
mp.events.addCommand('ban', async (player, fullText, targetArg, minutes, ...reasonParts) => {
  try {
    if (!isAdmin(player, 1)) return;

    minutes = Math.floor(Number(minutes));
    if (!Number.isFinite(minutes) || minutes < 0) minutes = 0;

    const reason = String((reasonParts || []).join(' ') || 'Banned').slice(0, 120);
    const now = Date.now();
    const untilTs = minutes === 0 ? 0 : now + minutes * 60_000;

    // 1) если цель онлайн — берём static_id из переменной
    const online = resolveTargetOnline(targetArg);
    let staticId = online ? normStaticId(online.getVariable('static_id')) : normStaticId(targetArg);

    // 2) если ввели session id офлайн — не получится, нужен static_id
    if (!staticId) return notify(player, 'Для оффлайн-бана укажи static_id (например 812-948).');

    // проверим, что такой игрок вообще есть в players (чтобы не писать мусор)
    const row = await ensurePlayerRowByStatic(staticId);
    if (!row) return notify(player, 'static_id не найден в базе players.');

    await castDB.query(
      'INSERT INTO bans (static_id, until_ts, reason, created_at) VALUES (?,?,?,?)',
      [staticId, untilTs, reason, now]
    );

    notify(player, `Бан выдан static ${staticId} (${minutes === 0 ? 'навсегда' : minutes + ' мин'})`);

    if (online) {
      notify(online, `Вы забанены: ${reason}`);
      setTimeout(() => { try { online.kick('Banned'); } catch (e) {} }, 500);
    }
  } catch (e) {
    mp.print(`[ADMINCMD] ban error: ${e.message}`);
  }
});

// /unban <static_id>
mp.events.addCommand('unban', async (player, fullText, staticId) => {
  try {
    if (!isAdmin(player, 1)) return;

    staticId = normStaticId(staticId);
    if (!staticId) return player.outputChatBox('Use: /unban 812-948');

    // “разбан” = ставим until_ts = NOW-1 на последнюю запись
    const now = Date.now();
    await castDB.query(
      'UPDATE bans SET until_ts=? WHERE static_id=? ORDER BY id DESC LIMIT 1',
      [now - 1000, staticId]
    );

    notify(player, `Разбан: ${staticId}`);
  } catch (e) {
    mp.print(`[ADMINCMD] unban error: ${e.message}`);
  }
});

// -------------------- MONEY --------------------
// /setmoney <id|static> <amount>
mp.events.addCommand('setmoney', async (player, fullText, targetArg, amount) => {
  try {
    if (!isAdmin(player, 3)) return;

    amount = Math.floor(Number(amount));
    if (!Number.isFinite(amount) || amount < 0) amount = 0;

    const online = resolveTargetOnline(targetArg);
    const staticId = online ? normStaticId(online.getVariable('static_id')) : normStaticId(targetArg);
    if (!staticId) return notify(player, 'Укажи static_id (или игрок должен быть онлайн).');

    await castDB.query('UPDATE players SET money=? WHERE static_id=? LIMIT 1', [amount, staticId]);

    if (online) {
      online.setVariable('money', amount);
      online.call('cast:hud:money', [amount]);
    }
    notify(player, `Деньги установлены: static ${staticId} = ${amount}`);
  } catch (e) {
    mp.print(`[ADMINCMD] setmoney error: ${e.message}`);
  }
});

// /givemoney <id|static> <delta>
mp.events.addCommand('givemoney', async (player, fullText, targetArg, delta) => {
  try {
    if (!isAdmin(player, 3)) return;

    delta = Math.floor(Number(delta));
    if (!Number.isFinite(delta) || delta === 0) return;

    const online = resolveTargetOnline(targetArg);
    const staticId = online ? normStaticId(online.getVariable('static_id')) : normStaticId(targetArg);
    if (!staticId) return notify(player, 'Укажи static_id (или игрок должен быть онлайн).');

    await castDB.query(
      'UPDATE players SET money = GREATEST(money + ?, 0) WHERE static_id=? LIMIT 1',
      [delta, staticId]
    );

    if (online) {
      const row = await castDB.one('SELECT money FROM players WHERE static_id=? LIMIT 1', [staticId]);
      const money = Number(row?.money || 0);
      online.setVariable('money', money);
      online.call('cast:hud:money', [money]);
    }

    notify(player, `Деньги изменены: static ${staticId} ${delta > 0 ? '+' : ''}${delta}`);
  } catch (e) {
    mp.print(`[ADMINCMD] givemoney error: ${e.message}`);
  }
});

// -------------------- ADMIN / LEADER --------------------
// /setadmin <id|static> <level>
mp.events.addCommand('setadmin', async (player, fullText, targetArg, level) => {
  try {
    if (!isAdmin(player, 10)) return;

    level = Math.floor(Number(level));
    if (!Number.isFinite(level) || level < 0) level = 0;

    const online = resolveTargetOnline(targetArg);
    const staticId = online ? normStaticId(online.getVariable('static_id')) : normStaticId(targetArg);
    if (!staticId) return notify(player, 'Укажи static_id (или игрок должен быть онлайн).');

    await castDB.query('UPDATE players SET admin_level=? WHERE static_id=? LIMIT 1', [level, staticId]);

    if (online) online.setVariable('admin_level', level);

    notify(player, `Admin level: static ${staticId} = ${level}`);
  } catch (e) {
    mp.print(`[ADMINCMD] setadmin error: ${e.message}`);
  }
});

// /setleader <id|static> <factionId> [rankName]
mp.events.addCommand('setleader', async (player, fullText, targetArg, factionId, ...rankNameParts) => {
  try {
    if (!isAdmin(player, 10)) return;

    factionId = Math.floor(Number(factionId));
    if (!Number.isFinite(factionId) || factionId < 0) factionId = 0;

    const rankName = String(rankNameParts.join(' ') || 'Лидер').slice(0, 32);

    const online = resolveTargetOnline(targetArg);
    const staticId = online ? normStaticId(online.getVariable('static_id')) : normStaticId(targetArg);
    if (!staticId) return notify(player, 'Укажи static_id (или игрок должен быть онлайн).');

    // rank_id=10 как у тебя (пример), можно поменять
    await castDB.query(
      'UPDATE players SET faction_id=?, rank_id=?, rank_name=? WHERE static_id=? LIMIT 1',
      [factionId, 10, rankName, staticId]
    );

    if (online) {
      online.setVariable('faction_id', factionId);
      online.setVariable('rank_id', 10);
      online.setVariable('rank_name', rankName);
      notify(online, `Вам выдана лидерка: faction ${factionId} (${rankName})`);
    }

    notify(player, `Лидерка выдана: static ${staticId} faction ${factionId} (${rankName})`);
  } catch (e) {
    mp.print(`[ADMINCMD] setleader error: ${e.message}`);
  }
});
mp.events.addCommand('tpwp', (player) => {
  if (Number(player.getVariable('admin_level') || 0) < 1) return;
  player.call('cast:admin:tpwp');
});
