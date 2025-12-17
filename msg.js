const fs = require("fs");
const moment = require("moment-timezone");
const {
  PREFIX,
  BOT_NAME,
  OWNER,
  RANKING_FOLDER
} = require("./config");

const rankingCache = {};
const groupsToSave = new Set();

function getDayKey() {
  return moment().tz("Asia/Colombo").format("YYYY-MM-DD");
}
function getWeekKey() {
  return moment().tz("Asia/Colombo").format("YYYY-WW");
}

/* AUTO SAVE */
setInterval(() => {
  for (const groupId of groupsToSave) {
    fs.writeFileSync(
      `${RANKING_FOLDER}/${groupId}.json`,
      JSON.stringify(rankingCache[groupId], null, 2)
    );
  }
  groupsToSave.clear();
}, 60000);

async function handleMessage(sock, msg) {
  const body =
    msg.message.conversation ||
    msg.message.extendedTextMessage?.text ||
    "";

  const isCmd = body.startsWith(PREFIX);
  const command = isCmd ? body.slice(1).split(" ")[0].toLowerCase() : "";
  const args = body.split(" ").slice(1);

  const chatId = msg.key.remoteJid;
  const finalLid = msg.key.participant || chatId;
  const isGroup = chatId.endsWith("@g.us");
  const isBotorFakeWeb = msg.key.fromMe;

  /* ================= RANKING LISTENER (YOUR CODE) ================= */
  if (isGroup && !isBotorFakeWeb) {
    try {
      const filePath = `${RANKING_FOLDER}/${chatId}.json`;

      if (!rankingCache[chatId]) {
        rankingCache[chatId] = fs.existsSync(filePath)
          ? JSON.parse(fs.readFileSync(filePath, "utf-8"))
          : {};
      }

      const rankDb = rankingCache[chatId];

      if (!rankDb[finalLid]) {
        rankDb[finalLid] = {
          global: 0,
          daily: { count: 0, dayKey: getDayKey() },
          weekly: { count: 0, weekKey: getWeekKey() }
        };
      }

      const userStats = rankDb[finalLid];
      userStats.global++;

      userStats.daily.dayKey !== getDayKey()
        ? (userStats.daily = { count: 1, dayKey: getDayKey() })
        : userStats.daily.count++;

      userStats.weekly.weekKey !== getWeekKey()
        ? (userStats.weekly = { count: 1, weekKey: getWeekKey() })
        : userStats.weekly.count++;

      groupsToSave.add(chatId);
    } catch (e) {
      console.log("Ranking Error:", e);
    }
  }

  if (!isCmd) return;

  /* ================= MENU ================= */
  if (command === "menu") {
    return sock.sendMessage(chatId, {
      image: { url: "https://i.imgur.com/5RHR6Ku.jpg" },
      caption:
        `🤖 *${BOT_NAME}*\n\n` +
        `.ranking\n.daily\n.weekly\n.myrank\n\n👑 Owner: 94778430626`,
      buttons: [
        { buttonId: ".ranking", buttonText: { displayText: "🏆 Ranking" }, type: 1 },
        { buttonId: ".myrank", buttonText: { displayText: "👤 My Rank" }, type: 1 }
      ]
    });
  }

  /* ================= WELCOME ================= */
  if (msg.message?.groupInviteMessage) {
    await sock.sendMessage(chatId, {
      text: `👋 Welcome to *${BOT_NAME}* Ranking System`
    });
  }

  /* ================= YOUR ranking / daily / weekly / myrank ================= */
  // 🔥 PASTE YOUR FULL COMMAND SWITCH CODE HERE EXACTLY AS YOU SENT
}

module.exports = { handleMessage };