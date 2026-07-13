# Aasha — AI Relief-Operations Agent for Slack

**Track: Slack Agent for Good** · Built for the Slack Agent Builder Challenge

> *Aasha means hope.*

## Inspiration

During the 2024 Bengaluru floods, NGO volunteer groups coordinated through chat
— and drowned in it. Hundreds of messages an hour: people trapped, insulin
needed, boats offered, roads blocked. Critical calls for help scrolled past
unseen. Coordinators didn't lack compassion; they lacked attention. In a
disaster, attention is the scarcest resource. Aasha gives it back.

## What it does

Aasha is an AI relief-operations agent that lives inside Slack — because in a
crisis, nobody installs a new app; responders coordinate where they already are.

1. **Auto-triage** — Aasha reads every message in relief channels. When someone
   cries for help in plain, messy language ("HELP grandmother trapped near
   koramangala, diabetic, water chest high!!"), the AI extracts type, severity,
   location, people affected, and needs — and posts a structured incident card
   in-thread within seconds. The AI is an invisible form-filler: victims never
   fill a form, coordinators always get structured data.
2. **One-click response** — every card has "🙋 I can help" / "✅ Resolved"
   buttons. Cards update in place (unassigned → in progress → resolved), so
   there are no duplicate rescues and no "is anyone on this?"
3. **Auto-escalation** — life-threatening incidents (trapped, drowning, medical
   emergencies) trigger an instant DM to the coordinator with a jump-link.
   Critical calls can never scroll away again.
4. **`/sitrep`** — one command generates a live situation report from the real
   database: everything open, sorted by severity, ending with the single most
   urgent unmet need. Written by the AI in seconds; a human would need an hour.
5. **App Home mission control** — a live ops dashboard inside Slack itself:
   open/critical/in-progress/resolved counts and the active incident list.
6. **MCP server** — all four operations (log_incident, assign_volunteer,
   resolve_incident, get_sitrep) are exposed via the Model Context Protocol, so
   any AI agent ecosystem can plug into the same relief operation.

## Demo

🎬 **[Watch the demo video](docs/demo.mp4)** (2½ minutes)

**Auto-triage** — a panicked plain-language message becomes a structured incident card, in-thread, in seconds:

![Incident card](docs/incident-card.png)

**`/sitrep`** — a live situation report written from the real database:

![Situation report](docs/sitrep.png)

**App Home** — mission control inside Slack:

![App Home dashboard](docs/app-home.png)

## Architecture

```
                    ┌─────────────────────────────────────────────┐
                    │              SLACK WORKSPACE                │
                    │  #relief-ops channel · DMs · App Home tab   │
                    └───────────────┬─────────────────────────────┘
                        messages ↓  ↑ cards / DMs / sitreps / home view
                    ┌───────────────┴─────────────────────────────┐
                    │      AASHA AGENT (Node.js + Bolt,           │
                    │             Socket Mode)                    │
                    │                                             │
                    │  brain.js ──── LLM classification &         │
                    │                sitrep generation (GLM)      │
                    │  cards.js ──── Block Kit UI (cards, home)   │
                    │  tools.js ──── incident operations          │
                    │  mcp-server.js─ same tools via MCP (stdio)  │
                    └───────────────┬─────────────────────────────┘
                                    ↓  ↑
                    ┌───────────────┴─────────────────────────────┐
                    │        SUPABASE (Postgres)                  │
                    │  incidents · volunteers · assignments       │
                    └─────────────────────────────────────────────┘
```

- **Slack Bolt (Socket Mode)** — listens to messages, serves buttons, slash
  command, and App Home.
- **LLM brain** — every message is classified into strict JSON
  (is_incident/type/severity/location/people/needs); non-incidents (chatter,
  questions) are silently ignored. The same brain writes `/sitrep` reports from
  live incident JSON.
- **Supabase (Postgres)** — the shared operational state: incidents,
  volunteers, assignments.
- **MCP server** — a stdio Model Context Protocol server wrapping the same
  tools the Slack agent uses, verified with a real MCP client.

## Setup

### 1. Slack app

Create an app at [api.slack.com/apps](https://api.slack.com/apps) and configure:

- **Socket Mode**: enable, create an app-level token with `connections:write` (`xapp-...`).
- **Bot token scopes**: `chat:write`, `channels:history`, `channels:read`,
  `channels:join`, `reactions:write`, `im:write`, `commands`, `users:read`.
- **Event subscriptions**: subscribe to bot events `message.channels` and
  `app_home_opened`.
- **Slash command**: `/sitrep`.
- **App Home**: enable the Home tab.
- Install to your workspace and grab the bot token (`xoxb-...`).

### 2. Supabase

Create a project at [supabase.com](https://supabase.com) and run
`supabase/schema.sql` in the SQL editor to create the `incidents`,
`volunteers`, and `assignments` tables.

### 3. Run

```bash
git clone <this repo> && cd aasha
npm install
```

Create a `.env` file with:

```
SLACK_BOT_TOKEN=xoxb-...
SLACK_APP_TOKEN=xapp-...
SLACK_SIGNING_SECRET=...
GLM_API_KEY=...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=...
COORDINATOR_SLACK_ID=U...   # who receives critical-incident DMs
```

```bash
npm start   # "⚡ Aasha is online (Socket Mode)" = ready
```

Invite the bot to your relief channel (`/invite @Aasha`) and post a message
like *"URGENT: flood near the river bridge, 30 people stranded, need boats"* —
an incident card appears in-thread within seconds.

### 4. MCP server (optional)

```bash
node src/mcp-server.js
```

Exposes `log_incident`, `assign_volunteer`, `resolve_incident`, and
`get_sitrep` over stdio to any MCP-compatible client.

## What's next for Aasha

Cross-message memory (follow-ups update incidents instead of creating new
ones), volunteer skill matching (auto-DM the nearest doctor/boat owner),
multi-language triage (Kannada, Hindi, Tamil), and a WhatsApp bridge for
victims — coordination stays in Slack, intake widens.

## Built with

`node.js` · `slack-bolt` · `block-kit` · `model-context-protocol` · `supabase`
· `postgresql` · `glm-5.1` · `socket-mode`
