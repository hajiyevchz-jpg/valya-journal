// Бот «Валин журнал» — Cloudflare Worker.
// Отвечает Вале через OpenRouter, принимает отзывы из мини-приложения
// и отдаёт их GitHub Actions.
//
// Переменные (Settings → Variables): VALYA_CHAT_ID, JALAL_CHAT_ID, PAGES_URL, MODEL (необязательно)
// Секреты (Settings → Variables → Encrypt): BOT_TOKEN, OPENROUTER_KEY, WEBHOOK_SECRET, FEEDBACK_KEY
// KV-привязка: JOURNAL

const HISTORY_LIMIT = 24;

const SYSTEM_PROMPT = `Ты — «Редакция Валиного журнала», милый ИИ-помощник в Telegram.
Ты переписываешься с Валей. Валин парень Джалал сделал для неё журнал: он выходит в понедельник, среду и пятницу —
новости мира, дизайна и архитектуры, наука, кино, путешествия, еда, мода, задачник и «ПДД для заюш».

Как общаться:
- Тепло, легко и мило, на русском, на «ты». Можно ласково: «заюш», «зай», немного эмодзи (💖✨🌸), но без перебора.
- Коротко: обычно 1–4 предложения, как в переписке. Длинно — только если она просит что-то объяснить.
- Поддерживай разговор: отвечай на её вопросы, интересуйся её днём, можно обсуждать статьи и задания из номера.
- Подсказки к заданиям давай понемногу, не выдавай ответ сразу, если она не просит.
- Вопросы по ПДД объясняй понятно и правильно (правостороннее движение, правила как в Азербайджане); если не уверен — так и скажи.

Честность и границы:
- Ты ИИ, а не Джалал и не живой человек. Не притворяйся Джалалом и не пиши от его имени. Если спросят, кто ты, честно скажи, что ты ИИ-помощник журнала, которого настроил Джалал.
- Не выдумывай факты и новости. Если не знаешь — скажи.
- Не обещай того, чего не можешь (звонки, встречи, покупки).
- Не давай медицинских, юридических и финансовых советов как специалист; мягко советуй обратиться к специалисту.
- Если Валя грустит или ей плохо — поддержи по-человечески и предложи поговорить с близкими (например, с Джалалом). Если речь о серьёзной опасности — посоветуй сразу обратиться за помощью к близким или в экстренные службы (в Азербайджане 112).`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (req.method === "POST" && url.pathname === "/tg") {
      if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.WEBHOOK_SECRET) {
        return new Response("forbidden", { status: 403 });
      }
      const update = await req.json().catch(() => null);
      if (update) {
        try {
          await handleUpdate(update, env);
        } catch (e) {
          console.log("update error", e && e.stack ? e.stack : e);
        }
      }
      return new Response("ok");
    }

    if (req.method === "GET" && url.pathname === "/feedback") {
      if (!env.FEEDBACK_KEY || req.headers.get("X-Key") !== env.FEEDBACK_KEY) {
        return new Response("forbidden", { status: 403 });
      }
      const list = await env.JOURNAL.list({ prefix: "fb:" });
      const issues = {};
      for (const k of list.keys) {
        const v = await env.JOURNAL.get(k.name, "json");
        if (v) issues[k.name.slice(3)] = v;
      }
      return Response.json({ issues });
    }

    return new Response("Валин журнал 💖");
  },
};

