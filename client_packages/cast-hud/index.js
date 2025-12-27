let hud = null;

function send(obj) {
  if (!hud) return;
  hud.execute(`window.hudSet(${JSON.stringify(obj)})`);
}

function isOnDuty() {
  const v =
    mp.players.local.getVariable('onDuty') ??
    mp.players.local.getVariable('on_duty') ??
    mp.players.local.getVariable('duty') ??
    mp.players.local.getVariable('work') ??
    mp.players.local.getVariable('isWork') ??
    mp.players.local.getVariable('is_work') ??
    mp.players.local.getVariable('working') ??
    mp.players.local.getVariable('isWorking');

  return !!v;
}

function getRoleText() {
  const rankName = String(mp.players.local.getVariable('rank_name') || '').trim();
  return (isOnDuty() && rankName) ? rankName : 'ГРАЖДАНИН';
}

// ===== деньги =====

function getMoney() {
  const m = mp.players.local.getVariable('money');
  const num = typeof m === 'number' ? m : parseInt(m);
  return isNaN(num) ? 0 : num;
}

function formatMoneyRUB(value) {
  return `RUB ${value}`;
}

function updateMoney() {
  send({ cashChip: formatMoneyRUB(getMoney()) });
}

function updateRole() {
  send({ roleChip: getRoleText() });
}

// init HUD
mp.events.add('castHud:init', () => {
  if (hud) return;

  hud = mp.browsers.new('package://cast-hud/ui/index.html');

  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');

  send({
    mapTimeText: `${hh}:${mm} | ${dd}.${mo}`,
    questText: '—',
    bonusText: '—',
    voiceMode: 'Обычный',
    cashChip: formatMoneyRUB(getMoney()),
    roleChip: getRoleText(),
  });
});

// время
setInterval(() => {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  send({ mapTimeText: `${hh}:${mm} | ${dd}.${mo}` });
}, 1000);

// обновление роли
mp.events.addDataHandler('rank_name', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('onDuty', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('on_duty', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('duty', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('work', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('isWork', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('is_work', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('working', (e) => { if (e === mp.players.local) updateRole(); });
mp.events.addDataHandler('isWorking', (e) => { if (e === mp.players.local) updateRole(); });

// обновление денег
mp.events.addDataHandler('money', (e) => {
  if (e === mp.players.local) updateMoney();
});
