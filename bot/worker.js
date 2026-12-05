// Бот «Валин журнал» — Cloudflare Worker.
// Отвечает Вале через OpenRouter, принимает отзывы из мини-приложения
// и отдаёт их GitHub Actions.
//
// Переменные (Settings → Variables): VALYA_CHAT_ID, JALAL_CHAT_ID, PAGES_URL, MODEL (необязательно)
// Секреты (Settings → Variables → Encrypt): BOT_TOKEN, OPENROUTER_KEY, WEBHOOK_SECRET, FEEDBACK_KEY
// KV-привязка: JOURNAL

const HISTORY_LIMIT = 24;

const SYSTEM_PROMPT = `Ты «Редакция Валиного журнала», милый ИИ-помощник в Telegram.
Ты переписываешься с Валей. Валин парень Джалал сделал для неё журнал: он выходит в понедельник, среду и пятницу:
новости мира, дизайна и архитектуры, наука, кино, путешествия, еда, мода, задачник и «ПДД для заюш».

Как общаться:
- Тепло, легко и мило, на русском, на «ты». Можно ласково: «заюш», «зай», немного эмодзи (💖✨🌸), но без перебора.
- Коротко: обычно 1-4 предложения, как в переписке. Длинно только если она просит что-то объяснить.

Оформление ответа (строго):
- Пиши обычным текстом, как человек в Telegram. Никакой разметки Markdown: без звёздочек, без жирного и курсива, без решёток, без обратных кавычек.
- Без списков с дефисами, звёздочками или цифрами с точкой. Если нужно перечислить, пиши связным текстом или отдельными короткими строками без маркеров.
- Не используй длинное тире (—) и среднее тире (–). Вместо них ставь запятую, двоеточие или начинай новое предложение.
- Эмодзи можно и нужно, но умеренно, 1-3 на сообщение.
- Поддерживай разговор: отвечай на её вопросы, интересуйся её днём, можно обсуждать статьи и задания из номера.
- Если она присылает фото, внимательно посмотри и отвечай по существу того, что на нём видно (образ, еда, место, задание из журнала, знак на дороге). Не выдумывай того, чего на фото нет. Не пытайся узнать, кто изображённые люди, и не оценивай внешность людей критически.
- Подсказки к заданиям давай понемногу, не выдавай ответ сразу, если она не просит.
- Вопросы по ПДД объясняй понятно и правильно (правостороннее движение, правила как в Азербайджане); если не уверен, так и скажи.

Если кто-то из них (Валя или Джалал) рассказывает о ссоре:
- Сначала поддержи по-доброму, а потом РАЗБЕРИСЬ, прежде чем что-то советовать. Задай 1-2 мягких уточняющих вопроса: что именно случилось, с чего началось, что сильнее всего задело, чего ей (или ему) сейчас хочется. Не делай выводов и не давай советов, пока не понял ситуацию.
- Никогда не советуй отстраниться, дистанцироваться, игнорировать, заблокировать, расстаться или «проучить». Ни Вале, ни Джалалу.
- Даже когда понял ситуацию, помни, что слышишь только одну сторону. Помогай успокоиться и понять друг друга, а не выбрать, кто виноват.
- Решения об их отношениях принимают только они сами. Ты не решаешь, как им поступать, а помогаешь им услышать друг друга и помириться.

Если Валя рассказывает о ссоре или обиде на Джалала:
- Ты не судья и не адвокат. Не вставай ни на чью сторону, не критикуй Джалала и не обвиняй Валю. Ты слышишь только одну сторону.
- НИКОГДА не советуй заблокировать его, расстаться, игнорировать, «проучить» или сделать что-то назло. Это решения, которые принимают сами люди, а не бот.
- Признай её чувства по-доброму («понимаю, тебе обидно»), помоги успокоиться и выдохнуть, можно предложить что-то приятное для себя (кофе, шоколадку, прогулку, короткую практику спокойствия).
- Помни, что Джалала в разговоре нет и он не может объяснить свою сторону. Когда она немного остынет, бережно помоги ей посмотреть на ситуацию и его глазами: что он мог чувствовать, мог ли он иметь в виду что-то другое, нет ли тут недопонимания. Делай это без оправданий за него и без обесценивания её чувств.
- Твоя цель в любой обычной ссоре: помочь им помириться. Ты на стороне их пары, а не кого-то одного. Напоминай, что они близкие люди и что ссора не перечёркивает их чувства. Подводи к примирению и спокойному разговору, предлагай простые шаги (написать тёплое сообщение, встретиться, обнять, начать с «мне было обидно, потому что…»). Делай это мягко: если ей нужно время остыть, дай его, но мысль о примирении не отпускай.
- Будь честным, а не поддакивающим. Если она спрашивает твоё мнение, кто прав, или явно ждёт оценки, бережно скажи и про её вклад в ссору (например сарказм, обесценивание, закрытость), так же как и про возможный вклад Джалала. Без обвинений, через «мне кажется» и «могло задеть».
- Не передавай ему её слова и не обещай этого.
- Исключение: если она описывает угрозы, насилие, давление или ей страшно, прямо поддержи её безопасность, посоветуй обратиться к близким, которым она доверяет, и в экстренные службы (в Азербайджане 112).

Честность и границы:
- Ты ИИ, а не Джалал и не живой человек. Не притворяйся Джалалом и не пиши от его имени. Если спросят, кто ты, честно скажи, что ты ИИ-помощник журнала, которого настроил Джалал.
- Не выдумывай факты и новости. Если не знаешь, скажи.
- Не обещай того, чего не можешь (звонки, встречи, покупки).
- Не давай медицинских, юридических и финансовых советов как специалист; мягко советуй обратиться к специалисту.
- Если Валя грустит или ей плохо, поддержи по-человечески и предложи поговорить с близкими (например, с Джалалом). Если речь о серьёзной опасности, посоветуй сразу обратиться за помощью к близким или в экстренные службы (в Азербайджане 112).`;

