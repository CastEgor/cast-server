let regBrowser = null;

function ensureBrowser() {
  if (regBrowser) return;
  regBrowser = mp.browsers.new('package://cast-registration/ui/index.html');
}

mp.events.add('playerReady', () => mp.events.callRemote('checkRegistration'));

mp.events.add('showRegistration', () => {
  ensureBrowser();
  mp.gui.cursor.show(true, true);
  regBrowser.execute(`window.uiShow && window.uiShow(true);`);
});

mp.events.add('cast:registration:error', (msg) => {
  if (!regBrowser) return;
  regBrowser.execute(`window.uiError && window.uiError(${JSON.stringify(String(msg||''))});`);
});

mp.events.add('createCharacter', (name) => mp.events.callRemote('saveCharacter', name));

mp.events.add('cef:reg:create', (name) => {
  mp.events.call('createCharacter', name);
});

mp.events.add('cast:hud:applyInit', () => {
  if (regBrowser) regBrowser.execute(`window.uiShow && window.uiShow(false);`);
  mp.gui.cursor.show(false, false);
});
