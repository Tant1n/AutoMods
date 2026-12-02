# ValeVault 3.5.0
Распаковать поверх локального проекта. Только изменённые файлы, без секретов.
VPS уже имеет маршрут; повторный деплой не нужен для локального теста.
Запустить frontend с прежним Vite proxy /api и /bot-api. Проверить Infrastructure и Discord → Мониторинг.
Discord остаётся DEV-only до защищённого серверного прокси. Infrastructure доступен в production.
Vercel без агента возвращает 503. Не добавлять VALE_MONITOR_KEY в VITE_* или Git.
Сетевой трафик, TLS, кеш и отдельные проверки primary/fallback не включены.
Перед деплоем согласовать структуру site/ с текущим VPS и Vercel.