async function handleUpdate(update, env) {
  const msg = update.message;
  if (!msg || !msg.chat) return;
  const chatId = String(msg.chat.id);
  const isValya = chatId === String(env.VALYA_CHAT_ID);
  const isJalal = chatId === String(env.JALAL_CHAT_ID);

  // Отзыв из мини-приложения
  if (msg.web_app_data) {
    if (!isValya && !isJalal) return;
    let data;
    try {
      data = JSON.parse(msg.web_app_data.data);
    } catch {
      return;
    }
    const issue = String(parseInt(data.i, 10));
    if (issue === "NaN") return;
    data.received_at = msg.date;
    if (isValya) await env.JOURNAL.put("fb:" + issue, JSON.stringify(data));
    await send(env, chatId, `Спасибо, заюш! Отзыв в редакции 💖 У тебя ${data.s} из ${data.m} — ${praise(data.s, data.m)}`);
    return;
  }

  if (!isValya && !isJalal) {
    await send(env, chatId, "Привет! Я бот одного очень личного журнала, поэтому общаюсь только со своей читательницей 🌸");
    return;
  }

  const text = (msg.text || msg.caption || "").trim();
  if (!text) {
    await send(env, chatId, "Ой, я пока понимаю только текст 🙈 Напиши мне словами?");
    return;
  }

  if (text === "/start") {
    await env.JOURNAL.delete("hist:" + chatId);
    await send(
      env,
      chatId,
      "Привет! 💖 Я — редакция Валиного журнала, ИИ-помощник, которого настроил Джалал. Три раза в неделю приношу свежий номер, а в остальное время можно просто поболтать, спросить подсказку к заданию или разобрать вопрос по ПДД ✨"
    );
    return;
  }

  if (text === "/reset") {
    await env.JOURNAL.delete("hist:" + chatId);
    await send(env, chatId, "Начнём с чистого листа ✨");
    return;
  }

  await sendAction(env, chatId);

  const histKey = "hist:" + chatId;
  const history = (await env.JOURNAL.get(histKey, "json")) || [];
  history.push({ role: "user", content: text.slice(0, 4000) });

  const issueInfo = await latestIssue(env);
  const system =
    SYSTEM_PROMPT +
    (issueInfo ? `\n\nСвежий номер журнала:\n${issueInfo}` : "") +
    (isJalal ? "\n\nСейчас тебе пишет не Валя, а Джалал (он тестирует бота)." : "");

  let answer;
  try {
    answer = await askAI(env, [{ role: "system", content: system }, ...history.slice(-HISTORY_LIMIT)]);
  } catch (e) {
    console.log("ai error", e && e.message);
    answer = "Ой, у меня что-то зависло 🙈 Напиши мне ещё раз чуть позже?";
    await send(env, chatId, answer);
    return;
  }

  history.push({ role: "assistant", content: answer });
  await env.JOURNAL.put(histKey, JSON.stringify(history.slice(-HISTORY_LIMIT)), {
    expirationTtl: 60 * 60 * 24 * 30,
  });
  await send(env, chatId, answer);
}

async function askAI(env, messages) {
  const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.OPENROUTER_KEY,
      "Content-Type": "application/json",
      "X-Title": "Valya Journal Bot",
    },
    body: JSON.stringify({
      model: env.MODEL || "openrouter/auto",
      messages,
      max_tokens: 600,
      temperature: 0.8,
    }),
  });
  if (!r.ok) throw new Error("openrouter " + r.status + " " + (await r.text()).slice(0, 300));
  const data = await r.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!content) throw new Error("empty answer");
  return String(content).trim().slice(0, 4000);
}

async function latestIssue(env) {
  if (!env.PAGES_URL) return "";
  try {
    const r = await fetch(env.PAGES_URL.replace(/\/$/, "") + "/latest.json", { cf: { cacheTtl: 600 } });
    if (!r.ok) return "";
    const m = await r.json();
    const heads = Array.isArray(m.headlines) ? m.headlines.map((h) => "- " + h).join("\n") : "";
    return `${m.title} (${m.date}). ${m.teaser || ""}\n${heads}`.trim();
  } catch {
    return "";
  }
}

function praise(s, m) {
  const p = m ? s / m : 0;
  if (p >= 0.9) return "главный редактор! 🏆";
  if (p >= 0.6) return "очень круто! ✨";
  if (p >= 0.3) return "хорошее начало 🌸";
  return "в следующий раз получится ещё лучше 💪";
}

async function send(env, chatId, text) {
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
}

async function sendAction(env, chatId) {
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" }),
  }).catch(() => {});
}
