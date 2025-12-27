// client_packages/cast-rp/cast-save-client.js

function readClothes() {
  const p = mp.players.local;
  const clothes = [];

  for (let c = 0; c <= 11; c++) {
    clothes.push({
      component: c,
      drawable: p.getDrawableVariation(c),      // есть в клиенте [web:1644]
      texture: p.getTextureVariation(c),        // есть в клиенте [web:1644]
      palette: p.getPaletteVariation(c)         // есть в клиенте [web:1510]
    });
  }

  return clothes;
}

function readProps() {
  const p = mp.players.local;
  const props = [];

  for (let i = 0; i <= 7; i++) {
    const drawable = p.getPropIndex(i);
    const texture = p.getPropTextureIndex(i);

    // Если пропа нет — RageMP обычно возвращает -1
    props.push({
      prop: i,
      drawable: drawable,
      texture: texture
    });
  }

  return props;
}

let lastHash = '';
function makeHash(model, clothes, props) {
  return JSON.stringify([model, clothes, props]);
}

function sendOutfitIfChanged() {
  const p = mp.players.local;
  const model = p.model;

  const clothes = readClothes();
  const props = readProps();

  const hash = makeHash(model, clothes, props);
  if (hash === lastHash) return;
  lastHash = hash;

  // отправляем на сервер (callRemote) [web:1634]
  mp.events.callRemote('cast:outfit:update', model, JSON.stringify(clothes), JSON.stringify(props));
}

// первый раз после спавна (чуть позже, чтобы GTA успела применить шмот)
mp.events.add('playerSpawn', () => {
  setTimeout(sendOutfitIfChanged, 1500);
});

// и дальше периодически (ловит любые изменения одежды)
setInterval(sendOutfitIfChanged, 1500);
