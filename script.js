// script.js
// Проверка наличия CONFIG (из config.js)
if (typeof CONFIG === 'undefined') {
  console.warn('CONFIG не найден. Убедитесь, что config.js подключен перед script.js');
}

document.addEventListener('DOMContentLoaded', function() {
    // Автоматическое обновление года в футере
    const currentYearSpan = document.getElementById('currentYear');
    if (currentYearSpan) {
        const currentYear = new Date().getFullYear();
        currentYearSpan.textContent = currentYear;
    }
    
    // Инициализация темы
    let savedTheme = 'dark';
    try { if (localStorage.getItem('theme') === 'light') savedTheme = 'light'; } catch { /* приватный режим */ }
    document.body.setAttribute('data-theme', savedTheme);
    
    // Переключение темы
    const themeToggle = document.getElementById('themeToggle');
    const mobileThemeToggle = document.getElementById('mobileThemeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    if (mobileThemeToggle) {
        mobileThemeToggle.addEventListener('click', toggleTheme);
    }
    
    // Норильск (UTC+7), независимо от часового пояса посетителя.
    const norilskTime = () => Date.now() + 7 * 3600000;
    const dateKey = time => new Date(time).toISOString().slice(0, 10);
    const today = dateKey(norilskTime());
    const updateFeatured = typeof CONFIG!=='undefined' ? startPremieres(CONFIG) : null;
    if (typeof CONFIG !== 'undefined' && CONFIG.decorations) {
        initHolidays(CONFIG.decorations, norilskTime);
    }
    document.querySelectorAll('[data-sun-date]').forEach(row => {
        row.classList.toggle('today', row.dataset.sunDate === today);
    });

    function initEvents() {
        const upcoming = document.getElementById('upcomingEvents');
        const past = document.getElementById('pastEvents');
        if (!upcoming || !past || upcoming.hidden) return;
        const schedule = upcoming.querySelector('.events-list');
        const archive = past.querySelector('.events-list');
        const dayMs = 86400000;
        let timer;

        function refresh() {
            clearTimeout(timer);
            const now = norilskTime();
            const day = dateKey(now);
            // Вкладка могла быть закрыта или приостановлена на несколько дней.
            const expired = Array.from(schedule.children).filter(card => card.dataset.eventDate < day);
            if (expired.length) {
                expired.sort((a, b) => b.dataset.eventDate.localeCompare(a.dataset.eventDate));
                for (const card of expired) card.querySelector('.tickets-btn')?.remove();
                archive.prepend(...expired);
                past.hidden = false;
            }
            if (!schedule.childElementCount) {
                upcoming.hidden = true;
                document.getElementById('eventsEmpty').hidden = false;
                return;
            }
            timer = setTimeout(refresh, dayMs - now % dayMs);
        }

        refresh();
        window.addEventListener('pageshow', refresh);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) refresh();
        });
    }
    initEvents();

    // Без JS обычные ссылки открывают сами файлы. В диалоге листаем только текущее событие.
    function initEventViewer() {
        const host = document.getElementById('события');
        if (!host?.querySelector('.report-tile[data-kind]') || !window.HTMLDialogElement) return;
        const dialog = document.createElement('dialog');
        dialog.className = 'report-viewer';
        dialog.setAttribute('aria-label', 'Фото и видео события');
        dialog.innerHTML = `
          <header>
            <span class="report-position"></span>
            <button type="button" class="report-close" aria-label="Закрыть" autofocus><i class="fas fa-times" aria-hidden="true"></i></button>
          </header>
          <div class="report-screen"></div>
          <footer>
            <button type="button" class="report-prev" aria-label="Предыдущий материал"><i class="fas fa-arrow-left" aria-hidden="true"></i></button>
            <p class="report-caption" aria-live="polite"></p>
            <button type="button" class="report-next" aria-label="Следующий материал"><i class="fas fa-arrow-right" aria-hidden="true"></i></button>
          </footer>`;
        document.body.append(dialog);
        const screen = dialog.querySelector('.report-screen');
        const caption = dialog.querySelector('.report-caption');
        const prev = dialog.querySelector('.report-prev');
        const next = dialog.querySelector('.report-next');
        let tiles = [], index = 0, touch = null;

        function clearScreen() {
            const video = screen.querySelector('video');
            if (video) {
                video.pause();
                video.removeAttribute('src');
                video.load();
            }
            screen.replaceChildren();
        }
        function show(n) {
            clearScreen();
            index = (n + tiles.length) % tiles.length;
            const tile = tiles[index];
            const isVideo = tile.dataset.kind === 'video';
            const media = document.createElement(isVideo ? 'video' : 'img');
            const title = tile.getAttribute('aria-label');
            caption.textContent = title;
            dialog.querySelector('.report-position').textContent = (isVideo ? 'Видео' : 'Фото') + ' · ' + (index+1) + ' из ' + tiles.length;
            prev.hidden = next.hidden = tiles.length < 2;
            if (isVideo) {
                media.controls = true;
                media.playsInline = true;
                media.poster = tile.querySelector('img').src;
                media.setAttribute('aria-label', title);
            } else media.alt = title;
            media.addEventListener('error', () => {
                if (!screen.contains(media)) return;
                const fallback = document.createElement('a');
                fallback.textContent = 'Открыть файл отдельно';
                fallback.href = tile.href;
                screen.replaceChildren(fallback);
            });
            media.src = tile.href;
            screen.append(media);
            if (isVideo) media.play().catch(() => {});
        }
        host.addEventListener('click', event => {
            const tile = event.target.closest('.report-tile[data-kind]');
            if (!tile || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            tiles = Array.from(tile.closest('.report-grid').querySelectorAll('[data-kind]'));
            dialog.showModal();
            show(tiles.indexOf(tile));
        });
        prev.onclick = () => show(index-1);
        next.onclick = () => show(index+1);
        dialog.querySelector('.report-close').onclick = () => dialog.close();
        dialog.addEventListener('close', clearScreen);
        dialog.addEventListener('click', e => {
            if (e.target === dialog) dialog.close();
        });
        dialog.addEventListener('keydown', e => {
            if (e.target.tagName === 'VIDEO' || tiles.length < 2) return;
            if (e.key === 'ArrowLeft') show(index-1);
            if (e.key === 'ArrowRight') show(index+1);
        });
        screen.addEventListener('touchstart', e => {
            touch = e.touches.length === 1 && !screen.querySelector('video') ? e.touches[0] : null;
        }, {passive:true});
        screen.addEventListener('touchend', e => {
            if (!touch || tiles.length < 2) return;
            const dx = e.changedTouches[0].clientX - touch.clientX;
            const dy = e.changedTouches[0].clientY - touch.clientY;
            touch = null;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)*1.5) show(index + (dx < 0 ? 1 : -1));
        });
    }
    initEventViewer();

    // Обе версии навигации используют одни и те же разделы, иконки и обложку.
    function initNavigation() {
        const mobile = matchMedia('(max-width: 60rem)');
        function onLayoutChange(fn) {
            if (mobile.addEventListener) mobile.addEventListener('change', fn);
            else mobile.addListener(fn);
        }
        const primary = [
            ['Главная', '/#главная', 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z'],
            ['Все ссылки', '/links/', 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2'],
            ['Обо мне', '/#обо-мне', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1'],
            ['События', '/#события', 'M7 2v5M17 2v5M3 10h18M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM8 14h1m4 0h2m-7 3h1'],
            ['Контакты', '/#контакты', 'M5 5h14q3 0 3 3v8q0 3-3 3H5q-3 0-3-3V8q0-3 3-3ZM3 7l8 6q1 1 2 0l8-6']
        ];
        const music = [
            ['Вселенная', '/universe/', 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM4 3v4M2 5h4M19 17v4m-2-2h4'],
            ['Дискография', '/discography', 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM14.5 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM6 11a6 6 0 0 1 5-5m7 7a6 6 0 0 1-5 5'],
            ['Тексты песен', '/textpesen', 'M5 5h8M5 10h5M5 15h2m11 2V4l4 2m-4 11a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0Z'],
            ['Портфолио', '/#портфолио', 'M3 10v4m4-8v12M12 3v18m5-14v10m4-8v6'],
            ['Медиа', '/#медиа', 'M6 4h12q4 0 4 4v8q0 4-4 4H6q-4 0-4-4V8q0-4 4-4Zm4 4 6 4-6 4Z']
        ];
        const press = ['Пресса', '/press/', 'M6 6H2v12q0 3 3 3h13q3 0 3-3V3H6v15q0 3-2 3M10 7h7v4h-7Zm0 8h7m-7 3h4'];
        const questions = ['Вопросы', '/#вопросы', 'M3 21l1.4-5A9.4 9.4 0 1 1 8 19.6ZM9 9a3 3 0 1 1 4 2.8q-1 .3-1 1.7m0 3h.01'];
        const mediaKit = ['Для СМИ', '/media/', 'M12 3v12m-5-5 5 5 5-5M3 14v5q0 2 2 2h14q2 0 2-2v-5'];
        const extras = [
            ['Приложения', '/apps', 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z'],
            ['Лунный календарь', '/moon/', 'M20.5 14A9.2 9.2 0 1 1 10 3.5 8 8 0 0 0 20.5 14ZM17 3v5m-2.5-2.5h5m.5 4h1'],
            ['Полярная ночь', '/polyarnaya-noch-norilsk', 'M2 16h20M6 16a6 6 0 0 1 12 0M12 4v2m-8 1 2 2m14-2-2 2M6 20h12'],
            ['Северное сияние', '/severnoe-siyanie-norilsk', 'M2 14c4 0 4-10 9-10s5 10 11 5M2 18c5 0 6-10 9-10s4 10 11 5M4 21c5-2 5-9 7-9s5 10 11 5']
        ];
        // Строки SVG задаются только в этом файле. Данные релиза добавляются через DOM.
        const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
        const normal = path => path.replace(/(?:\/index)?\.html$/, '').replace(/\/$/, '') || '/';
        function currentLink() {
            const page = normal(location.pathname);
            if (page.startsWith('/releases/')) return '/discography';
            if (page === '/press' || page.startsWith('/press/')) return '/press/';
            if (page === '/media') return '/media/';
            if (page === '/links') return '/links/';
            if (page === '/universe') return '/universe/';
            if (page === '/artist-norilsk') return '/#обо-мне';
            if (page === '/moon' || page.startsWith('/moon/')) return '/moon/';
            if (page.startsWith('/sun/')) return '/polyarnaya-noch-norilsk';
            if (page.startsWith('/msa-')) return '/apps';
            if (page !== '/') return page;
            let active = '/#главная';
            for (const section of document.querySelectorAll('body > section[id]')) {
                if (section.getClientRects().length && section.getBoundingClientRect().top <= innerHeight * .33)
                    active = section.id === 'приложение' ? '/apps' : '/#' + section.id;
            }
            return active === '/#пресса' ? '/press/' : active;
        }

        function markCurrent(links) {
            const active = currentLink();
            for (const a of links) {
                const href = a.getAttribute('href');
                const current = (href === '/' ? '/#главная' : href) === active;
                if (current && !a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'location');
                else if (!current && a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
            }
        }

        function groupMarkup([heading, links]) {
            return `${heading ? `<h3>${heading}</h3>` : ''}
                <ul>${links.map(([title, url, path]) =>
                    `<li><a href="${url}">${icon(path)}<span>${title}</span></a></li>`
                ).join('')}</ul>`;
        }

        function featuredTrack(host) {
            if (typeof CONFIG === 'undefined' || CONFIG.showcase?.premiere.mode==='off') return;
            const track = CONFIG.releases?.find(r => r.slug === CONFIG.hero.badgeRelease) || CONFIG.releases?.[0];
            if (!track || !/^[a-z0-9-]+$/.test(track.slug) || !/^images\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(track.image)) return;
            const link = document.createElement('a');
            link.className = 'menu-track';
            link.href = '/releases/' + track.slug;
            link.innerHTML = `<img width="58" height="58" alt="">
                <span><small></small><strong></strong></span>
                <svg class="menu-wave" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M2 19v2m4-5v8m4-10v12m4-7v2m4-12v22m4-18v14m4-11v8m4-16v24m4-27v30m4-18v6m4-10v14m4-11v8m4-5v2m4-10v18m4-24v30m4-32v34m4-27v20m4-17v14m4-9v4m4-11v18m4-22v26m4-19v12m4-9v6m4-8v10m4-6v2"/>
                </svg>
                <span class="menu-track-arrow">${icon('M5 19 18 6M6 6h12v12')}</span>`;
            link.querySelector('img').src = '/' + track.image;
            link.querySelector('small').textContent = /^новый трек/i.test(CONFIG.hero.badge) ? 'Новый трек' : 'Релиз';
            link.querySelector('strong').textContent = (track.shortTitle || track.title).trim();
            host.append(link);
            if(updateFeatured)updateFeatured(link);
        }

        const themeIcons = icon('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z') +
            icon('M21 14A9.3 9.3 0 1 1 10 3a8.3 8.3 0 0 0 11 11Z');
        if (themeToggle) themeToggle.innerHTML = themeIcons;

        function initDrawer() {
            const trigger = document.getElementById('mobileMenuToggle');
            const original = document.getElementById('mobileMenu');
            if (!trigger || !original) return;
            trigger.setAttribute('aria-expanded', 'false');
            trigger.setAttribute('aria-haspopup', 'dialog');
            const dialog = document.createElement('dialog');
            dialog.id = original.id;
            dialog.className = 'mobile-menu menu-surface';
            dialog.setAttribute('aria-labelledby', 'mobileMenuTitle');
            document.body.append(dialog);
            original.remove();
            const nativeDialog = typeof dialog.showModal === 'function';
            if (!nativeDialog) {
                dialog.setAttribute('role', 'dialog');
                dialog.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
            }

            function render() {
                const groups = [
                    ['', primary],
                    ['Музыка и медиа', music],
                    ['Ещё на сайте', [press, mediaKit, questions, ...extras]]
                ];
                dialog.innerHTML = `
                    <div class="menu-bar">
                        <a class="logo" href="/" aria-label="TheWitcheryCat — главная">
                            <img class="logo-icon" src="/icons/logo.png" alt="" width="40" height="40">
                            <span class="logo-text">TheWitcheryCat</span>
                        </a>
                        <button class="menu-close" type="button" aria-label="Закрыть меню" autofocus>
                            ${icon('M5 5l14 14M19 5 5 19')}
                        </button>
                    </div>
                    <h2 id="mobileMenuTitle">Меню</h2>
                    <nav class="menu-body" aria-label="Разделы сайта">
                        ${groups.map(groupMarkup).join('')}
                    </nav>`;
                const exit = dialog.querySelector('.menu-close');
                if (mobileThemeToggle) {
                    mobileThemeToggle.setAttribute('aria-label', 'Переключить тему');
                    mobileThemeToggle.innerHTML = themeIcons;
                    exit.before(mobileThemeToggle);
                }
                featuredTrack(dialog.querySelector('.menu-body'));
            }

            function close() {
                if (!dialog.hasAttribute('open')) return;
                if (nativeDialog) dialog.close();
                else {
                    dialog.removeAttribute('open');
                    trigger.focus();
                }
                trigger.setAttribute('aria-expanded', 'false');
                document.documentElement.classList.remove('menu-open');
            }
            trigger.addEventListener('click', () => {
                if (!mobile.matches || dialog.hasAttribute('open')) return;
                if (!dialog.firstElementChild) render();
                markCurrent(dialog.querySelectorAll('li a'));
                trigger.setAttribute('aria-expanded', 'true');
                document.documentElement.classList.add('menu-open');
                if (nativeDialog) dialog.showModal();
                else {
                    dialog.setAttribute('open', '');
                    dialog.querySelector('.menu-close').focus();
                }
                dialog.scrollTop = 0;
            });
            dialog.addEventListener('click', e => {
                if (e.target.closest('a, .menu-close') ||
                    (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)) close();
            });
            dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
            dialog.addEventListener('scroll', () => {
                dialog.classList.toggle('menu-scrolled', dialog.scrollTop > 8);
            }, {passive:true});
            onLayoutChange(close);
            window.addEventListener('pagehide', close);
        }

        function initDesktopMenu() {
            const nav = document.getElementById('mainNav');
            const list = nav?.querySelector('ul');
            const header = nav?.closest('.header');
            if (!list || !header) return;

            // У внутренних страниц есть быстрые ссылки, но нет выпадающего меню.
            const item = list.querySelector('.dropdown-menu-item') || document.createElement('li');
            item.className = 'dropdown-menu-item';
            item.innerHTML = `<button type="button" class="dropdown-toggle" id="dropdownToggle"
                    aria-controls="dropdownContent" aria-expanded="false">
                    Меню <span class="menu-lines" aria-hidden="true"></span>
                </button>
                <div id="dropdownContent" class="dropdown-content menu-surface" hidden></div>`;
            list.insertBefore(item, list.querySelector('.theme-toggle-li'));
            const button = item.querySelector('button');
            const panel = item.querySelector('#dropdownContent');
            const shortcuts = list.querySelectorAll(':scope > li > a');
            let delay, pinned = false;
            function renderPanel() {
                const sections = [
                    ['Основное', [...primary, questions]],
                    ['Музыка и медиа', [...music, press, mediaKit]],
                    ['Ещё на сайте', extras]
                ];
                panel.innerHTML = `
                    <div class="menu-feature">
                        <h2>Меню</h2>
                    </div>
                    <div class="menu-body">
                        ${sections.map(group => `<div class="menu-group">${groupMarkup(group)}</div>`).join('')}
                    </div>`;
                featuredTrack(panel.querySelector('.menu-feature'));
            }
            function open(pin) {
                clearTimeout(delay);
                if (mobile.matches) return;
                pinned = pin;
                button.classList.toggle('is-pinned', pinned);
                if (!panel.hidden) return;
                if (!panel.firstElementChild) renderPanel();
                markCurrent(panel.querySelectorAll('.menu-group a'));
                header.classList.add('menu-expanded');
                button.setAttribute('aria-expanded', 'true');
                panel.hidden = false;
                panel.scrollTop = 0;
            }
            function close() {
                clearTimeout(delay);
                if (panel.hidden) return;
                pinned = false;
                button.classList.remove('is-pinned');
                panel.hidden = true;
                header.classList.remove('menu-expanded');
                button.setAttribute('aria-expanded', 'false');
            }
            // Движение мышью между кнопкой и панелью не должно закрывать меню.
            item.addEventListener('pointerenter', e => {
                clearTimeout(delay);
                if (panel.hidden && e.pointerType === 'mouse' && matchMedia('(hover: hover)').matches)
                    delay = setTimeout(() => open(false), 160);
            });
            item.addEventListener('pointerleave', () => {
                clearTimeout(delay);
                if (!pinned && !panel.contains(document.activeElement))
                    delay = setTimeout(close, 230);
            });
            button.addEventListener('click', () => {
                if (panel.hidden || !pinned) open(true);
                else close();
            });
            button.addEventListener('keydown', e => {
                if (e.key !== 'ArrowDown') return;
                e.preventDefault();
                open(true);
                panel.querySelector('.menu-group a')?.focus();
            });
            document.addEventListener('click', e => {
                if (pinned && themeToggle?.contains(e.target)) return;
                if (!item.contains(e.target) || e.target.closest('a')) close();
            });
            document.addEventListener('focusin', e => {
                if (!item.contains(e.target) && e.target !== themeToggle) close();
            });
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape' && !panel.hidden) {
                    close();
                    button.focus({preventScroll:true});
                }
            });
            onLayoutChange(close);
            window.addEventListener('pagehide', close);

            // На главной выделяем раздел, который сейчас виден при прокрутке.
            let scheduled = false;
            function syncShortcuts() {
                if (scheduled || mobile.matches) return;
                scheduled = true;
                requestAnimationFrame(() => {
                    scheduled = false;
                    markCurrent(shortcuts);
                });
            }
            if (normal(location.pathname) === '/') {
                window.addEventListener('scroll', syncShortcuts, {passive:true});
                window.addEventListener('resize', syncShortcuts);
            }
            onLayoutChange(syncShortcuts);
            window.addEventListener('pageshow', syncShortcuts);
            syncShortcuts();
        }
        initDesktopMenu();
        initDrawer();
    }
    initNavigation();

    // Вкладки "Медиа"
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const target = button.dataset.tab;
            
            // Убираем активный класс
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabPanes.forEach(pane => pane.classList.remove('active'));
            
            // Добавляем активный класс
            button.classList.add('active');
            document.getElementById(target).classList.add('active');
            
        });
    });
    
    // Вкладки текстов песен
    const lyricsTabButtons = document.querySelectorAll('.lyrics-tab-btn');
    const lyricPanes = document.querySelectorAll('.lyric-pane');
    lyricsTabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const target = button.dataset.lyric;
            
            // Убираем активный класс
            lyricsTabButtons.forEach(btn => btn.classList.remove('active'));
            lyricPanes.forEach(pane => pane.classList.remove('active'));
            
            // Добавляем активный класс
            button.classList.add('active');
            document.getElementById(target).classList.add('active');
        });
    });
    
    // Инициализация видео превью
    initVideoPreviews();
    
    // Плавная прокрутка к якорям
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const currentHref = this.getAttribute('href');
            // Не обрабатываем ссылки, которые были обновлены на внешние URL
            if (currentHref && !currentHref.startsWith('#')) {
                return; // Позволяем обычному переходу работать
            }
            
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // Анимация при скролле
    initScrollAnimations();
    
    // Инициализация ленивой загрузки изображений
    initLazyLoading();
    
    // Обработка видео превью (вызывается один раз)
    function initVideoPreviews() {
        const videoPreviews = document.querySelectorAll('.video-preview');
        const videoPlayerContainer = document.getElementById('videoPlayerContainer');
        if (!videoPlayerContainer) return;
        const placeholderHTML = '<div class="video-player-placeholder"><p>Выберите видео для воспроизведения</p></div>';
        let validCount = 0;

        videoPreviews.forEach(preview => {
            const videoId = (preview.getAttribute('data-video-id') || '').trim();
            const item = preview.closest('.video-item') || preview;

            // ID ролика YouTube — 11 символов; без него карточку не показываем
            if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
                item.style.display = 'none';
                return;
            }
            validCount++;

            preview.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); preview.click(); }
            });
            preview.addEventListener('click', function() {
                const title = this.querySelector('h3').textContent;

                const header = document.createElement('div');
                header.className = 'video-player-header';
                const h3 = document.createElement('h3');
                h3.textContent = 'Сейчас играет: ' + title;
                const closeBtn = document.createElement('button');
                closeBtn.className = 'close-video-btn';
                closeBtn.innerHTML = '<i class="fas fa-times"></i> Закрыть';
                closeBtn.addEventListener('click', () => { videoPlayerContainer.innerHTML = placeholderHTML; });

                const iframe = document.createElement('iframe');
                iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
                iframe.title = title;
                iframe.referrerPolicy = 'strict-origin';
                iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
                iframe.allowFullscreen = true;
                iframe.frameBorder = '0';

                header.append(h3, closeBtn, iframe);
                videoPlayerContainer.replaceChildren(header);
            });
        });

        // Если ни одного видео не задано — ведём на канал YouTube
        if (validCount === 0) {
            const channel = (typeof CONFIG !== 'undefined' && CONFIG.social.youtube) || 'https://www.youtube.com/@TheWitcheryCat';
            videoPlayerContainer.innerHTML = `<div class="video-player-placeholder"><p>Видео скоро появятся здесь</p><a href="${channel}" target="_blank" rel="noopener" class="btn"><i class="fab fa-youtube"></i> Смотреть на YouTube</a></div>`;
        }
    }
    
    // Анимация при скролле
    function initScrollAnimations() {
        const observerOptions = {
            root: null,
            rootMargin: '0px',
            threshold: 0.1
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('animate-in');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);
        
        // Наблюдаем за карточками
        document.querySelectorAll('.portfolio-item, .press-item, .event-item, .contact-card, .lyric-pane').forEach(item => {
            observer.observe(item);
        });
    }
    
    // Ленивая загрузка изображений
    function initLazyLoading() {
        if ('loading' in HTMLImageElement.prototype) {
            // Браузер поддерживает нативную ленивую загрузку
            return;
        } else {
            // Полифил для браузеров без поддержки
            const lazyImages = document.querySelectorAll('img[loading="lazy"]');
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.src = img.dataset.src;
                        img.classList.add('lazy-loaded');
                        observer.unobserve(img);
                    }
                });
            });
            
            lazyImages.forEach(img => {
                if (img.dataset.src) {
                    imageObserver.observe(img);
                }
            });
        }
    }
});

