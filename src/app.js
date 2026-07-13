require('dotenv').config();
const { App } = require('@slack/bolt');
const { classifyMessage, writeSitrep } = require('./brain');
const { logIncident, assignVolunteer, resolveIncident, getSitrep } = require('./tools');
const { incidentCard, sitrepBlocks } = require('./cards');

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
});

let BOT_USER_ID = null;

// ── Feature 1: auto-triage ──────────────────────────────────
app.message(async ({ message, say, client }) => {
  if (message.subtype) return;
  // ignore only Aasha's own messages (loop guard), not all app-posted ones
  if (!message.user || message.user === BOT_USER_ID) return;

  const result = await classifyMessage(message.text);
  if (!result || !result.is_incident) return;

  const incident = await logIncident({
    raw_text: message.text,
    type: result.type,
    severity: result.severity,
    location: result.location,
    people_affected: result.people_affected,
    needs: result.needs,
    slack_ts: message.ts,
    channel: message.channel,
    reporter: message.user,
  });

  const posted = await say({
    thread_ts: message.ts,
    blocks: incidentCard(incident),
    text: `Incident: ${result.type} at ${result.location || 'unknown'}`,
  });

  // ── Feature 4: auto-escalation for critical incidents ─────
  if (result.severity === 'critical') {
    const coordinator = process.env.COORDINATOR_SLACK_ID;
    if (coordinator) {
      try {
        await client.chat.postMessage({
          channel: coordinator,
          text: `🚨 *CRITICAL* incident #${incident.id}: ${result.summary || message.text}\nLocation: ${result.location || 'unknown'} — <https://slack.com/archives/${message.channel}/p${message.ts.replace('.', '')}|jump to message>`,
        });
        console.log(`escalated incident ${incident.id} to coordinator`);
      } catch (e) {
        console.error('escalation DM failed:', e.message);
      }
    }
    await client.reactions.add({ channel: message.channel, timestamp: message.ts, name: 'rotating_light' })
      .catch(() => {});
  }

  // remember card location so buttons can update it in-place
  incident._card = { channel: posted.channel, ts: posted.ts };
});

// ── Feature 2: one-click accept / resolve ───────────────────
app.action('accept_incident', async ({ ack, body, client, action, respond }) => {
  await ack();
  console.log(`accept clicked: incident ${action.value} by ${body.user.id}`);
  try {
    const { getIncident } = require('./tools');
    const current = await getIncident(action.value);
    if (current.status !== 'unassigned') {
      await respond({
        response_type: 'ephemeral',
        replace_original: false,
        text: `Incident #${current.id} is already *${current.status.replace('_', ' ')}*${current.assigned_to ? ` (assigned to <@${current.assigned_to}>)` : ''}.`,
      });
      return;
    }
    const inc = await assignVolunteer(action.value, body.user.id);
    await client.chat.update({
      channel: body.channel.id,
      ts: body.message.ts,
      blocks: incidentCard(inc),
      text: `Incident ${inc.id} accepted by <@${body.user.id}>`,
    });
    await client.chat.postMessage({
      channel: body.channel.id,
      thread_ts: body.message.thread_ts || body.message.ts,
      text: `🙋 <@${body.user.id}> is on it — incident #${inc.id} is now *in progress*.`,
    });
  } catch (e) {
    console.error('accept failed:', e.message);
  }
});

app.action('resolve_incident', async ({ ack, body, client, action }) => {
  await ack();
  console.log(`resolve clicked: incident ${action.value} by ${body.user.id}`);
  try {
    const inc = await resolveIncident(action.value);
    await client.chat.update({
      channel: body.channel.id,
      ts: body.message.ts,
      blocks: incidentCard(inc),
      text: `Incident ${inc.id} resolved`,
    });
    await client.chat.postMessage({
      channel: body.channel.id,
      thread_ts: body.message.thread_ts || body.message.ts,
      text: `✅ Incident #${inc.id} marked *resolved* by <@${body.user.id}>. Great work.`,
    });
  } catch (e) {
    console.error('resolve failed:', e.message);
  }
});

// ── Feature 3: /sitrep ──────────────────────────────────────
app.command('/sitrep', async ({ ack, respond }) => {
  await ack();
  const open = await getSitrep();
  const summary = await writeSitrep(open);
  await respond({
    response_type: 'in_channel',
    blocks: sitrepBlocks(open, summary),
    text: summary,
  });
});

// ── App Home: live ops dashboard ───────────────────────────
const { homeView } = require('./home');
const { getAllIncidents } = require('./tools');

async function publishHome(client, userId) {
  try {
    const incidents = await getAllIncidents();
    await client.views.publish({ user_id: userId, view: homeView(incidents) });
  } catch (e) {
    console.error('home publish failed:', e.message);
  }
}

app.event('app_home_opened', async ({ event, client }) => {
  if (event.tab !== 'home') return;
  console.log('app home opened by', event.user);
  await publishHome(client, event.user);
});

(async () => {
  const auth = await app.client.auth.test({ token: process.env.SLACK_BOT_TOKEN });
  BOT_USER_ID = auth.user_id;
  await app.start();
  console.log('⚡ Aasha is online (Socket Mode) as', BOT_USER_ID);
})();
