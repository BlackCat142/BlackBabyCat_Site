// Чат-бот для TheWitcheryCat: отвечает по ключевым словам, без загрузки ИИ-моделей
// Работает полностью в браузере без API

class WitcheryBot {
  constructor() {
    this.chatHistory = [];
    this.botName = "Виртуальный ассистент TheWitcheryCat";
    
    // База знаний об артисте
    this.knowledgeBase = {
      name: "TheWitcheryCat",
      origin: "Норильск, Россия",
      style: "Рэп и хип-хоп в танцевальном стиле",
      // Треки берутся из config.js (редактируются в админке)
      tracks: (CONFIG.releases || []).filter(r => r.showOnHome !== false).map(r => ({
        title: r.shortTitle || r.title,
        feat: r.feat || '',
        link: r.link,
        slug: r.slug,
        duration: r.duration
      })),
      social: {
        vk: CONFIG.social.vk,
        telegram: CONFIG.social.telegram,
        youtube: CONFIG.social.youtube,
        yandexMusic: CONFIG.social.yandexMusic
      },
      moonCalendar: "/moon/"
    };

    // Дружеские ответы на частые вопросы
    this.friendlyResponses = {
      greetings: [
        "Привет! 👋 Рад видеть тебя на сайте TheWitcheryCat!",
        "Хей! 🎵 Добро пожаловать в мир TheWitcheryCat!",
        "Приветствую! 😊 Готов погрузиться в музыку?",
        "Йо! 🎤 Отлично, что заглянул!"
      ],
      thanks: [
        "Всегда пожалуйста! 🙌",
        "Рад помочь! 😊",
        "Обращайся в любое время! 🎵",
        "Не за что! Музыка объединяет! 🎶"
      ],
      default: [
        "Интересный вопрос! Давай я помогу тебе разобраться.",
        "Хм, дай подумать... 🤔",
        "Отличный вопрос! Сейчас подскажу.",
        "Здорово, что интересуешься! Расскажу подробнее."
      ]
    };
  }

  // Анализ намерения пользователя
  async analyzeIntent(message) {
    const lowerMessage = message.toLowerCase();
    
    // Простая классификация на основе ключевых слов
    const intents = {
      greeting: ['привет', 'здравствуй', 'хай', 'йо', 'hello', 'hi'],
      about: ['кто ты', 'расскажи о', 'биография', 'откуда', 'где из'],
      tracks: ['трек', 'песня', 'музыка', 'слушать', 'альбом', 'релиз'],
      social: ['вк', 'телеграм', 'youtube', 'соцсеть', 'подписаться'],
      moon: ['луна', 'календарь', 'фаза', 'лунный'],
      thanks: ['спасибо', 'благодарю', 'thank'],
      bye: ['пока', 'до свидания', 'увидимся']
    };

    for (const [intent, keywords] of Object.entries(intents)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        return intent;
      }
    }

    return 'general';
  }

  // Генерация ответа
  async generateResponse(message, selectedTopic) {
    const intent = selectedTopic || await this.analyzeIntent(message);
    const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const link = (url, title) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(title)}</a>`;

    
    let response = '';
    
    switch(intent) {
      case 'greeting':
        response = this.getRandomResponse(this.friendlyResponses.greetings) + 
                   ` Я ${this.botName}. Чем могу помочь? 🎵`;
        break;
        
      case 'about':
        response = `${this.knowledgeBase.name} — талантливый музыкант и продюсер из ${this.knowledgeBase.origin}! 🎤\n\n` +
                   `Создаёт уникальный звук, объединяющий ${this.knowledgeBase.style}.\n\n` +
                   `Хочешь послушать треки или узнать больше?`;
        break;
        
      case 'tracks':
        const trackList = this.knowledgeBase.tracks.map((t, i) => {
          const url = '/releases/' + encodeURIComponent(t.slug);
          return `${i+1}. <a href="${url}">${esc(t.title.trim())}</a>${t.feat ? ' feat. ' + esc(t.feat) : ''}${t.duration ? ' (' + esc(t.duration) + ')' : ''}`;
        }).join('\n');
        response = `🎵 Выбери трек, чтобы открыть его страницу и послушать:\n\n${trackList}`;
        break;

      case 'social':
        const labels = { vk: 'ВКонтакте', telegram: 'Telegram', youtube: 'YouTube', yandexMusic: 'Яндекс Музыка' };
        response = '📱 TheWitcheryCat на площадках:\n\n' +
          Object.entries(this.knowledgeBase.social).filter(([,url]) => /^https?:\/\//i.test(url))
            .map(([key,url]) => '• ' + link(url, labels[key])).join('\n');
        break;

      case 'moon':
        response = `🌙 На сайте есть крутой лунный календарь с рекомендациями!\n\n` +
                   `Там можно узнать фазу Луны, знак зодиака и рекомендации на день.\n\n` +
                   `Перейти к календарю: <a href="${this.knowledgeBase.moonCalendar}" style="color: #8b5cf6; text-decoration: underline;">Лунный календарь</a>`;
        break;
        
      case 'thanks':
        response = this.getRandomResponse(this.friendlyResponses.thanks);
        break;
        
      case 'bye':
        response = `До встречи! 👋 Заходи ещё, буду рад поболтать о музыке! 🎵`;
        break;
        
      default:
        // Пытаемся найти релевантную информацию
        response = this.handleGeneralQuery(message);
    }
    
    // Сохраняем в историю
    this.chatHistory.push({ role: 'user', content: message });
    this.chatHistory.push({ role: 'assistant', content: response });
    
    return response;
  }

  // Обработка общих запросов
  handleGeneralQuery(message) {
    const lowerMessage = message.toLowerCase();
    
    // Поиск по базе знаний
    if (lowerMessage.includes('норильск')) {
      return `Да, ${this.knowledgeBase.name} действительно из Норильска! 🏔️ Этот город вдохновляет на создание мощной музыки.`;
    }
    
    // Ищем трек, слово из названия которого есть в сообщении
    const track = this.knowledgeBase.tracks.find(t =>
      t.title.toLowerCase().split(/[^a-zа-яё0-9]+/i).some(w => w.length > 3 && lowerMessage.includes(w))
    );
    if (track) {
      return `🎵 "${track.title}"${track.feat ? ` feat. ${track.feat}` : ''} — длительность: ${track.duration}.

