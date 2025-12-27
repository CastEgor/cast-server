// client_packages/cast-chat/index.js

let chatBrowser = null;

mp.events.add('guiReady', () => {
  if (chatBrowser) return;

  // скрываем стандартный чат RAGE MP [web:1278]
  //mp.gui.chat.show(true));

  // создаём CEF чат [web:1030]
  chatBrowser = mp.browsers.new('package://cast-chat/ui/index.html');
  chatBrowser.markAsChat(); // говорить клиенту "это чат" [web:1030]
});

function execInChat(code) {
  if (!chatBrowser) return;
  chatBrowser.execute(code);
}

// события для вывода текста
mp.events.add('chat:push', (text) => {
  execInChat(`window.chatPush(${JSON.stringify(String(text))});`);
});

mp.events.add('chat:clear', () => {
  execInChat('window.chatClear();');
});

mp.events.add('chat:activate', (toggle) => {
  execInChat(`window.chatActivate(${toggle ? 'true' : 'false'});`);
});

mp.events.add('chat:show', (toggle) => {
  execInChat(`window.chatShow(${toggle ? 'true' : 'false'});`);
});