// Номер месяца и дня берём из местного времени Норильска. Интервал
// с концом до начала захватывает и декабрь, и январь следующего года.
function releaseAt(r) {
  return r.releaseDate ? Date.parse(r.releaseDate+'T'+(r.releaseTime||'00:00')+':00+03:00') : NaN;
}
function selectPremiere(c,now=Date.now()) {
  const p=c.showcase.premiere;
  const pinned=c.releases.find(r=>r.slug===c.hero.badgeRelease);
  if(p.mode==='off') return null;
  if(p.mode==='manual') return pinned;
  const songs=c.releases.filter(r=>r.showOnHome!==false && r.releaseDate)
    .map(r=>({r,at:releaseAt(r)})).sort((a,b)=>a.at-b.at);
  const latest=songs.filter(s=>s.at<=now).at(-1);
  const next=songs.find(s=>s.at>now);
  if(latest && now-latest.at<p.after*86400000) return latest.r;
  if(next && next.at-now<=p.before*86400000) return next.r;
  return latest?.r || (pinned && pinned.showOnHome!==false && !pinned.releaseDate ? pinned : null);
}

// Время выхода на всех площадках сайта задано по Москве, независимо от часового пояса гостя.
function startPremieres(c) {
  if(!c?.showcase) return null;
  const cfg=c.showcase.premiere;
  const local=location.hostname==='127.0.0.1'||location.hostname==='localhost';
  const demo=local && new URLSearchParams(location.search).get('stage');
  const fake=demo==='soon'||demo==='live';
  const demoTime=Date.now()+(demo==='soon'?12000:-1000);
  const surfaces=document.querySelectorAll('.hero-badge,.hub-feature');
  const tracks=new Map(c.releases.map(r=>[r.slug,r]));
  const releaseUrl=r=>'/releases/'+r.slug+(r.slug==='psiholog'?'/':'');
  const title=r=>(r.shortTitle||r.title).trim();
  let timer,previous='',active=null;
  const showMenu=link=>{
    link.hidden=!active;
    if(!active)return;
    const {r,label}=active;
    link.href=releaseUrl(r);
    link.querySelector('img').src='/'+(r.image||c.hero.avatar);
    link.querySelector('small').textContent=label;
    link.querySelector('strong').textContent=title(r);
  };
  function paint(box) {
    const card=box.querySelector('.feature-track');
    if(!card)return;
    box.hidden=!active;
    if(!active)return;
    const {r,label,soon,live,when}=active;
    const url=releaseUrl(r);
    box.dataset.stage=soon?'soon':live?'live':'regular';
    box.classList.toggle('premiere-flash',live && cfg.celebrate);
    card.href=url;
    card.setAttribute('aria-label',title(r)+' — страница релиза');
    card.querySelector('img').src='/'+(r.image||c.hero.avatar);
    const date=r.releaseDate?.split('-').reverse().join('.');
    const info=cfg.mode==='manual'&&!soon&&!live&&c.hero.badge&&!/^новый трек/i.test(c.hero.badge)?c.hero.badge:label+(date?' · '+date:'');
    card.querySelector('small').textContent=fake?'Демо · '+label:info+(soon?' · '+(r.releaseTime||'00:00')+' МСК':'');
    card.querySelector('strong').textContent=title(r);
    const play=box.querySelector('.feature-play');
    const action=soon?'Пре-сейв':'Слушать';
    play.href=soon?r.presaveLink||r.link:r.link;
    play.target='_blank';
    play.rel='noopener noreferrer';
    play.classList.toggle('release-presave',soon);
    play.classList.toggle('release-listen',!soon);
    play.setAttribute('aria-label',action+' — '+title(r));
    const symbol=document.createElement('span');
    symbol.setAttribute('aria-hidden','true');
    play.replaceChildren(symbol,action);
    const arrow=box.querySelector('.feature-go');
    if(arrow){arrow.href=url;arrow.setAttribute('aria-label','О треке '+title(r));}
    card.querySelector('.premiere-timer')?.remove();
    if(soon) {
      const counter=document.createElement('time');
      counter.className='premiere-timer';
      counter.dateTime=new Date(when).toISOString();
      counter.setAttribute('aria-label','До премьеры');
      card.querySelector('strong').after(counter);
    }
  }
  function refresh() {
    clearTimeout(timer);
    if(document.hidden)return;
    const now=Date.now();
    const r=selectPremiere(c,now);
    const when=fake?demoTime:r?releaseAt(r):NaN;
    const soon=now<when;
    const live=!!r && !soon && now-when<(fake?1:cfg.after)*86400000;
    active=r?{r,when,soon,live,label:soon?'Скоро премьера':live?'Премьера':'Новый трек'}:null;
    const id=[r?.slug,soon,live].join(':');
    if(previous!==id){
      previous=id;
      for(const box of surfaces)paint(box);
      document.querySelectorAll('.menu-track').forEach(showMenu);
    }
    if(soon && surfaces.length){
      const s=Math.ceil((when-now)/1000);
      const day=Math.floor(s/86400);
      const clock=[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':');
      for(const el of document.querySelectorAll('.premiere-timer'))el.textContent=(day?day+' д. ':'')+clock;
    }
    for(const el of document.querySelectorAll('[data-song]')){
      const song=tracks.get(el.dataset.song);
      if(!song)continue;
      const before=releaseAt(song)>now;
      if(el.dataset.soon===String(before))continue;
      el.dataset.soon=String(before);
      el.href=before?song.presaveLink||song.link:song.link;
      el.classList.toggle('release-presave',before);
      el.setAttribute('aria-label',(before?'Пре-сейв':'Слушать')+' — '+title(song));
      const icon=el.querySelector('i');
      if(icon)icon.className=before?'fas fa-bell':'fas fa-play-circle';
    }
    const release=document.querySelector('.page-release #countdown');
    if(release){
      const elapsed=now-Date.parse(release.dataset.release);
      const page=release.closest('.page-release');
      const premiered=cfg.mode!=='off' && elapsed>=0 && elapsed<cfg.after*86400000;
      page.classList.toggle('premiere-flash',premiered && cfg.celebrate);
      const label=page.querySelector('.release-kicker');
      if(label && elapsed>=0)label.textContent=label.textContent.replace(/^(Скоро релиз|Сингл|Премьера)/,premiered?'Премьера':'Сингл');
      if(elapsed>=0) {
        release.hidden=true;
        page.querySelector('.release-presave').hidden=true;
        page.querySelector('.release-listen').hidden=false;
        page.querySelector('.release-platforms').hidden=false;
      }
    }
    // Даты и интервалы кратны минуте. Обновляемся и при возвращении к спящей вкладке.
    const delay=soon && surfaces.length?1000:60000;
    const until=fake && soon?Math.min(1000,when-now):delay-now%delay;
    timer=setTimeout(refresh,Math.max(20,until));
  }
  refresh();
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pageshow',refresh);
  return showMenu;
}

