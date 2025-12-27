const dressingRooms = [
  { id: 1, name: 'Раздевалка Правительство', pos: new mp.Vector3(-100, -800, 40), factionId: 1 },
  { id: 2, name: 'Раздевалка УВД', pos: new mp.Vector3(440, -981, 30), factionId: 2 },
  { id: 3, name: 'Раздевалка ГИБДД', pos: new mp.Vector3(1855, 3689, 34), factionId: 3 },
  { id: 4, name: 'Раздевалка Росгвардия', pos: new mp.Vector3(1600, -50, 55), factionId: 4 },
  { id: 5, name: 'Раздевалка ФСБ', pos: new mp.Vector3(-1000, -1500, 5), factionId: 5 },
  { id: 6, name: 'Раздевалка СК', pos: new mp.Vector3(235, -410, 110), factionId: 6 },
  { id: 7, name: 'Раздевалка Прокуратура', pos: new mp.Vector3(-540, 265, 82), factionId: 7 },
  { id: 8, name: 'Раздевалка ВС (Zancudo)', pos: new mp.Vector3(-2300, 3200, 35), factionId: 8 },
  { id: 9, name: 'Раздевалка ФСИН (Prison)', pos: new mp.Vector3(1687, 2564, 45), factionId: 9 },
  { id: 10, name: 'Раздевалка ФСО', pos: new mp.Vector3(-75, 6300, 31), factionId: 10 },
  { id: 11, name: 'Раздевалка ЦГБ №3', pos: new mp.Vector3(300, -580, 43), factionId: 11 },
  { id: 12, name: 'Раздевалка ЦГБ №7', pos: new mp.Vector3(3600, 2450, 110), factionId: 12 },
  { id: 13, name: 'Раздевалка Москва Лайв', pos: new mp.Vector3(-1300, -900, 17), factionId: 13 },
  { id: 14, name: 'Раздевалка ОПГ ЧОП', pos: new mp.Vector3(1700, 3300, 41), factionId: 14 },
  { id: 15, name: 'Раздевалка Сто белозерские', pos: new mp.Vector3(1700, 4800, 42), factionId: 15 },
  { id: 16, name: 'Раздевалка Ночные Волки', pos: new mp.Vector3(980, -100, 74), factionId: 16 },
  { id: 17, name: 'Раздевалка Бакшиш', pos: new mp.Vector3(-50, -1750, 30), factionId: 17 }
];

function drawMarker(pos) {
  mp.game.graphics.drawMarker(
    1,
    pos.x, pos.y, pos.z - 1.0,
    0,0,0, 0,0,0,
    1.2, 1.2, 0.8,
    60, 160, 255, 160,
    false, false, 2, false, null, null, false
  );
}

mp.events.add('render', () => {
  const me = mp.players.local;

  dressingRooms.forEach(room => {
    drawMarker(room.pos);

    if (me.position.distanceTo(room.pos) < 2.2) {
      mp.game.ui.displayHelpTextThisFrame(`~g~F2~w~ - ${room.name}`, false, true, -1);
      if (mp.keys.isDown(0x71)) {
        mp.events.callRemote('factions:openDressing', room.factionId);
      }
    }
  });
});
