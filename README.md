# VoiceBuddy

An AI ghostwriting assistant. Speak or type an idea, answer a couple of follow-up questions, and turn the conversation into a finished piece of writing.

## Features

- **Voice or text input**, using the browser's speech recognition (Chrome and other Chromium browsers)
- **Follow-up questions** that draw out more context before anything is written
- **Six output formats:** YouTube script, tweet, LinkedIn post, essay, letter and to-do list
- **Presets:** give a writing sample and instructions for each format
- **Edit with AI:** "make it shorter", "make it more formal"
- Saved chats that you can rename and delete

## Tech stack

| Layer    | Tools                                      |
|----------|--------------------------------------------|
| Frontend | React, React Router                        |
| Backend  | Node.js, Express                           |
| Database | PostgreSQL                                 |
| Auth     | Email and password, server-side sessions   |
| AI       | Google Gemini API                          |

## Run it locally

You need Node.js 20.12 or newer, PostgreSQL, and a [Gemini API key](https://aistudio.google.com/apikey).

**1. Backend**

```bash
cd server
npm install
cp .env.example .env    # then fill in the database password, session secret and API key
npm run db:setup        # creates the database and tables
npm run dev             # http://localhost:4000
```

**2. Frontend**, in a second terminal

```bash
cd voice-buddy
npm install
npm start               # http://localhost:3000
```

The development server forwards `/api` requests to the backend.

## Production

Build the frontend, then start the server, which serves both the app and the API:

```bash
cd voice-buddy && npm install && npm run build
cd ../server && npm install && npm run db:setup && NODE_ENV=production npm start
```

Set `DATABASE_URL`, `SESSION_SECRET` and `GEMINI_API_KEY` on your host. Production mode expects HTTPS, because the session cookie is marked secure.

## Deploy to Render

1. Create a hosted PostgreSQL database, for example on [Neon](https://neon.tech), and create the tables with `npm run db:setup`.
2. In Render, choose **New > Blueprint** and select this repository. `render.yaml` holds the build settings.
3. Enter `DATABASE_URL` and `GEMINI_API_KEY` when asked. Render generates `SESSION_SECRET`.

## Deploy to Vercel

1. Create a hosted PostgreSQL database, for example on [Neon](https://neon.tech).
2. Create the tables once, from your machine, with `DATABASE_URL` in `server/.env` temporarily set to the hosted database: `cd server && npm run db:setup`
3. Import the repository into Vercel. `vercel.json` already holds the build settings, so keep the root directory as the repository root.
4. Add the environment variables `DATABASE_URL`, `SESSION_SECRET` and `GEMINI_API_KEY`, then deploy.

Rate limits are kept in memory, so on serverless hosting they apply per instance and are only a soft limit.

## Security

- Passwords are hashed with bcrypt.
- The session lives in an `httpOnly`, `SameSite=Lax` cookie.
- The Gemini key stays on the server and never reaches the browser.
- SQL queries are parameterised, and every chat lookup is limited to its owner.
- Login, sign-up and AI requests are rate limited.

Not included yet: password reset and email verification.

## Tests

```bash
cd voice-buddy && npm test
cd server && TEST_DATABASE_URL=postgres://postgres:password@localhost:5432/voicebuddy_test npm test
```

The server tests create users, so point them at a throwaway database. Without `TEST_DATABASE_URL` they are skipped.

## Project layout

```
server/       Express API, database schema, API tests
voice-buddy/  React app
```
