# ODDSINTEL AI — Telegram starter

This project connects a Telegram bot to the OpenAI Responses API with live `web_search` research. It is a starter implementation, not a hosted or already-connected bot.

## 1. Create the Telegram bot
1. Open Telegram and search for the verified `@BotFather` account.
2. Send `/newbot`.
3. Set the display name to `ODDSINTEL AI`.
4. Choose an available username ending in `bot` (for example, `OddsIntelYourNameBot`).
5. Copy the token BotFather returns. Keep it secret; anyone with it can control your bot.

## 2. Create an OpenAI API key
1. Open https://platform.openai.com/api-keys
2. Sign in or create an API platform account.
3. Create a secret key and arrange API billing/credits as needed. ChatGPT subscriptions do not include API usage.

## 3. Configure and run
Requires Node.js 20+.

```bash
npm install
cp .env.example .env
```
Edit `.env` locally and set `TELEGRAM_BOT_TOKEN` and `OPENAI_API_KEY`. Never commit or send `.env` to anyone.

Start it:

```bash
npm start
```

Open your new bot in Telegram and send `/start`. During first setup, the bot replies with your numeric Telegram ID. Stop the process, put that number into `OWNER_TELEGRAM_ID` in `.env`, then restart. Send `/start` again.

## Commands
- `TODAY`
- `OVER 2.5`
- `UNDER 2.5`
- `ANALYSE`
- `TICKET 7`
- `FIXTURE: Team A vs Team B`
- `HELP`

## Hosting
The polling process must remain running. For 24/7 use, deploy to an always-on Node.js host or VPS and add the three environment variables there. This starter uses long polling, so no public webhook URL is required. Do not run multiple copies with the same bot token at the same time.

## Limitations
- Text commands only; screenshot/image analysis is not enabled in this starter.
- Conversation state is held in memory and resets on restart.
- Add persistent storage, rate limits, monitoring, retries and stronger access controls before production use.
- Betting predictions are uncertain; never represent estimates as guarantees.
