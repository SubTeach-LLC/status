import { loadStatus } from './data.js';
import { incidentRows } from './incidents.js';
import { maintenanceCards, maintenanceEvents, servicesInMaintenance } from './maintenance.js';
import { sampleStatus } from './sample.js';
import { serviceCard } from './service-card.js';

const sample = new URLSearchParams(location.search).get('sample');
const byId = (id) => document.getElementById(id);

async function render() {
  const { sites, outages, maintenance } = sample === null ? await loadStatus() : sampleStatus(sample);
  if (!sites.length) throw new Error('summary.json lists no sites');

  const events = maintenanceEvents(maintenance ?? []);
  const names = Object.fromEntries(sites.map((site) => [site.slug, site.name]));
  const cards = maintenanceCards(events, names);
  byId('maintenance').hidden = !cards;
  byId('maintenance-list').innerHTML = cards;

  const inMaintenance = servicesInMaintenance(events);
  const services = byId('services');
  services.replaceChildren(...sites.map((site, index) => serviceCard(site, index, inMaintenance.has(site.slug))));
  services.setAttribute('aria-busy', 'false');

  byId('incidents').innerHTML = incidentRows(outages, events);
}

function renderError(error) {
  console.error(error);
  const services = byId('services');
  services.innerHTML =
    '<div class="card empty">Uptime history couldn&rsquo;t be loaded. Refresh the page in a minute.</div>';
  services.setAttribute('aria-busy', 'false');
  byId('incidents').innerHTML = '<li class="empty">Incidents couldn&rsquo;t be loaded right now.</li>';
}

byId('year').textContent = new Date().getFullYear();
render().catch(renderError);
