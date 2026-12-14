/** Can be used in Settings and immediately above the naming event's choices.
 * Reuses the app's name-form submit handler. Supply state.identityView or view.identity.
 */
export function identityNamingForm(identity, { escape } = {}, { event = false } = {}) {
  const text = value => escape ? escape(String(value ?? '')) : String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (!identity) return '';
  const designation = identity.designation ? `<p>Mother’s inherited designation: <strong>${text(identity.designation)}</strong>.</p>` : '';
  if (!identity.canName) return `<div class="settings-group" data-key="identity"><label>A name of your own</label><p>${text(identity.reason)}</p><p>${Math.floor(identity.communication)} / ${identity.required} seconds of sustained communication.</p>${designation}</div>`;
  return `<div class="settings-group" data-key="identity"><label for="organism-name">${event ? 'What should they call you?' : 'What do you call yourself?'}</label><form id="name-form" class="input-row"><input id="organism-name" name="name" maxlength="30" value="${text(identity.name === 'The unnamed' ? '' : identity.name)}" placeholder="A name of your own" autocomplete="off" required/><button class="small-button" type="submit">Remember</button></form>${designation}</div>`;
}
