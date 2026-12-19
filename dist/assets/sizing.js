// Workload Sizing & Monthly Cost Calculator for /compare/ (ACT-20261219-V2-01).
// Every price, spec, fee and region comes from /api/plans.json (built from data/plans.json + data/providers.json).
// Fee policy mirrors src/switch.js tco() and scripts/build.mjs tco(): base (EUR x ECB rate) + IPv4 + backups + egress overage.
const root = document.getElementById('sizing');
if (root) init().catch(e => { const s = document.getElementById('sz-status'); if (s) s.textContent = 'The calculator could not load the ledger data. The head-to-head comparisons below still work.'; console.warn('sizing:', e && e.message); });

const PRESETS = {
  small: { label: 'Small app', cpu: 1, ram: 1, bw: 1, unit: 'TB' },
  api: { label: 'Production API', cpu: 2, ram: 4, bw: 4, unit: 'TB' },
  db: { label: 'High-RAM database', cpu: 4, ram: 16, bw: 2, unit: 'TB' },
  bw: { label: 'Bandwidth-heavy', cpu: 2, ram: 4, bw: 20, unit: 'TB' },
};
const $ = s => root.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const usd = v => '$' + v.toFixed(2);
const NL = '<span class="mut">not listed</span>';
const soldOut = p => p.availability === 'unavailable' || p.availability === 'discontinued';
const regionGroup = p => { const r = p.region_scope || ''; return /^EU\b/.test(r) ? 'EU' : /^US\b/.test(r) ? 'US' : null; };