function holidayOnDate(settings, day) {
    if (settings.mode === 'manual') return settings.theme;
    if (settings.mode !== 'auto') return '';
    return Object.keys(settings.calendar).find(key => {
        const {enabled, start, end} = settings.calendar[key];
        return enabled && (start <= end ? day >= start && day <= end : day >= start || day <= end);
    }) || '';
}

function initHolidays(settings, clock) {
    // Локальный предпросмотр не меняет опубликованный сайт и не запоминает выбор.
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
        const params = new URLSearchParams(location.search);
        const theme = params.get('holiday');
        if (theme === 'off' || Object.hasOwn(settings.calendar, theme)) {
            settings = {...settings, theme, mode: theme === 'off' ? 'off' : 'manual', motion: params.get('motion') !== '0'};
        }
    }
    const body = document.body;
    const hero = document.querySelector('.hero');
    let timer, scene;
    function refresh() {
        clearTimeout(timer);
        const now = clock();
        const key = holidayOnDate(settings, new Date(now).toISOString().slice(5,10));
        if (settings.mode === 'auto') timer = setTimeout(refresh, 86400000 - now % 86400000);
        if ((body.dataset.holiday || '') === key) return;
        if (scene) scene.remove();
        if (!key) {
            delete body.dataset.holiday;
            return;
        }
        body.dataset.holiday = key;
        if (!hero) return;
        scene = document.createElement('div');
        scene.className = 'holiday-scene';
        scene.setAttribute('aria-hidden','true');
        if (settings.motion) {
            // Один слой внутри панорамы. Не перекрывает кнопки и текст при прокрутке.
            for (let i=0; i<24; i++) {
                const particle = document.createElement('i');
                particle.style.left = (3 + i * 37 % 94) + '%';
                particle.style.animationDuration = (7 + i % 7) + 's';
                particle.style.animationDelay = -(i * 2.73) + 's';
                scene.append(particle);
            }
        }
        hero.prepend(scene);
    }
    refresh();
    if (settings.mode === 'auto') {
        window.addEventListener('pageshow',refresh);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) refresh();
        });
    }
}

