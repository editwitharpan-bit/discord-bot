// bot.js
require('dotenv').config();
const { Client, GatewayIntentBits, Events } = require('discord.js');
const { addTime, getLeaderboard } = require('./database');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ]
});

// In-memory map: userId → { joinTime, username }
const activeSessions = new Map();

const STUDY_CHANNEL_NAME = process.env.STUDY_CHANNEL_NAME || 'Study Room';

// ─── Voice State Event ───────────────────────────────────────────
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  const userId = newState.member.id;
  const username = newState.member.displayName;

  const joinedStudy = newState.channel?.name === STUDY_CHANNEL_NAME;
  const leftStudy = oldState.channel?.name === STUDY_CHANNEL_NAME;

  // User JOINED the study room
  if (joinedStudy && !leftStudy) {
    activeSessions.set(userId, { joinTime: Date.now(), username });
    console.log(`📚 ${username} started studying`);
  }

  // User LEFT the study room
  if (leftStudy && !joinedStudy) {
    const session = activeSessions.get(userId);
    if (session) {
      const secondsStudied = Math.floor((Date.now() - session.joinTime) / 1000);
      addTime(userId, username, secondsStudied);
      activeSessions.delete(userId);
      console.log(`✅ ${username} studied for ${secondsStudied}s`);
    }
  }
});

// ─── Leaderboard Command ─────────────────────────────────────────
client.on(Events.MessageCreate, (message) => {
  if (message.author.bot) return;

  if (message.content === '!leaderboard') {
    const top = getLeaderboard(10);

    if (top.length === 0) {
      return message.reply("No study sessions recorded yet. Get to work! 📖");
    }

    const rows = top.map((entry, i) => {
      const hours = Math.floor(entry.total_seconds / 3600);
      const mins = Math.floor((entry.total_seconds % 3600) / 60);
      const medal = ['🥇','🥈','🥉'][i] || `${i + 1}.`;
      return `${medal} **${entry.username}** — ${hours}h ${mins}m`;
    });

    message.reply(`📊 **Study Leaderboard**\n\n${rows.join('\n')}`);
  }
});

// ─── Bot Ready ───────────────────────────────────────────────────
client.once(Events.ClientReady, () => {
  console.log(`🤖 Bot is online as ${client.user.tag}`);
});

client.login(process.env.BOT_TOKEN);