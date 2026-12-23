const redis = require("../lib/redis");
const crypto = require("crypto");

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const { text, form } = req.body || {};

    if (
      typeof text !== "string" ||
      !text.trim()
    ) {
      return res.status(400).json({
        success: false,
        error: "Message is required"
      });
    }

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      throw new Error("Telegram environment variables missing");
    }
    const requestId = crypto.randomBytes(16).toString("hex");
const key = `request:${requestId}`;

await redis([
  "SET",
  key,
  JSON.stringify({
    status: "pending",
    form: form || "Website form",
    text,
    createdAt: Date.now()
  }),
  "EX",
  "86400"
]);

    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
  chat_id: chatId,

  text:
  `NEW WEBSITE SUBMISSION\n\n` +
  `Form: ${escapeHTML(form || "Website form")}\n\n` +
  `<code>${escapeHTML(text)}</code>`,

  parse_mode: "HTML",
reply_markup: {
  inline_keyboard: [
    [
      {
        text: "✅ ACCEPT",
        callback_data: `accept:${requestId}`
      },
      {
        text: "❌ REJECT",
        callback_data: `reject:${requestId}`
      }
    ]
  ]
}
  
})
      }
    );

    const result = await telegramResponse.json();

    if (!telegramResponse.ok || !result.ok) {
      console.error("Telegram error:", result);

      return res.status(502).json({
        success: false,
        error: "Telegram delivery failed"
      });
    }

    return res.status(200).json({
  success: true,
  message: "Notification delivered",
  requestId: requestId
});

  } catch (error) {
    console.error("API error:", error);

    return res.status(500).json({
      success: false,
      error: error.message||"Server notification failed"
    });
  }
};
