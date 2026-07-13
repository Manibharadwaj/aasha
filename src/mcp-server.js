#!/usr/bin/env node
// Aasha MCP server — exposes relief-ops tools so ANY AI client
// (Claude Desktop, agents, etc.) can operate the incident system.
require('dotenv').config();
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');
const { logIncident, assignVolunteer, resolveIncident, getSitrep } = require('./tools');

const server = new McpServer({ name: 'aasha-relief-ops', version: '1.0.0' });

server.tool(
  'log_incident',
  'Log a new disaster-relief incident',
  {
    raw_text: z.string(),
    type: z.enum(['rescue', 'medical', 'food_water', 'shelter', 'other']),
    severity: z.enum(['critical', 'high', 'medium', 'low']),
    location: z.string().optional(),
    people_affected: z.number().optional(),
  },
  async (args) => {
    const inc = await logIncident(args);
    return { content: [{ type: 'text', text: JSON.stringify(inc) }] };
  }
);

server.tool(
  'assign_volunteer',
  'Assign a volunteer to an open incident',
  { incident_id: z.number(), volunteer_id: z.string() },
  async ({ incident_id, volunteer_id }) => {
    const inc = await assignVolunteer(incident_id, volunteer_id);
    return { content: [{ type: 'text', text: JSON.stringify(inc) }] };
  }
);

server.tool(
  'resolve_incident',
  'Mark an incident as resolved',
  { incident_id: z.number() },
  async ({ incident_id }) => {
    const inc = await resolveIncident(incident_id);
    return { content: [{ type: 'text', text: JSON.stringify(inc) }] };
  }
);

server.tool(
  'get_sitrep',
  'Get all open (unresolved) incidents for a situation report',
  {},
  async () => {
    const open = await getSitrep();
    return { content: [{ type: 'text', text: JSON.stringify(open) }] };
  }
);

(async () => {
  await server.connect(new StdioServerTransport());
})();