Слушать: ${track.link}`;
    }
    
    if (lowerMessage.includes('рекоменд') || lowerMessage.includes('совет')) {
      return `✨ Могу посоветовать начать с "${this.knowledgeBase.tracks[0] ? this.knowledgeBase.tracks[0].title : 'последнего релиза'}" — это отличный трек для знакомства с творчеством!\n\n` +
             `А если хочешь персональные рекомендации по настроению — загляни в лунный календарь! 🌙`;
    }
    
    // Ответ по умолчанию
    const defaultResponse = this.getRandomResponse(this.friendlyResponses.default);
    return `${defaultResponse}\n\n` +
           `Спроси меня о:\n` +
           `• Творчестве TheWitcheryCat 🎤\n` +
           `• Треках и релизах 🎵\n` +
           `• Соцсетях 📱\n` +
           `• Лунном календаре 🌙`;
  }

  // Случайный ответ из массива
  getRandomResponse(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  // Очистка истории
  clearHistory() {
    this.chatHistory = [];
  }
}

// Инициализация виджета чата
function initChatWidget() {
  const bot = new WitcheryBot();
  
  // Создаём HTML виджета
  const widgetHTML = `
    <div id="witchery-chat-widget" class="chat-widget">
      <button id="chat-toggle-btn" class="chat-toggle-btn" aria-controls="chat-window" aria-expanded="false" aria-label="Открыть чат">
        <i class="fas fa-comment-dots"></i>
      </button>
      
      <div id="chat-window" class="chat-window hidden" inert>
        <div class="chat-header">
          <div class="chat-title">
            <i class="fas fa-robot"></i>
            <span>Ассистент TheWitcheryCat</span>
          </div>
          <button id="chat-close-btn" class="chat-close-btn" aria-label="Закрыть чат">
            <i class="fas fa-times"></i>
          </button>
        </div>
        
        <div id="chat-messages" class="chat-messages">
          <div class="message bot-message">
            <div class="message-content">
              Привет! 👋 Я виртуальный ассистент TheWitcheryCat. 
              Выбери тему, чтобы узнать больше! 🎵
            </div>
          </div>
        </div>
        
        <div class="chat-buttons-container">
          <button class="chat-option-btn" data-topic="about">
            <i class="fas fa-microphone-alt"></i>
            <span>Творчество 🎤</span>
          </button>
          <button class="chat-option-btn" data-topic="tracks">
            <i class="fas fa-music"></i>
            <span>Треки 🎵</span>
          </button>
          <button class="chat-option-btn" data-topic="social">
            <i class="fas fa-share-alt"></i>
            <span>Соцсети 📱</span>
          </button>
          <button class="chat-option-btn" data-topic="moon">
            <i class="fas fa-moon"></i>
            <span>Лунный календарь 🌙</span>
          </button>
        </div>
        
        <div id="chat-loading" class="chat-loading hidden">
          <div class="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Добавляем виджет в DOM
  document.body.insertAdjacentHTML('beforeend', widgetHTML);
  
  // Элементы
  const toggleBtn = document.getElementById('chat-toggle-btn');
  const closeBtn = document.getElementById('chat-close-btn');
  const chatWindow = document.getElementById('chat-window');
  const messagesContainer = document.getElementById('chat-messages');
  const loadingIndicator = document.getElementById('chat-loading');
  const optionBtns = document.querySelectorAll('.chat-option-btn');
  
  // Открытие/закрытие чата
  function openChat(open) {
    chatWindow.classList.toggle('hidden', !open);
    chatWindow.inert = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Свернуть чат' : 'Открыть чат');
    if (open) {
      if (window.TWCGoal) window.TWCGoal('chat_open');
      closeBtn.focus();
    } else toggleBtn.focus();
  }
  toggleBtn.addEventListener('click', () => openChat(chatWindow.classList.contains('hidden')));
  closeBtn.addEventListener('click', () => openChat(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !chatWindow.classList.contains('hidden')) openChat(false);
  });

  // Обработчик кнопок с темами
  optionBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const topic = btn.getAttribute('data-topic');
      // Добавляем сообщение от имени пользователя
      const userMsg = btn.querySelector('span').textContent;
      addMessage(userMsg, 'user');
      
      // Показываем индикатор загрузки
      loadingIndicator.classList.remove('hidden');
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
      
      // Получаем ответ от бота
      const response = await bot.generateResponse(userMsg, topic);
      
      // Скрываем индикатор и показываем ответ
      loadingIndicator.classList.add('hidden');
      addMessage(response, 'bot');
    });
  });
  
  // Функция добавления сообщения
  function addMessage(content, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    // Текст пользователя экранируем, чтобы введённый HTML не исполнялся
    const safe = sender === 'user'
      ? content.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      : content;
    contentDiv.innerHTML = safe.replace(/\n/g, '<br>');
    
    messageDiv.appendChild(contentDiv);
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }
  
}

// Запуск после загрузки страницы
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initChatWidget);
} else {
  initChatWidget();
}
