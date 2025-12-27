mp.nametags.enabled = false; // чтобы не мешали стандартные теги [web:268]

function drawTag(x, y, text) {
  mp.game.graphics.drawText(text, [x, y], {
    font: 4,
    color: [255, 255, 255, 220],
    scale: [0.32, 0.32],
    outline: true
  });
}

mp.events.add('render', () => {
  const me = mp.players.local;
  const myPos = me.position;

  mp.players.forEachInStreamRange((p) => {
    if (p === me || !p.handle) return;

    const sid = p.getVariable('static_id');
    if (!sid) return;

    const head = p.getBoneCoords(12844, 0, 0, 0);
    const dist = mp.game.gameplay.getDistanceBetweenCoords(
      myPos.x, myPos.y, myPos.z,
      head.x, head.y, head.z,
      true
    );
    if (dist > 25.0) return;

    const screen = mp.game.graphics.world3dToScreen2d(new mp.Vector3(head.x, head.y, head.z + 0.35));
    if (!screen || !screen.x || !screen.y) return;

    drawTag(screen.x, screen.y, String(sid));
  });
});
