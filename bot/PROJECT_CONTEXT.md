# VALE — контекст проекта

VALE — приватный Minecraft Vanilla+ сервер творческих людей. Цель: качественный контент и уникальная атмосфера для игроков и зрителей, помощь участникам в развитии каналов. Особенности: продуманный лор, уникальные механики, небольшие дополнения, дружелюбное творческое сообщество. Discord-бот ориентирован на сообщество, не на мониторинг Minecraft.

## Проверенная база 2.4.0
Архив VALE-Bot-2.4.zip был прочитан при подготовке этого пакета. package.json: CommonJS, discord.js ^14.28.1, dotenv ^16.6.1. Пользователь работал на Windows PowerShell, Node v24.21.0; имя папки VALE-Bot-2.2 не означает версию 2.2. Команды npm install, npm run check, npm run deploy, npm start. Deploy регистрирует guild slash-команды. Проверять версию npm pkg get version.

- src/index.js: загрузка команд из src/commands, Client с Guilds intent, InteractionCreate, обработка vale:open:* и vale:ui:*, дедупликация Set на 60 секунд, безопасные логи, deferReply/deferUpdate и editReply.
- src/deploy-commands.js: регистрация команд.
- src/utils/components.js: общий конструктор панелей; panels.js: тексты и панели; ui.js: прежние приватные страницы about/welcome/profile/support.
- src/utils/send.js: publish/showPanel, проверка ManageGuild, deferReply приватно, channel.send последовательно, allowedMentions parse:[], отчёт о частичной публикации.
- src/utils/navigation.js: buildNavigation/resolveChannel, ID из env или уникальное совпадение нормализованного имени; если хотя бы один канал отсутствует, HUB не публикуется.
- src/utils/guidelines.js: sections и buildGuidelines, 11 сообщений Components V2, ссылка на поддержку при наличии канала.
- scripts/check.js: проверка синтаксиса, не интеграционный тест.

Команды: /about /help /hub /moderation /news /ping /roles /rules /setup /support /ticket. /status удалена. /help и /ping приватные. Реальные тикеты, выдача обычных ролей и применение наказаний не подтверждены как реализованные; проверить код, не выдавать макеты за работающие функции. В 2.4 нет SQLite и XP.

## Локальное состояние 2.5.0 (в этом workspace, не живой тест)
- Устаревший `status.js` удалён; `/help` синхронизирован с текущими командами.
- Добавлены команды: `/rank`, `/profile`, `/leaderboard`, `/daily`, `/banner`, `/xp add|remove|reset`.
- Добавлены модули: `src/db` (SQLite через `node:sqlite`), `src/growth` (XP/уровни/роли), `src/render/rankCard.js` (PNG через `@napi-rs/canvas`).
- XP defaults: сообщения 15–25 XP, cooldown 60с; голос 5 XP/мин при >=2 не-ботах, AFK исключён, начисление по завершённым минутам; daily 100 XP по `VALE_DAILY_TZ` (UTC default).
- Роли рангов: только настроенные `VALE_RANK_ROLE_*`; замена только ролей ранга; проверка Manage Roles/иерархии. Без ID ролей синхронизация не выполняется.
- Локальные проверки пройдены: `npm run check`, `npm test`. Живой Discord, deploy, права, реальный голос/PNG в гильдии не проверялись.

## Каналы (целевые имена из navigation.js, не проверены на живом сервере)
| Назначение | Имя | Переменная |
|---|---|---|
| HUB | начать-здесь | START_CHANNEL_ID |
| О проекте | о-сервере | ABOUT_CHANNEL_ID |
| Правила | правила | RULES_CHANNEL_ID |
| Роли | получить-роли | ROLES_CHANNEL_ID |
| Новости | новости | NEWS_CHANNEL_ID |
| Творчество | творчество | CREATIVE_CHANNEL_ID |
| Общение | общий-чат | CHAT_CHANNEL_ID |
| Поддержка | центр-поддержки | SUPPORT_CHANNEL_ID |

Предложенные новые каналы: рейтинг, уровни; команды в бот-команды. Реальные ID и названия проверить. Прямые ссылки https://discord.com/channels/GUILD_ID/CHANNEL_ID. Публикации остаются в канале; старые сообщения не обновляются автоматически.

## Диагностика
10002 Unknown Application: ранее CLIENT_ID не совпадал с приложением токена; исправляется по Application ID в Developer Portal или REST oauth2CurrentApplication. 10062 Unknown interaction: Discord требует первоначальный ACK за 3 секунды; defer до построения/IO, не отвечать повторно при 10062/40060. Проверить дубликаты процессов, задержку сети, возраст события и системное время. Логи только name/code/status, без URL. Не утверждать, что причина задержки доказана. Старые панели перепубликовать вручную после изменения. Проверить флаги Components V2 при editReply и ограничения компонентов.
