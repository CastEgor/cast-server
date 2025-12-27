let last = 0;

mp.keys.bind(0x45, true, () => { // E
  const now = Date.now();
  if (now - last < 400) return;
  last = now;

  mp.events.callRemote('cast:duty:toggle'); // client -> server [web:1011]
});
