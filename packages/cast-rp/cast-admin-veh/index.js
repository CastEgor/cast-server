// packages/cast-rp/cast-admin-veh/index.js

function isAdmin(player, lvl = 1) {
  return Number(player.getVariable('admin_level') || 0) >= lvl;
}

// Словарь ID -> GTA model. Сюда вписываешь свои машины.
// Пример:
//   1 = police
//   2 = police2
//   3 = sultan
const VEHICLES_BY_ID = {
  1: { model: 'police',   name: 'Патрулька LSPD' },
  2: { model: 'police2',  name: 'Круизер LSPD' },
  3: { model: 'sultan',   name: 'Sultan' },
  4: { model: 'fbi',      name: 'FBI Rancher' },
  5: { model: 'fbi2',     name: 'FBI Buffalo' },
  // дальше добавляй сам под свой автопарк
};

// /vehid 3
mp.events.addCommand('vehid', (player, fullText, idStr) => {
  if (!isAdmin(player, 5)) return;

  const id = Number(idStr);
  if (!id || !VEHICLES_BY_ID[id]) {
    return player.outputChatBox('Использование: /vehid <ID существующей машины>');
  }

  const info = VEHICLES_BY_ID[id];
  const modelName = info.model;
  const hash = mp.joaat(modelName); // строка -> hash [web:1249]

  if (!hash) {
    return player.outputChatBox(`Для ID ${id} указана некорректная модель "${modelName}".`);
  }

  const pos = player.position;
  const heading = player.heading;

  try {
    const veh = mp.vehicles.new(hash, new mp.Vector3(pos.x + 2, pos.y, pos.z), {
      heading,
      numberPlate: `ID${id}`,
      locked: false,
      engine: true,
      dimension: player.dimension,
    });

    player.putIntoVehicle(veh, -1);
    player.outputChatBox(`Авто ID ${id} (${info.name || modelName}) заспавнено.`);
  } catch (e) {
    player.outputChatBox(`Не удалось заспавнить авто ID ${id}. Проверь модель "${modelName}".`);
    console.log('[admin /vehid] error:', e);
  }
});
