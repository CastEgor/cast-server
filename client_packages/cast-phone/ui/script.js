function $(id){ return document.getElementById(id); }

function pad(n){
  n = Number(n) || 0;
  return (n < 10 ? '0' : '') + n;
}

function escapeHtml(s){
  s = String(s == null ? '' : s);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

var views = ['Home','Sms','Contacts','Gps','Bank','Settings'];

function show(viewName){
  for (var i = 0; i < views.length; i++){
    var v = views[i];
    var el = $('view' + v);
    if (!el) continue;

    var needHidden = (v !== viewName);
    if (needHidden){
      if (el.className.indexOf('hidden') === -1) el.className += ' hidden';
    } else {
      el.className = el.className.replace(/\bhidden\b/g, '').replace(/\s{2,}/g,' ').trim();
    }
  }
}

function startClock(){
  var el = $('time');
  if (!el) return;

  function tick(){
    var d = new Date();
    el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  tick();
  setInterval(tick, 500);
}

function addSms(from, text){
  var list = $('smsList');
  if (!list) return;

  var item = document.createElement('div');
  item.className = 'msg';
  item.innerHTML =
    '<div class="from">' + escapeHtml(from) + '</div>' +
    '<div class="text">' + escapeHtml(text) + '</div>';

  // prepend без list.prepend (на всякий)
  if (list.firstChild) list.insertBefore(item, list.firstChild);
  else list.appendChild(item);
}

function init(){
  // индикатор, что JS реально запущен
  var jsok = $('jsok');
  if (jsok) jsok.textContent = 'JS: OK';

  startClock();

  // клики по приложениям
  var apps = document.querySelectorAll('.app');
  for (var i = 0; i < apps.length; i++){
    (function(btn){
      btn.addEventListener('click', function(){
        var open = btn.getAttribute('data-open');
        if (open === 'sms') return show('Sms');
        if (open === 'contacts') return show('Contacts');
        if (open === 'gps') return show('Gps');
        if (open === 'bank') return show('Bank');
        if (open === 'settings') return show('Settings');
      });
    })(apps[i]);
  }

  // back
  var backs = document.querySelectorAll('[data-back="1"]');
  for (var j = 0; j < backs.length; j++){
    backs[j].addEventListener('click', function(){ show('Home'); });
  }

  // close
  var btnClose = $('btnClose');
  if (btnClose){
    btnClose.addEventListener('click', function(){
      if (typeof mp !== 'undefined') mp.trigger('phone:close'); // CEF -> client [web:1873]
    });
  }

  // SMS send
  var smsSend = $('smsSend');
  if (smsSend){
    smsSend.addEventListener('click', function(){
      var to = Number(($('smsTo') && $('smsTo').value) || 0);
      var text = String(($('smsText') && $('smsText').value) || '');
      text = text.trim();
      if (!to || !text) return;

      if (typeof mp !== 'undefined') mp.trigger('cef:phone:sms', to, text); // [web:1873]
      addSms('Вы -> ' + to, text);
      if ($('smsText')) $('smsText').value = '';
    });
  }

  // GPS buttons
  var gpsBtns = document.querySelectorAll('[data-gps]');
  for (var k = 0; k < gpsBtns.length; k++){
    (function(b){
      b.addEventListener('click', function(){
        var parts = String(b.getAttribute('data-gps')).split(',');
        var x = Number(parts[0]);
        var y = Number(parts[1]);
        if (typeof mp !== 'undefined') mp.trigger('cef:phone:gps', x, y); // [web:1873]
      });
    })(gpsBtns[k]);
  }

  var gpsSet = $('gpsSet');
  if (gpsSet){
    gpsSet.addEventListener('click', function(){
      var x = Number(($('gpsX') && $('gpsX').value) || NaN);
      var y = Number(($('gpsY') && $('gpsY').value) || NaN);
      if (!isFinite(x) || !isFinite(y)) return;
      if (typeof mp !== 'undefined') mp.trigger('cef:phone:gps', x, y); // [web:1873]
    });
  }

  // Bank transfer
  var bankSend = $('bankSend');
  if (bankSend){
    bankSend.addEventListener('click', function(){
      var to = Number(($('bankTo') && $('bankTo').value) || 0);
      var amount = Number(($('bankAmount') && $('bankAmount').value) || 0);
      if (!to || amount <= 0) return;
      if (typeof mp !== 'undefined') mp.trigger('cef:phone:transfer', to, amount); // [web:1873]
    });
  }

  // Settings: toggle
  var btnToggle = $('btnToggleByF2');
  if (btnToggle){
    btnToggle.addEventListener('click', function(){
      if (typeof mp !== 'undefined') mp.trigger('cef:phone:toggle'); // [web:1873]
    });
  }

  document.addEventListener('keydown', function(e){
    if (!e) return;
    if (e.key === 'Escape' && typeof mp !== 'undefined') mp.trigger('phone:close'); // [web:1873]
    if (e.key === 'F2' && typeof mp !== 'undefined') mp.trigger('cef:phone:toggle'); // [web:1873]
  });

  show('Home');
}

document.addEventListener('DOMContentLoaded', init);

// hooks for client-side browser.execute(...) [web:1866]
window.phoneSetState = function(data){
  if (!data) return;
  if (data.name != null && $('pName')) $('pName').textContent = String(data.name);
  if (data.id != null && $('pId')) $('pId').textContent = 'ID: ' + String(data.id);
  if (data.money != null && $('bankBalance')) $('bankBalance').textContent = '₽ ' + String(data.money);
};

window.phoneIncomingSms = function(from, text){
  addSms(from || 'Неизвестно', text || '');
  show('Sms');
};
