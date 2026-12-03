# Бот-собеседник (Cloudflare Worker)

Бот отвечает Вале через OpenRouter, принимает отзывы из мини-приложения и отдаёт их GitHub Actions.
Журнал рассылает GitHub Actions (`publish-and-send.yml`), бот разворачивается сам (`deploy-bot.yml`).

Нужные секреты в GitHub (Settings → Secrets → Actions):
- `TELEGRAM_BOT_TOKEN`, `VALYA_CHAT_ID`, `JALAL_CHAT_ID`;
- `OPENROUTER_KEY` — ключ OpenRouter;
- `CLOUDFLARE_API_TOKEN` — токен Cloudflare с правами «Edit Cloudflare Workers».

Внутренние ключи (секрет вебхука и ключ отзывов) вычисляются из токена бота, отдельно их задавать не нужно.
Модель меняется в `wrangler.toml` (`MODEL`).

Команды в чате: `/start` — приветствие, `/reset` — забыть переписку.
