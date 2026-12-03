# Бот-собеседник (Cloudflare Worker)

Бот отвечает Вале через OpenRouter, принимает отзывы из мини-приложения и отдаёт их GitHub Actions.
Журнал по-прежнему рассылает GitHub Actions (`publish-and-send.yml`).

## Настройка

1. Cloudflare → Workers & Pages → Create → Worker → имя `valya-journal-bot` → Deploy → Edit code → вставить `worker.js` → Deploy.
2. Storage → KV → Create namespace `JOURNAL`. В воркере: Settings → Bindings → KV namespace, имя переменной `JOURNAL`.
3. Settings → Variables and Secrets:
   - текст: `VALYA_CHAT_ID`, `JALAL_CHAT_ID`, `PAGES_URL` (`https://hajiyevchz-jpg.github.io/valya-journal`), `MODEL` (необязательно, модель OpenRouter; по умолчанию `openrouter/auto`);
   - секреты: `BOT_TOKEN`, `OPENROUTER_KEY`, `WEBHOOK_SECRET` (любая длинная строка из букв и цифр), `FEEDBACK_KEY` (другая такая строка).
4. Включить вебхук (один раз, в браузере):
   `https://api.telegram.org/bot<ТОКЕН>/setWebhook?url=https://<адрес-воркера>/tg&secret_token=<WEBHOOK_SECRET>`
5. В GitHub: Settings → Secrets and variables → Actions:
   - секрет `FEEDBACK_KEY` — тот же, что в воркере;
   - переменная (Variables) `WORKER_URL` — адрес воркера.

Команды в чате: `/start` — приветствие, `/reset` — забыть переписку.
