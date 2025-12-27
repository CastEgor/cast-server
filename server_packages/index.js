require('./cast-db');
require('./cast-registration');
require('./cast-factions');
require('./cast-phone');
require('./cast-tablet');
require('./cast-rp');

mp.events.add('playerJoin', (player) => {
  player.dimension = player.id + 1;
  player.spawn(new mp.Vector3(402.9, -996.6, -99.0));
  player.heading = 180;
});