// Функция переключения темы
function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', newTheme);
    try { localStorage.setItem('theme', newTheme); } catch { /* тема действует до перезагрузки */ }
    updateMetaThemeColor(newTheme);
    
    // Добавляем анимацию переключения
    document.body.classList.add('theme-transition');
    setTimeout(() => {
        document.body.classList.remove('theme-transition');
    }, 300);
}

// Обновление мета-тега для цвета темы в браузере
function updateMetaThemeColor(theme) {
    const metaThemeColor = document.getElementById('themeColorMeta');
    if (metaThemeColor) {
        metaThemeColor.content = theme === 'light' ? '#ffffff' : '#8b5cf6';
    }
}

// Функция для кнопок билетов
function openTickets(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
}


// Service worker: офлайн-режим и установка сайта как приложения (PWA).
if ('serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js').catch(error => {
            console.warn('Service worker не зарегистрирован:', error);
        });
    });
}

// Функция копирования текста песни
function copyLyrics(lyricId) {
    const lyricPane = document.getElementById(lyricId);
    if (!lyricPane) return;
    
    const lyricText = lyricPane.querySelector('.lyric-text');
    if (!lyricText) return;
    
    // Получаем текст, удаляя метки [Куплет], [Припев] и лишние пробелы
    let textToCopy = '';
    lyricText.querySelectorAll('p').forEach(p => {
        const content = p.textContent.trim();
        if (content && !content.startsWith('[')) {
            textToCopy += content + '\n';
        } else if (content.startsWith('[')) {
            textToCopy += '\n' + content + '\n';
        }
    });
    
    // Копируем в буфер обмена
    navigator.clipboard.writeText(textToCopy).then(() => {
        // Показываем уведомление
        showNotification('Текст скопирован в буфер обмена!');
    }).catch(err => {
        console.error('Не удалось скопировать текст:', err);
        showNotification('Не удалось скопировать текст');
    });
}

