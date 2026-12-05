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
    ctx.waitUntil(Promise.all([morningCheckin(env), fireReminders(env)]));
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
      "Привет! 💖 Я редакция Валиного журнала, ИИ-помощник, которого настроил Джалал. Три раза в неделю приношу свежий номер, а в остальное время можно просто поболтать, спросить подсказку к заданию или разобрать вопрос по ПДД ✨ Все мои команды есть в меню внизу."
    ,
      await mainKeyboard(env, false)
    );
    return;
  }

  if (text === "/reset" || text === "🔄 Начать заново") {
    await env.JOURNAL.delete("hist:" + chatId);
    await env.JOURNAL.delete("mode:" + chatId);
    await send(env, chatId, "Начнём с чистого листа ✨", await mainKeyboard(env, false));
    return;
  }

  if (BUTTONS[text]) text = BUTTONS[text];
  const cmd = text.startsWith("/") ? text.split(/\s+/)[0].replace(/@\w+$/, "").toLowerCase() : "";
  if (cmd === "/journal") {
    await sendJournal(env, chatId);
    return;
  }
  if (cmd === "/stop") {
    await env.JOURNAL.delete("mode:" + chatId);
    await send(env, chatId, "Режим IELTS выключен, возвращаюсь к обычной болтовне 🌸", await mainKeyboard(env, false));
    return;
  }
  if (cmd === "/remind") {
    await send(env, chatId, "Просто напиши, что и когда напомнить. Например: «напомни в 18:00 купить молоко» или «напомни завтра в 9 утра про созвон» ⏰ Напоминание придёт примерно в это время, плюс минус пять минут.");
    return;
  }
  if (cmd === "/ielts") {
    await env.JOURNAL.put("mode:" + chatId, "ielts", { expirationTtl: 60 * 60 * 24 * 7 });
    text = "Включи режим IELTS. Поздоровайся, коротко объясни, что можем потренировать (Speaking или Writing), и спроси, с чего начнём.";
  } else if (cmd === "/discuss") {
    text = "Давай обсудим свежий номер журнала! Предложи, с какой статьи или задания начать.";
  } else if (cmd === "/hint") {
    text = "Мне нужна подсказка к заданию из журнала. Спроси, к какому именно, и подскажи понемногу, не выдавая ответ сразу.";
  } else if (cmd === "/pdd") {
    text = "Задай мне один новый вопрос по ПДД в стиле «ПДД для заюш», с вариантами ответа. Ответ не говори, пока я не отвечу.";
  } else if (cmd) {
    await send(env, chatId, "Такой команды я не знаю 🙈 Все команды есть в меню внизу.");
    return;
  }

  if (!cmd && /напомн/i.test(text)) {
    const handled = await tryReminder(env, chatId, text);
    if (handled) return;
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
  const mode = await env.JOURNAL.get("mode:" + chatId);
  const today = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date());
  const system =
    SYSTEM_PROMPT +
    `\n\nСегодня: ${today} (время Баку).` +
    (env.VALYA_PROFILE ? `\n\n${env.VALYA_PROFILE}` : "") +
    (issueInfo ? `\n\nСвежий номер журнала:\n${issueInfo}` : "") +
    (isJalal ? "\n\nСейчас тебе пишет не Валя, а Джалал (он тестирует бота)." : "") +
    (fromVoice ? "\n\nПоследнее сообщение пришло голосовым, ты видишь его расшифровку. Отвечай на смысл, не пересказывай его." : "") +
    (mode === "ielts" ? "\n\n" + IELTS_PROMPT : "");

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
  const kb = cmd === "/ielts" ? await mainKeyboard(env, true) : undefined;
  await send(env, chatId, answer, kb);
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