async function init() {
  const d = await (await fetch('/api/plans.json')).json();
  const P = Object.fromEntries(d.providers.map(p => [p.id, p]));
  const fx = d.fx_eur_usd;
  // Head-to-head page for each provider, only if that page is linked from the compare index (read from the DOM).
  const cmp = {}; document.querySelectorAll('.pairs a[href]').forEach(a => { const m = a.getAttribute('href').match(/compare\/([a-z0-9]+)-vs-([a-z0-9]+)/); if (m) { cmp[m[1]] ??= a.getAttribute('href'); cmp[m[2]] ??= a.getAttribute('href'); } });
  const plans = d.plans.filter(p => p.status === 'verified' && !soldOut(p) && p.price_mo != null);

  // Price one plan for a workload. Returns {ok:false, why} when a cost the workload needs is not verified.
  function price(p, egTB, backups) {
    const f = P[p.provider_id].fees, k = p.currency === 'EUR' ? fx : 1, base = p.price_mo * k;
    const ip = f.ipv4 ?? 0;
    // egress
    let ov = 0, ovTxt;
    if (p.transfer_tb != null) {
      if (egTB > p.transfer_tb) {
        if (f.overage == null || f.overage_s !== 'verified') return { ok: false, why: 'egress' };
        ov = (egTB - p.transfer_tb) * 1000 * f.overage * (f.cur === 'EUR' ? fx : 1);
        ovTxt = usd(ov);
      } else ovTxt = usd(0);
    } else if (f.overage === 0 && f.overage_s === 'verified') ovTxt = usd(0);
    else if (egTB === 0) ovTxt = usd(0);
    else return { ok: false, why: 'egress' };
    // backups
    let bk = 0, bkTxt = 'off', bkUnknown = false;
    if (backups) {
      if (p.backup_mo != null) bk = p.backup_mo;
      else if (f.backup_s === 'verified' && f.backup_pct != null) bk = base * f.backup_pct / 100;
      else bkUnknown = true;
      bkTxt = bkUnknown ? NL : usd(bk);
    }
    return { ok: true, base, ip, ov, ovTxt, bk, bkTxt, bkUnknown, total: base + ip + bk + ov };
  }

  const ctl = { cpu: $('#sz-cpu'), ram: $('#sz-ram'), bw: $('#sz-bw'), unit: $('#sz-unit'), region: $('#sz-region'), bk: $('#sz-bk') };
  const tb = v => ctl.unit.value === 'GB' ? v / 1000 : v;

  function readQ() {
    const q = new URLSearchParams(location.search);
    if (!q.has('sz')) return;
    if (q.has('cpu')) ctl.cpu.value = q.get('cpu');
    if (q.has('ram')) ctl.ram.value = q.get('ram');
    if (q.has('bw')) ctl.bw.value = q.get('bw');
    if (q.get('unit') === 'GB') ctl.unit.value = 'GB';
    if ([...ctl.region.options].some(o => o.value === q.get('region'))) ctl.region.value = q.get('region');
    ctl.bk.checked = q.get('bk') === '1';
  }

  function run(pushUrl) {
    const cpu = Math.max(0, +ctl.cpu.value || 0), ram = Math.max(0, +ctl.ram.value || 0);
    const bwIn = Math.max(0, +ctl.bw.value || 0), egTB = tb(bwIn), backups = ctl.bk.checked, region = ctl.region.value;
    const ranked = [], partial = [], excluded = [];
    let regionSkipped = 0, specSkipped = 0;
    for (const p of plans) {
      if (!(p.vcpu >= cpu && p.ram_gb >= ram)) { specSkipped++; continue; }
      if (region !== 'all' && regionGroup(p) !== region) { regionSkipped++; continue; }
      const t = price(p, egTB, backups);
      if (!t.ok) { excluded.push({ p, why: t.why }); continue; }
      (t.bkUnknown ? partial : ranked).push({ p, t });
    }
    const byTotal = (a, b) => a.t.total - b.t.total || a.p.id.localeCompare(b.p.id);
    ranked.sort(byTotal); partial.sort(byTotal);
    const row = ({ p, t }, i) => {
      const prov = P[p.provider_id];
      const incl = p.transfer_tb != null ? p.transfer_tb + ' TB' : (prov.fees.overage === 0 && prov.fees.overage_s === 'verified' ? 'no overage (verified)' : NL);
      const baseTxt = usd(t.base) + (p.currency === 'EUR' ? ' <span class="src">€' + p.price_mo.toFixed(2) + '</span>' : '');
      const ipNote = t.ip ? ' + ' + usd(t.ip) + ' IPv4' : '';
      return '<tr' + (t.bkUnknown ? ' class="sz-partial"' : '') + '><td class="n" data-label="#">' + (i == null ? '—' : i + 1) + '</td>' +
        '<td data-label="Plan"><a href="/providers/' + esc(p.provider_id) + '">' + esc(prov.name) + '</a> · ' + esc(p.plan) + (cmp[p.provider_id] ? ' <a class="src sz-cmp" href="' + cmp[p.provider_id] + '">compare</a>' : '') + '</td>' +
        '<td data-label="vCPU / RAM / storage">' + p.vcpu + ' vCPU · ' + p.ram_gb + ' GB · ' + (p.disk_gb != null ? p.disk_gb + ' GB disk' : 'disk ' + NL) + '</td>' +
        '<td data-label="Included bandwidth">' + incl + '</td>' +
        '<td data-label="Region">' + (p.region_scope ? esc(p.region_scope) : NL) + '</td>' +
        '<td class="n" data-label="Base / mo">' + baseTxt + ipNote + '</td>' +
        '<td class="n" data-label="Egress overage">' + t.ovTxt + '</td>' +
        '<td class="n" data-label="Backups">' + t.bkTxt + '</td>' +
        '<td class="n" data-label="Total / mo"><b>' + usd(t.total) + '</b>' + (t.bkUnknown ? ' <span class="tag u">excl. backups</span>' : '') + '</td>' +
        '<td class="n" data-label="$ / GB RAM">' + (p.ram_gb ? usd(t.total / p.ram_gb) : '—') + '</td>' +
        '<td class="n" data-label="Checked">' + esc(p.checked) + '</td></tr>';
    };
    const body = $('#sz-rows');
    let html = ranked.map((x, i) => row(x, i)).join('');
    if (partial.length) html += '<tr class="sz-sep"><td colspan="11">Backup cost not verified for these plans, so they are listed separately and not ranked' + (backups ? '' : '') + ':</td></tr>' + partial.map(x => row(x, null)).join('');
    if (!ranked.length && !partial.length) html = '<tr><td colspan="11">No verified, orderable plan in the ledger meets these requirements' + (region !== 'all' ? ' in this region' : '') + '.</td></tr>';
    body.innerHTML = html;

    const unitTxt = bwIn + ' ' + ctl.unit.value;
    const top = ranked[0];
    $('#sz-summary').innerHTML = (top ? '<b>Lowest verified monthly cost: ' + esc(P[top.p.provider_id].name) + ' ' + esc(top.p.plan) + ' at ' + usd(top.t.total) + '/mo</b> · ' : '') +
      ranked.length + ' ranked' + (partial.length ? ' · ' + partial.length + ' listed without a verified backup cost' : '') + (excluded.length ? ' · ' + excluded.length + ' left out (egress cost not verified)' : '') +
      (regionSkipped ? ' · ' + regionSkipped + ' matching plan' + (regionSkipped === 1 ? '' : 's') + ' not shown: the ledger does not record them in ' + esc(region) + ' (region not listed, or a different region)' : '') +
      ' · workload: ≥' + cpu + ' vCPU, ≥' + ram + ' GB RAM, ' + esc(unitTxt) + '/mo egress, backups ' + (backups ? 'on' : 'off');
    const ex = $('#sz-excluded');
    ex.innerHTML = excluded.length ? '<b>Left out of this ranking:</b> ' + excluded.map(({ p }) => esc(P[p.provider_id].name) + ' ' + esc(p.plan)).join(', ') + '. These meet the specs, but the ledger has no verified egress overage rate for the bandwidth above their included allowance, so no monthly total is shown.' : '';
    ex.hidden = !excluded.length;
    root.dataset.ranked = String(ranked.length);

    root.querySelectorAll('[data-preset]').forEach(b => { const k = PRESETS[b.dataset.preset]; const on = +ctl.cpu.value === k.cpu && +ctl.ram.value === k.ram && Math.abs(egTB - (k.unit === 'GB' ? k.bw / 1000 : k.bw)) < 1e-9; b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    if (pushUrl) { const q = new URLSearchParams(location.search); q.set('sz', '1'); q.set('cpu', cpu); q.set('ram', ram); q.set('bw', bwIn); q.set('unit', ctl.unit.value); q.set('region', region); q.set('bk', backups ? '1' : '0'); history.replaceState(null, '', location.pathname + '?' + q + location.hash); }
  }

  readQ();
  Object.values(ctl).forEach(e => e.addEventListener('input', () => run(true)));
  root.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { const k = PRESETS[b.dataset.preset]; ctl.cpu.value = k.cpu; ctl.ram.value = k.ram; ctl.bw.value = k.bw; ctl.unit.value = k.unit; run(true); }));
  run(false);
}
