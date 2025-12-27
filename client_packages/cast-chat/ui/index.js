const ul = document.getElementById('chat_messages');
const input = document.getElementById('chat_msg');

let showInput = false;
let active = true;

window.chatPush = (text) => {
  const li = document.createElement('li');
  li.textContent = text;
  ul.appendChild(li);

  while (ul.children.length > 50) ul.removeChild(ul.firstChild);
};

window.chatClear = () => {
  ul.innerHTML = '';
};

window.chatActivate = (toggle) => {
  active = !!toggle;
  if (!active && showInput) enableInput(false);
};

window.chatShow = (toggle) => {
  document.getElementById('chat').style.display = toggle ? 'block' : 'none';
  if (!toggle && showInput) enableInput(false);
};

function enableInput(enable) {
  if (!active && enable) return;
  showInput = enable;

  if (typeof mp !== 'undefined') {
    mp.invoke('focus', enable);                // фокус на CEF [web:1065]
    mp.invoke('setTypingInChatState', enable); // статус "печатаю в чате" [web:1065]
  }

  input.value = '';
  input.style.display = enable ? 'block' : 'none';
  if (enable) setTimeout(() => input.focus(), 10);
}

document.addEventListener('keydown', (e) => {
  if (!active) return;

  // открыть чат по T
  if (!showInput && (e.key === 't' || e.key === 'T')) {
    enableInput(true);
    e.preventDefault();
    return;
  }

  // отправка по Enter
  if (showInput && e.key === 'Enter') {
    const text = (input.value || '').trim();
    enableInput(false);
    if (!text.length) return;

    if (typeof mp !== 'undefined') {
      if (text.charAt(0) === '/') {
        const cmd = text.substr(1);
        if (cmd.length) mp.invoke('command', cmd); // команда /cmd [web:1065]
      } else {
        mp.invoke('chatMessage', text); // обычное сообщение [web:1065]
      }
    }
  }

  // Esc — закрыть ввод
  if (showInput && e.key === 'Escape') {
    enableInput(false);
  }
});

// при загрузке показываем чат
window.chatShow(true);
window.chatPush('Multiplayer started!!!');
