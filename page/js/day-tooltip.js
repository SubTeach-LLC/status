import { formatLocalDay, formatUtcDay } from './format.js';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Shows a day's date and downtime under the bar picked by pointer, tap or arrow keys. */
export function attachDayTooltips(card, name, strips) {
  let tooltip = null;
  let active = null;

  const hide = () => {
    tooltip?.remove();
    tooltip = null;
    card.classList.remove('tooltip-open');
    active?.classList.remove('active');
    active = null;
  };

  const show = (bar, day, announce) => {
    hide();
    const local = formatLocalDay(day.key);
    const utc = formatUtcDay(day.key);
    const showUtc = utc !== local;

    tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.innerHTML = `
      <strong>${local}</strong>
      ${showUtc ? `<span class="tooltip-utc">${utc}</span>` : ''}
      <span class="tooltip-detail"><span class="dot" data-level="${day.level}"></span>${day.label}</span>`;
    card.append(tooltip);
    card.classList.add('tooltip-open');

    const cardBox = card.getBoundingClientRect();
    const barBox = bar.getBoundingClientRect();
    const half = tooltip.offsetWidth / 2;
    const center = barBox.left + barBox.width / 2 - cardBox.left;
    tooltip.style.left = `${clamp(center, half + 8, cardBox.width - half - 8)}px`;
    tooltip.style.top = `${barBox.bottom - cardBox.top + 10}px`;

    active = bar;
    bar.classList.add('active');
    if (announce) {
      document.getElementById('live').textContent = `${name}, ${local}${showUtc ? ` (${utc})` : ''}: ${day.label}`;
    }
  };

  for (const { strip, days } of strips) {
    const bars = Array.from(strip.children);
    const last = bars.length - 1;
    const showAt = (index, announce) => {
      const at = clamp(index, 0, last);
      show(bars[at], days[at], announce);
    };

    // Bars are thin, so the pointer picks by position along the whole strip, gaps included.
    const pick = (event) => {
      const box = strip.getBoundingClientRect();
      const index = Math.floor(((event.clientX - box.left) / box.width) * bars.length);
      if (bars[clamp(index, 0, last)] !== active) showAt(index, false);
    };
    strip.addEventListener('pointermove', pick);
    strip.addEventListener('pointerdown', pick);

    strip.addEventListener('focus', () => {
      if (strip.matches(':focus-visible')) showAt(last, true);
    });
    strip.addEventListener('blur', hide);
    strip.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') return hide();
      const current = bars.indexOf(active);
      const moves = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last };
      if (!(event.key in moves)) return;
      event.preventDefault();
      showAt(current === -1 ? last : moves[event.key], true);
    });
  }

  // A tap ends with pointerleave on touch screens, so only a mouse leaving hides the tooltip.
  card.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') hide();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!card.contains(event.target)) hide();
  });
}
