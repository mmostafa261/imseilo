const path = require("path");
const express = require("express");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 4087;

const TELEGRAM_ENDPOINT =
  process.env.TELEGRAM_ENDPOINT ||
  "https://huntdrivers.mohammed-mostafa.com/sendTelegramMessageToM";

// View engine setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Render the birthday invitation EJS file
app.get("/", (req, res) => {
  res.render("invitation");
});

// Internal server-to-server proxy to main Telegram server (no browser CORS)
app.post("/rsvp", async (req, res) => {
  const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const guestLabel = rawName || "A guest";
  const message = `${guestLabel} is Coming!`;

  try {
    const upstreamResponse = await axios.post(
      TELEGRAM_ENDPOINT,
      { message },
      {
        headers: {
          "Content-Type": "application/json",
          // Optional: pass a shared secret if your main server verifies it
          ...(process.env.INTERNAL_API_KEY
            ? { "x-internal-key": process.env.INTERNAL_API_KEY }
            : {}),
        },
        timeout: 8000,
      }
    );

    return res.status(200).json({
      ok: true,
      guest: guestLabel,
      upstreamStatus: upstreamResponse.status,
    });
  } catch (err) {
    const status = err.response?.status || 502;
    console.error("RSVP Telegram proxy failed:", {
      message: err.message,
      status,
      data: err.response?.data,
    });

    return res.status(status >= 400 && status < 600 ? status : 502).json({
      ok: false,
      error: "Failed to notify Telegram server",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Invitation server running on http://localhost:${PORT}`);
});