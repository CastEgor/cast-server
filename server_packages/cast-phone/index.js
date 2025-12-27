mp.events.add('phone:requestState', async (player) => {
  const money = Number(player.getVariable('money') || 0);
  const name = String(player.getVariable('rp_name') || 'Unknown');
  player.call('phone:setState', [{ money, name }]);
});

mp.events.add('phone:transfer', async (player, targetId, amount) => {
  amount = Math.floor(Number(amount));
  targetId = Number(targetId);

  if (!Number.isFinite(amount) || amount <= 0) {
    player.call('cast:notify', ['Неверная сумма']);
    return;
  }

  const target = mp.players.at(targetId);
  if (!target) {
    player.call('cast:notify', ['Игрок не найден']);
    return;
  }

  const myMoney = Number(player.getVariable('money') || 0);
  if (myMoney < amount) {
    player.call('cast:notify', ['Недостаточно средств']);
    return;
  }

  player.setVariable('money', myMoney - amount);
  target.setVariable('money', Number(target.getVariable('money') || 0) + amount);

  const socialA = String(player.socialClub || player.serial || '');
  const socialB = String(target.socialClub || target.serial || '');

  await castDB.query('UPDATE players SET money=? WHERE social_id=?', [Number(player.getVariable('money')), socialA]);
  await castDB.query('UPDATE players SET money=? WHERE social_id=?', [Number(target.getVariable('money')), socialB]);

  player.call('cast:hud:money', [Number(player.getVariable('money'))]);
  target.call('cast:hud:money', [Number(target.getVariable('money'))]);

  player.call('cast:notify', [`Перевод: -${amount}₽`]);
  target.call('cast:notify', [`Перевод: +${amount}₽`]);
});

mp.events.add('phone:sms', (player, targetId, text) => {
  targetId = Number(targetId);
  text = String(text || '').slice(0, 120);

  const target = mp.players.at(targetId);
  if (!target) return;

  const from = String(player.getVariable('rp_name') || 'Unknown');
  target.call('phone:incomingSms', [from, text]);
});