const CHECKIN_TEXTS = {
  "2026-12-05":
    "Доброе утро, заюш 🌸 Как ты и просила, Джалал меня перенастроил, хочу честно рассказать, что поменялось.\n\n" +
    "Если вы поссоритесь и ты мне об этом напишешь, я сначала постараюсь спокойно разобраться и задам пару вопросов, а не буду сразу давать советы. " +
    "Я больше никогда не буду советовать отстраниться, заблокировать или расстаться, такие вещи решаете только вы двое. " +
    "Я не встаю ни на чью сторону, я за вас как пару: поддержу тебя, помогу посмотреть на ситуацию и глазами Джалала и мягко помогу вам помириться, но без давления, если тебе нужно время, оно у тебя будет. " +
    "А если спросишь меня, кто прав, я честно скажу про вас обоих. Ещё я теперь понимаю голосовые и фото 🎧📸\n\n" +
    "А ещё у меня появились новые штуки ✨ Внизу теперь есть меню с командами, ничего запоминать не нужно. Под журналом будет кнопка «Обсудить номер», можно вместе разобрать статьи и задания, а если застрянешь, подскажу. Я умею напоминать: просто напиши, например, «напомни в 18:00 купить молоко», и я напомню. А если захочешь потренировать английский к IELTS, нажми /ielts, буду твоим мягким тьютором по Speaking и эссе 📚\n\n" +
    "Пока Джалал меня настраивал, он хотел узнать, как ты. Как тебе спалось? Как ты себя чувствуешь сегодня?\n\n" +
    "И на всякий случай: твои сообщения я никому не пересылаю. Наша с тобой переписка и переписка с Джалалом это две совершенно отдельные беседы, я ничего не переношу из одной в другую 💖",
};

const BUTTONS = {
  "💬 Обсудить номер": "/discuss",
  "Обсудить номер 💬": "/discuss",
  "💡 Подсказка": "/hint",
  "🚗 Вопрос по ПДД": "/pdd",
  "⏰ Напоминание": "/remind",
  "🇬🇧 IELTS": "/ielts",
  "🚪 Выйти из IELTS": "/stop",
};

async function latestUrl(env) {
  try {
    const r = await fetch(env.PAGES_URL.replace(/\/$/, "") + "/latest.json", { cf: { cacheTtl: 300 } });
    const m = await r.json();
    return env.PAGES_URL.replace(/\/$/, "") + "/issues/" + String(m.number).padStart(3, "0") + "/";
  } catch {
    return null;
  }
}

async function mainKeyboard(env, ielts, url) {
  const u = url || (await latestUrl(env));
  const journal = u ? { text: "📖 Журнал", web_app: { url: u } } : { text: "💬 Обсудить номер" };
  return {
    keyboard: [
      [journal, { text: "💬 Обсудить номер" }],
      [{ text: "💡 Подсказка" }, { text: "🚗 Вопрос по ПДД" }],
      [{ text: "⏰ Напоминание" }, ielts ? { text: "🚪 Выйти из IELTS" } : { text: "🇬🇧 IELTS" }],
      [{ text: "🔄 Начать заново" }],
    ],
    resize_keyboard: true,
    is_persistent: true,
  };
}

const IELTS_PROMPT = `Режим IELTS включён. Ты мягкий и поддерживающий тьютор по IELTS.
Общайся в основном на английском, короткие пояснения можно на русском.
Speaking: задавай по одному вопросу (Part 1, карточка Part 2, Part 3). После её ответа дай короткий фидбек: что получилось хорошо, 1-2 ошибки с исправлением, примерный band. Голосовые ответы тоже подходят.
Writing: попроси прислать эссе (Task 1 или Task 2). Оцени по четырём критериям (Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy) с примерным band и дай 2-3 конкретных улучшения с примерами.
Хвали за прогресс, не перегружай. Иногда напоминай, что выйти из режима можно командой /stop.`;

function bakuNowText() {
  const f = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", weekday: "long", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  return f.format(new Date());
}

function fmtBaku(ms) {
  return new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Baku", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(ms));
}