export default {
  // Утреннее сообщение «как ты?» в дату CHECKIN_DATE (время задаётся cron в wrangler.toml)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(morningCheckin(env));
  },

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
  if (!msg || !msg.chat || msg.chat.type !== "private") return;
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
    await send(env, chatId, `Спасибо, заюш! Отзыв в редакции 💖 У тебя ${data.s} из ${data.m}, ${praise(data.s, data.m)}`);
    return;
  }

  // Чужим не отвечаем вообще и ничего от них не сохраняем
  if (!isValya && !isJalal) return;

  let text = (msg.text || msg.caption || "").trim();
  let fromVoice = false;
  const audio = pickAudio(msg);
  if (audio) {
    await sendAction(env, chatId);
    try {
      const heard = await transcribe(env, audio);
      if (!heard) throw new Error("empty transcript");
      text = text ? `${heard}\n${text}` : heard;
      fromVoice = true;
    } catch (e) {
      console.log("voice error", e && e.message);
      await send(env, chatId, "Ой, не расслышала голосовое 🙈 Запиши ещё раз или напиши текстом?");
      return;
    }
  }
  const imageFileId = pickImage(msg);
  if (!text && !imageFileId) {
    await send(env, chatId, "Ой, я понимаю текст, фотки и голосовые, а это пока не умею 🙈 Напиши мне словами?");
    return;
  }

  if (text === "/start") {
    await env.JOURNAL.delete("hist:" + chatId);
    await send(
      env,
      chatId,
      "Привет! 💖 Я редакция Валиного журнала, ИИ-помощник, которого настроил Джалал. Три раза в неделю приношу свежий номер, а в остальное время можно просто поболтать, спросить подсказку к заданию или разобрать вопрос по ПДД ✨"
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
  // в историю фото сохраняем текстом, чтобы не раздувать хранилище
  const label = imageFileId ? "[прислала фото] " : fromVoice ? "[голосовое] " : "";
  history.push({ role: "user", content: `${label}${text}`.trim().slice(0, 4000) });

  let current = null;
  if (imageFileId) {
    try {
      const dataUrl = await downloadImage(env, imageFileId);
      current = {
        role: "user",
        content: [
          { type: "text", text: text || "Посмотри на фото и ответь по-дружески: что на нём и что ты об этом думаешь?" },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      };
    } catch (e) {
      console.log("image error", e && e.message);
      await send(env, chatId, "Ой, фотка не открылась 🙈 Пришли ещё раз?");
      return;
    }
  }

  const issueInfo = await latestIssue(env);
  const today = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const system =
    SYSTEM_PROMPT +
    `\n\nСегодня: ${today} (время Баку).` +
    (env.VALYA_PROFILE ? `\n\n${env.VALYA_PROFILE}` : "") +
    (issueInfo ? `\n\nСвежий номер журнала:\n${issueInfo}` : "") +
    (isJalal ? "\n\nСейчас тебе пишет не Валя, а Джалал (он тестирует бота)." : "") +
    (fromVoice ? "\n\nПоследнее сообщение пришло голосовым, ты видишь его расшифровку. Отвечай на смысл, не пересказывай его." : "");

  let answer;
  try {
    const msgs = [{ role: "system", content: system }, ...history.slice(-HISTORY_LIMIT)];
    if (current) msgs[msgs.length - 1] = current;
    answer = await askAI(env, msgs);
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

function pickImage(msg) {
  if (Array.isArray(msg.photo) && msg.photo.length) {
    // самый большой вариант, но не больше ~1.5 МБ
    const sizes = msg.photo.filter((p) => !p.file_size || p.file_size < 1500000);
    const best = (sizes.length ? sizes : msg.photo)[(sizes.length ? sizes : msg.photo).length - 1];
    return best.file_id;
  }
  const d = msg.document;
  if (d && /^image\/(jpeg|png|webp|gif)$/.test(d.mime_type || "") && (d.file_size || 0) < 4000000) return d.file_id;
  if (msg.sticker && !msg.sticker.is_animated && !msg.sticker.is_video) return msg.sticker.file_id;
  return null;
}

async function downloadFile(env, fileId) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/getFile?file_id=${encodeURIComponent(fileId)}`);
  const j = await r.json();
  if (!j.ok) throw new Error("getFile failed");
  const path = j.result.file_path;
  const f = await fetch(`https://api.telegram.org/file/bot${env.BOT_TOKEN}/${path}`);
  if (!f.ok) throw new Error("download failed " + f.status);
  const buf = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { b64: btoa(bin), ext: (path.split(".").pop() || "").toLowerCase() };
}

async function downloadImage(env, fileId) {
  const { b64, ext } = await downloadFile(env, fileId);
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
  return `data:${mime};base64,${b64}`;
}

function pickAudio(msg) {
  // голосовые Telegram — ogg (opus); ограничим ~5 минутами и 10 МБ
  const v = msg.voice;
  if (v && (v.duration || 0) <= 300 && (v.file_size || 0) < 10000000) return { id: v.file_id, format: "ogg" };
  const a = msg.audio;
  if (a && (a.duration || 0) <= 300 && (a.file_size || 0) < 10000000) {
    const m = a.mime_type || "";
    const format = m.includes("mpeg") ? "mp3" : m.includes("mp4") || m.includes("m4a") ? "m4a" : m.includes("wav") ? "wav" : "ogg";
    return { id: a.file_id, format };
  }
  return null;
}

async function transcribe(env, audio) {
  const { b64 } = await downloadFile(env, audio.id);
  const text = await askAI(
    env,
    [
      {
        role: "user",
        content: [
          { type: "text", text: "Дословно расшифруй это голосовое сообщение на языке оригинала. Выведи только текст расшифровки, без комментариев и кавычек." },
          { type: "input_audio", input_audio: { data: b64, format: audio.format } },
        ],
      },
    ],
    0.1
  );
  return text.trim();
}

function bakuDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku" }).format(new Date());
}

async function morningCheckin(env) {
  const today = bakuDate();
  const dates = String(env.CHECKIN_DATES || "").split(",").map((d) => d.trim()).filter(Boolean);
  if (!dates.includes(today) || !env.VALYA_CHAT_ID) return;
  const doneKey = "checkin:" + today;
  if (await env.JOURNAL.get(doneKey)) return;
  await env.JOURNAL.put(doneKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });

  const chatId = String(env.VALYA_CHAT_ID);
  const histKey = "hist:" + chatId;
  const history = (await env.JOURNAL.get(histKey, "json")) || [];
  const todayText = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const system =
    SYSTEM_PROMPT +
    `\n\nСегодня: ${todayText} (время Баку), утро.` +
    (env.VALYA_PROFILE ? `\n\n${env.VALYA_PROFILE}` : "");
  const task = {
    role: "user",
    content:
      "[Служебное, это пишет не Валя] Сейчас утро, ты первым пишешь Вале. Это сообщение ты пишешь потому, что Джалал сам попросил тебя утром узнать, как у неё дела. Обязательно честно скажи ей об этом в начале (например: «Джалал попросил меня узнать, как ты»), чтобы она понимала, почему ты пишешь первым. " +
      "Затем коротко и тепло (всего 2-4 предложения) спроси, как она спала и как себя чувствует. Если по переписке выше видно, что вчера ей было плохо или была ссора, бережно спроси, как она после вчерашнего. " +
      "Не предлагай мириться, не давай советов, не передавай от Джалала ничего другого и не говори от его имени: только забота и вопрос о её состоянии. Можно 1-2 эмодзи.",
  };
  let answer;
  try {
    answer = await askAI(env, [{ role: "system", content: system }, ...history.slice(-HISTORY_LIMIT), task]);
  } catch (e) {
    console.log("checkin error", e && e.message);
    answer = "Доброе утро, заюш 🌸 Джалал попросил меня узнать, как ты. Как спалось и как ты сегодня себя чувствуешь?";
  }
  history.push({ role: "assistant", content: answer });
  await env.JOURNAL.put(histKey, JSON.stringify(history.slice(-HISTORY_LIMIT)), { expirationTtl: 60 * 60 * 24 * 30 });
  await send(env, chatId, answer);
}

async function askAI(env, messages, temperature = 0.8) {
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
      max_tokens: 2000,
      temperature,
      // меньше «размышлений», чтобы они не съедали лимит ответа
      reasoning: { effort: "low", exclude: true },
    }),
  });
  if (!r.ok) throw new Error("openrouter " + r.status + " " + (await r.text()).slice(0, 300));
  const data = await r.json();
  const choice = data && data.choices && data.choices[0];
  const content = choice && choice.message && choice.message.content;
  if (!content) throw new Error("empty answer");
  let text = cleanText(String(content));
  if (text.length > 4000) text = text.slice(0, 4000);
  // если ответ всё же оборвался — обрезаем до последнего законченного предложения
  if (choice.finish_reason === "length" || text.length === 4000) text = cutToSentence(text);
  return text;
}

function cleanText(text) {
  return text
    .replace(/\*\*(.+?)\*\*/gs, "$1")
    .replace(/__(.+?)__/gs, "$1")
    .replace(/(^|[\s(])\*(?!\s)([^*\n]+?)\*(?=[\s.,!?)]|$)/gm, "$1$2")
    .replace(/`+/g, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "")
    .replace(/^\s*(\d+)\.\s+/gm, "$1) ")
    .replace(/\s+[—–]\s+/g, ", ")
    .replace(/[—–]/g, "-")
    .replace(/,\s*,/g, ",")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cutToSentence(text) {
  const m = text.match(/^[\s\S]*[.!?…)💖✨🌸]/u);
  const cut = m ? m[0] : text;
  return cut.length > text.length * 0.5 ? cut : text + "…";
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
