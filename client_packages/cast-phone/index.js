// ===== CAST PHONE (F2) =====
let phone = null;
let phoneOpen = false;

function openPhone() {
  if (phoneOpen) return;

  try { mp.events.call('tablet:close'); } catch (e) {}

  const url = 'package://cast-phone/ui/index.html?v=' + Date.now(); // anti-cache
  phone = mp.browsers.new(url); // [web:1824]
  phoneOpen = true;

  mp.gui.cursor.show(true, true);

  mp.events.callRemote('phone:requestState');
}

function closePhone() {
  if (!phoneOpen) return;
  phoneOpen = false;

  if (phone) { phone.destroy(); phone = null; }
  mp.gui.cursor.show(false, false);
}

function togglePhone() {
  if (phoneOpen) closePhone();
  else openPhone();
}

mp.events.add('phone:open', openPhone);
mp.events.add('phone:close', closePhone);
mp.events.add('phone:toggle', togglePhone);

mp.keys.bind(0x71, true, () => { // F2
  togglePhone();
});

mp.events.add('cef:phone:toggle', togglePhone);

mp.events.add('phone:setState', (data) => {
  if (!phone) return;
  phone.execute(`window.phoneSetState && window.phoneSetState(${JSON.stringify(data || {})});`);
});

mp.events.add('phone:incomingSms', (from, text) => {
  if (!phone) return;
  phone.execute(`window.phoneIncomingSms && window.phoneIncomingSms(${JSON.stringify(from||'')}, ${JSON.stringify(text||'')});`);
});

mp.events.add('cef:phone:gps', (x, y) => mp.game.ui.setNewWaypoint(Number(x), Number(y)));
mp.events.add('cef:phone:transfer', (targetId, amount) => mp.events.callRemote('phone:transfer', Number(targetId), Number(amount)));
mp.events.add('cef:phone:sms', (targetId, text) => mp.events.callRemote('phone:sms', Number(targetId), String(text || '')));
