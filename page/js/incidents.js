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
    heading: outageTitle(issue),
    when: formatMoment(opened),
    whenUtc: formatMoment(opened, 'UTC'),
    detail,
    badge,
  });
}

function maintenanceRow(event) {
  const end = event.closedAt && event.closedAt < event.end ? event.closedAt : event.end;
  return row({
    when: formatWindow(event.start, end),
    whenUtc: formatWindow(event.start, end, 'UTC'),
    badge: '<span class="badge" data-tone="info">Completed</span>',
  });
}

// Upptime starts outage titles with an emoji, which the badge already covers.
function outageTitle(issue) {
  const href = /^https:\/\/github\.com\//.test(issue.html_url) ? issue.html_url : '#';
  const text = escapeHtml(issue.title.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, ''));
  return `<a href="${href}">${text}</a>`;
}

// Maintenance rows leave out the issue's title and link, which can say more than the page should.
function row({ heading = '<span class="incident-title">Planned maintenance</span>', when, whenUtc, detail, badge }) {
  const utc = whenUtc === when ? '' : `<p class="incident-utc">${whenUtc}</p>`;
  const line = detail ? `${when} &middot; ${detail}` : when;
  return `<li class="incident"><div>${heading}<p class="incident-detail">${line}</p>${utc}</div>${badge}</li>`;
}
