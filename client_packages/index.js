require('./cast-registration');
require('./cast-hud/index.js');      // ВАЖНО: грузим именно наш новый HUD
require('./cast-phone');
require('./cast-tablet');
require('./cast-markers');
require('./cast-statics-id');
require('./cast-admin-tpwp');
require('./cast-faction-sync.js');
require('./cast-duty.js');
require('./cast-rp/cast-save-client');



mp.events.call('castHud:init');


mp.events.add('cast:notify', (text) => {
  mp.game.graphics.notify(String(text || ''));
});

mp.events.add('cast:init', (data) => {
  mp.events.call('cast:hud:applyInit', data);
});
//require('./cast-hud/index.js');
//mp.events.call('castHud:init');
mp.events.add('render', () => {
  mp.game.ui.hideHudComponentThisFrame(7);  // Area name
  mp.game.ui.hideHudComponentThisFrame(9);  // Street name
  mp.game.ui.hideHudComponentThisFrame(6);  // Vehicle name
  mp.game.ui.hideHudComponentThisFrame(3);  // Cash
  mp.game.ui.hideHudComponentThisFrame(4);  // MP cash
  mp.game.ui.hideHudComponentThisFrame(10); // Weapon icon
});
