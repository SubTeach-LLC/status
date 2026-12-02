import { escapeHtml, formatMinutes, formatMoment, formatWindow } from './format.js';

const SHOWN = 5;

/** Builds the past-incidents list: outages and finished maintenance, newest first. `outages` is null when GitHub didn't answer. */
export function incidentRows(outages, events) {
  if (outages === null) {
    return '<li class="empty">Incidents couldn&rsquo;t be loaded right now. The status above is still up to date.</li>';
  }
  const rows = [
    ...outages.map((issue) => ({ at: new Date(issue.created_at), html: outageRow(issue) })),
    ...events
      .filter((event) => event.phase === 'done')
      .map((event) => ({ at: event.start, html: maintenanceRow(event) })),
  ].sort((a, b) => b.at - a.at);

  if (!rows.length) {
    return '<li class="empty"><strong>Perfect attendance.</strong> No incidents have been reported.</li>';
  }
  return rows
    .slice(0, SHOWN)
    .map((row) => row.html)
    .join('');
}

function outageRow(issue) {
  const opened = new Date(issue.created_at);
  const closed = issue.closed_at ? new Date(issue.closed_at) : null;
  const detail = closed
    ? `Down for ${formatMinutes(Math.max(1, Math.round((closed - opened) / 60000)))}`
    : 'We&rsquo;re working on it';
  const badge = closed
    ? '<span class="badge" data-tone="ok">Resolved</span>'
    : '<span class="badge" data-tone="bad">Ongoing</span>';
  return row({
    url: issue.html_url,
    title: issue.title,
    when: formatMoment(opened),
    whenUtc: formatMoment(opened, 'UTC'),
    detail,
    badge,
  });
}

function maintenanceRow(event) {
  const end = event.closedAt && event.closedAt < event.end ? event.closedAt : event.end;
  return row({
    url: event.url,
    title: event.title,
    when: formatWindow(event.start, end),
    whenUtc: formatWindow(event.start, end, 'UTC'),
    detail: 'Planned maintenance',
    badge: '<span class="badge" data-tone="info">Maintenance</span>',
  });
}

// Upptime starts outage titles with an emoji, which the badge already covers.
function row({ url, title, when, whenUtc, detail, badge }) {
  const href = /^https:\/\/github\.com\//.test(url) ? url : '#';
  const text = escapeHtml(title.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, ''));
  const utc = whenUtc === when ? '' : `<p class="incident-utc">${whenUtc}</p>`;
  return `<li class="incident"><div><a href="${href}">${text}</a><p class="incident-detail">${when} &middot; ${detail}</p>${utc}</div>${badge}</li>`;
}
