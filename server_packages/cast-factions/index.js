const FACTIONS = [
  { id: 1, name: 'Правительство', tag: 'Прав', pos: new mp.Vector3(-100, -800, 40), skin: 's_m_m_govagent_01' },
  { id: 2, name: 'УВД', tag: 'УВД', pos: new mp.Vector3(440, -981, 30), skin: 's_m_y_cop_01' },
  { id: 3, name: 'ГИБДД', tag: 'ГИБДД', pos: new mp.Vector3(1855, 3689, 34), skin: 's_m_y_hwaycop_01' },
  { id: 4, name: 'Росгвардия', tag: 'РГ', pos: new mp.Vector3(1600, -50, 55), skin: 's_m_y_swat' },
  { id: 5, name: 'ФСБ', tag: 'ФСБ', pos: new mp.Vector3(-1000, -1500, 5), skin: 's_m_y_fibagent_01' },
  { id: 6, name: 'СК', tag: 'СК', pos: new mp.Vector3(235, -410, 110), skin: 's_m_m_ciasec_01' },
  { id: 7, name: 'Прокуратура', tag: 'Прок', pos: new mp.Vector3(-540, 265, 82), skin: 's_m_m_govagent_01' },
  { id: 8, name: 'Вооруженные Силы', tag: 'ВС', pos: new mp.Vector3(-2300, 3200, 35), skin: 's_m_y_blackops_01' },
  { id: 9, name: 'ФСИН', tag: 'ФСИН', pos: new mp.Vector3(1687, 2564, 45), skin: 's_m_y_prisonguard_01' },
  { id: 10, name: 'ФСО', tag: 'ФСО', pos: new mp.Vector3(-75, 6300, 31), skin: 's_m_m_secret_service_01' },
  { id: 11, name: 'ЦГБ №3', tag: 'ЦГБ3', pos: new mp.Vector3(300, -580, 43), skin: 's_f_y_paramedic_01' },
  { id: 12, name: 'ЦГБ №7', tag: 'ЦГБ7', pos: new mp.Vector3(3600, 2450, 110), skin: 'u_m_m_paramedic_01' },
  { id: 13, name: 'Москва Лайв', tag: 'ML', pos: new mp.Vector3(-1300, -900, 17), skin: 'mp_m_freemode_01' },
  { id: 14, name: 'ОПГ ЧОП', tag: 'ЧОП', pos: new mp.Vector3(1700, 3300, 41), skin: 'g_m_y_mexgoon_01' },
  { id: 15, name: 'Сто белозерские', tag: 'Бел', pos: new mp.Vector3(1700, 4800, 42), skin: 'g_m_y_mexgoon_03' },
  { id: 16, name: 'Ночные Волки', tag: 'НВ', pos: new mp.Vector3(980, -100, 74), skin: 's_m_y_ballas_og' },
  { id: 17, name: 'Бакшиш', tag: 'Бак', pos: new mp.Vector3(-50, -1750, 30), skin: 's_m_y_vagos_01' }
];

function getFaction(id) {
  return FACTIONS.find(f => f.id === Number(id)) || null;
}

async function getRanks(factionId) {
  return await castDB.query(
    'SELECT rank_id, rank_name, salary FROM faction_ranks WHERE faction_id = ? ORDER BY rank_id ASC',
    [Number(factionId)]
  );
}

function modelForFactionAndRank(factionId, rankId) {
  factionId = Number(factionId);
  rankId = Number(rankId);
  if (factionId === 2 && rankId >= 5) return 's_m_y_swat';
  return (getFaction(factionId)?.skin) || 'mp_m_freemode_01';
}

async function persistPlayer(player) {
  const socialId = String(player.socialClub || player.serial || '');
  if (!socialId) return;

  await castDB.query(
    'UPDATE players SET money=?, faction_id=?, rank_id=?, rank_name=? WHERE social_id=?',
    [
      Number(player.getVariable('money') || 0),
      Number(player.getVariable('faction_id') || 0),
      Number(player.getVariable('rank_id') || 0),
      String(player.getVariable('rank_name') || ''),
      socialId
    ]
  );
}

mp.events.add('factions:getAll', async (player) => {
  const rows = await castDB.query('SELECT id, name, tag FROM factions ORDER BY id ASC');
  player.call('factions:setAll', [rows]);
});

mp.events.add('factions:getRanks', async (player, factionId) => {
  const ranks = await getRanks(factionId);
  player.call('factions:setRanks', [Number(factionId), ranks]);
});

mp.events.add('factions:setMyFaction', async (player, factionId, rankId) => {
  factionId = Number(factionId);
  rankId = Number(rankId);

  const faction = getFaction(factionId);
  if (!faction) {
    player.call('cast:notify', ['Фракция не найдена']);
    return;
  }

  const ranks = await getRanks(factionId);
  const rank = ranks.find(r => Number(r.rank_id) === rankId);
  if (!rank) {
    player.call('cast:notify', ['Ранг не найден']);
    return;
  }

  player.setVariable('faction_id', factionId);
  player.setVariable('rank_id', rankId);
  player.setVariable('rank_name', rank.rank_name);

  const model = modelForFactionAndRank(factionId, rankId);
  player.model = mp.joaat(model);

  await persistPlayer(player);

  player.call('cast:hud:update', [{
    factionTag: faction.tag,
    rankName: rank.rank_name,
    money: Number(player.getVariable('money') || 0),
    name: String(player.getVariable('rp_name') || 'Unknown')
  }]);

  player.call('cast:notify', [`Фракция: ${faction.name}, ранг: ${rank.rank_name}`]);
});

mp.events.add('factions:openDressing', async (player, factionId) => {
  const faction = getFaction(factionId);
  if (!faction) return;

  const ranks = await getRanks(factionId);
  player.call('phone:openDressing', [{
    factionId: faction.id,
    factionName: faction.name,
    factionTag: faction.tag,
    ranks
  }]);
});

global.castFactions = { FACTIONS };