// Функция показа уведомления
function showNotification(message) {
    // Удаляем существующие уведомления
    const existingNotification = document.querySelector('.lyric-notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Создаём новое уведомление
    const notification = document.createElement('div');
    notification.className = 'lyric-notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: #8b5cf6;
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
        animation: slideUp 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    // Добавляем анимацию появления
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateX(-50%) translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
    
    // Удаляем уведомление через 2 секунды
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease-out reverse';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// === Инициализация ссылок из CONFIG ===
function initConfigLinks() {
    if (typeof CONFIG === 'undefined') {
        console.warn('CONFIG не найден. Пропускаем инициализацию ссылок.');
        return;
    }
    
    // Функция для получения вложенного значения из объекта по пути (например, "social.vk")
    function getConfigValue(path) {
        return path.split('.').reduce((obj, key) => obj && obj[key] !== undefined ? obj[key] : null, CONFIG);
    }
    
    // В контактах и подвале помещаем канал рядом с YouTube.
    if (CONFIG.social?.vkVideo) {
        document.querySelectorAll('.contact-social, .footer-social, .footer-social-simple').forEach(group => {
            const youtube = group.querySelector('a[href*="youtube.com"]');
            if (!youtube || group.querySelector('[data-config-link="social.vkVideo"]')) return;
            const channel = document.createElement('a');
            channel.dataset.configLink = 'social.vkVideo';
            channel.target = '_blank';
            channel.rel = 'noopener noreferrer';
            channel.title = 'VK Видео';
            channel.setAttribute('aria-label', 'Канал TheWitcheryCat в VK Видео');
            channel.innerHTML = '<span class="vk-video-icon" aria-hidden="true"></span>';
            youtube.before(channel);
        });
    }

    // Обновляем все ссылки с атрибутом data-config-link
    document.querySelectorAll('[data-config-link]').forEach(el => {
        const path = el.getAttribute('data-config-link');
        const value = getConfigValue(path);
        if (value) {
            el.href = value;
        }
    });
    
    // Обновляем все тексты с атрибутом data-config-text
    document.querySelectorAll('[data-config-text]').forEach(el => {
        const path = el.getAttribute('data-config-text');
        const value = getConfigValue(path);
        if (value) {
            el.textContent = value;
        }
    });
    
    // Обновляем все изображения с атрибутом data-config-image
    document.querySelectorAll('[data-config-image]').forEach(el => {
        const path = el.getAttribute('data-config-image');
        const value = getConfigValue(path);
        if (value) {
            el.src = value;
        }
    });
    
    // Обновляем ссылки с текстом и длительностью (для медиа-треков)
    document.querySelectorAll('[data-config-text-append][data-config-duration]').forEach(el => {
        const titlePath = el.getAttribute('data-config-text-append');
        const durationPath = el.getAttribute('data-config-duration');
        const linkPath = el.getAttribute('data-config-link');
        
        const title = getConfigValue(titlePath);
        const duration = getConfigValue(durationPath);
        const link = getConfigValue(linkPath);
        
        if (title && duration) {
            el.textContent = `${title} — ${duration}`;
        }
        if (link) {
            el.href = link;
        }
    });
    
    console.log('✅ Конфигурационные ссылки и данные загружены из config.js');
}

// Запускаем инициализацию после загрузки DOM
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initConfigLinks);
} else {
    initConfigLinks();
}
