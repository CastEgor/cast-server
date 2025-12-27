let radial = null;
let radialOpen = false;
let lastPress = 0;

function openRadial() {
  if (radialOpen) return;

  // закрыть другие окна, если открыты
  mp.events.call('phone:close');
  mp.events.call('tablet:close');

  radial = mp.browsers.new('package://cast-radial/ui/index.html');
  radialOpen = true;

  mp.gui.cursor.show(true, true);
}

function closeRadial() {
  if (!radialOpen) return;

  radialOpen = false;
  if (radial) { radial.destroy(); radial = null; }

  mp.gui.cursor.show(false, false);
}

mp.events.add('radial:open', openRadial);
mp.events.add('radial:close', closeRadial);
mp.events.add('radial:toggle', () => radialOpen ? closeRadial() : openRadial());

// E
mp.keys.bind(0x45, true, () => {
  // 1) если сейчас вводишь в чат — ничего не делаем
  if (mp.gui.chat && mp.gui.chat.enabled === true) return; // принцип "не работаем при активном чате" [web:86]

  // 2) если уже открыт курсор/какое-то CEF окно — тоже не открываем радиалку
  // (чтобы не конфликтовало с F2/F3 и любыми окнами)
  if (mp.gui.cursor.visible) return;

  mp.events.call('radial:toggle');
});


// если E нажали внутри CEF (когда меню в фокусе)
mp.events.add('cef:radial:toggle', () => mp.events.call('radial:toggle'));

mp.events.add('cef:radial:rp', (type, text) => {
  mp.events.callRemote('rp:action', String(type||''), String(text||''));
});

mp.events.add('cef:radial:anim', (dict, name) => {
  dict = String(dict||'');
  name = String(name||'');
  if (!dict || !name) return;

  mp.game.streaming.requestAnimDict(dict);
  let t = Date.now();
  const interval = setInterval(() => {
    if (mp.game.streaming.hasAnimDictLoaded(dict) || (Date.now() - t) > 2000) {
      clearInterval(interval);
      mp.players.local.taskPlayAnim(dict, name, 8.0, -8.0, -1, 1, 0, false, false, false);
    }
  }, 50);
});

mp.events.add('rp:showMessage', (msg) => mp.gui.chat.push(String(msg || '')));
