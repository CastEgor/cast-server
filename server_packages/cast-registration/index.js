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

async function applySession(player, row) {
  player.setVariable('rp_name', row.name);
  player.setVariable('money', Number(row.money));
  player.setVariable('faction_id', Number(row.faction_id));
  player.setVariable('rank_id', Number(row.rank_id));
  player.setVariable('rank_name', row.rank_name || '');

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
    await applySession(player, row);
    player.call('cast:init', [{
      name: row.name,
      money: Number(row.money),
      factionId: Number(row.faction_id),
      rankName: row.rank_name || ''
    }]);
  } catch (e) {
    mp.print(`[REG] checkRegistration error: ${e.message}`);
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