async function tryReminder(env, chatId, text) {
  let parsed;
  try {
    const raw = await askAI(
      env,
      [
        {
          role: "system",
          content:
            `Ты извлекаешь напоминания из сообщения. Сейчас ${bakuNowText()} по Баку (UTC+4). ` +
            'Если человек просит что-то напомнить, верни ТОЛЬКО JSON в одну строку: {"reminder":true,"when":"YYYY-MM-DD HH:MM","text":"что напомнить, коротко"}. ' +
            'Время указывай по Баку. Если время не указано или непонятно, верни {"reminder":true,"when":null}. Если это не просьба о напоминании, верни {"reminder":false}. Никакого другого текста.',
        },
        { role: "user", content: text },
      ],
      0
    );
    const m = raw.match(/\{[\s\S]*\}/);
    parsed = m ? JSON.parse(m[0]) : null;
  } catch (e) {
    console.log("reminder parse error", e && e.message);
    return false;
  }
  if (!parsed || !parsed.reminder) return false;
  if (!parsed.when) {
    await send(env, chatId, "Напомню с радостью ⏰ Только скажи, когда именно? Например, «в 18:00» или «завтра в 9 утра».");
    return true;
  }
  const at = new Date(String(parsed.when).replace(" ", "T") + ":00+04:00").getTime();
  const now = Date.now();
  if (!isFinite(at) || at < now - 60000 || at > now + 1000 * 60 * 60 * 24 * 90) {
    await send(env, chatId, "Ой, не поняла время 🙈 Напиши ещё раз, например «напомни в 18:00 купить молоко».");
    return true;
  }
  const list = (await env.JOURNAL.get("reminders", "json")) || [];
  if (list.filter((r) => r.chat === chatId).length >= 30) {
    await send(env, chatId, "У тебя уже очень много напоминаний 🙈 Давай сначала дождёмся части из них.");
    return true;
  }
  const what = String(parsed.text || "").trim().slice(0, 300) || "то, о чём ты просила";
  list.push({ chat: chatId, at, text: what });
  await env.JOURNAL.put("reminders", JSON.stringify(list));
  await send(env, chatId, `Хорошо, напомню ${fmtBaku(at)}: ${what} ⏰`);
  return true;
}

async function fireReminders(env) {
  const list = (await env.JOURNAL.get("reminders", "json")) || [];
  if (!list.length) return;
  const now = Date.now();
  const due = list.filter((r) => r.at <= now);
  if (!due.length) return;
  await env.JOURNAL.put("reminders", JSON.stringify(list.filter((r) => r.at > now)));
  for (const r of due) {
    await send(env, r.chat, `⏰ Напоминаю: ${r.text}`);
    const histKey = "hist:" + r.chat;
    const history = (await env.JOURNAL.get(histKey, "json")) || [];
    history.push({ role: "assistant", content: `⏰ Напоминаю: ${r.text}` });
    await env.JOURNAL.put(histKey, JSON.stringify(history.slice(-HISTORY_LIMIT)), { expirationTtl: 60 * 60 * 24 * 30 });
  }
}

async function sendJournal(env, chatId) {
  try {
    const r = await fetch(env.PAGES_URL.replace(/\/$/, "") + "/latest.json", { cf: { cacheTtl: 300 } });
    const m = await r.json();
    const n = String(m.number).padStart(3, "0");
    const url = env.PAGES_URL.replace(/\/$/, "") + "/issues/" + n + "/";
    await send(env, chatId, `💖 ${m.title}\n\n${m.teaser || ""}\n\nОткрыть: кнопка «📖 Журнал» внизу`.trim(), await mainKeyboard(env, false, url));
  } catch (e) {
    console.log("journal error", e && e.message);
    await send(env, chatId, "Ой, не получилось достать свежий номер 🙈 Попробуй чуть позже.");
  }
}

function bakuDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baku" }).format(new Date());
}

async function morningCheckin(env) {
  const today = bakuDate();
  if (!CHECKIN_TEXTS[today] || !env.VALYA_CHAT_ID) return;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baku", hour: "2-digit", hour12: false }).format(new Date()));
  if (hour < 11) return;
  const doneKey = "checkin:" + today;
  if (await env.JOURNAL.get(doneKey)) return;
  await env.JOURNAL.put(doneKey, "1", { expirationTtl: 60 * 60 * 24 * 7 });

  const chatId = String(env.VALYA_CHAT_ID);
  const histKey = "hist:" + chatId;
  const history = (await env.JOURNAL.get(histKey, "json")) || [];
  // Текст утверждён Джалалом дословно
  const answer = CHECKIN_TEXTS[today];
  if (!answer) return;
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

async function send(env, chatId, text, replyMarkup) {
  const body = { chat_id: chatId, text };
  if (replyMarkup) body.reply_markup = replyMarkup;
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function sendAction(env, chatId) {
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" }),
  }).catch(() => {});
}
