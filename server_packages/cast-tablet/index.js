mp.events.add('tablet:requestFaction', async (player) => {
  const factionId = Number(player.getVariable('faction_id') || 0);
  const rankName = String(player.getVariable('rank_name') || '');
  const name = String(player.getVariable('rp_name') || 'Unknown');

  player.call('tablet:setFaction', [{
    factionId,
    rankName,
    name
  }]);
});

mp.events.add('tablet:hireNearest', async (player) => {
  const factionId = Number(player.getVariable('faction_id') || 0);
  const rankId = Number(player.getVariable('rank_id') || 0);

  if (!factionId || rankId < 4) {
    player.call('cast:notify', ['Нужно быть старшим составом (ранг 4+)']);
    return;
  }

  let nearest = null;
  let nearestDist = 3.0;

  mp.players.forEach(p => {
    if (p === player) return;
    const d = player.position.dist(p.position);
    if (d < nearestDist) {
      nearest = p;
      nearestDist = d;
    }
  });

  if (!nearest) {
    player.call('cast:notify', ['Нет игрока рядом (до 3м)']);
    return;
  }

  const ranks = await castDB.query(
    'SELECT rank_id, rank_name FROM faction_ranks WHERE faction_id=? ORDER BY rank_id ASC',
    [factionId]
  );
  const r1 = ranks.find(r => Number(r.rank_id) === 1);
  if (!r1) return;

  nearest.setVariable('faction_id', factionId);
  nearest.setVariable('rank_id', 1);
  nearest.setVariable('rank_name', r1.rank_name);

  const modelRow = await castDB.one('SELECT skin_model, tag FROM factions WHERE id=?', [factionId]);
  if (modelRow) nearest.model = mp.joaat(modelRow.skin_model);

  const socialN = String(nearest.socialClub || nearest.serial || '');
  await castDB.query(
    'UPDATE players SET faction_id=?, rank_id=?, rank_name=? WHERE social_id=?',
    [factionId, 1, r1.rank_name, socialN]
  );

  nearest.call('cast:hud:update', [{
    factionTag: modelRow?.tag || '',
    rankName: r1.rank_name,
    money: Number(nearest.getVariable('money') || 0),
    name: String(nearest.getVariable('rp_name') || 'Unknown')
  }]);

  player.call('cast:notify', ['Игрок нанят (ранг 1)']);
  nearest.call('cast:notify', ['Вы приняты во фракцию']);
});
