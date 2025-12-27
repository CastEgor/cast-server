const wrap = document.getElementById('wrap');
const input = document.getElementById('name');
const err = document.getElementById('err');

document.getElementById('btn').addEventListener('click', () => {
  err.textContent = '';
  const name = (input.value || '').trim();
  if (!name) { err.textContent = 'Введите имя и фамилию'; return; }
  if (typeof mp !== 'undefined') mp.trigger('cef:reg:create', name);
});

window.uiShow = (state) => {
  wrap.classList.toggle('hidden', !state);
  err.textContent = '';
  if (state) setTimeout(()=>input.focus(), 50);
};

window.uiError = (msg) => {
  err.textContent = msg || 'Ошибка';
};
