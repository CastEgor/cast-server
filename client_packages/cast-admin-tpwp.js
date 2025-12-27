function getWaypointCoords() {
  const blip = mp.game.ui.getFirstBlipInfoId(8); // waypoint
  if (!mp.game.ui.doesBlipExist(blip)) return null;
  return mp.game.ui.getBlipInfoIdCoord(blip);
}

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

    if (height <= 0 || tries > 80) {
      clearInterval(t);
      cb(50.0);
    }
  }, 25);
}

mp.events.add('cast:admin:tpwp', () => {
  const c = getWaypointCoords();
  if (!c) return mp.game.graphics.notify('~r~Нет метки на карте');

  findGroundZ(c.x, c.y, (z) => {
    mp.events.callRemote('admin:tpXYZ', c.x, c.y, z);
  });
});
