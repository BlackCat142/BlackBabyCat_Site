// Статистика посещений и фиксированные цели. Никаких запросов до согласия.
(function () {
  'use strict';
  const KEY = 'twc-consent';
  const VERSION = 2;
  const TERM = 180 * 86400000;
  const cfg = typeof CONFIG === 'undefined' ? null : CONFIG.analytics?.yandexMetrika;
  const id = Number(cfg?.counterId);
  const enabled = cfg?.enabled === true && Number.isSafeInteger(id) && id > 0 && id !== 99999999;
  const live = location.origin === 'https://thewitcherycat.ru';
  const sensitive = [location.search, location.hash.slice(1)].some(part =>
    [...new URLSearchParams(part).keys()].some(key =>
      /^(?:vk_|sign$|code$|access_token$|token$|email$|phone$|password$|auth)/i.test(key)));
  const allowed = enabled && live && !sensitive && window.top === window.self;
  let started = false, timer;
  let banner;

  function read() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      const age = Date.now() - Date.parse(data?.date);
      if (data?.v === VERSION && data.counter === id && age >= 0 && age < TERM &&
          ['all','necessary'].includes(data.choice)) return data;
      if (data) localStorage.removeItem(KEY);
    } catch {}
    return null;
  }
  // Никогда не переносим старое разрешение на новые условия.
  try { localStorage.removeItem('cookiesAccepted'); } catch {}

  function clearMetrikaData() {
    for (const type of ['localStorage','sessionStorage']) {
      try {
        const storage = window[type];
        Object.keys(storage).filter(key=>/^_ym/.test(key)).forEach(key=>storage.removeItem(key));
      } catch {}
    }
    try { deleteMetrikaCookies(); } catch {}
  }

  function deleteMetrikaCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('_ym') !== 0) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  // ── Цели Метрики ──
  // В кабинете Метрики: Цели → Добавить цель → «JavaScript-событие» с идентификатором из списка:
  //   listen       — «Слушать» / ссылки на площадки и треки
  //   presave      — «Пре-сейв»
  //   lyrics_copy  — «Скопировать» текст песни
  //   social       — переход в VK, Telegram, YouTube, Genius
  //   email        — нажатие на почту
  //   tickets      — «Билеты»
  //   chat_open    — открыли чат-бота
  //   aurora_view  — открыли прогноз северного сияния (отправляет norilsk-sky.js)
  //   app_download — кнопки «Скачать» приложений (RuStore, Windows, Google Play)
  //   donate       — «Поддержать автора донатом» (Яндекс Чаевые)
  // Цели отправляются только если посетитель согласился на аналитику.
  var GOALS = [
    ['donate', 'a[href*="tips.yandex"]'],
    ['app_download', 'a.app-btn'],
    ['presave', '.release-presave'],
    ['tickets', '.tickets-btn'],
    ['email', 'a[href^="mailto:"]'],
    ['listen', '.release-listen, .release-platforms a, .portfolio-content a[target="_blank"], .media-link, .streaming-btn,' +
               ' a[href*="band.link"], a[href*="music.yandex"], a[href*="vk.com/artist"], a[href*="vk.cc"]'],
    ['social', '.social-links a, .footer-social a, a[href*="vk.com/"], a[href*="t.me/"], a[href*="youtube.com"], a[href*="genius.com"]']
  ];

  function reachGoal(name) {
    if (started && read()?.choice === 'all' && typeof window.ym === 'function' &&
        (GOALS.some(([key]) => key === name) || ['chat_open','lyrics_copy','aurora_view','tickets_click'].includes(name)))
      window.ym(id, 'reachGoal', name);
  }
  window.TWCGoal = reachGoal;
  document.addEventListener('click', e => {
    if (!started || !e.target.closest) return;
    const hit = GOALS.find(([,selector]) => e.target.closest(selector));
    if (hit) {
      reachGoal(hit[0]);
      if (hit[0] === 'tickets') reachGoal('tickets_click');
    }
  }, true);

  function start() {
    if (started || !allowed || read()?.choice !== 'all') return;
    // Даже с defer библиотека читает текущий URL для служебных запросов.
    // Сохраняем якоря разделов, параметры URL для работы статического сайта не нужны.
    try {
      const anchor = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))) ? location.hash : '';
      if (location.search || anchor !== location.hash) {
        const clean = new URL(location.href);
        clean.search = '';
        clean.hash = anchor;
        history.replaceState(history.state,'',clean);
        if (location.search || location.hash !== anchor) return;
      }
    } catch { return; }
    started = true;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) { if (document.scripts[j].src === r) { return; } }
      k = e.createElement(t), a = e.getElementsByTagName(t)[0], k.async = 1, k.src = r, a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');

    window.ym(id, 'init', {
      defer: true, disableYtm: true, ecommerce: false, webvisor: false, clickmap: false, trackLinks: false,
      trackHash: false, accurateTrackBounce: false, sendTitle: false
    });
    let referer = '';
    try { const u = new URL(document.referrer); if (u.protocol === 'https:') referer = u.origin + '/'; } catch {}
    window.ym(id, 'hit', location.origin + location.pathname, { referer });
  }

  function stop() {
    if (started && window.ym) {
      try { window.ym(id, 'destruct'); } catch {}
    }
    clearMetrikaData();
    if (started) location.reload();
  }

  function status() {
    const node = document.getElementById('analyticsStatus');
    if (node) node.textContent = !enabled ? 'Счётчик отключён владельцем.' :
      !allowed ? 'На этой странице счётчик не запускается.' :
      read()?.choice === 'all' ? 'Вы разрешили аналитику.' :
      read()?.choice === 'necessary' ? 'Вы отказались от аналитики.' : 'Вы ещё не выбрали настройки.';
  }

  function save(choice) {
    const data = { v: VERSION, date: new Date().toISOString(), counter: id, choice };
    try {
      localStorage.removeItem(KEY);
      localStorage.setItem(KEY,JSON.stringify(data));
    } catch {}
    banner.hidden = true;
    status();
    if (choice === 'all' && read()?.choice === 'all') {
      start();
      schedule();
    } else {
      stop();
      if (choice === 'all') {
        banner.hidden = false;
        banner.querySelector('p').textContent = 'Браузер не сохранил ваш выбор. Аналитика останется отключённой.';
      }
    }
  }

  function open(manual) {
    if (!banner) {
      banner = document.createElement('section');
      banner.className = 'cookie-notice cookie-notice-visible';
      banner.id = 'cookieNotice';
      banner.setAttribute('role','region');
      banner.setAttribute('aria-label','Настройки аналитики');
      banner.innerHTML = `<div class="cookie-notice-content">
        <p class="cookie-notice-text"><span>Разрешить Епанчину Данилу Владимировичу использовать Яндекс.Метрику на 180 дней для статистики посещений и действий? ООО «ЯНДЕКС» получит IP-адрес, идентификаторы cookie, сведения о браузере, страницах и действиях. Без Вебвизора. Сайт работает и при отказе.
        <a class="cookie-notice-link" href="/privacy-policy#consent">Условия согласия</a> · <a class="cookie-notice-link" href="/privacy-policy">Политика</a></span></p>
        <div class="cookie-notice-buttons">
          <button id="cookieDeclineBtn" type="button" class="cookie-decline-btn">Без аналитики</button>
          <button id="cookieAcceptBtn" type="button" class="cookie-accept-btn">Разрешить Метрику</button>
        </div></div>`;
      document.body.appendChild(banner);
      banner.querySelector('#cookieAcceptBtn').addEventListener('click',()=>save('all'));
      banner.querySelector('#cookieDeclineBtn').addEventListener('click',()=>save('necessary'));
      banner.addEventListener('keydown',e=>{if(e.key==='Escape') banner.hidden=true;});
    }
    banner.hidden = false;
    if (manual) banner.querySelector('button').focus({preventScroll:true});
  }

  function schedule() {
    clearTimeout(timer);
    const saved = read();
    if (saved) timer = setTimeout(sync, Math.min(86400000, Math.max(1, Date.parse(saved.date)+TERM-Date.now())));
  }
  function sync() {
    const choice = read()?.choice;
    status();
    if (choice && banner) banner.hidden = true;
    if (!enabled || choice !== 'all') stop();
    else start();
    schedule();
  }

  document.querySelectorAll('[data-privacy-settings]').forEach(node => {
    node.addEventListener('click',e=>{
      if (!enabled && node.tagName === 'A') return;
      e.preventDefault();
      if (enabled) open(true);
    });
  });
  const revoke = document.getElementById('revokeAnalytics');
  if (revoke) revoke.addEventListener('click',()=>{
    try { localStorage.removeItem(KEY); } catch {}
    if (banner) banner.hidden = true;
    status(); stop();
  });
  window.addEventListener('storage',e=>{ if (e.key === KEY || e.key === null) sync(); });
  window.addEventListener('pageshow',e=>{if (e.persisted) sync();});
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden && started) sync(); });
  sync();
  if (allowed && !read() && !location.pathname.includes('privacy-policy')) open(false);
})();
