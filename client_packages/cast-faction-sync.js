// cast-faction-sync.js (или как у тебя называется файл с ошибкой)

// Перехватываем вывод в чат и режем лишние строки
const _push = mp.gui.chat.push.bind(mp.gui.chat);

const BLOCK = [
  /^cast-faction-sync/i,
  /^Faction обновлена/i,
  /^Rank обновлён/i,
  /^Звание:/i,
  /^Деньги выданы:/i,
];

mp.gui.chat.push = (text) => {
  const s = String(text ?? '');
  if (BLOCK.some(r => r.test(s))) return; // не показываем мусор
  _push(s);
};

// НИЧЕГО НЕ ЧИСТИМ! (mp.gui.chat.clear не существует)
