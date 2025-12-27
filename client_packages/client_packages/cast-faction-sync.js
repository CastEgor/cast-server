// server-files/client_packages/cast-faction-sync.js

mp.events.addDataHandler('faction_id', (entity, value) => {
  if (entity && entity.remoteId === mp.players.local.remoteId) {
    mp.gui.chat.push(`Faction обновлена: ${value}`);
  }
});

mp.events.addDataHandler('rank_id', (entity, value) => {
  if (entity && entity.remoteId === mp.players.local.remoteId) {
    mp.gui.chat.push(`Rank обновлён: ${value}`);
  }
});

mp.events.addDataHandler('rank_name', (entity, value) => {
  if (entity && entity.remoteId === mp.players.local.remoteId) {
    mp.gui.chat.push(`Звание: ${value}`);
  }
});
