// packages/cast-rp/cast-admin-factions/index.js

const db = require('../cast-db');

function isAdmin(player, lvl = 1) {
  return Number(player.getVariable('admin_level') || 0) >= lvl;
}

function normStaticId(v) {
  let s = String(v || '').trim();
  s = s.replace(/[^\d]/g, '');
  if (s.length === 6) s = `${s.slice(0, 3)}-${s.slice(3)}`;
  return s;
}

function findOnlineByStaticId(staticId) {
  staticId = normStaticId(staticId);
  let found = null;
  mp.players.forEach(p => {
    if (normStaticId(p.getVariable('static_id')) === staticId) found = p;
  });
  return found;
}

function leaderMinRankId(factionId) {
  factionId = Number(factionId);
  if ([2, 3, 4, 8, 9, 10].includes(factionId)) return 12;
  if (factionId === 5) return 10;
  if (factionId === 6) return 8;
  if (factionId === 7) return 7;
  return null;
}

function deputyRankId(factionId) {
  factionId = Number(factionId);
  if ([2, 3, 4, 8, 9, 10].includes(factionId)) return 11;
  if (factionId === 5) return 9;
  if (factionId === 6) return 7;
  if (factionId === 7) return 6;
  return null;
}

async function rankExists(factionId, rankId) {
  const rows = await db.queryAsync(
    'SELECT 1 AS ok FROM faction_ranks WHERE faction_id = ? AND rank_id = ? LIMIT 1',
    [factionId, rankId]
  );
  return !!(rows && rows.length);
}

async function getPlayerFactionId(staticId) {
  const rows = await db.queryAsync(
    'SELECT faction_id FROM players WHERE static_id = ? LIMIT 1',
    [staticId]
  );
  if (!rows || !rows.length) return null;
  return Number(rows[0].faction_id || 0);
}

async function getRankName(factionId, rankId) {
  const rows = await db.queryAsync(
    'SELECT rank_name FROM faction_ranks WHERE faction_id = ? AND rank_id = ? LIMIT 1',
    [factionId, rankId]
  );
  return (rows && rows[0] && rows[0].rank_name) ? String(rows[0].rank_name) : '';
}

async function setFactionRank(staticId, factionId, rankId) {
  await db.queryAsync(
    `UPDATE players
     SET faction_id = ?,
         rank_id = ?,
         rank_name = (SELECT rank_name FROM faction_ranks WHERE faction_id = ? AND rank_id = ?)
     WHERE static_id = ?`,
    [factionId, rankId, factionId, rankId, staticId]
  );

  const target = findOnlineByStaticId(staticId);
  if (target) {
    const rn = await getRankName(factionId, rankId);
    target.setVariable('faction_id', factionId);
    target.setVariable('rank_id', rankId);
    target.setVariable('rank_name', rn);
  }
}

mp.events.addCommand('setf', (player, fullText, staticId, factionId, rankId) => {
  (async () => {
    if (!isAdmin(player, 5)) return;

    staticId = normStaticId(staticId);
    factionId = Number(factionId);
    rankId = Number(rankId);

    if (!staticId || !factionId || !rankId) {
      return player.outputChatBox('Использование: /setf 812-948 2 12');
    }

    if (!(await rankExists(factionId, rankId))) {
      return player.outputChatBox('Такого rank_id нет в этой фракции.');
    }

    await setFactionRank(staticId, factionId, rankId);
    player.outputChatBox(`OK: ${staticId} -> faction ${factionId}, rank ${rankId}`);
  })().catch(err => {
    console.log('[setf] error:', err);
    try { player.outputChatBox('Ошибка setf. Смотри консоль сервера.'); } catch (e) {}
  });
});

mp.events.addCommand('setleader', (player, fullText, staticId) => {
  (async () => {
    if (!isAdmin(player, 5)) return;

    staticId = normStaticId(staticId);
    if (!staticId) return player.outputChatBox('Использование: /setleader 812-948');

    let factionId = null;
    const target = findOnlineByStaticId(staticId);
    if (target) factionId = Number(target.getVariable('faction_id') || 0);
    if (!factionId) factionId = await getPlayerFactionId(staticId);

    const rankId = leaderMinRankId(factionId);
    if (!rankId) return player.outputChatBox('Не удалось определить лидерский ранг для этой фракции.');

    await setFactionRank(staticId, factionId, rankId);
    player.outputChatBox(`OK: ${staticId} -> Лидерка (rank ${rankId})`);
  })().catch(err => {
    console.log('[setleader] error:', err);
    try { player.outputChatBox('Ошибка setleader. Смотри консоль сервера.'); } catch (e) {}
  });
});

mp.events.addCommand('setzam', (player, fullText, staticId) => {
  (async () => {
    if (!isAdmin(player, 5)) return;

    staticId = normStaticId(staticId);
    if (!staticId) return player.outputChatBox('Использование: /setzam 812-948');

    let factionId = null;
    const target = findOnlineByStaticId(staticId);
    if (target) factionId = Number(target.getVariable('faction_id') || 0);
    if (!factionId) factionId = await getPlayerFactionId(staticId);

    const rankId = deputyRankId(factionId);
    if (!rankId) return player.outputChatBox('Не удалось определить ранг зама для этой фракции.');

    await setFactionRank(staticId, factionId, rankId);
    player.outputChatBox(`OK: ${staticId} -> Зам (rank ${rankId})`);
  })().catch(err => {
    console.log('[setzam] error:', err);
    try { player.outputChatBox('Ошибка setzam. Смотри консоль сервера.'); } catch (e) {}
  });
});
