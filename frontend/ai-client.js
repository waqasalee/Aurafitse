// AuraFit AI chat widget and AI API client.

(function () {
  if (window.AuraAI) return; // double load (chat widget do baar na bane)
  // Smart API Base: detects if page is opened via VS Code Live Server or custom port and directs to backend
  const API_BASE = (function () {
    if (typeof window !== 'undefined' && window.location) {
      const port = window.location.port;
      if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && port && port !== '3000') {
        return 'http://localhost:3000/api/ai';
      }
    }
    return '/api/ai';
  })();

  async function request(path, options = {}) {
    const token = typeof Auth !== 'undefined' ? Auth.token() : '';
    const headers = Object.assign({}, options.headers);
    if (token) headers['Authorization'] = 'Bearer ' + token;
    options.headers = headers;

    const res = await fetch(API_BASE + path, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) {
        throw new Error(data.error || 'Please log in or create an account to use AI features.');
      }
      throw new Error(data.error || 'Something went wrong. Please try again.');
    }
    return data;
  }

  function sendImage(path, file, extraFields) {
    const form = new FormData();
    form.append('image', file);
    if (extraFields && typeof extraFields === 'object') {
      Object.entries(extraFields).forEach(([k, v]) => {
        if (v !== undefined && v !== null) form.append(k, v);
      });
    }
    return request(path, { method: 'POST', body: form });
  }

  // Products ko page par cards ki shakal mein dikhata hai (textContent use hota hai, safe hai)
  function renderProducts(products, container) {
    container.replaceChildren();
    if (!products.length) {
      container.textContent = 'No matching products were found.';
      return;
    }
    products.forEach((p) => {
      const card = document.createElement('div');
      card.style.cssText = 'display:inline-block;width:160px;margin:8px;vertical-align:top;font:14px system-ui,sans-serif';
      if (p.image) {
        const img = document.createElement('img');
        img.src = p.image;
        img.alt = p.name;
        img.style.cssText = 'width:100%;height:160px;object-fit:cover;border-radius:6px';
        card.appendChild(img);
      }
      const name = document.createElement('div');
      name.textContent = p.name;
      name.style.fontWeight = '600';
      const price = document.createElement('div');
      price.textContent = 'Rs ' + p.price;
      card.append(name, price);
      container.appendChild(card);
    });
  }

  window.AuraAI = {
    chat: (message, history) =>
      request('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history }),
      }),
    imageSearch: (file) => sendImage('/image-search', file),
    stylist: (file, gender) => sendImage('/stylist', file, gender ? { gender } : {}),
    renderProducts,
  };

  // ------------------------------------------------------------------
  // Chat widget styling & controls (AuraFit Theme)
  // ------------------------------------------------------------------
  const BLUE = '#347cf6';
  const BLUE_HOVER = '#2367e8';
  const BG_SURFACE = '#14233b';
  const BG_INPUT = '#1b2a41';

  const style = document.createElement('style');
  style.textContent = `
    #aura-chat-btn{position:fixed;right:22px;bottom:22px;z-index:9999;border:0;border-radius:999px;
      padding:12px 20px;background:${BLUE};color:#ffffff;font:700 14px 'Manrope',system-ui,sans-serif;
      cursor:pointer;box-shadow:0 12px 35px rgba(0,0,0,.6);transition:transform .15s,box-shadow .15s;display:flex;align-items:center;gap:8px}
    #aura-chat-btn:hover{transform:translateY(-2px);box-shadow:0 16px 40px rgba(67,137,255,.42)}
    #aura-chat{position:fixed;right:22px;bottom:80px;z-index:9999;width:360px;max-width:calc(100vw - 32px);
      height:500px;max-height:calc(100vh - 110px);display:none;flex-direction:column;
      background:${BG_SURFACE};border:1px solid rgba(67,137,255,.42);border-radius:18px;
      overflow:hidden;font:14px/1.5 'Manrope',system-ui,sans-serif;color:#f4f7ff;box-shadow:0 25px 60px rgba(0,0,0,.75)}
    #aura-chat.open{display:flex}
    #aura-chat header{padding:14px 16px;background:#1d2d47;color:${BLUE};font-weight:700;font-size:15px;
      display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.08)}
    #aura-chat-close{background:none;border:0;color:#a8a4b8;font-size:18px;cursor:pointer;padding:0 4px;line-height:1}
    #aura-chat-close:hover{color:#fff}
    #aura-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}
    .aura-m{max-width:85%;padding:10px 14px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word;font-size:13.5px}
    .aura-m.user{align-self:flex-end;background:${BLUE};color:#ffffff;font-weight:600;border-bottom-right-radius:2px}
    .aura-m.bot{align-self:flex-start;background:#1d2d47;color:#f4f7ff;border:1px solid rgba(255,255,255,.08);border-bottom-left-radius:2px}
    #aura-form{display:flex;gap:8px;padding:12px;background:#101d34;border-top:1px solid rgba(255,255,255,.08);align-items:center}
    #aura-input{flex:1 !important;width:auto !important;background:${BG_INPUT} !important;color:#ffffff !important;
      border:1px solid rgba(255,255,255,.2) !important;border-radius:10px !important;padding:11px 14px !important;
      font-size:14px !important;line-height:1.4 !important;outline:none !important;box-shadow:none !important;caret-color:${BLUE} !important}
    #aura-input::placeholder{color:#9e9ab0 !important;opacity:1 !important}
    #aura-input:focus{border-color:${BLUE} !important;box-shadow:0 0 0 3px rgba(52,124,246,.22) !important}
    #aura-send{border:0 !important;border-radius:10px !important;padding:11px 18px !important;background:${BLUE} !important;
      color:#ffffff !important;font-weight:700 !important;font-size:14px !important;cursor:pointer !important;transition:.15s !important;white-space:nowrap}
    #aura-send:hover{background:${BLUE_HOVER} !important}
    #aura-send:disabled{opacity:.4 !important;cursor:default !important}
  `;
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.id = 'aura-chat-btn';
  btn.innerHTML = '<span>✦</span> AuraFit Assistant';

  const box = document.createElement('div');
  box.id = 'aura-chat';
  box.innerHTML =
    '<header><span>✦ AuraFit Assistant</span><button id="aura-chat-close" type="button" aria-label="Close chat">✕</button></header>' +
    '<div id="aura-msgs"></div>' +
    '<div id="aura-form"><input id="aura-input" maxlength="500" placeholder="Type your message in any language..." autocomplete="off" />' +
    '<button id="aura-send" type="button">Send</button></div>';

  document.body.append(box, btn);

  const msgs = box.querySelector('#aura-msgs');
  const input = box.querySelector('#aura-input');
  const send = box.querySelector('#aura-send');
  const closeBtn = box.querySelector('#aura-chat-close');

  if (closeBtn) {
    closeBtn.addEventListener('click', () => box.classList.remove('open'));
  }
  const history = [];

  function addMsg(who, text) {
    const el = document.createElement('div');
    el.className = 'aura-m ' + who;
    el.textContent = text;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function checkAuth() {
    // A local profile alone is not enough: the AI API requires a server-issued JWT.
    return typeof Auth !== 'undefined' && !!Auth.current() && !!Auth.token();
  }

  function initChat() {
    msgs.replaceChildren();
    if (checkAuth()) {
      addMsg('bot', 'Hello! I am the AuraFit shopping assistant. Ask me about products, shopping, or your orders. You can chat with me in any language, and I will reply in the same language.');
      input.disabled = false;
      input.placeholder = 'Type your message in any language...';
      send.disabled = false;
    } else {
      const hasLocalProfile = typeof Auth !== 'undefined' && !!Auth.current();
      const lockText = hasLocalProfile
        ? 'Your account is shown as signed in, but this browser does not have a valid secure login session for the AI assistant. Please log in again to refresh your session.'
        : 'AuraFit Assistant is available to registered members. Please log in or create an account to start chatting.';
      const lockMsg = addMsg('bot', '✦ ' + lockText);
      const authBtns = document.createElement('div');
      authBtns.style.cssText = 'display:flex;gap:8px;margin-top:10px';
      authBtns.innerHTML = `
        <a href="login.html?redirect=${encodeURIComponent(location.pathname.split('/').pop() || 'index.html')}" style="background:${BLUE};color:#ffffff;font-weight:700;padding:7px 14px;border-radius:8px;text-decoration:none;font-size:12px">Log In Again</a>
        <a href="register.html" style="background:#1d2d47;color:#f4f7ff;border:1px solid rgba(255,255,255,.2);padding:7px 14px;border-radius:8px;text-decoration:none;font-size:12px">Register</a>`;
      lockMsg.appendChild(authBtns);
      input.disabled = true;
      input.placeholder = 'Please refresh your login session first';
      send.disabled = true;
    }
  }

  initChat();

  btn.addEventListener('click', () => {
    initChat();
    box.classList.toggle('open');
    if (box.classList.contains('open') && checkAuth()) input.focus();
  });

  async function submit() {
    if (!checkAuth()) {
      addMsg('bot', 'Please log in or register to use the AI assistant.');
      return;
    }
    const message = input.value.trim();
    if (!message || send.disabled) return;
    input.value = '';
    addMsg('user', message);
    const waiting = addMsg('bot', '...');
    send.disabled = true;
    try {
      const { reply } = await window.AuraAI.chat(message, history);
      waiting.textContent = reply;
      history.push({ role: 'user', text: message }, { role: 'model', text: reply });
    } catch (err) {
      waiting.textContent = err.message;
      if (/log in|session|unauthori[sz]ed|token/i.test(err.message)) {
        input.disabled = true;
        send.disabled = true;
        const relogin = document.createElement('a');
        relogin.href = 'login.html?redirect=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html');
        relogin.textContent = 'Log in again';
        relogin.style.cssText = `color:${BLUE};font-weight:700;margin:0 14px 10px;`;
        msgs.appendChild(relogin);
      }
    } finally {
      send.disabled = false;
      input.focus();
    }
  }

  send.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
})();
