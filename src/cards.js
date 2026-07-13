// Block Kit UI — the "React components" of Slack.
const SEV = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };

function incidentCard(inc) {
  const blocks = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `${SEV[inc.severity] || '⚪'} *${(inc.type || 'incident').toUpperCase()}* — ${inc.location || 'location unknown'}\n${inc.raw_text}`,
      },
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Severity: *${inc.severity}* · People: *${inc.people_affected ?? '?'}* · Status: *${inc.status}*`,
        },
      ],
    },
  ];
  if (inc.status !== 'resolved') {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: { type: 'plain_text', text: '🙋 I can help' },
          style: 'primary',
          action_id: 'accept_incident',
          value: String(inc.id),
        },
        {
          type: 'button',
          text: { type: 'plain_text', text: '✅ Resolved' },
          action_id: 'resolve_incident',
          value: String(inc.id),
        },
      ],
    });
  }
  return blocks;
}

function sitrepBlocks(incidents, summary) {
  const counts = incidents.reduce((a, i) => ((a[i.severity] = (a[i.severity] || 0) + 1), a), {});
  return [
    { type: 'header', text: { type: 'plain_text', text: '📋 Situation Report' } },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Open: *${incidents.length}* — 🔴 ${counts.critical || 0} critical · 🟠 ${counts.high || 0} high · 🟡 ${counts.medium || 0} medium · 🟢 ${counts.low || 0} low`,
        },
      ],
    },
    { type: 'section', text: { type: 'mrkdwn', text: summary } },
  ];
}

module.exports = { incidentCard, sitrepBlocks };
