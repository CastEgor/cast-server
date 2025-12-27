const wrap = document.getElementById('wrap');
const boxText = document.getElementById('boxText');
const boxAnim = document.getElementById('boxAnim');
const text = document.getElementById('text');

let mode = 'me';

window.uiShow = (state) => {
  wrap.classList.toggle('hidden', !state);
  if (state) setTimeout(() => text.focus(), 50);
};

document.querySelectorAll('.grid button').forEach(b => {
  b.addEventListener('click', () => {
    const t = b.dataset.t;
    mode = t;

    if (t === 'anim') {
      boxAnim.classList.remove('hidden');
      boxText.classList.add('hidden');
    } else if (t === 'inv' || t === 'docs') {
      alert(`${t} (заглушка)`);
    } else {
      boxAnim.classList.add('hidden');
      boxText.classList.remove('hidden');
    }
  });
});

document.getElementById('send').addEventListener('click', () => {
  const v = (text.value || '').trim();
  if (!v) return;
  if (typeof mp !== 'undefined') mp.trigger('cef:radial:rp', mode, v);
  text.value = '';
});

document.getElementById('play').addEventListener('click', () => {
  const d = document.getElementById('adict').value.trim();
  const n = document.getElementById('aname').value.trim();
  if (!d || !n) return;
  if (typeof mp !== 'undefined') mp.trigger('cef:radial:anim', d, n);
});

// НИКАКОГО document.addEventListener('keydown', 'KeyE') ЗДЕСЬ НЕТ.
