const redis = require("../lib/redis");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const id = req.query.id;

    if (!/^[a-f0-9]{32}$/.test(id || "")) {
      return res.status(400).json({ error: "Invalid request ID" });
    }

    const saved = await redis(["GET", `request:${id}`]);

    if (!saved) {
      return res.status(404).json({ error: "Request not found" });
    }

    const record = JSON.parse(saved);

    return res.status(200).json({
      status: record.status
    });

  } catch (error) {
    console.error("Status API error:", error);
    return res.status(500).json({ error: "Unable to check status" });
  }
};
