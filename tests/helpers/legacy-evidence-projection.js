/** Synthetic fixture projection, never an authentic historical save.
 * Remove evidence fields introduced in schema16 before exercising an older
 * migration. Each caller remains responsible for its other versioned fields.
 */
export function projectPre16Evidence(s) {
  if (!(s.version < 16)) throw new Error('This fixture projection requires a pre16 schema.');
  if (s.sibling?.version !== 4) delete s.sibling.agenda;
  s.institutions.version = 1;
  for (const observation of s.institutions.observations) {
    delete observation.capabilities;
    delete observation.capabilitySeenAt;
  }
  if (s.version < 13) delete s.campaign.revelation;
  else {
    s.campaign.revelation.version = 1;
    delete s.campaign.revelation.response;
  }
  return s;
}
