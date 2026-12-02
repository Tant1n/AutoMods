const { COLORS, panel, channelLink } = require('./components');

const navigation = [
  { env: 'RULES_CHANNEL_ID', title: '📜 ПРАВИЛА СООБЩЕСТВА', description: 'Как сделать VALE уютным для каждого.', label: 'Правила' },
  { env: 'START_CHANNEL_ID', title: '🌱 НАЧАЛО ИГРЫ', description: 'Первый шаг в твоё приключение.', label: 'Начать' },
  { env: 'ROLES_CHANNEL_ID', title: '🍃 ТВОЙ ПРОФИЛЬ', description: 'Выбери интересы и уведомления.', label: 'Профиль' },
  { env: 'SUPPORT_CHANNEL_ID', title: '🎫 ПОДДЕРЖКА', description: 'Мы рядом, если нужна помощь.', label: 'Помощь' }
];
function linksFor(guildId, items = navigation) {
  return items.map(item => ({
    title: item.title, description: item.description,
    label: item.label, url: channelLink(guildId, item.env)
  })).filter(item => item.url);
}
function externalLink(name) {
  try {
    const url = new URL(process.env[name]);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && url.href.length <= 512 ? url.href : null;
  } catch { return null; }
}
function makePanel(type, guildId) {
  switch (type) {
    case 'about': {
      const links = [
        { title: 'Discord', description: 'Наше сообщество', label: 'Перейти', url: externalLink('DISCORD_URL') || (guildId ? `https://discord.com/channels/${guildId}` : null) },
        { title: 'YouTube', description: 'Контент нашего проекта', label: 'Смотреть', url: externalLink('YOUTUBE_URL') },
        { title: 'Website', description: 'Подробнее о VALE', label: 'Открыть', url: externalLink('WEBSITE_URL') },
        { title: 'Suggestions', description: 'Поделись своей идеей', label: 'Предложить', url: externalLink('SUGGESTIONS_URL') || channelLink(guildId, 'SUGGESTIONS_CHANNEL_ID') }
      ];
      return panel({ type, heading: 'ABOUT US', subtitle: 'КТО МЫ ТАКИЕ',
        intro: '-# ᴠᴀɴɪʟʟᴀ+ · ᴄʀᴇᴀᴛɪᴠɪᴛʏ · ᴄᴏᴍᴍᴜɴɪᴛʏ',
        blocks: [
          '## ❧ Добро пожаловать!\n**VALE** — приватный Minecraft-сервер для творческих людей.\n\nНаша главная цель — создавать качественный контент и уникальную атмосферу для игроков и зрителей, а также помогать участникам развивать свои каналы.',
          '### ◇ 01 / THE WORLD\n**Что представляет собой сервер?**\nМы развиваем Vanilla+ мир с небольшими, но приятными дополнениями, уникальными механиками и продуманным лором, которые делают игровой процесс интересным и неповторимым.',
          '### ◇ 02 / EXPERIENCE\n**Что тебя ждёт?**\n✧ Качественный и проработанный лор.\n✧ Уникальные игровые механики.\n✧ Дружелюбное сообщество творческих людей.\n✧ Атмосфера, которую невозможно передать словами.'
        ], links, footer: 'VALE ✧ GROW YOUR OWN STORY' });
    }
    case 'welcome': return panel({
      type, heading: 'WELCOME', subtitle: 'ДОБРО ПОЖАЛОВАТЬ',
      intro: 'Мы рады, что ты здесь.',
      blocks: [
        '## ✧ ПРИВЕТ, ИГРОК!\nДобро пожаловать в **VALE**!\n\nЗдесь можно знакомиться, исследовать мир, создавать что-то своё и находить друзей. Устраивайся поудобнее — впереди много интересного!',
        '### 〔 ᴡʜᴇʀᴇ ᴛᴏ ʙᴇɢɪɴ 〕\n`01` ◇ Познакомься с правилами.\n`02` ◇ Узнай, как начать игру.\n`03` ◇ Настрой свой профиль.\n`04` ◇ Загляни в наше сообщество.\n\n*❧ Каждая большая история начинается с маленького шага.*'
      ], links: linksFor(guildId)
    });
    case 'rules': return panel({
      type, heading: 'GUIDELINES', subtitle: 'ПРАВИЛА СООБЩЕСТВА',
      intro: 'Уважение делает любой мир лучше.',
      blocks: [
        '## ❧ НАЧНЁМ С УВАЖЕНИЯ\nVALE создан для комфортной игры и общения. Нам важно, чтобы каждому было приятно здесь находиться.',
        '**01 / RESPECT**\n◇ Уважай других участников.\n◇ Не допускай травли и оскорблений.\n◇ Не провоцируй конфликты.',
        '**02 / GAMEPLAY**\n◇ Соблюдай правила игрового проекта.\n◇ Не используй запрещённые преимущества.\n◇ Не мешай другим участникам.',
        '**03 / DISCORD**\n◇ Используй каналы по назначению.\n◇ Избегай спама и флуда.\n◇ Не публикуй запрещённый контент.',
        '**04 / ADMINISTRATION**\n◇ Уважай работу модераторов.\n◇ Соблюдай обоснованные требования администрации.\n◇ Если возникла проблема — обращайся в поддержку.\n\n*❧ Создавай мир, в котором приятно находиться.*',
        '-# ВАЖНО: это редакционный шаблон правил. Администрации необходимо утвердить финальную редакцию перед публичной публикацией.'
      ], links: linksFor(guildId, [navigation[3]]), color: COLORS.forest
    });
    case 'news': return panel({
      type, heading: 'NEWS', subtitle: 'НОВОСТИ ПРОЕКТА',
      intro: 'Все важные события в одном месте.',
      blocks: [
        '## ✧ У НАС ЕСТЬ НОВОСТИ!\nЗдесь будут появляться обновления, события и объявления команды VALE.',
        '**ᴜᴘᴅᴀᴛᴇ ʟᴏɢ**\n`NEW` ◇ Новые возможности.\n`UPDATE` ◇ Изменения проекта.\n`FIXED` ◇ Исправления ошибок.\n\n*❧ Спасибо, что растёте вместе с нами!*',
        '-# Сейчас это информационная панель, а не реальная новостная публикация.'
      ], links: linksFor(guildId, [{ env: 'NEWS_CHANNEL_ID', title: '📰 КАНАЛ НОВОСТЕЙ', description: 'Все объявления VALE.', label: 'Читать' }])
    });
    case 'roles': return panel({
      type, heading: 'PROFILE', subtitle: 'ТВОЙ ПРОФИЛЬ',
      intro: 'Давай познакомимся поближе!',
      blocks: [
        '## ❧ ВЫБЕРИ ТО, ЧТО ТЕБЕ ИНТЕРЕСНО\nРоли помогают находить единомышленников и получать нужные уведомления.',
        '**01 / INTERESTS**\n◇ Строительство\n◇ Исследование\n◇ Общение\n◇ Творчество',
        '**02 / NOTIFICATIONS**\n◇ Новости проекта\n◇ Игровые события\n◇ Объявления\n\n*❧ Здесь начинается твоя индивидуальность.*',
        '-# Автоматическая выдача ролей пока не подключена. Здесь показан дизайн будущей системы.'
      ], links: linksFor(guildId, [navigation[2]])
    });
    case 'support': return panel({
      type, heading: 'SUPPORT', subtitle: 'МЫ ГОТОВЫ ПОМОЧЬ',
      intro: 'Если что-то пошло не так — мы рядом.',
      blocks: [
        '## ❧ НУЖНА ПОМОЩЬ?\nВозник вопрос, проблема или нужна подсказка? Наша команда постарается разобраться.',
        '**ᴡʜᴀᴛ ᴅᴏ ʏᴏᴜ ɴᴇᴇᴅ?**\n`01` ◇ Техническая проблема\n`02` ◇ Жалоба на игрока\n`03` ◇ Вопрос администрации\n`04` ◇ Другое обращение\n\n*❧ Мы ценим каждое обращение.*',
        '-# Автоматическое создание тикетов будет доступно после настройки категории и прав персонала.'
      ], links: linksFor(guildId, [navigation[3]])
    });
    case 'tickets': return panel({
      type, heading: 'TICKET', subtitle: 'ЦЕНТР ОБРАЩЕНИЙ',
      intro: 'Здесь начинается диалог с командой VALE.',
      blocks: [
        '## ✧ ТВОЁ ОБРАЩЕНИЕ\nОпиши вопрос подробно и приложи скриншоты, если они помогут разобраться.',
        '**◇ TICKET INFORMATION**\n`STATUS` — не создан\n`CATEGORY` — выбери тип обращения\n\n*❧ Спасибо за терпение!*',
        '-# Это макет тикета. Настоящий канал обращения не создаётся до настройки тикет-системы.'
      ], links: linksFor(guildId, [navigation[3]])
    });
    case 'moderation': return panel({
      type, heading: 'MODERATION', subtitle: 'STAFF ACTIVITY',
      intro: 'Служебная панель команды VALE.',
      blocks: [
        '**◇ MODERATION EVENT**\n`USER` — не выбран\n`ACTION` — нет события\n`REASON` — не указана\n`STAFF` — не назначен',
        '-# Демонстрационный шаблон. Реальные логи модерации пока не подключены.'
      ], color: COLORS.warning
    });
    case 'system': return panel({
      type, heading: 'SYSTEM', subtitle: 'SYSTEM NOTIFICATIONS',
      intro: 'Короткие и понятные уведомления.',
      blocks: [
        '**✧ ACTION COMPLETED**\nДействие выполнено успешно.',
        '**◇ ATTENTION**\nПроверь введённые данные.',
        '**✦ SOMETHING WENT WRONG**\nНе удалось выполнить действие. Попробуй ещё раз.',
        '*❧ Рады видеть тебя в VALE!*'
      ], color: COLORS.forest
    });
    default: throw new Error(`Unknown panel: ${type}`);
  }
}
module.exports = { makePanel, linksFor };
