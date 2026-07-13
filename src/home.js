// App Home dashboard — mission control inside Slack.
const SEV = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };
const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

function homeView(incidents) {
  const open = incidents.filter((i) => i.status !== 'resolved');
  const resolved = incidents.filter((i) => i.status === 'resolved');
  const counts = open.reduce((a, i) => ((a[i.severity] = (a[i.severity] || 0) + 1), a), {});

  const blocks = [
    { type: 'header', text: { type: 'plain_text', text: '🕊️ Aasha — Relief Operations' } },
    {
      type: 'section',
      fields: [
        { type: 'mrkdwn', text: `*Open incidents:*\n${open.length}` },
        { type: 'mrkdwn', text: `*Resolved:*\n${resolved.length} ✅` },
        { type: 'mrkdwn', text: `*Critical now:*\n${counts.critical || 0} 🔴` },
        { type: 'mrkdwn', text: `*In progress:*\n${open.filter((i) => i.status === 'in_progress').length} 🙋` },
      ],
    },
    { type: 'divider' },
  ];

  if (!open.length) {
    blocks.push({
      type: 'section',
      text: { type: 'mrkdwn', text: '_All clear — no open incidents._ ✅' },
    });
  } else {
    blocks.push({ type: 'section', text: { type: 'mrkdwn', text: '*Active incidents* (most severe first)' } });
    for (const inc of [...open].sort((a, b) => (SEV_ORDER[a.severity] ?? 9) - (SEV_ORDER[b.severity] ?? 9)).slice(0, 20)) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${SEV[inc.severity] || '⚪'} *#${inc.id} ${(inc.type || 'other').toUpperCase()}* — ${inc.location || 'location unknown'}\n${(inc.raw_text || '').slice(0, 140)}`,
        },
      });
      blocks.push({
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Status: *${inc.status.replace('_', ' ')}*${inc.assigned_to ? ` · assigned to <@${inc.assigned_to}>` : ''} · people: *${inc.people_affected ?? '?'}*`,
          },
        ],
      });
    }
  }

  blocks.push({ type: 'divider' });
  blocks.push({
    type: 'context',
    elements: [{ type: 'mrkdwn', text: `Updated <!date^${Math.floor(Date.now() / 1000)}^{time}|now> · Aasha means *hope* 🕊️ · type \`/sitrep\` in any channel for a report` }],
  });

  return { type: 'home', blocks };
}

module.exports = { homeView };
