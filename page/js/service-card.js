import { DESCRIPTIONS } from './config.js';
import { attachDayTooltips } from './day-tooltip.js';
import { escapeHtml } from './format.js';
import { lastDays, rateDays, uptimePercent } from './uptime.js';

// The "Past 90/30 days" heading in index.html matches these.
const WIDE_DAYS = 90;
const NARROW_DAYS = 30;

const STATES = {
  up: { tone: 'ok', label: 'Operational' },
  degraded: { tone: 'warn', label: 'Slow' },
  down: { tone: 'bad', label: 'Down' },
};

// Upptime still records a service as down during planned work, so the badge says why.
const UNDER_MAINTENANCE = { tone: 'info', label: 'Maintenance' };

const upFor = (percent) => (percent === '—' ? 'Not checked yet' : `Up <strong>${percent}</strong> of the time`);

/** Builds a service's card: its status, one bar per day, and how much of the time it was up. */
export function serviceCard(site, index, underMaintenance) {
  const wide = rateDays(lastDays(WIDE_DAYS), site.dailyMinutesDown ?? {}, site.startTime?.slice(0, 10));
  const narrow = wide.slice(-NARROW_DAYS);
  const state = underMaintenance ? UNDER_MAINTENANCE : (STATES[site.status] ?? STATES.up);
  const description = DESCRIPTIONS[site.slug];
  const headingId = `service-${escapeHtml(site.slug)}`;

  const card = document.createElement('section');
  card.className = 'card service';
  card.dataset.reveal = '';
  card.style.setProperty('--reveal-delay', `${index * 80}ms`);
  card.setAttribute('aria-labelledby', headingId);
  card.innerHTML = `
    <div class="service-head">
      <div>
        <h3 class="service-name" id="${headingId}">${escapeHtml(site.name)}</h3>
        ${description ? `<p class="service-desc">${description}</p>` : ''}
      </div>
      <span class="badge" data-tone="${state.tone}">${state.label}</span>
    </div>
    ${barStrip(wide, site.name, 'wide-only')}
    ${barStrip(narrow, site.name, 'narrow-only')}
    <div class="scale">
      <span>${responsive(`${WIDE_DAYS} days ago`, `${NARROW_DAYS} days ago`)}</span>
      <span class="rule"></span>
      <span>${responsive(upFor(uptimePercent(wide)), upFor(uptimePercent(narrow)))}</span>
      <span class="rule"></span>
      <span>Today</span>
    </div>`;

  const [wideStrip, narrowStrip] = card.querySelectorAll('.bars');
  attachDayTooltips(card, site.name, [
    { strip: wideStrip, days: wide },
    { strip: narrowStrip, days: narrow },
  ]);
  return card;
}

function barStrip(days, name, visibility) {
  const downDays = days.filter((day) => day.minutes > 0).length;
  const summary = `${name}, past ${days.length} days: ${
    downDays ? `downtime on ${downDays} day${downDays === 1 ? '' : 's'}` : 'no downtime'
  }. Use the arrow keys to read each day.`;
  const bars = days
    .map((day, index) => `<span class="bar" data-level="${day.level}" style="--i:${index}"></span>`)
    .join('');
  return `<div class="bars ${visibility}" tabindex="0" role="group" aria-label="${escapeHtml(summary)}">${bars}</div>`;
}

function responsive(wide, narrow) {
  return `<span class="wide-only">${wide}</span><span class="narrow-only">${narrow}</span>`;
}
