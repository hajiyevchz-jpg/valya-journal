"""Забирает отзывы Вали из Telegram (getUpdates) и дописывает их в feedback/feedback.json.

Telegram хранит необработанные сообщения боту около 24 часов, поэтому скрипт
запускается по расписанию каждые 6 часов. Вебхук у бота должен быть выключен.
"""
import hashlib
import json
import os
import pathlib
import sys
import urllib.parse
import urllib.request

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
VALYA = str(os.environ.get("VALYA_CHAT_ID", "")).strip()
ROOT = pathlib.Path(__file__).resolve().parent.parent
FB_FILE = ROOT / "feedback" / "feedback.json"
OFFSET_FILE = ROOT / "feedback" / "offset.txt"


def api(method, **params):
    url = f"https://api.telegram.org/bot{TOKEN}/{method}?" + urllib.parse.urlencode(params)
    with urllib.request.urlopen(url, timeout=30) as r:
        data = json.load(r)
    if not data.get("ok"):
        sys.exit(f"Telegram error: {data}")
    return data["result"]


def from_worker(url, key):
    req = urllib.request.Request(url.rstrip("/") + "/feedback", headers={"X-Key": key, "User-Agent": "valya-journal-collector/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        remote = json.load(r)
    feedback = json.loads(FB_FILE.read_text()) if FB_FILE.exists() else {"issues": {}}
    feedback["issues"].update(remote.get("issues", {}))
    FB_FILE.write_text(json.dumps(feedback, ensure_ascii=False, indent=2, sort_keys=True))
    print(f"worker feedback issues: {len(remote.get('issues', {}))}")


def main():
    worker = os.environ.get("WORKER_URL", "").strip()
    if worker:
        # у бота включён вебхук на Cloudflare Worker — отзывы хранятся там
        key = hashlib.sha256(("fb:" + TOKEN).encode()).hexdigest()[:48]
        return from_worker(worker, key)
    offset = int(OFFSET_FILE.read_text().strip() or 0) if OFFSET_FILE.exists() else 0
    feedback = json.loads(FB_FILE.read_text()) if FB_FILE.exists() else {"issues": {}}

    updates = api("getUpdates", offset=offset, timeout=0, allowed_updates=json.dumps(["message"]))
    new = 0
    for upd in updates:
        offset = max(offset, upd["update_id"] + 1)
        msg = upd.get("message") or {}
        chat_id = str((msg.get("chat") or {}).get("id", ""))
        wad = msg.get("web_app_data")
        if not wad or (VALYA and chat_id != VALYA):
            continue
        try:
            data = json.loads(wad.get("data", ""))
            issue = str(int(data["i"]))
        except (ValueError, KeyError, TypeError):
            continue
        data["received_at"] = msg.get("date")
        # последний отзыв на номер заменяет предыдущий
        feedback["issues"][issue] = data
        new += 1
        try:
            api("sendMessage", chat_id=chat_id, text="Спасибо, заюш! Отзыв в редакции 💖")
        except SystemExit:
            pass

    OFFSET_FILE.write_text(str(offset))
    FB_FILE.write_text(json.dumps(feedback, ensure_ascii=False, indent=2, sort_keys=True))
    print(f"updates: {len(updates)}, new feedback: {new}")


if __name__ == "__main__":
    main()
