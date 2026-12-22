const redis = require("../lib/redis");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).end();
  }

  try {
    const secret = req.headers["x-telegram-bot-api-secret-token"];

    if (
      !secret ||
      secret !== process.env.TELEGRAM_WEBHOOK_SECRET
    ) {
      return res.status(401).end();
    }

    const callback = req.body?.callback_query;

    if (!callback) {
      return res.status(200).json({ ok: true });
    }

    const chatId = String(callback.message?.chat?.id);

    if (chatId !== String(process.env.TELEGRAM_CHAT_ID)) {
      return res.status(403).end();
    }

    const [action, id] = (callback.data || "").split(":");

    if (
      !["accept", "reject"].includes(action) ||
      !/^[a-f0-9]{32}$/.test(id || "")
    ) {
      return res.status(400).end();
    }

    const key = `request:${id}`;

    const saved = await redis(["GET", key]);

    if (!saved) {
      return res.status(404).json({ ok: false });
    }

    const record = JSON.parse(saved);

    if (record.status !== "pending") {
      return res.status(200).json({ ok: true });
    }

    const newStatus =
      action === "accept" ? "accepted" : "rejected";

    await redis([
      "SET",
      key,
      JSON.stringify({
        ...record,
        status: newStatus,
        decidedAt: Date.now()
      }),
      "EX",
      "86400"
    ]);

    const token = process.env.TELEGRAM_BOT_TOKEN;

    await fetch(
      `https://api.telegram.org/bot${token}/answerCallbackQuery`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callback_query_id: callback.id,
          text: newStatus === "accepted"
            ? "Request accepted"
            : "Request rejected"
        })
      }
    );

    await fetch(
      `https://api.telegram.org/bot${token}/editMessageReplyMarkup`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: callback.message.chat.id,
          message_id: callback.message.message_id,
          reply_markup: { inline_keyboard: [] }
        })
      }
    );

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ ok: false });
  }
};
