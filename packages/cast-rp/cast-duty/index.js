// packages/cast-rp/cast-duty/index.js

// faction_id из твоей таблицы:
// 1 Правительство
// 2 УВД
// 3 ГИБДД
// 4 Росгвардия
// 5 ФСБ
// 6 СК
// 7 Прокуратура
// 8 Вооруженные Силы
// 9 ФСИН
// 10 ФСО
// 11 ЦГБ №3
// 12 ЦГБ №7
// 13 Москва Лайв
// 14 ОПГ ЧОП
// 15 Сто белозерские
// 16 Ночные Волки
// 17 Бакшиш

const DUTY_POINTS = [
  // 2 — УВД (LSPD Mission Row) [web:1172]
  { id: 'uvd', name: 'УВД (LSPD Mission Row)', factionId: 2,
    pos: new mp.Vector3(452.6, -992.8, 30.6), color: [0, 140, 255, 160], enabled: true }, // [web:1172]

  // 3 — ГИБДД (можно тот же Mission Row но другое место / позже поставишь /dutyset gibdd)
  { id: 'gibdd', name: 'ГИБДД', factionId: 3,
    pos: new mp.Vector3(452.6, -992.8, 30.6), color: [0, 140, 255, 160], enabled: false },

  // 4 — Росгвардия (например участок в Палето / позже через /dutyset rosgvardia)
  { id: 'rosgvardia', name: 'Росгвардия', factionId: 4,
    pos: new mp.Vector3(0, 0, 0), color: [0, 140, 255, 160], enabled: false },

  // 5 — ФСБ в здании FIB (обязательно /dutyset fsb чтобы выставить точные координаты)
  { id: 'fsb', name: 'ФСБ (FIB)', factionId: 5,
    pos: new mp.Vector3(115.5, -748.2, 45.7), color: [255, 180, 0, 160], enabled: true },

  // 6 — Следственный Комитет
  { id: 'sk', name: 'СК', factionId: 6,
    pos: new mp.Vector3(0, 0, 0), color: [255, 180, 0, 160], enabled: false },

  // 7 — Прокуратура
  { id: 'prosecutor', name: 'Прокуратура', factionId: 7,
    pos: new mp.Vector3(0, 0, 0), color: [255, 180, 0, 160], enabled: false },

  // 8 — Вооруженные Силы (Fort Zancudo, поставишь /dutyset army)
  { id: 'army', name: 'Вооруженные Силы', factionId: 8,
    pos: new mp.Vector3(0, 0, 0), color: [0, 255, 120, 160], enabled: false },

  // 9 — ФСИН (тюрьма Bolingbroke) [web:1131]
  { id: 'fsin', name: 'ФСИН', factionId: 9,
    pos: new mp.Vector3(1845.0, 2585.0, 45.7), color: [255, 255, 0, 160], enabled: true }, // около входа в тюрьму [web:1131]

  // 10 — ФСО (можно в правительстве / позже /dutyset fso)
  { id: 'fso', name: 'ФСО', factionId: 10,
    pos: new mp.Vector3(0, 0, 0), color: [255, 255, 255, 160], enabled: false },

  // 11 — ЦГБ №3 (Pillbox) [web:1113]
  { id: 'cgb3', name: 'ЦГБ №3', factionId: 11,
    pos: new mp.Vector3(298.3, -584.6, 43.3), color: [0, 255, 120, 160], enabled: true }, // вход в Pillbox [web:1113]

  // 12 — ЦГБ №7 (вторая больница / позже /dutyset cgb7)
  { id: 'cgb7', name: 'ЦГБ №7', factionId: 12,
    pos: new mp.Vector3(0, 0, 0), color: [0, 255, 120, 160], enabled: false },

  // Остальные фракции можно тоже завести через /dutyset:
  { id: 'prav', name: 'Правительство', factionId: 1,
    pos: new mp.Vector3(0, 0, 0), color: [255, 255, 255, 160], enabled: false },

  { id: 'moscowlive', name: 'Москва Лайв', factionId: 13,
    pos: new mp.Vector3(0, 0, 0), color: [255, 0, 255, 160], enabled: false },
];

const pointsById = new Map();
const shapes = new Map();

function createPoint(p) {
  if (!p.enabled) return;

  pointsById.set(p.id, p);

  const shape = mp.colshapes.newSphere(p.pos.x, p.pos.y, p.pos.z, 1.5);
  shape.castDutyId = p.id;
  shapes.set(p.id, shape);

  mp.markers.new(
    1,
    new mp.Vector3(p.pos.x, p.pos.y, p.pos.z - 1.0),
    1.0,
    { color: p.color || [255, 180, 0, 160], visible: true }
  );
}

for (const p of DUTY_POINTS) createPoint(p);

mp.events.add('playerEnterColshape', (player, colshape) => {
  if (!colshape || !colshape.castDutyId) return;
  player.setVariable('castDutyId', colshape.castDutyId);
  player.outputChatBox('Раздевалка: нажми E чтобы заступить/сняться.');
});

mp.events.add('playerExitColshape', (player, colshape) => {
  if (!colshape || !colshape.castDutyId) return;
  if (player.getVariable('castDutyId') === colshape.castDutyId) player.setVariable('castDutyId', null);
});

mp.events.add('cast:duty:toggle', (player) => {
  const id = player.getVariable('castDutyId');
  if (!id) return;

  const p = pointsById.get(id);
  if (!p) return;

  const factionId = Number(player.getVariable('faction_id') || 0);
  if (factionId !== Number(p.factionId)) {
    return player.outputChatBox(`Это не твоя раздевалка (нужна фракция ID ${p.factionId}).`);
  }

  const now = !player.getVariable('onDuty');
  player.setVariable('onDuty', now);
  player.outputChatBox(now ? `Ты заступил на смену: ${p.name}` : `Ты снялся со смены: ${p.name}`);
});

// /dutypos — просто посмотреть координаты
mp.events.addCommand('dutypos', (player) => {
  const pos = player.position;
  player.outputChatBox(`POS: ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)}`);
  console.log(`[dutypos] ${pos.x}, ${pos.y}, ${pos.z}`);
});

// /dutyset id — быстро выставить точку по месту, где стоишь
mp.events.addCommand('dutyset', (player, fullText, id) => {
  id = String(id || '').trim();
  const p = DUTY_POINTS.find(x => x.id === id);
  if (!p) return player.outputChatBox('Использование: /dutyset fsb | army | sk | prosecutor | fso | cgb7 | prav | moscowlive | gibdd | rosgvardia');

  const pos = player.position;
  p.pos = new mp.Vector3(pos.x, pos.y, pos.z);
  p.enabled = true;

  console.log(`[dutyset] ${id}: pos=${pos.x}, ${pos.y}, ${pos.z} enabled=true`);
  player.outputChatBox(`OK: ${id} поставлена. Скопируй координаты из консоли в файл cast-duty и перезапусти сервер.`);
});
