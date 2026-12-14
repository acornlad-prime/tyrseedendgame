const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/** Trusted panel HTML only. Keep destinations mounted and notices outside the
 * disclosure so navigation never loses an action or hides an interrupted job. */
export function compactSections(sections, label = 'More in this view', expanded = null, {mobileShortcuts = true} = {}) {
  const visible = sections.filter(row => row.visible!==false&&(typeof row.html === 'function'||typeof row.html === 'string'&&row.html.trim()));
  const ids = new Set();
  for (const row of visible) {
    if (!/^[a-z][a-z0-9-]*$/.test(row.id) || ids.has(row.id)) throw Error('Compact sections need unique stable IDs');
    ids.add(row.id);
  }
  if (!visible.length) return '';
  return `<div class="compact-sections"><nav class="compact-section-nav${mobileShortcuts ? '' : ' compact-section-nav-mobile-redundant'}" aria-label="${escape(label)}">${visible.map(row => `<button type="button" class="small-button secondary" data-scroll-target="${row.id}">${escape(row.title)}</button>`).join('')}</nav>${visible.map(row => {const key=`${row.id}-details`,lazy=typeof row.html==='function',open=!!row.open||!!expanded?.has(key),html=lazy?(!expanded||open?row.html():''):row.html;return `<section id="${row.id}" class="compact-section" data-key="${row.id}" aria-label="${escape(row.title)}" tabindex="-1"><div data-key="${row.id}-notice">${row.notice ? `<div class="compact-section-notice" role="note">${escape(row.notice)}</div>` : ''}</div><details data-key="${key}"${lazy&&expanded?` data-lazy-disclosure="${key}"`:''}${open ? ' open' : ''}><summary>${escape(row.title)}${row.count ? ` <span>· ${escape(row.count)}</span>` : ''}</summary><div class="compact-section-body">${html||((!expanded||open)?`<p class="empty-state">${escape(row.emptyMessage||'No current controls are available in this section for the selected place.')}</p>`:'')}</div></details></section>`;}).join('')}</div>`;
}

/** Only pass current jobs, installed arrangements or ongoing plans. These are
 * summaries of authoritative rows, never inferred work or new engine state. */
export function compactWorkNotice(rows = []) {
  return rows.filter(row => row && !['completed', 'cancelled'].includes(row.status)).map(row => {
    const reasons = [...new Set([row.reason, row.activeReason, row.disabledReason, row.scopeReason, row.renewalNeeded ? row.renewalReason : null].filter(Boolean))];
    const status = row.status || row.stage || (row.installed ? 'Installed' : 'Current work');
    return `${row.name || row.title || row.id || 'Current work'} · ${status}${reasons.length ? `: ${reasons.join(' · ')}` : ''}`;
  }).join('\n');
}

/** Open the destination and its ancestors before focus/scroll. Inner controls
 * retain their existing IDs, data-action payloads and native details state. */
export function revealSectionTarget(root, id) {
  const target = id && root.getElementById(id);
  if (!target) return null;
  for (let node = target; node; node = node.parentElement) if (node.tagName === 'DETAILS') node.open = true;
  const disclosure = target.tagName === 'DETAILS' ? target : target.querySelector(':scope > details');
  if (disclosure) disclosure.open = true;
  target.scrollIntoView({behavior:'instant',block:'start'});
  target.tabIndex = -1;
  target.focus({preventScroll:true});
  return target;
}

/** Actual rendered heights include font scaling, wrapping, and mobile tabs.
 * refresh also handles DOM patch replacement and runs before deep-link scroll. */
export function bindPersistentShell(root, windowRef, {onMeasure} = {}) {
  let shell = null, sidebar = null;
  const style = root.documentElement.style;
  const measure = reason => {
    const started=onMeasure?performance.now():0;
    const shellHeight = Math.ceil(shell?.getBoundingClientRect().height || 0);
    const navigationHeight = windowRef.matchMedia('(max-width: 760px)').matches ? Math.ceil(sidebar?.getBoundingClientRect().height || 0) : 0;
    for (const [key, value] of [['--status-shell-height', shellHeight], ['--sticky-ui-height', shellHeight + navigationHeight]]) {
      const next = `${value}px`;
      if (style.getPropertyValue(key) !== next) style.setProperty(key, next);
    }
    onMeasure?.(performance.now()-started,reason);
  };
  const observer = windowRef.ResizeObserver ? new windowRef.ResizeObserver(()=>measure('resize-observer')) : null;
  const resized=()=>measure('window-resize');
  windowRef.addEventListener('resize', resized);
  return {
    refresh() {
      const nextShell = root.querySelector('.status-shell'), nextSidebar = root.querySelector('.sidebar');
      if (nextShell !== shell || nextSidebar !== sidebar) {
        observer?.disconnect(); shell = nextShell; sidebar = nextSidebar;
        if (shell) observer?.observe(shell);
        if (sidebar) observer?.observe(sidebar);
        measure('rebind');
      } else if (!observer) {
        // ResizeObserver reports actual shell size changes. Do not force a
        // synchronous whole-page layout after every unrelated workspace patch.
        measure('fallback');
      }
    },
    destroy() { observer?.disconnect(); windowRef.removeEventListener('resize', resized); }
  };
}
