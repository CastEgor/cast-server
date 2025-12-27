function getWaypointCoords() {
  // Waypoint blip = 8 (как в примерах телепорта на метку) [page:1][page:0]
  const blip = mp.game.ui.getFirstBlipInfoId(8);
  if (!mp.game.ui.doesBlipExist(blip)) return null;
  return mp.game.ui.getBlipInfoIdCoord(blip);
}

// Подбор высоты земли (на дальних дистанциях может требовать чуть времени) [page:1]
function findGroundZ(x, y, cb) {
  let height = 1000.0;
  let tries = 0;

  const t = setInterval(() => {
    tries++;

    mp.game.streaming.requestCollisionAtCoord(x, y, height);
    const z = mp.game.gameplay.getGroundZFor3dCoord(x, y, height, 0.0, false);

    if (z && z !== 0.0) {
      clearInterval(t);
      cb(z + 1.0);
      return;
    }

    height -= 25.0;

    // запасной выход
    if (height <= 0 || tries > 80) {
      clearInterval(t);
      cb(50.0); // если землю не нашли — телепорт на безопасную высоту
    }
  }, 25);
}

// Сервер вызывает это событие, клиент берёт метку и отправляет admin:tpXYZ [page:1]
mp.events.add('cast:admin:tpwp', () => {
  const c = getWaypointCoords();
  if (!c) return mp.game.graphics.notify('~r~Нет метки на карте');

  findGroundZ(c.x, c.y, (z) => {
    mp.events.callRemote('admin:tpXYZ', c.x, c.y, z);
  });
});
