# Валин журнал

Номера журнала, которые приходят Вале в Telegram в пн, ср и пт. Без своего сервера: всё работает на GitHub Pages и GitHub Actions.

- `issues/NNN/index.html` — номер (Telegram Mini App), `issues/NNN/meta.json` — заголовок и анонс для сообщения.
- `publish-and-send.yml` — при пуше новой папки в `issues/` публикует сайт и присылает Вале сообщение с кнопкой «Открыть журнал».
- `collect-feedback.yml` — каждые 6 часов забирает отзывы, которые Валя отправила кнопкой в журнале, и сохраняет их в `feedback/feedback.json`.

## Настройка (один раз)

1. Settings → Pages → Source: **GitHub Actions**.
2. Settings → Secrets and variables → Actions → New repository secret:
   - `TELEGRAM_BOT_TOKEN` — токен бота от @BotFather;
   - `VALYA_CHAT_ID` — chat id Вали;
   - `JALAL_CHAT_ID` — твой chat id (необязательно, для уведомления «номер ушёл»).
3. Вебхук у бота не ставить: отзывы забираются через getUpdates.

Отправить номер ещё раз: Actions → Publish and send issue → Run workflow → `001`.
Забрать отзывы прямо сейчас: Actions → Collect feedback → Run workflow.
