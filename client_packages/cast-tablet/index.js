// Защита от двойного подключения (если require случайно 2 раза)
if (globalThis.__castTabletInit) {
  mp.gui.chat.push('[cast-tablet] WARNING: double loaded, check client_packages/index.js');
} else {
  globalThis.__castTabletInit = true;

  let tablet = null;
  let tabletOpen = false;

  function openTablet() {
    if (tabletOpen) return;

    mp.events.call('phone:close');
    mp.events.call('radial:close');

    tablet = mp.browsers.new('package://cast-tablet/ui/index.html');
    tabletOpen = true;

    mp.gui.cursor.show(true, true);
    tablet.execute(`mp.invoke('focus', true);`); // фокус CEF [web:84]

    // запрос фракции
    mp.events.callRemote('tablet:requestFaction');

    // отдать уровень админа в UI (чуть позже, чтобы UI успел загрузиться)
    setTimeout(() => {
      if (!tablet) return;
      const lvl = Number(mp.players.local.getVariable('admin_level') || 0);
      tablet.execute(`window.tabletSetAdmin && window.tabletSetAdmin(${JSON.stringify(lvl)});`);
    }, 150);
  }

  function closeTablet() {
    if (!tabletOpen) return;
    tabletOpen = false;

    if (tablet) {
      tablet.destroy();
      tablet = null;
    }
    mp.gui.cursor.show(false, false);
  }

  mp.events.add('tablet:open', openTablet);
  mp.events.add('tablet:close', closeTablet);
  mp.events.add('tablet:toggle', () => tabletOpen ? closeTablet() : openTablet());

  // F3 (когда фокус не в CEF)
  mp.keys.bind(0x72, true, () => { // F3 [web:86]
    mp.events.call('tablet:toggle');
  });

  // F3 (когда фокус внутри CEF) [web:84]
  mp.events.add('cef:tablet:toggle', () => mp.events.call('tablet:toggle'));

  // данные фракции
  mp.events.add('tablet:setFaction', (data) => {
    if (!tablet) return;
    tablet.execute(`window.tabletSetFaction && window.tabletSetFaction(${JSON.stringify(data || {})});`);
  });

  mp.events.add('cef:tablet:hireNearest', () => mp.events.callRemote('tablet:hireNearest'));

  // admin events from CEF
  mp.events.add('cef:admin:giveMoney', (targetId, amount) =>
    mp.events.callRemote('admin:giveMoney', Number(targetId), Number(amount))
  );
  mp.events.add('cef:admin:tpXYZ', (x, y, z) =>
    mp.events.callRemote('admin:tpXYZ', Number(x), Number(y), Number(z))
  );
  mp.events.add('cef:admin:kick', (targetId) =>
    mp.events.callRemote('admin:kick', Number(targetId))
  );
  mp.events.add('cef:admin:ban', (targetId, minutes, reason) =>
    mp.events.callRemote('admin:ban', Number(targetId), Number(minutes), String(reason || ''))
  );
}
