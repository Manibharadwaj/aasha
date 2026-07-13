// Data layer — these same functions get exposed as MCP tools.
const { createClient } = require('@supabase/supabase-js');

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function logIncident(fields) {
  const { data, error } = await db
    .from('incidents')
    .insert({ ...fields, status: 'unassigned' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function assignVolunteer(incidentId, slackUserId) {
  const { data, error } = await db
    .from('incidents')
    .update({ status: 'in_progress', assigned_to: slackUserId })
    .eq('id', incidentId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getSitrep() {
  const { data, error } = await db
    .from('incidents')
    .select('*')
    .neq('status', 'resolved')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

async function getIncident(incidentId) {
  const { data, error } = await db
    .from('incidents')
    .select('*')
    .eq('id', incidentId)
    .single();
  if (error) throw error;
  return data;
}

async function resolveIncident(incidentId) {
  const { data, error } = await db
    .from('incidents')
    .update({ status: 'resolved' })
    .eq('id', incidentId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getAllIncidents() {
  const { data, error } = await db
    .from('incidents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

module.exports = { logIncident, assignVolunteer, getIncident, resolveIncident, getSitrep, getAllIncidents };
