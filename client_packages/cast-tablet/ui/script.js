const wrap = document.getElementById('wrap');

const sub = document.getElementById('sub');
const fid = document.getElementById('fid');
const rank = document.getElementById('rank');

const adminTabBtn = document.getElementById('adminTabBtn');
const tabFaction = document.getElementById('tab-faction');
const tabAdmin = document.getElementById('tab-admin');

function showTab(name) {
  tabFaction.classList.toggle('hidden', name !== 'faction');
  tabAdmin.classList.toggle('hidden', name !== 'admin');
}

window.uiShow = (state) => {
  wrap.classList.toggle('hidden', !state);
  if (state) showTab('faction');
};

window.tabletSetFaction = (data) => {
  sub.textContent = data?.name || '—';
  fid.textContent = String(data?.factionId ?? 0);
  rank.textContent = data?.rankName || '—';
};

window.tabletSetAdmin = (lvl) => {
  lvl = Number(lvl || 0);
  adminTabBtn.classList.toggle('hidden', lvl < 10);
};

document.querySelectorAll('.tabs button').forEach(btn => {
  btn.addEventListener('click', () => showTab(btn.dataset.tab));
});

document.getElementById('hire').addEventListener('click', () => {
  if (typeof mp !== 'undefined') mp.trigger('cef:tablet:hireNearest');
});

// ВАЖНО: закрытие F3 даже когда планшет в фокусе [web:84]
document.addEventListener('keydown', (e) => {
  if (e.code === 'F3') {
    e.preventDefault();
    if (typeof mp !== 'undefined') mp.trigger('cef:tablet:toggle');
  }
});

// admin buttons
document.getElementById('am_give')?.addEventListener('click', () => {
  if (typeof mp === 'undefined') return;
  mp.trigger('cef:admin:giveMoney',
    document.getElementById('am_id').value,
    document.getElementById('am_sum').value
  );
});

document.getElementById('tp_go')?.addEventListener('click', () => {
  if (typeof mp === 'undefined') return;
  mp.trigger('cef:admin:tpXYZ',
    document.getElementById('tp_x').value,
    document.getElementById('tp_y').value,
    document.getElementById('tp_z').value
  );
});

document.getElementById('k_go')?.addEventListener('click', () => {
  if (typeof mp === 'undefined') return;
  mp.trigger('cef:admin:kick', document.getElementById('k_id').value);
});

document.getElementById('b_go')?.addEventListener('click', () => {
  if (typeof mp === 'undefined') return;
  mp.trigger('cef:admin:ban',
    document.getElementById('b_id').value,
    document.getElementById('b_min').value,
    document.getElementById('b_reason').value
  );
});
