function playersInRange(pos, range) {
  const res = [];
  mp.players.forEach(p => {
    if (p.position.dist(pos) <= range) res.push(p);
  });
  return res;
}

mp.events.add('rp:action', (player, type, text) => {
  type = String(type || '');
  text = String(text || '').trim().slice(0, 120);
  if (!text) return;

  const name = String(player.getVariable('rp_name') || player.name || 'Unknown');
  const msg =
    type === 'me' ? `* ${name} ${text}` :
    type === 'do' ? `[DO] ${text} (${name})` :
    type === 'try' ? `[TRY] ${name}: ${text} (${Math.random() < 0.5 ? 'неудачно' : 'удачно'})` :
    `${name}: ${text}`;

  for (const p of playersInRange(player.position, 25.0)) {
    p.call('rp:showMessage', [msg]);
  }
});
