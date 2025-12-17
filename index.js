const {
  default: makeWASocket,
  useMultiFileAuthState
} = require("baileys");
const express = require("express");
const pino = require("pino");
const { PORT } = require("./config");
const { handleMessage } = require("./msg");

const app = express();
app.use(express.static("public"));

app.listen(PORT, () => {
  console.log("🌍 Pair Website Running on PORT:", PORT);
});

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("./auth");

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    logger: pino({ level: "silent" })
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;
    await handleMessage(sock, msg);
  });
}

startBot();