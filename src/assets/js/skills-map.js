/* Skills map on /resume/ (H1 fan, legend buttons hide or show a column). Ported from mockup r14 B1.
   Data: skills-data.js (window.SKDATA). Styles: skills-map.css. */
(() => {
/* ---------- data ---------- */
const D = window.SKDATA;
/* every tool the dossier names (Stephen 2026-12-05: merge families, source systems as tools, named products only).
   CO = the companies where the dossier says each tool was used; r12: every tool gets links. A dossier tie is 's'; otherwise 'r' to its role's skills. */
(() => {
  const T = Object.fromEntries(D.tools.map(t => [t.id, t]));
  T.sql.full = 'SQL'; T.powerbi.full = 'Power BI (Desktop, Service)'; T.databricks.full = 'Databricks (notebooks)';
  T.powerplat.label = T.powerplat.full = 'Power Automate'; T.sap.label = T.sap.full = 'SAP';
  [['sqlserver', 'SQL Server', 'de'], ['fabric', 'Microsoft Fabric', 'de'], ['snowflake', 'Snowflake', 'de'], ['boomi', 'Boomi', 'de'],
   ['cosmos', 'Azure Cosmos DB', 'de'], ['redshift', 'Amazon Redshift', 'de'], ['deltalake', 'Delta Lake', 'de'], ['sparksql', 'Spark SQL', 'de'],
   ['pyspark', 'PySpark', 'de'], ['hana', 'SAP HANA', 'de'], ['jira', 'Jira', 'de'], ['slack', 'Slack', 'de'],
   ['netsuite', 'NetSuite', 'de'], ['filemaker', 'FileMaker', 'de'], ['ukg', 'UKG', 'de'], ['motus', 'Motus', 'de'], ['brightree', 'Brightree', 'de'], ['nice', 'NICE CXone', 'de'],
   ['minitab', 'Minitab', 'bi'], ['crystal', 'Crystal Reports', 'bi'], ['powerpoint', 'PowerPoint', 'bi'], ['powerapps', 'Power Apps', 'bi'], ['sharepoint', 'SharePoint', 'bi'],
   ['pbirs', 'Power BI Report Server', 'bi'], ['crma', 'Salesforce CRM Analytics', 'bi'], ['soql', 'SOQL', 'bi'], ['sfflows', 'Salesforce Flows', 'bi'], ['batch', 'Windows batch scripts', 'bi'],
   ['scanners', 'Barcode scanners', 'ops'], ['mrp', 'Legacy MRP systems', 'ops'],
   ['threejs', 'Three.js', 'ai'], ['nodejs', 'Node.js', 'ai'], ['ghpages', 'GitHub Pages', 'ai'], ['eleventy', 'Eleventy', 'ai']
  ].forEach(([id, label, sec]) => D.tools.push({ id, label, full: label, sec }));
  
  if (D.ev.sap) D.ev.sap = D.ev.sap.filter(e => e.org !== 'Kalmar');
  const TM = 'Tactile Medical', BH = 'Bright Health', CAT = 'Caterpillar', CJ = 'Caterpillar (Joliet)', DL = 'Delta Air Lines', DC = 'Data Central';
  D.CO = {
    sqlserver: [TM], fabric: [TM], snowflake: [TM], boomi: [TM], cosmos: [TM], redshift: ['Mynd'], deltalake: [BH], sparksql: [BH], pyspark: [BH],
    hana: [CAT], jira: [BH], slack: ['Mynd', BH], netsuite: [TM], filemaker: [TM], ukg: [TM], motus: [TM], brightree: [TM], nice: [TM],
    pbirs: [TM], crma: [TM], soql: [TM], sfflows: [TM], batch: [CAT], minitab: [TM], crystal: [DL], powerpoint: [DL, CAT], powerapps: [CAT], sharepoint: [TM, CAT],
    scanners: ['Kalmar', 'Smart Warehousing', CJ], mrp: [CJ], threejs: [DC], nodejs: [DC], ghpages: [DC], eleventy: [DC],
    excel: [BH, CAT, DL, 'Kalmar', 'Smart Warehousing', 'Valley Forge Fabrics', CJ], python: [TM, DC], databricks: [TM, BH], dbt: ['Mynd'],
    github: ['Mynd', DC], azdo: [TM], confluence: [BH], tableau: [CAT], sigma: ['Mynd'], salesforce: [TM], powerplat: [TM, CAT],
    sap: [CJ], copilot: [TM], claude: [DC], sql: ['Mynd']
  };
  if (D.srcGroup) { D.srcGroup.forEach(id => delete D.CO[id]); D.CO.srcsys = [TM]; }
})();
const SEC = Object.fromEntries(D.sectors.map((s, i) => [s.id, { ...s, i, num: String(i + 1).padStart(2, '0') }]));
const TYPE = { hard: 'Hard skill', tool: 'Tool', soft: 'Soft skill' };
const COLNAME = ['Hard skills', 'Tools', 'Soft skills', 'Companies'];
const COLTYPE = ['hard', 'tool', 'soft', 'role'];
const N = {};
[['hard', D.hard, 0], ['tool', D.tools, 1], ['soft', D.soft, 2]].forEach(([t, arr, c]) => arr.forEach(n => N[n.id] = { ...n, type: t, col: c }));
const L = D.links.map(([a, b], i) => { let s = N[a], t = N[b]; if (s.col > t.col) [s, t] = [t, s]; return { i, k: String(i), s: s.id, t: t.id, cross: s.sec !== t.sec }; });
const LK = Object.fromEntries(L.map(l => [l.k, l]));
const deg = Object.fromEntries(Object.keys(N).map(k => [k, 0])); L.forEach(l => { deg[l.s] = (deg[l.s] || 0) + 1; deg[l.t] = (deg[l.t] || 0) + 1; });
const areaSort = (dg = deg) => [0, 1, 2].map(c => Object.values(N).filter(n => n.col === c)
  .sort((a, b) => SEC[a.sec].i - SEC[b.sec].i || (dg[b.id] || 0) - (dg[a.id] || 0) || a.label.localeCompare(b.label)));
const byCol = areaSort();
const EV = D.ev;
const crossN = L.filter(l => l.cross).length, withinN = L.length - crossN;
const areaItems = id => Object.values(N).filter(n => n.sec === id);
const total = Object.keys(N).length;
const evSeen = new Set(); Object.values(EV).forEach(a => a.forEach(e => evSeen.add(e.org + '|' + e.text))); const evTotal = evSeen.size;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- job roles (titles and dates from src/_data/resume.json; evidence org names from data.js) ---------- */
const EXP = '/resume/pdf/#experience', EAR = '/resume/pdf/#earlier';
const ROLES = [
  { id: 'r-tactile', title: 'Tactile Medical', orgs: ['Tactile Medical'], href: EXP, roles: [{ t: 'Senior BI Developer', d: '04/2023 – 11/2026', h: EXP, o: 'Tactile Medical' }] },
  { id: 'r-mynd', title: 'Mynd', orgs: ['Mynd'], href: EXP, roles: [{ t: 'Data Engineer', d: '11/2022 – 01/2023', h: EXP, o: 'Mynd' }] },
  { id: 'r-bright', title: 'Bright Health', orgs: ['Bright Health'], href: EXP, roles: [{ t: 'Senior Data Consultant', d: '12/2019 – 01/2023', h: EXP, o: 'Bright Health' }] },
  { id: 'r-cat', title: 'Caterpillar', orgs: ['Caterpillar', 'Caterpillar (Joliet)'], href: EXP, roles: [{ t: 'Quality Analytics Consultant', d: '01/2018 – 12/2019', h: EXP, o: 'Caterpillar' }, { t: 'Process Engineer', d: '08/2011 – 02/2013', h: EAR, o: 'Caterpillar (Joliet)' }] },
  { id: 'r-delta', title: 'Delta Air Lines', orgs: ['Delta Air Lines'], href: EXP, roles: [{ t: 'Logistics & Analytics Contractor', d: '06/2016 – 12/2017', h: EXP, o: 'Delta Air Lines' }] },
  { id: 'r-kalmar', title: 'Kalmar', orgs: ['Kalmar'], href: EAR, roles: [{ t: 'Materials & Logistics Supervisor', d: '04/2015 – 10/2015', h: EAR, o: 'Kalmar' }] },
  { id: 'r-smart', title: 'Smart Warehousing', orgs: ['Smart Warehousing'], href: EAR, roles: [{ t: 'Warehouse & Inventory Manager', d: '07/2014 – 04/2015', h: EAR, o: 'Smart Warehousing' }] },
  { id: 'r-vff', title: 'Valley Forge Fabrics', orgs: ['Valley Forge Fabrics'], href: EAR, roles: [{ t: 'Ocean Freight Logistics Manager', d: '06/2013 – 06/2014', h: EAR, o: 'Valley Forge Fabrics' }] },
  { id: 'r-dc', title: 'Data Central', orgs: ['Data Central'], href: '/resume/#projects', link: 'Projects', roles: [{ t: 'Director, built with Claude', d: '2026', h: '/resume/#projects', o: 'Data Central' }] }
];
const ORGROLE = {}; ROLES.forEach(r => r.roles.forEach(x => ORGROLE[x.o] = x.t));
const R = Object.fromEntries(ROLES.map(r => [r.id, { ...r, type: 'role', col: 3, label: r.title }]));
const ORG2R = {}; ROLES.forEach(r => r.orgs.forEach(o => ORG2R[o] = r.id));
const RLm = {};
for (const id in EV) EV[id].forEach(e => { const r = ORG2R[e.org]; if (!r) return; const k = id + '|' + r; RLm[k] = (RLm[k] || 0) + 1; });
for (const id in D.CO) D.CO[id].forEach(o => { const k = id + '|' + ORG2R[o]; if (!RLm[k]) RLm[k] = 1; });
const RL = Object.keys(RLm).map((k, i) => { const [item, role] = k.split('|'); return { k: 'r' + i, item, role, n: RLm[k] }; });
const RLK = Object.fromEntries(RL.map(l => [l.k, l]));
const roleEv = rid => { const out = [], seen = new Set(); for (const id in EV) EV[id].forEach(e => { if (ORG2R[e.org] === rid && !seen.has(e.text)) { seen.add(e.text); out.push({ ...e, item: id }); } }); return out; };
const roleSecs = Object.fromEntries(ROLES.map(r => [r.id, new Set(RL.filter(l => l.role === r.id).map(l => N[l.item].sec))]));

/* ---------- logos ---------- */
const LOGO = {
  sql: { f: 'generic-database.svg', gen: 1 }, databricks: { f: 'databricks.svg', c: '#FF3621' }, python: { f: 'python.svg', c: '#5a9fd4' },
  dbt: { f: 'dbt.svg', c: '#FF694B' }, github: { f: 'github.svg', c: '#f0f6fc' }, azdo: { f: 'azuredevops.svg', c: '#2f8fe6' },
  confluence: { f: 'confluence.svg', c: '#2684FF' }, powerbi: { f: 'powerbi.svg', c: '#F2C811' }, excel: { f: 'microsoftexcel.svg', c: '#21A366' },
  tableau: { f: 'tableau.svg', c: '#E97627' }, sigma: { f: 'sigma-mask.png', c: '#f0f6fc' }, salesforce: { f: 'salesforce.svg', c: '#00A1E0' },
  powerplat: { f: 'powerautomate.svg', c: '#3b8cff' }, sap: { f: 'sap.svg', c: '#0FAAFF' }, copilot: { f: 'copilot.svg', c: '#8fb8ff' },
  claude: { f: 'claude.svg', c: '#D97757' }, calx: { f: 'generic-calendar.svg', gen: 1 }, taskx: { f: 'generic-tasks.svg', gen: 1 },
  first: { f: 'generic-sunrise.svg', gen: 1 }, last: { f: 'generic-sunset.svg', gen: 1 },
  sqlserver: { f: 'generic-database.svg', gen: 1 }, fabric: { f: 'generic-layers.svg', gen: 1 }, snowflake: { f: 'snowflake.svg', c: '#29B5E8' },
  boomi: { f: 'generic-integration.svg', gen: 1 }, cosmos: { f: 'azurecosmosdb.svg', img: 1 }, redshift: { f: 'amazonredshift.svg', c: '#8C4FFF' },
  deltalake: { f: 'generic-delta.svg', gen: 1 }, sparksql: { f: 'apachespark.svg', c: '#E25A1C' }, pyspark: { f: 'apachespark.svg', c: '#E25A1C' },
  hana: { f: 'sap.svg', c: '#0FAAFF' }, jira: { f: 'jira.svg', c: '#2684FF' }, slack: { f: 'slack.svg', c: '#E01E5A' },
  netsuite: { f: 'generic-ledger.svg', gen: 1 }, filemaker: { f: 'claris.svg', c: '#f0f6fc' }, ukg: { f: 'generic-people.svg', gen: 1 },
  motus: { f: 'generic-car.svg', gen: 1 }, brightree: { f: 'generic-medical.svg', gen: 1 }, nice: { f: 'generic-headset.svg', gen: 1 },
  pbirs: { f: 'powerbi.svg', c: '#F2C811' }, crma: { f: 'salesforce.svg', c: '#00A1E0' }, soql: { f: 'salesforce.svg', c: '#00A1E0' }, sfflows: { f: 'salesforce.svg', c: '#00A1E0' }, batch: { f: 'generic-gear.svg', gen: 1 }, minitab: { f: 'minitab.svg', img: 1 }, crystal: { f: 'generic-report.svg', gen: 1 },
  powerpoint: { f: 'microsoftpowerpoint.svg', c: '#D35230' }, powerapps: { f: 'powerapps.svg', c: '#C26BD6' }, sharepoint: { f: 'microsoftsharepoint.svg', c: '#2f8fe6' },
  scanners: { f: 'generic-barcode.svg', gen: 1 }, mrp: { f: 'generic-gear.svg', gen: 1 },
  srcsys: { f: 'generic-database.svg', gen: 1 },
  threejs: { f: 'threedotjs.svg', c: '#f0f6fc' }, nodejs: { f: 'nodedotjs.svg', c: '#5FA04E' }, ghpages: { f: 'githubpages.svg', c: '#f0f6fc' }, eleventy: { f: 'eleventy.svg', c: '#f0f6fc' }
};
function logoHTML(id, mode) {
  const g = LOGO[id]; if (!g) return '<i class="dot"></i>';
  if (mode === 'brand' && g.img) return `<img class="lgi" src="/assets/img/skills/${g.f}" alt="">`;
  const col = mode === 'brand' ? (g.c || 'var(--ink)') : mode === 'cyan' ? 'var(--cyan)' : 'var(--ink)';
  return `<i class="lg" style="--m:url(/assets/img/skills/${g.f});--lgc:${col}"></i>`;
}
const mark = (n, mode) => n.type === 'tool' ? logoHTML(n.id, mode || (VAR && VAR.logo)) : '<i class="dot"></i>';

/* ---------- dom helpers ---------- */
const NS = 'http://www.w3.org/2000/svg';
const S = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const H = (tag, cls, p, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; p && p.appendChild(e); return e; };
const css = (e, o) => { for (const k in o) e.style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; return e; };
const bez = (x1, y1, x2, y2) => { const m = (x1 + x2) / 2; return `M${x1},${y1}C${m},${y1} ${m},${y2} ${x2},${y2}`; };
const band = (x0, a, x1, b, t) => { const m = (x0 + x1) / 2; return `M${x0},${a}C${m},${a} ${m},${b} ${x1},${b}L${x1},${b + t}C${m},${b + t} ${m},${a + t} ${x0},${a + t}Z`; };
const stage = document.getElementById('skm-stage');

/* ---------- state ---------- */
let evCap = 9, showAll = false, REG, locked = null, VAR = null, panelEl = null, panelBody = null, spotSec = null, diagEl = null, DW = 0, DH = 0;
const regN = (id, e) => { (REG.nodes[id] = REG.nodes[id] || []).push(e); e.dataset.n = id; };
const regL = (k, e) => { (REG.links[k] = REG.links[k] || []).push(e); };
const nodeOf = id => N[id] || R[id];

function trace(id) {
  const nodes = new Map([[id, 0]]), links = new Map();
  if (R[id]) { RL.forEach(l => { if (l.role === id) { links.set(l.k, 1); nodes.set(l.item, 1); } }); return { id, nodes, links }; }
  const walk = (cur, dir, lv) => L.forEach(l => {
    const o = dir > 0 ? (l.s === cur ? l.t : null) : (l.t === cur ? l.s : null);
    if (!o) return;
    if (!links.has(l.k) || links.get(l.k) > lv) links.set(l.k, lv);
    if (!nodes.has(o) || nodes.get(o) > lv) nodes.set(o, lv);
    walk(o, dir, lv + 1);
  });
  walk(id, 1, 1); walk(id, -1, 1);
  RL.forEach(l => { if (l.item === id) { links.set(l.k, 1); nodes.set(l.role, 1); } });
  return { id, nodes, links };
}
function apply(tr) {
  stage.classList.toggle('has-sel', !!tr);
  for (const id in REG.nodes) REG.nodes[id].forEach(e => { if (tr && tr.nodes.has(id)) e.dataset.l = tr.nodes.get(id); else delete e.dataset.l; });
  for (const k in REG.links) REG.links[k].forEach(e => { if (tr && tr.links.has(k)) e.dataset.l = tr.links.get(k); else delete e.dataset.l; });
}
function lock(id) { if (locked === id) return unlock(); locked = id; showAll = false; apply(trace(id)); renderPanel(); VAR.after && VAR.after(); }
function unlock() { locked = null; apply(null); renderPanel(); VAR.after && VAR.after(); }
function bind(id, e) {
  e.addEventListener('mouseenter', () => { if (!locked) apply(trace(id)); });
  e.addEventListener('mouseleave', () => { if (!locked) apply(null); });
  e.addEventListener('click', ev => { ev.stopPropagation(); lock(id); });
}
function applySpot() {
  for (const id in REG.nodes) REG.nodes[id].forEach(e => e.classList.toggle('off', !!spotSec && (R[id] ? !roleSecs[id].has(spotSec) : N[id].sec !== spotSec)));
  for (const k in REG.links) REG.links[k].forEach(e => {
    let off = false;
    if (spotSec) { if (RLK[k]) off = N[RLK[k].item].sec !== spotSec; else { const l = LK[k]; off = N[l.s].sec !== spotSec && N[l.t].sec !== spotSec; } }
    e.classList.toggle('off', off);
  });
  stage.querySelectorAll('.lane').forEach(e => e.classList.toggle('off', !!spotSec && e.dataset.sec !== spotSec));
}
function focusArea(sec) {
  spotSec = spotSec === sec ? null : sec;
  if (VAR.focus === 'zoom') renderDiag(); else { applySpot(); VAR.onSpot && VAR.onSpot(); }
  stage.querySelectorAll('[data-spot]').forEach(b => b.classList.toggle('on', b.dataset.spot === spotSec));
  if (locked) apply(trace(locked));
  renderPanel();
}
stage.addEventListener('click', e => {
  const sp = e.target.closest('[data-spot]'); if (sp) { e.stopPropagation(); focusArea(sp.dataset.spot); return; }
  if (locked && !e.target.closest('.panel')) unlock();
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (locked) unlock(); else if (VAR.onEsc) VAR.onEsc(); });

/* ---------- domain buttons ---------- */
function domButtons(cls) {
  return D.sectors.map(s => `<button class="${cls || ''}${spotSec === s.id ? ' on' : ''}" data-spot="${s.id}"><em>${SEC[s.id].num}</em>${esc(s.name)}</button>`).join('');
}
function domBar(p, kind, x, y) {
  const e = H('div', 'dom ' + kind, p, (kind === 'pills' ? '<span class="dl">Focus</span>' : '') + domButtons());
  css(e, { left: x, top: y }); return e;
}

/* ---------- panel content ---------- */
const chip = n => `<button class="chip t-${n.type}" data-go="${n.id}">${mark(n)}${esc(n.label)}</button>`;
function connHTML(id) {
  const g = [[], [], []]; L.forEach(l => { if (l.s === id) g[N[l.t].col].push(N[l.t]); if (l.t === id) g[N[l.s].col].push(N[l.s]); });
  return g.map((x, c) => x.length ? `<div class="micro">${COLNAME[c]}</div><div class="chips">${x.map(chip).join('')}</div>` : '').join('');
}
function evHTML(list, showItem) {
  return `<ul class="ev">${list.map(e => {
    const r = ORG2R[e.org];
    const org = r ? `<button class="org" data-go="${r}">${esc(e.org)}<s>${esc(ORGROLE[e.org] || '')}</s></button>` : `<span class="org">${esc(e.org)}</span>`;
    const it = showItem ? `<span class="org" style="color:var(--cyan)">${esc(N[e.item].label)}</span>` : org;
    return `<li>${it}<p>${esc(e.text)}</p>${(e.links || []).map(a => `<a href="${esc(a.href)}" target="_blank" rel="noopener">${esc(a.label)} ↗</a>`).join('')}</li>`;
  }).join('')}</ul>`;
}
function bars(rows, max, color, spotRows) {
  return `<div class="rows">${rows.map(r => {
    const inner = `<span>${esc(r[0])}</span><i class="bar2"><s style="width:${(r[1] / max * 100).toFixed(1)}%;background:${color}"></s></i><b>${r[1]}</b>`;
    return r[2] ? `<div class="arow" data-go="${r[2]}">${inner}</div>` : inner;
  }).join('')}</div>`;
}
function rolesOf(id) { return ROLES.filter(r => RL.some(l => l.item === id && l.role === r.id)); }
function roleList(list) {
  return `<ul class="roles">${list.map(r => `<li><button data-go="${r.id}">${esc(r.title)}<small>${esc(r.roles.map(x => x.t).join(' · '))}</small></button><a href="${r.href}" target="_blank" rel="noopener">${r.link || 'Résumé'} ↗</a></li>`).join('')}</ul>`;
}
const head = n => { const a = SEC[n.sec]; return `<button class="rel" data-rel>Release</button>
  <div class="meta micro t-${n.type}">${mark(n)}${TYPE[n.type]} · ${a.num} ${esc(a.name)}</div>
  <h3>${esc(n.label)}</h3><p class="full">${esc(n.full || '')}</p>`; };
function itemHTML(id) {
  const n = N[id], ls = L.filter(l => l.s === id || l.t === id), cx = ls.filter(l => l.cross).length, ev = EV[id] || [], rs = rolesOf(id);
  return head(n) + `<div class="stats"><div><b>${ls.length}</b><span>Links</span></div><div><b>${cx}</b><span>Cross-area</span></div><div><b>${rs.length}</b><span>Companies</span></div><div><b>${ev.length}</b><span>Evidence</span></div></div>
    <div class="sec"><div class="micro"><span>Used at these companies</span><span>${rs.length}</span></div>${roleList(rs)}</div>
    <div class="sec"><div class="micro"><span>Evidence</span><span>${ev.length} line${ev.length === 1 ? '' : 's'}</span></div>${evHTML(showAll ? ev : ev.slice(0, evCap))}${!showAll && ev.length > evCap ? `<button class="more" data-more>Show all ${ev.length} lines</button>` : ''}</div>
    <div class="sec"><div class="micro"><span>Traced to</span><span>${ls.length}</span></div><div class="conn">${connHTML(id)}</div></div>`;
}
function roleHTML(rid) {
  const r = R[rid], ev = roleEv(rid), items = RL.filter(l => l.role === rid).map(l => N[l.item]);
  const g = [0, 1, 2].map(c => items.filter(n => n.col === c));
  return `<button class="rel" data-rel>Release</button>
    <div class="meta micro t-role"><i class="dot"></i>Company · ${r.roles.length} role${r.roles.length === 1 ? '' : 's'}</div>
    <h3>${esc(r.title)}</h3>
    <ul class="jobs">${r.roles.map(x => `<li><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><a href="${x.h}" target="_blank" rel="noopener">${r.link ? 'See it on the résumé' : 'See this role on the résumé'} ↗</a></li>`).join('')}</ul>
    <div class="stats"><div><b>${g[0].length}</b><span>Hard skills</span></div><div><b>${g[1].length}</b><span>Tools</span></div><div><b>${g[2].length}</b><span>Soft skills</span></div><div><b>${ev.length}</b><span>Evidence</span></div></div>
    <div class="sec"><div class="micro"><span>Skills used</span><span>${items.length}</span></div><div class="conn">${g.map((x, c) => x.length ? `<div class="micro">${COLNAME[c]}</div><div class="chips">${x.map(chip).join('')}</div>` : '').join('')}</div></div>
    <div class="sec"><div class="micro"><span>Evidence</span><span>${ev.length} line${ev.length === 1 ? '' : 's'}</span></div>${evHTML(showAll ? ev : ev.slice(0, Math.min(3, evCap)), true)}${!showAll && ev.length > Math.min(3, evCap) ? `<button class="more" data-more>Show all ${ev.length} lines</button>` : ''}</div>`;
}
function teleHTML() {
  const pool = spotSec ? areaItems(spotSec) : Object.values(N);
  const top = pool.slice().sort((a, b) => deg[b.id] - deg[a.id] || a.label.localeCompare(b.label)).slice(0, 7);
  const areaRows = D.sectors.map(s => {
    const items = areaItems(s.id), c = t => items.filter(n => n.type === t).length;
    return `<div class="arow${spotSec === s.id ? ' on' : ''}" data-spot="${s.id}"><span>${SEC[s.id].num} ${esc(s.name)}</span><i class="bar2"><s style="width:${c('hard') / 15 * 100}%;background:var(--accent)"></s><s style="width:${c('tool') / 15 * 100}%;background:var(--cyan)"></s><s style="width:${c('soft') / 15 * 100}%;background:var(--muted)"></s></i><b>${items.length}</b></div>`;
  }).join('');
  const rRows = ROLES.map(r => [r.title, roleEv(r.id).filter(e => !spotSec || N[e.item].sec === spotSec).length, r.id]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const sp = spotSec ? `<span style="color:var(--cyan)">${SEC[spotSec].num} ${esc(SEC[spotSec].name)}</span>` : '';
  return `<div class="micro" style="color:var(--accent);display:flex;justify-content:space-between">Skill telemetry &amp; evidence${sp}</div>
    <p class="empty">Click any skill, tool or company to lock its trace; this panel switches to its evidence.</p>
    ${VAR.dom === 'panel' ? `<div class="pdom">${domButtons()}</div>` : ''}
    <div class="stats"><div><b>${D.hard.length}</b><span>Hard skills</span></div><div><b>${D.tools.length}</b><span>Tools</span></div><div><b>${D.soft.length}</b><span>Soft skills</span></div><div><b>${ROLES.length}</b><span>Companies</span></div></div>
    <div class="sec"><div class="micro"><span>Links</span><span>${L.length}</span></div>
      <div class="split"><s style="width:${withinN / L.length * 100}%;background:var(--cyan)"></s><s style="width:${crossN / L.length * 100}%;background:var(--accent)"></s></div>
      <div class="legendrow"><span><b>${withinN}</b>within one area</span><span><b>${crossN}</b>cross-area</span></div></div>
    <div class="sec"><div class="micro"><span>Items by area</span><span>${total}</span></div><div class="rows">${areaRows}</div></div>
    <div class="two"><div class="sec"><div class="micro"><span>Evidence by company</span><span>${rRows.reduce((s, x) => s + x[1], 0)}</span></div>${rRows.length ? bars(rRows, rRows[0][1], 'var(--accent-warm)') : ''}</div>
    <div class="sec"><div class="micro"><span>Most linked</span><span>links</span></div>${bars(top.map(n => [n.label, deg[n.id], n.id]), deg[top[0].id], 'var(--cyan)')}</div></div>`;
}
function renderPanel() {
  if (!panelEl) return;
  const coP = !locked && VAR.panelCo ? VAR.panelCo() : null;
  const lst = !locked && VAR.panelList ? VAR.panelList() : null;
  const html = lst ? lst : !locked ? (coP ? `<div class="pdom">${domButtons()}</div>` + roleHTML(coP) : teleHTML()) : R[locked] ? roleHTML(locked) : itemHTML(locked);
  panelEl.innerHTML = `<div class="fade">${html}</div>`;
  panelEl.classList.toggle('is-tele', !lst && !locked && !coP);
  /* the panel never scrolls: show fewer evidence lines (with a Show all button) when it would outgrow the fan */
  if ((locked || coP) && !showAll && evCap > 1 && panelEl.offsetHeight > PLIM + 1) { evCap--; renderPanel(); return; }
  evCap = 9;
  layout();
  VAR.onPanel && VAR.onPanel();
}
function makePanel(style) {
  panelEl = H('aside', 'panel', stage); css(panelEl, style);
  panelEl.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'); if (go) { e.stopPropagation(); locked = null; lock(go.dataset.go); return; }
    if (e.target.closest('[data-more]')) { e.stopPropagation(); showAll = true; renderPanel(); return; }
    if (e.target.closest('[data-rel]')) { e.stopPropagation(); if (!locked && VAR.onEsc) VAR.onEsc(); else unlock(); }
  });
}

/* ---------- shared pieces ---------- */
function colHead(p, c, x, y, align) {
  const h = H('div', 'colh micro t-' + COLTYPE[c], p, `<i class="dot"></i>${COLNAME[c]}`);
  css(h, { top: y }); if (align === 'right') css(h, { right: x }); else css(h, { left: x });
}
function itemLabel(p, n, o) {
  const e = H('div', 'it t-' + n.type + (o.right ? ' r' : '') + (o.nb ? ' nb' : '') + (o.cls ? ' ' + o.cls : ''), p,
    `${o.right ? '' : mark(n)}<span class="nm">${esc(n.label)}${o.ul ? `<i class="ul" style="width:${o.ul}px"></i>` : ''}</span>${o.right ? mark(n) : ''}`);
  if (o.right) css(e, { right: o.x, top: o.y }); else css(e, { left: o.x, top: o.y });
  if (o.w) css(e, { width: o.w });
  regN(n.id, e); bind(n.id, e); return e;
}
function roleColumn(p, svg, x, y0, h, w, anchors, o) {
  const shown = ROLES.filter(r => !o.only || o.only.has(r.id));
  const pitch = h / shown.length, P = {};
  shown.forEach((r, i) => {
    const n = roleEv(r.id).length, rh = Math.max(30, Math.min(pitch - 10, n * 3.6)), y = y0 + i * pitch + (pitch - rh) / 2;
    const e = H('div', 'ro t-role', p, `<i class="mk"></i><span class="tx"><span class="tt">${esc(r.title)}</span>${o.dates ? `<span class="dt">${esc(r.roles.map(x => x.d.slice(-4)).filter((v, k, a) => a.indexOf(v) === k).join(' · '))}</span>` : ''}</span>`);
    css(e, { left: x, top: y, width: w, height: rh }); regN(r.id, e); bind(r.id, e);
    P[r.id] = y + rh / 2;
  });
  const g = S('g', {}, svg); svg.insertBefore(g, svg.firstChild);
  RL.forEach(l => { const a = anchors[l.item]; if (!a || P[l.role] == null) return; regL(l.k, S('path', { class: 'rl' + (o.hv && o.hv.has(l.item) ? ' hv' : ''), d: bez(a.x, a.y, x - 6, P[l.role]), 'stroke-width': (1 + l.n * 1.1).toFixed(1) }, g)); });
}
function baryOrder(cols) {
  cols = cols.map(c => c.map(n => n.id));
  const idx = () => { const m = {}; cols.forEach(c => c.forEach((id, i) => m[id] = i / Math.max(1, c.length - 1))); return m; };
  const nb = id => L.filter(l => l.s === id || l.t === id).map(l => l.s === id ? l.t : l.s);
  for (let it = 0; it < 12; it++) [1, 0, 2].forEach(c => { const m = idx(); cols[c].sort((a, b) => { const f = id => { const v = nb(id).filter(x => m[x] != null).map(x => m[x]); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; }; return f(a) - f(b); }); });
  return cols.map(c => c.map(id => N[id]));
}
/* focus-zoom filter: the area's own items plus the items they link to elsewhere */
function zoomSet() {
  if (!(VAR.focus === 'zoom' && spotSec)) return null;
  const links = L.filter(l => N[l.s].sec === spotSec || N[l.t].sec === spotSec);
  const ids = new Set(areaItems(spotSec).map(n => n.id)); links.forEach(l => { ids.add(l.s); ids.add(l.t); });
  return { links, ids, roles: new Set(RL.filter(l => N[l.item].sec === spotSec).map(l => l.role)) };
}
function gradDefs(svg) {
  const defs = S('defs', {}, svg);
  [['g1', '#ff8a5c', '#4fd8eb'], ['g2', '#4fd8eb', '#9aa7bb']].forEach(([id, a, b]) => {
    const g = S('linearGradient', { id, x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    S('stop', { offset: 0, 'stop-color': a }, g); S('stop', { offset: 1, 'stop-color': b }, g);
  });
}

/* ================= vertical toolkit (r5) ================= */
const MC = document.createElement('canvas').getContext('2d');
const tw = (s, px = 17) => { MC.font = `400 ${px}px "Space Grotesk"`; return Math.ceil(MC.measureText(s).width); };
const lw = n => tw(n.label) + (n.type === 'tool' ? 32 : 19);
const yrs = r => r.roles.map(x => { const m = x.d.match(/\d{4}/g) || []; return m.length > 1 && m[0] !== m[m.length - 1] ? m[0] + '–' + m[m.length - 1] : m[0]; }).join(' · ');
const vband = (x0, y0, x1, y1, t) => { const m = (y0 + y1) / 2; return `M${x0},${y0}C${x0},${m} ${x1},${m} ${x1},${y1}L${x1 + t},${y1}C${x1 + t},${m} ${x0 + t},${m} ${x0 + t},${y0}Z`; };
const vbez = (x0, y0, x1, y1) => { const m = (y0 + y1) / 2; return `M${x0},${y0}C${x0},${m} ${x1},${m} ${x1},${y1}`; };
const TR = { hard: 0, tool: 1, soft: 2 };
const GRAD = { 'hard>tool': 'v1', 'tool>soft': 'v2', 'soft>tool': 'v3', 'tool>hard': 'v4' };
function vGrad(svg) {
  const defs = S('defs', {}, svg);
  [['v1', '#ff8a5c', '#4fd8eb'], ['v2', '#4fd8eb', '#9aa7bb'], ['v3', '#9aa7bb', '#4fd8eb'], ['v4', '#4fd8eb', '#ff8a5c']].forEach(([id, a, b]) => {
    const g = S('linearGradient', { id, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    S('stop', { offset: 0, 'stop-color': a }, g); S('stop', { offset: 1, 'stop-color': b }, g);
  });
}
function prep() {
  const z = zoomSet(), keep = n => !z || z.ids.has(n.id), pick = arr => arr.map(x => N[x.id]).filter(keep);
  const LL = z ? z.links : L, dg = {};
  LL.forEach(l => { dg[l.s] = (dg[l.s] || 0) + 1; dg[l.t] = (dg[l.t] || 0) + 1; });
  const roles = ROLES.filter(r => !z || z.roles.has(r.id)), rs = new Set(roles.map(r => r.id));
  return { z, hard: pick(D.hard), tool: pick(D.tools), soft: pick(D.soft), LL, dg, roles, nb: n => !!z && n.sec !== spotSec,
    RLs: RL.filter(l => (!z || z.ids.has(l.item)) && rs.has(l.role)) };
}
function vorder(rows, LL) {
  rows = rows.map(r => r.slice());
  const nbr = {}; LL.forEach(l => { (nbr[l.s] = nbr[l.s] || []).push(l.t); (nbr[l.t] = nbr[l.t] || []).push(l.s); });
  for (let it = 0; it < 14; it++) {
    const pos = {}; rows.forEach(r => r.forEach((n, i) => pos[n.id] = (i + .5) / r.length));
    rows.forEach(r => {
      const b = {}; r.forEach(n => { const v = (nbr[n.id] || []).filter(x => pos[x] != null && !r.some(m => m.id === x)).map(x => pos[x]); b[n.id] = v.length ? v.reduce((a, c) => a + c, 0) / v.length : 9; });
      r.sort((a, c) => TR[a.type] - TR[c.type] || SEC[a.sec].i - SEC[c.sec].i || b[a.id] - b[c.id] || deg[c.id] - deg[a.id] || a.label.localeCompare(c.label));
    });
  }
  return rows;
}
const grpKey = n => n.type + n.sec;
function place(nodes, x0, x1, slot, sg = 24) {
  let ws = nodes.map(slot); const ch = nodes.filter((n, i) => i && grpKey(n) !== grpKey(nodes[i - 1])).length;
  let sum = ws.reduce((a, b) => a + b, 0); const room = x1 - x0 - ch * sg;
  if (sum > room) { ws = ws.map(w => w * room / sum); sum = room; }
  const g = (room - sum) / Math.max(1, nodes.length), out = {}; let x = x0 + g / 2;
  nodes.forEach((n, i) => { if (i && grpKey(n) !== grpKey(nodes[i - 1])) x += sg; out[n.id] = Math.round(x + ws[i] / 2); x += ws[i] + g; });
  return out;
}
function tierMW(nodes, cx, k, x0, x1, cap) {
  return nodes.map((n, i) => {
    const c = cx[n.id], lft = i - k >= 0 ? c - cx[nodes[i - k].id] : 2 * (c - x0), rgt = i + k < nodes.length ? cx[nodes[i + k].id] - c : 2 * (x1 - c);
    return Math.max(60, Math.min(cap, Math.min(lft, rgt) - 16));
  });
}
function tip(txt, e) {
  let t = diagEl.querySelector('.vk-tip'); if (!t) t = H('div', 'vk-tip', diagEl);
  if (!txt) { t.classList.remove('on'); return; }
  t.textContent = txt; const w = t.offsetWidth;
  css(t, { left: Math.max(0, Math.min(DW - w - 4, e.offsetLeft + e.offsetWidth / 2 - w / 2)), top: e.offsetTop - 50 }); t.classList.add('on');
}
function vLabel(p, n, o = {}) {
  const e = H('div', 'it t-' + n.type + (o.nb ? ' nb' : '') + (o.rot ? ' ' + o.rot : '') + (o.logo ? ' vlo' : '') + (o.cls ? ' ' + o.cls : ''), p,
    o.logo ? mark(n) : `${mark(n)}<span class="nm">${esc(n.label)}</span>`);
  if (o.mw && !o.rot && !o.logo && lw(n) > o.mw) { e.classList.add('vw'); css(e, { width: o.mw }); }
  if (o.logo) { e.addEventListener('mouseenter', () => tip(n.label, e)); e.addEventListener('mouseleave', () => tip(null)); }
  regN(n.id, e); bind(n.id, e); return e;
}
const at = (e, cx, y, x0, x1) => { const w = e.offsetWidth; css(e, { left: Math.round(Math.max(x0, Math.min(x1 - w, cx - w / 2))), top: Math.round(y) }); return e; };
const rect = (g, n, x, y, w, h, extra) => { const b = S('rect', { class: 'bar t-' + n.type + (extra || ''), x, y, width: w, height: Math.max(h, 2), rx: 2 }, g); regN(n.id, b); bind(n.id, b); return b; };
const ANG = 50 * Math.PI / 180;

function moreHead(p, x, y, txt) { return css(H('div', 'colh micro t-tool', p, `<i class="dot"></i>${txt}`), { left: x, top: y }); }
function overlay(d, W, Hh) { const ov = S('svg', { class: 'vk-ov', width: W, height: Hh }); d.prepend(ov); ov.style.marginBottom = -Hh + 'px'; return ov; }
function tagEl(p, r) { const e = H('div', 'ro t-role vk-tag', p, `<i class="mk"></i><span class="tt">${esc(r.title)}</span>`); regN(r.id, e); bind(r.id, e); return e; }
function wrapRow(els, x0, w, y, gapX, lineH) {
  const lines = [[]]; let cur = 0;
  els.forEach(e => { const ew = e.offsetWidth; if (cur && cur + gapX + ew > w) { lines.push([]); cur = 0; } cur += (cur ? gapX : 0) + ew; lines[lines.length - 1].push(e); });
  lines.forEach((ln, j) => { const tot = ln.reduce((a, e) => a + e.offsetWidth, 0) + gapX * (ln.length - 1); let x = x0 + (w - tot) / 2; ln.forEach(e => { css(e, { left: Math.round(x), top: y + j * lineH }); x += e.offsetWidth + gapX; }); });
  return lines.length * lineH;
}

/* ================= round 9b r6: skill-tree variants (grown from S4) ================= */
let TIM = [];
const later = (f, ms) => TIM.push(setTimeout(f, ms));
const hsort = p => p.hard.slice().sort((a, b) => SEC[a.sec].i - SEC[b.sec].i || (p.dg[b.id] || 0) - (p.dg[a.id] || 0));
function treeOf(h, p) {
  const tl = p.LL.filter(l => l.s === h.id && N[l.t].type === 'tool'), tools = tl.map(l => l.t), ts = new Set(tools);
  const sl = p.LL.filter(l => ts.has(l.s) && N[l.t].type === 'soft');
  const softs = [...new Set(sl.map(l => l.t))].sort((a, b) => SEC[N[a].sec].i - SEC[N[b].sec].i);
  const ri = new Set(p.roles.map(r => r.id));
  const rs = ROLES.filter(r => ri.has(r.id) && RL.some(l => l.item === h.id && l.role === r.id));
  return { h, tl, tools, sl, softs, rs };
}
const rlOf = (item, role) => RL.find(l => l.item === item && l.role === role);
const midX = e => e.offsetLeft + e.offsetWidth / 2;
const botY = e => e.offsetTop + e.offsetHeight;
const gx = (a, b) => Math.abs(a - b) < 1 ? b + 1 : b; /* keeps a gradient stroke's box from collapsing to zero width */
const PD = (g, cls, d, extra) => S('path', Object.assign({ class: cls, d, pathLength: 1 }, extra || {}), g);
const hsh = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
function soilDefs(svg) {
  const defs = S('defs', {}, svg);
  const g = S('linearGradient', { id: 'soil', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  [[0, 0], [.5, .75], [1, 0]].forEach(([o, a]) => S('stop', { offset: o, 'stop-color': '#ff8a5c', 'stop-opacity': a }, g));
  const r = S('radialGradient', { id: 't2c' }, defs);
  [[0, .55], [.45, .14], [1, 0]].forEach(([o, a]) => S('stop', { offset: o, 'stop-color': '#ff8a5c', 'stop-opacity': a }, r));
}
function strip(ct, p, y, W) {
  colHead(ct, 3, 0, y);
  const tg = H('div', 'vk-tags', ct); css(tg, { left: 0, top: y + 36, width: W }); p.roles.forEach(r => tagEl(tg, r));
  return y + 36 + tg.offsetHeight;
}
function tagsAt(par, list, x, y, w, center, cls) {
  const t = H('div', 'vk-tags' + (cls ? ' ' + cls : ''), par); list.forEach(r => tagEl(t, r));
  css(t, { left: x, top: y, width: w, justifyContent: center ? 'center' : 'flex-start' }); return t;
}
/* one centred line when it fits; otherwise equal slots with wrapped names (never a second line of labels) */
function rowFit(els, x0, w, y, gap) {
  if (!els.length) return;
  const tot = els.reduce((a, e) => a + e.offsetWidth, 0) + gap * (els.length - 1);
  if (tot <= w) { let x = x0 + (w - tot) / 2; els.forEach(e => { css(e, { left: Math.round(x), top: y }); x += e.offsetWidth + gap; }); return; }
  const slot = w / els.length;
  els.forEach((e, i) => { if (e.offsetWidth > slot - 14) { e.classList.add('vw'); css(e, { width: Math.floor(slot - 14) }); } at(e, x0 + (i + .5) * slot, y, x0, x0 + w); });
}
function moreBlock(ct, p, y, W, shownT, shownS, nc = 5) {
  const restT = p.tool.filter(n => !shownT.has(n.id)), restS = p.soft.filter(n => !shownS.has(n.id)), ri = new Set(p.roles.map(r => r.id));
  if (restS.length) { colHead(ct, 2, 0, y); y += 40; const se = restS.map(n => vLabel(ct, n, { nb: p.nb(n) })); y += wrapRow(se, 0, W, y, 40, 40) + 30; }
  if (restT.length) {
    moreHead(ct, 0, y, 'More tools'); y += 44;
    const cw = W / nc; let rowH = 0;
    restT.sort((a, b) => SEC[a.sec].i - SEC[b.sec].i || a.label.localeCompare(b.label)).forEach((n, i) => {
      const x = (i % nc) * cw, e = vLabel(ct, n, { nb: p.nb(n) }); css(e, { left: x, top: y });
      const tags = H('div', 'vk-tags', ct); css(tags, { left: x + 32, top: y + 32, width: cw - 48, gap: '4px 18px' });
      ROLES.filter(r => ri.has(r.id) && RL.some(l => l.item === n.id && l.role === r.id)).forEach(r => tagEl(tags, r));
      rowH = Math.max(rowH, 32 + tags.offsetHeight + 26);
      if (i % nc === nc - 1 || i === restT.length - 1) { y += rowH; rowH = 0; }
    });
  }
  return y;
}
/* draw-in as the page scrolls each group into the window; a timer marks each group done, and VAR.finish forces every group to its final drawn state */
function drawIn(d, groups) {
  const rev = gr => { if (!gr.g.classList.contains('dr-pre')) return; gr.g.classList.remove('dr-pre'); later(() => gr.g.classList.add('dr-done'), 1400); };
  const scan = () => { const r = d.getBoundingClientRect(), k = r.height / (d.offsetHeight || 1), t = Math.max(0, -r.top / k), b = (innerHeight - r.top) / k; groups.forEach(gr => { if (gr.y0 < b - 30 && gr.y1 > t + 30) rev(gr); }); };
  later(scan, 60); later(scan, 900);
  VAR.finish = () => groups.forEach(gr => { gr.g.classList.remove('dr-pre'); gr.g.classList.add('dr-done'); });
  VAR.animState = () => ({ undrawn: groups.filter(gr => !gr.g.classList.contains('dr-done')).length, groups: groups.length,
    offsets: [...new Set([...diagEl.querySelectorAll('.dr')].map(e => getComputedStyle(e).strokeDashoffset))].join(',') });
  return scan;
}


/* ================= round 9b r7: fan-out refinements (grown from T3) ================= */
/* company years on a shared scale: month precision where the résumé gives months; a bare year covers that year */
const spanOf = x => {
  const m = [...x.d.matchAll(/(?:(\d{2})\/)?(\d{4})/g)];
  const v = m.map(a => +a[2] + (a[1] ? (+a[1] - 1) / 12 : 0));
  const last = m[m.length - 1];
  return [v[0], v[v.length - 1] + (last[1] ? 1 / 12 : 1)];
};
const YSPAN = ROLES.flatMap(r => r.roles.map(spanOf));
const Y0 = Math.floor(Math.min(...YSPAN.map(s => s[0]))), Y1 = Math.ceil(Math.max(...YSPAN.map(s => s[1])));
const maxW = (list, px = 17, pad = 0) => Math.max(...list.map(s => tw(s, px))) + pad;
const SOFTW = () => Math.max(...D.soft.map(n => lw(n)));
const TOOLW = () => Math.max(...D.tools.map(n => lw(n)));
const LABW = () => Math.max(maxW(D.hard.map(n => n.label), 22), maxW(D.sectors.map((s, i) => String(i + 1).padStart(2, '0') + ' ' + s.name.toUpperCase()), 16, 34));
const YRSW = () => maxW(ROLES.map(yrs), 16);
const later2 = (f, ms) => later(f, ms);

/* shared T3 row: label, stem, hub, tools on an arc, soft skills, companies (text | span bar | timeline lanes) */
function fanRow(ct, svg, h, T, p, G) {
  const nT = T.tools.length, nS = T.softs.length, nC = T.rs.length;
  const head = G.labTop ? 46 : 0;
  const body = Math.max(nT * G.pT, nS * G.pS, nC * G.pC, G.minH || 150);
  const top = G.top, hgt = head + body, cy = Math.round(top + head + body / 2);
  const g = S('g', { class: 'dr-pre' }, svg);
  const hl = vLabel(ct, h, { cls: 'vk-big', nb: p.nb(h) });
  const dm = G.noCap ? H('div', 't3-dm', null) : H('div', 'micro t-txt t3-dm', ct, `<em>${SEC[h.sec].num}</em> ${esc(SEC[h.sec].name)}`);
  const OX = G.OX;
  if (G.labTop) {
    css(hl, { left: G.x0, top }); css(dm, { left: G.x0 + hl.offsetWidth + 22, top: top + 6 });
    regN(h.id, PD(g, (G.stem || 't3-stem') + ' dr', `M${OX},${top + 38}V${cy}`));
  } else if (G.labRight) {
    css(hl, { left: G.x0 + G.labW - hl.offsetWidth, top: cy - 14 }); css(dm, { left: G.x0 + G.labW - dm.offsetWidth, top: cy + 22 });
    regN(h.id, PD(g, (G.stem || 't3-stem') + ' dr', `M${G.x0 + G.labW + 18},${cy}L${OX},${cy + .6}`));
  } else {
    css(hl, { left: G.x0, top: cy - 14 }); css(dm, { left: G.x0, top: cy + 24 });
    regN(h.id, PD(g, (G.stem || 't3-stem') + ' dr', `M${G.x0 + hl.offsetWidth + 16},${cy}L${OX},${cy + .6}`));
  }
  if (G.hubRing) S('circle', { class: 'f1-ring', cx: OX, cy, r: 11 }, g);
  S('circle', { class: 't3-hub', cx: OX, cy, r: G.hubRing ? 5 : 6 }, g);
  const maxDy = (nT - 1) / 2 * G.pT, R = Math.max(G.R, maxDy + (G.labTop ? 34 : 60));
  if (G.guide && nT > 1) {
    const a = Math.asin(Math.min(1, (maxDy + 18) / R));
    S('path', { class: 'f1-arc', d: `M${OX + R * Math.cos(a)},${cy - R * Math.sin(a)}A${R},${R} 0 0 1 ${OX + R * Math.cos(a)},${cy + R * Math.sin(a)}` }, g);
  }
  const te = T.tools.map((id, i) => {
    const dy = (i - (nT - 1) / 2) * G.pT, x = Math.round(OX + Math.sqrt(Math.max(0, R * R - dy * dy))), ty = Math.round(cy + dy);
    const e = vLabel(ct, N[id], { nb: p.nb(N[id]), cls: 't1-leaf' }); css(e, { left: x, top: ty - 11 });
    regL(T.tl[i].k, PD(g, 't3-br dr', bez(OX + 6, cy, x - (G.guide ? 14 : 10), ty + (dy ? 0 : .6)), { stroke: 'url(#g1)', style: '--dl:140ms' }));
    if (G.guide) regN(id, S('circle', { class: 'f1-node', cx: x - 8, cy: ty, r: 3.5 }, g));
    return e;
  });
  const SX = G.SX != null ? G.SX : (te.length ? Math.max(...te.map(e => e.offsetLeft + e.offsetWidth)) : OX) + 60;
  const se = T.softs.map((id, j) => { const e = vLabel(ct, N[id], { nb: p.nb(N[id]) }); css(e, { left: SX, top: Math.round(cy + (j - (nS - 1) / 2) * G.pS - 11) }); return e; });
  const lx = te.length ? Math.max(...te.map(e => e.offsetLeft + e.offsetWidth)) + 14 : 0;
  T.sl.forEach(l => {
    const a = te[T.tools.indexOf(l.s)], b = se[T.softs.indexOf(l.t)], ay = a.offsetTop + 11, by = b.offsetTop + 11, m = (lx + SX - 10) / 2, e = by === ay ? .6 : 0;
    regL(l.k, PD(g, 't3-br dr', `M${a.offsetLeft + a.offsetWidth + 8},${ay}H${lx}C${m},${ay} ${m},${by + e} ${SX - 10},${by + e}`, { stroke: 'url(#g2)', style: '--dl:340ms' }));
  });
  const ce = [];
  if (G.co === 'axis') {
    const A = G.ax, sx = se.length ? Math.max(...se.map(e => e.offsetLeft + e.offsetWidth)) + 16 : lx;
    T.rs.forEach((r, k) => {
      const ly = Math.round(cy + (k - (nC - 1) / 2) * G.pC), segs = r.roles.map(spanOf);
      const x0 = A.x(segs.reduce((a, s) => Math.min(a, s[0]), 99999));
      segs.forEach(s => { const sg = H('div', 'f5-seg', ct); css(sg, { left: Math.round(A.x(s[0])), top: ly + 6, width: Math.max(8, Math.round(A.x(s[1]) - A.x(s[0]))) }); regN(r.id, sg); bind(r.id, sg); });
      const e = H('div', 'ro t-role f5-co', ct, `<span class="tt">${esc(r.title)}</span><span class="dt">${esc(yrs(r))}</span>`);
      css(e, { top: ly - 22 }); const w = e.offsetWidth; css(e, { left: Math.round(Math.min(x0, A.x1 - w)) }); regN(r.id, e); bind(r.id, e);
      regN(r.id, PD(g, 'f5-ln dr', bez(sx, cy, x0 - 6, ly + 9 + (ly + 9 === cy ? .6 : 0)), { style: '--dl:460ms' }));
      S('circle', { class: 'f5-end', cx: x0, cy: ly + 9, r: 4 }, g);
      ce.push(e);
    });
  } else {
    T.rs.forEach((r, k) => {
      let tx;
      if (G.co === 'span') {
        const segs = r.roles.map(spanOf).map(s => `<s style="left:${((s[0] - Y0) / (Y1 - Y0) * 100).toFixed(2)}%;width:${Math.max(4, (s[1] - s[0]) / (Y1 - Y0) * 100).toFixed(2)}%"></s>`).join('');
        tx = `<span class="tt">${esc(r.title)}</span><span class="f1-sp"><i class="f1-trk" style="width:${G.trk}px">${segs}</i><span class="dt">${esc(yrs(r))}</span></span>`;
      } else tx = `<span class="tt">${esc(r.title)}</span><span class="dt${G.coWrap ? ' vk-wr' : ''}">${esc(yrs(r))}</span>`;
      const e = H('div', 'ro t-role' + (G.coCls ? ' ' + G.coCls : ''), ct, `<i class="mk"></i><span class="tx">${tx}</span>`);
      css(e, { left: G.CX, width: G.coW }); css(e, { top: Math.round(cy + (k - (nC - 1) / 2) * G.pC - e.offsetHeight / 2) });
      regN(r.id, e); bind(r.id, e); ce.push(e);
    });
  }
  T.tools.forEach(id => G.shownT && G.shownT.add(id)); T.softs.forEach(id => G.shownS && G.shownS.add(id));
  return { top, hgt, cy, g, hl, te, se, ce };
}
/* T3's sticky mini-map, reusable */
function miniMap(d, map, rows, endY, title) {
  H('div', 'micro t3-mh', map, title || 'Skill trees');
  let last; const mis = [];
  const jump = top => { d.scrollTop = top; spy(); };
  rows.forEach(r => {
    if (r.h && r.h.sec !== last) { last = r.h.sec; H('div', 't3-md', map, `<em>${SEC[r.h.sec].num}</em>${esc(SEC[r.h.sec].name)}`); }
    const b = H('button', 't3-mi', map, `<i></i>${r.h ? esc(r.h.label) : 'More tools'}`); if (!r.h) b.style.marginTop = '18px';
    b.addEventListener('click', ev => { ev.stopPropagation(); r.go ? r.go() : jump(r.top); spy(); }); mis.push(b);
  });
  const spy = () => {
    const t = d.scrollTop, b = t + d.clientHeight; let cur = 0;
    rows.forEach((r, i) => { const top = r.at ? r.at() : r.top; if (top <= t + 140) cur = i; const nx = rows[i + 1] ? (rows[i + 1].at ? rows[i + 1].at() : rows[i + 1].top) : endY(); mis[i].classList.toggle('vis', top < b && nx > t); });
    mis.forEach((m, i) => m.classList.toggle('on', i === cur));
  };
  return spy;
}

/* ---- F1 Polished: right-aligned skills on equal stems, a ringed hub, a true arc with nodes, company years as a span bar on one shared scale ---- */
function f1Geo(CW) {
  const labW = LABW(), trk = 120, coW = 18 + Math.max(maxW(ROLES.map(r => r.title), 18), trk + 12 + YRSW()) + 4;
  const CX = CW - coW, softW = SOFTW(), SX = CX - 64 - softW, OX = labW + 96;
  const R = Math.max(150, Math.min(240, SX - 70 - TOOLW() - OX));
  return { x0: 0, labRight: 1, labW, OX, R, pT: 56, pS: 56, pC: 62, SX, CX, coW, co: 'span', trk, guide: 1, hubRing: 1, stem: 'f1-stem' };
}
function rF1(d, W0, Hh) {
  const W = W0 - 14, MW = 230, CW = W - MW - 40, p = prep();
  const map = H('div', 't3-map', d); css(map, { width: MW, height: Hh, marginLeft: W - MW, marginBottom: -Hh });
  const ct = H('div', 'vk-ct', d), svg = S('svg', { class: 'abs', width: CW, height: 10 }, ct); gradDefs(svg); f1Defs(svg);
  const G = f1Geo(CW), shownT = new Set(), shownS = new Set(); Object.assign(G, { shownT, shownS });
  let y = strip(ct, p, 0, CW) + 44;
  colHead(ct, 0, G.labW, y, null); ct.lastChild.style.left = (G.labW - ct.lastChild.offsetWidth) + 'px';
  colHead(ct, 1, G.OX + G.R - 10, y); colHead(ct, 2, G.SX, y); colHead(ct, 3, G.CX, y);
  const ax = H('div', 'f1-scale', ct, `<span class="dt">${Y0}</span><i class="f1-trk" style="width:${G.trk}px"></i><span class="dt">${Y1 - 1}</span>`); css(ax, { left: G.CX + 18, top: y + 30 });
  y += 92;
  const groups = [], rows = [];
  hsort(p).forEach(h => {
    const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y }));
    groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt }); rows.push({ top: Math.max(0, r.top - 40), h });
    y = r.top + r.hgt + 44; S('path', { class: 'vk-gd', d: `M0,${y}H${CW}` }, svg); y += 52;
  });
  const moreTop = y; y = moreBlock(ct, p, y, CW, shownT, shownS, 4);
  if (y > moreTop + 10) rows.push({ top: moreTop - 20 });
  svg.setAttribute('height', y + 20); css(ct, { width: CW, height: y + 30 });
  const spy = miniMap(d, map, rows, () => y);
  const scan = drawIn(d, groups); d.onscroll = () => { scan(); spy(); }; spy();
}
function f1Defs(svg) {
  const defs = svg.querySelector('defs'), g = S('linearGradient', { id: 'f1s', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
  [[0, .25], [1, 1]].forEach(([o, a]) => S('stop', { offset: o, 'stop-color': '#ff8a5c', 'stop-opacity': a }, g));
}

/* ---- F2 Domain bands: rows grouped under full-width domain headers on a faint tint; a domain progress rail synced with the panel ---- */
function rF2(d, W0, Hh) {
  const W = W0 - 14, MW = 230, CW = W - MW - 40, p = prep();
  const map = H('div', 't3-map f2-rail', d); css(map, { width: MW, height: Hh, marginLeft: W - MW, marginBottom: -Hh });
  const ct = H('div', 'vk-ct', d), svg = S('svg', { class: 'abs', width: CW, height: 10 }, ct); gradDefs(svg); f1Defs(svg);
  const G = f1Geo(CW), shownT = new Set(), shownS = new Set(); Object.assign(G, { shownT, shownS });
  let y = strip(ct, p, 0, CW) + 40;
  const groups = [], secs = [];
  const hs = hsort(p);
  D.sectors.map(s => s.id).filter(id => hs.some(h => h.sec === id)).forEach((sid, si) => {
    const band = H('div', 'f2-band', ct), top = y; band.dataset.sec = sid;
    const hd = H('div', 'f2-hd t-txt', ct, `<em>${SEC[sid].num}</em>${esc(SEC[sid].name)}`); css(hd, { left: 28, top: y + 26 });
    const ch = [0, 1, 2, 3].map(c => { colHead(ct, c, 0, y + 92); return ct.lastChild; });
    css(ch[0], { left: G.labW - ch[0].offsetWidth }); css(ch[1], { left: G.OX + G.R - 10 }); css(ch[2], { left: G.SX }); css(ch[3], { left: G.CX });
    if (si === 0) { const ax = H('div', 'f1-scale', ct, `<span class="dt">${Y0}</span><i class="f1-trk" style="width:${G.trk}px"></i><span class="dt">${Y1 - 1}</span>`); css(ax, { left: G.CX + 18, top: y + 122 }); }
    y += si === 0 ? 190 : 150;
    const rws = [];
    hs.filter(h => h.sec === sid).forEach((h, k, arr) => {
      const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y, noCap: 1 }));
      groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt }); rws.push({ h, top: r.top - 40 });
      y = r.top + r.hgt + 40;
      if (k < arr.length - 1) { S('path', { class: 'vk-gd', d: `M${G.labW - 60},${y}H${CW - 20}` }, svg); y += 50; }
    });
    y += 30;
    css(band, { left: 0, top, width: CW, height: y - top });
    secs.push({ sid, top, bot: y, band, rws });
    y += 34;
  });
  const moreTop = y; y = moreBlock(ct, p, y, CW, shownT, shownS, 4);
  svg.setAttribute('height', y + 20); css(ct, { width: CW, height: y + 30 });
  /* rail */
  H('div', 'micro t3-mh', map, 'Domains');
  const rail = H('div', 'f2-rl', map), avail = Hh - 120, total = secs.reduce((a, s) => a + s.bot - s.top, 0);
  const jump = top => { d.scrollTop = Math.max(0, top); upd(); };
  const blocks = secs.map(s => {
    const blk = 30 + s.rws.length * 34 + 22, hh = Math.max(blk, Math.round((s.bot - s.top) / total * avail));
    const el = H('div', 'f2-rs', rail); el.style.height = hh + 'px';
    const tr = H('i', 'f2-tr', el), fill = H('s', 'f2-fl', tr);
    const b = H('button', 'f2-rd', el, `<em>${SEC[s.sid].num}</em>${esc(SEC[s.sid].name)}`); b.addEventListener('click', ev => { ev.stopPropagation(); jump(s.top); });
    const items = s.rws.map(r => { const ib = H('button', 'f2-ri', el, esc(r.h.label)); ib.addEventListener('click', ev => { ev.stopPropagation(); jump(r.top); }); return ib; });
    return { s, el, fill, items };
  });
  if (y > moreTop + 10) { const b = H('button', 'f2-rd f2-more', rail, 'More tools'); b.addEventListener('click', ev => { ev.stopPropagation(); jump(moreTop - 20); }); }
  let cur = null;
  const mark = () => panelEl && panelEl.querySelectorAll('.pdom [data-spot]').forEach(b => b.classList.toggle('f2-here', b.dataset.spot === cur));
  const upd = () => {
    const t = d.scrollTop, probe = t + d.clientHeight * .35; cur = null;
    blocks.forEach(B => {
      const s = B.s, f = Math.max(0, Math.min(1, (probe - s.top) / (s.bot - s.top)));
      B.fill.style.height = (f * 100).toFixed(1) + '%';
      const here = probe >= s.top && probe < s.bot + 34; if (here) cur = s.sid;
      B.el.classList.toggle('on', here);
      B.items.forEach((ib, i) => { const r = s.rws[i], nx = s.rws[i + 1] ? s.rws[i + 1].top : s.bot; ib.classList.toggle('vis', r.top < t + d.clientHeight && nx > t); ib.classList.toggle('on', probe >= r.top && probe < nx); });
    });
    mark();
  };
  VAR.onPanel = mark;
  VAR.onSpot = () => { secs.forEach(s => s.band.classList.toggle('off', !!spotSec && s.sid !== spotSec)); if (spotSec) { const s = secs.find(x => x.sid === spotSec); if (s) jump(s.top); } };
  const scan = drawIn(d, groups); d.onscroll = () => { scan(); upd(); }; upd();
}

/* ---- F3 Two-up: two fan-out columns side by side (shortest column first), skill above its fan, sticky domain bar ---- */
function rF3(d, W0, Hh) {
  const W = W0 - 14, p = prep(), BH = 64;
  const bar = H('div', 'f-stk f3-bar', d); css(bar, { width: W, height: BH, marginBottom: -BH });
  const ct = H('div', 'vk-ct', d), svg = S('svg', { class: 'abs', width: W, height: 10 }, ct); gradDefs(svg);
  const gap = 56, CW2 = Math.floor((W - gap) / 2), shownT = new Set(), shownS = new Set();
  const OXr = 10, R = 120, softW = SOFTW(), coW = Math.max(150, Math.min(200, CW2 - (OXr + 134 + TOOLW() + 56 + softW + 48)));
  const CXr = CW2 - coW, SXr = CXr - 48 - softW;
  let y = BH + 20; y = strip(ct, p, y, W) + 46;
  const colY = [y, y], groups = [], rows = [];
  hsort(p).forEach(h => {
    const c = colY[0] <= colY[1] ? 0 : 1, x0 = c * (CW2 + gap);
    const r = fanRow(ct, svg, h, treeOf(h, p), p, { x0, top: colY[c], labTop: 1, OX: x0 + OXr, R, pT: 50, pS: 48, pC: 66, minH: 130, SX: x0 + SXr, CX: x0 + CXr, coW, co: 'text', coWrap: 1, coCls: 'f3-co', shownT, shownS });
    groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt }); rows.push({ h, top: r.top, c });
    colY[c] = r.top + r.hgt + 36; S('path', { class: 'vk-gd', d: `M${x0},${colY[c]}H${x0 + CW2}` }, svg); colY[c] += 44;
  });
  S('path', { class: 'f3-mid', d: `M${CW2 + gap / 2},${colY[0] > colY[1] ? y : y}V${Math.max(...colY) - 44}` }, svg);
  let yy = Math.max(...colY);
  const moreTop = yy; yy = moreBlock(ct, p, yy, W, shownT, shownS, 6);
  svg.setAttribute('height', yy + 20); css(ct, { width: W, height: yy + 30 });
  /* sticky domain bar: jump to a domain's first tree; the domain in view is marked */
  H('span', 'micro f3-bl', bar, 'Jump to');
  const secs = D.sectors.map(s => s.id).filter(id => rows.some(r => r.h.sec === id));
  const firstTop = sid => Math.min(...rows.filter(r => r.h.sec === sid).map(r => r.top));
  const bs = secs.map(sid => { const b = H('button', 'f3-db', bar, `<em>${SEC[sid].num}</em>${esc(SEC[sid].name)}`); b.addEventListener('click', ev => { ev.stopPropagation(); d.scrollTop = Math.max(0, firstTop(sid) - BH - 24); upd(); }); return b; });
  if (yy > moreTop + 10) { const b = H('button', 'f3-db', bar, 'More tools'); b.addEventListener('click', ev => { ev.stopPropagation(); d.scrollTop = moreTop - BH - 10; upd(); }); bs.push(b); }
  const lg = H('div', 'f3-lg', bar); [0, 1, 2, 3].forEach(c => { const e = H('div', 'micro t-' + COLTYPE[c] + ' f3-li', lg, `<i class="dot"></i>${COLNAME[c]}`); });
  const upd = () => {
    const t = d.scrollTop + BH + 60; let cur = secs[0];
    rows.slice().sort((a, b) => a.top - b.top).forEach(r => { if (r.top <= t) cur = r.h.sec; });
    if (yy > moreTop + 10 && d.scrollTop + BH >= moreTop - 40) cur = 'more';
    bs.forEach((b, i) => b.classList.toggle('on', (secs[i] || 'more') === cur));
  };
  const scan = drawIn(d, groups); d.onscroll = () => { scan(); upd(); }; upd();
}

/* ---- F4 Focus expand: compact rows (skill + tool logos); one row at a time opens into the full fan; evidence in the panel ---- */
function rF4(d, W0, Hh) {
  const W = W0 - 14, MW = 230, CW = W - MW - 40, p = prep();
  const map = H('div', 't3-map', d); css(map, { width: MW, height: Hh, marginLeft: W - MW, marginBottom: -Hh });
  const ct = H('div', 'vk-ct', d);
  const G = f1Geo(CW), CH = 92, GAP = 18, shownT = new Set(), shownS = new Set();
  let y0 = strip(ct, p, 0, CW) + 40;
  const hint = H('div', 'micro f4-hint', ct, 'Hover or click a skill to open its tree'); css(hint, { left: 0, top: y0 });
  y0 += 50;
  const rows = hsort(p).map((h, i) => {
    const T = treeOf(h, p), row = H('div', 'f4-row', ct); row.dataset.i = i;
    const svgB = S('svg', { class: 'abs f4-sv', width: CW, height: 10 }, row); svgB.style.overflow = 'visible';
    const x = H('div', 'f4-x', row), svgX = S('svg', { class: 'abs', width: CW, height: 10 }, x); gradDefs(svgX); f1Defs(svgX);
    /* build the open layout inside the row (row-local coordinates), then pull label + tools out to animate between states */
    const r = fanRow(x, svgX, h, T, p, Object.assign({}, G, { top: 0, co: 'span', shownT, shownS }));
    r.g.classList.remove('dr-pre');
    const stemPath = r.g.querySelector('.f1-stem'), ring = r.g.querySelector('.f1-ring'), hub = r.g.querySelector('.t3-hub');
    const sg = S('g', { class: 'f4-sg' }, svgB);
    stemPath.setAttribute('d', `M${G.labW + 18},0L${G.OX},.6`); ring.setAttribute('cy', 0); hub.setAttribute('cy', 0); sg.append(stemPath, ring, hub);
    const dm = x.querySelector('.t3-dm');
    [r.hl, dm, ...r.te].forEach(e => row.appendChild(e));
    r.te.forEach(e => e.classList.add('f4-t'));
    const openPos = { hl: r.hl.offsetTop, dm: dm.offsetTop, te: r.te.map(e => [e.offsetLeft, e.offsetTop]), cy: r.cy };
    const ccy = CH / 2, step = 46, tx0 = G.OX + 34;
    const shutPos = { hl: ccy - 14, dm: ccy + 22, te: r.te.map((e, k) => [tx0 + k * step, ccy - 11]), cy: ccy };
    T.tools.forEach(id => shownT.add(id)); T.softs.forEach(id => shownS.add(id));
    const o = { h, i, row, x, sg, hl: r.hl, dm, te: r.te, openPos, shutPos, hgt: Math.max(r.hgt, CH), top: 0, open: false };
    row.addEventListener('mouseenter', () => { clearTimeout(o.ht); if (!o.open) o.ht = setTimeout(() => setOpen(i, true), 420); });
    row.addEventListener('mouseleave', () => clearTimeout(o.ht));
    row.addEventListener('click', ev => { if (ev.target.closest('.it,.ro')) return; ev.stopPropagation(); setOpen(i, true); });
    return o;
  });
  let cur = -1, endY = 0;
  const hOf = o => (o.open ? o.hgt : CH);
  const layout = () => {
    let y = y0;
    rows.forEach(o => {
      o.top = y; const P = o.open ? o.openPos : o.shutPos, hh = hOf(o);
      css(o.row, { left: 0, top: y, width: CW, height: hh });
      o.row.classList.toggle('f4-open', o.open);
      css(o.hl, { top: P.hl }); css(o.dm, { top: P.dm });
      o.te.forEach((e, k) => { css(e, { left: P.te[k][0], top: P.te[k][1] }); e.classList.toggle('f4-c', !o.open); });
      o.sg.style.transform = `translateY(${P.cy}px)`;
      y += hh + GAP;
    });
    endY = y;
    const mt = moreTopOf(y);
    css(ct, { width: CW, height: mt.end + 30 });
  };
  /* more tools under the rows; re-placed after each layout so it follows the open row */
  const more = H('div', 'f4-more', ct), mT = new Set(shownT), mS = new Set(shownS);
  const mEnd = moreBlock(more, p, 0, CW, mT, mS, 4); css(more, { left: 0, width: CW, height: mEnd });
  const moreTopOf = y => { css(more, { top: y + 40 }); return { top: y + 40, end: y + 40 + mEnd }; };
  const snapAll = () => { rows.forEach(o => o.row.classList.add('f4-snap')); stage.classList.add('f4-snapall'); };
  const unsnap = () => { rows.forEach(o => o.row.classList.remove('f4-snap')); stage.classList.remove('f4-snapall'); };
  function setOpen(i, keep) {
    if (i === cur) return;
    const prev = cur >= 0 ? rows[cur] : null, nx = rows[i];
    let delta = 0; if (prev && keep && prev.i < i) delta = prev.hgt - CH;
    unsnap();
    rows.forEach(o => { o.open = o.i === i; });
    cur = i; layout();
    if (delta) {
      /* the closing row was above: shift the scroll by the same amount so the opening row stays under the pointer */
      rows.forEach(o => { if (o.i > prev.i && o.i <= i) o.row.classList.add('f4-snap'); });
      more.classList.add('f4-snap');
      d.scrollTop = Math.max(0, d.scrollTop - delta);
    }
    later(snapAll, 650);
    spy();
  }
  rows[0].open = true; cur = 0; layout(); snapAll();
  rows.forEach(o => { o.row.style.zIndex = 1; });
  const mrows = rows.map(o => ({ h: o.h, at: () => Math.max(0, o.top - 30), go: () => { setOpen(o.i, false); d.scrollTop = Math.max(0, o.top - 30); } }));
  mrows.push({ at: () => endY, go: () => { d.scrollTop = endY; } });
  const spy = miniMap(d, map, mrows, () => endY + 40 + mEnd);
  VAR.after = () => { if (locked && N[locked] && N[locked].type === 'hard') { const o = rows.find(r => r.h.id === locked); if (o) setOpen(o.i, true); } };
  VAR.finish = snapAll;
  VAR.animState = () => ({ open: cur, unsnapped: rows.filter(o => !o.row.classList.contains('f4-snap')).length, openRows: rows.filter(o => o.open).length });
  d.onscroll = spy; spy();
}

/* ---- F5 Year axis: a sticky shared year axis; each row's companies land as spans at their place on it ---- */
function rF5(d, W0, Hh) {
  const W = W0 - 14, p = prep(), AH = 92;
  const hdr = H('div', 'f-stk f5-hdr', d); css(hdr, { width: W, height: AH, marginBottom: -AH });
  const ct = H('div', 'vk-ct', d), svg = S('svg', { class: 'abs', width: W, height: 10 }, ct); gradDefs(svg);
  const labW = LABW(), OX = labW + 60, R = 170, softW = SOFTW();
  const SX = OX + R + TOOLW() + 64, TX0 = SX + softW + 90, TX1 = W - 8;
  const A = { x0: TX0, x1: TX1, x: v => TX0 + (v - Y0) / (Y1 - Y0) * (TX1 - TX0) };
  /* header: column heads + the axis */
  [0, 1, 2].forEach(c => colHead(hdr, c, 0, 14));
  const hc = hdr.querySelectorAll('.colh'); css(hc[0], { left: labW - hc[0].offsetWidth }); css(hc[1], { left: OX + R - 10 }); css(hc[2], { left: SX });
  colHead(hdr, 3, TX0, 14);
  const axs = S('svg', { class: 'abs', width: W, height: AH }, hdr);
  S('path', { class: 'f5-axl', d: `M${TX0},${AH - 22}H${TX1}` }, axs);
  for (let yv = Y0; yv <= Y1; yv++) {
    const x = A.x(yv); S('path', { class: 'f5-tk', d: `M${x},${AH - 28}V${AH - 16}` }, axs);
    if (yv < Y1 && (yv - Y0) % 2 === 0) { const lb = H('div', 'f5-yl t-txt', hdr, String(yv)); css(lb, { left: Math.round(A.x(yv + .5) - tw(String(yv), 16) / 2), top: 42 }); }
  }
  let y = AH + 16; y = strip(ct, p, y, W) + 40;
  const gTop = y, groups = [], shownT = new Set(), shownS = new Set();
  const G = { x0: 0, labRight: 1, labW, OX, R, pT: 56, pS: 54, pC: 58, SX, co: 'axis', ax: A, guide: 1, hubRing: 1, stem: 'f1-stem', shownT, shownS };
  f1Defs(svg);
  const grid = S('g', { class: 'f5-grid' }, svg);
  hsort(p).forEach(h => {
    const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y }));
    groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt });
    y = r.top + r.hgt + 40; S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 50;
  });
  for (let yv = Y0; yv <= Y1; yv++) S('path', { class: 'f5-gl' + ((yv - Y0) % 2 ? '' : ' f5-gl2'), d: `M${A.x(yv)},${gTop - 20}V${y - 50}` }, grid);
  y = moreBlock(ct, p, y, W, shownT, shownS, 6);
  svg.setAttribute('height', y + 20); css(ct, { width: W, height: y + 30 });
  const scan = drawIn(d, groups); d.onscroll = scan;
}

/* ================= variations ================= */
/* ================= round 9b r8: filters (domains + companies) on the F1 look ================= */
/* filter state: dom = a sector id or 'more'; co = a company (role) id. A company and a domain combine:
   the company view is cut to that domain's items. 'More tools' is a domain-only filter. */
const FX = { dom: null, co: null };
const isSec = v => !!(v && SEC[v]);
const cmpN = (a, b) => SEC[a.sec].i - SEC[b.sec].i || (deg[b.id] || 0) - (deg[a.id] || 0) || a.label.localeCompare(b.label);
const coEv = (rid, id) => (EV[id] || []).filter(e => ORG2R[e.org] === rid);
function coData(rid) {
  const dom = isSec(FX.dom) ? FX.dom : null;
  const items = RL.filter(l => l.role === rid).map(l => N[l.item]).filter(n => !dom || n.sec === dom);
  const ids = new Set(items.map(n => n.id)), of = t => items.filter(n => n.type === t).sort(cmpN);
  return { rid, r: R[rid], dom, items, ids, hard: of('hard'), tool: of('tool'), soft: of('soft'), LL: L.filter(l => ids.has(l.s) && ids.has(l.t)) };
}
function setFX(dom, co) {
  FX.dom = dom; FX.co = co;
  if (co && dom && (dom === 'more' || !roleSecs[co].has(dom))) FX.dom = null;
  spotSec = isSec(FX.dom) ? FX.dom : null;
  locked = null; showAll = false;
  renderDiag(); renderPanel();
}
const yearBar = (r, w) => `<i class="f1-trk" style="width:${w}px">${r.roles.map(spanOf).map(s => `<s style="left:${((s[0] - Y0) / (Y1 - Y0) * 100).toFixed(2)}%;width:${Math.max(4, (s[1] - s[0]) / (Y1 - Y0) * 100).toFixed(2)}%"></s>`).join('')}</i>`;
const ybHTML = (r, w) => `<span class="dt">${Y0}</span>${yearBar(r, w)}<span class="dt">${Y1 - 1}</span><span class="dt g8-yy">${esc(yrs(r))}</span>`;
const rolesHTML = r => r.roles.map(x => `<div class="g8-cr"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></div>`).join('');
const domTag = C => C.dom ? `<div class="micro t3-dm" style="position:static"><em>${SEC[C.dom].num}</em> ${esc(SEC[C.dom].name)}</div>` : '';

/* sticky filter bar: Domains (All, 01-04, More tools) and Companies */
function filterBar(d, W) {
  const bar = H('div', 'f-stk g8-bar', d); bar.style.width = W + 'px';
  const r1 = H('div', 'g8-r', bar), r2 = H('div', 'g8-r', bar);
  const btn = (p, cls, html, on, fn) => { const b = H('button', cls + (on ? ' on' : ''), p, html); b.addEventListener('click', ev => { ev.stopPropagation(); if (!b.classList.contains('g8-na')) fn(); }); return b; };
  H('span', 'micro g8-bl', r1, 'Domains');
  btn(r1, 'g8-db g8-all', 'All', !FX.dom && !FX.co && !bxActive(), () => { bxReset(); setFX(null, null); });
  D.sectors.forEach(s => {
    const b = btn(r1, 'g8-db', `<em>${SEC[s.id].num}</em>${esc(s.name)}`, FX.dom === s.id, () => setFX(FX.dom === s.id ? null : s.id, FX.co));
    b.dataset.dom = s.id; if (FX.co && !roleSecs[FX.co].has(s.id)) b.classList.add('g8-na');
  });
  /* r12: every tool links to a skill, so the More tools button is gone */
  bxLegend(H('div', 'g8-lg bx-lg', r1));
  H('span', 'micro g8-bl', r2, 'Companies');
  ROLES.forEach(r => {
    const b = btn(r2, 'g8-co', `<i></i>${esc(r.title)}`, FX.co === r.id, () => setFX(FX.dom, FX.co === r.id ? null : r.id));
    b.dataset.co = r.id; if (isSec(FX.dom) && !roleSecs[r.id].has(FX.dom)) b.classList.add('g8-dim');
    regN(r.id, b);
  });
  bar.style.marginBottom = -bar.offsetHeight + 'px';
  return bar.offsetHeight;
}

/* ---- the All view: F1 rows, full width; a domain filter keeps that domain's rows; 'More tools' keeps only the leftover block ---- */
function allView(ct, svg, W, y) {
  const dom = FX.dom, sec = isSec(dom) ? dom : null;
  const p = { hard: D.hard.map(x => N[x.id]), tool: D.tools.map(x => N[x.id]), soft: D.soft.map(x => N[x.id]), LL: L, dg: deg, roles: ROLES, RLs: RL, nb: n => !!sec && n.sec !== sec };
  const G = f1Geo(W), shownT = new Set(), shownS = new Set(); Object.assign(G, { shownT, shownS });
  const hs = dom === 'more' ? [] : hsort(p).filter(h => !sec || h.sec === sec), groups = [];
  if (hs.length) {
    colHead(ct, 0, G.labW, y, null); ct.lastChild.style.left = (G.labW - ct.lastChild.offsetWidth) + 'px';
    colHead(ct, 1, G.OX + G.R - 10, y); colHead(ct, 2, G.SX, y); colHead(ct, 3, G.CX, y);
    const ax = H('div', 'f1-scale', ct, `<span class="dt">${Y0}</span><i class="f1-trk" style="width:${G.trk}px"></i><span class="dt">${Y1 - 1}</span>`); css(ax, { left: G.CX + 18, top: y + 30 });
    y += 92;
    hs.forEach((h, k) => {
      const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y }));
      groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt });
      y = r.top + r.hgt + 44; if (k < hs.length - 1) { S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 52; }
    });
    y += 30;
  }
  if (dom === 'more') hsort(p).forEach(h => { const T = treeOf(h, p); T.tools.forEach(id => shownT.add(id)); T.softs.forEach(id => shownS.add(id)); });
  const pm = Object.assign({}, p, sec ? { tool: p.tool.filter(n => n.sec === sec), soft: p.soft.filter(n => n.sec === sec) } : {});
  y = moreBlock(ct, pm, y, W, shownT, shownS, 5);
  return { y, groups };
}

/* company header for G2-G4: name | role(s) and dates | the shared 2011-2026 year bar | the domain, when combined */
function coHead(ct, C, y) {
  const nm = H('div', 'g8-cn t-txt', ct, esc(C.r.title)); css(nm, { left: 0, top: y });
  let x = nm.offsetWidth + 56;
  const rl = H('div', 'g8-crs t-txt', ct, rolesHTML(C.r)); css(rl, { left: x, top: y + 4 }); x += rl.offsetWidth + 56;
  const yb = H('div', 'g8-yb', ct, ybHTML(C.r, 240)); css(yb, { left: x, top: y + 10 }); x += yb.offsetWidth + 56;
  if (C.dom) { const dm = H('div', 'micro t-txt t3-dm', ct, `<em>${SEC[C.dom].num}</em> ${esc(SEC[C.dom].name)}`); css(dm, { left: x, top: y + 12 }); }
  return y + Math.max(nm.offsetHeight, rl.offsetHeight) + 34;
}
const linkOf = (a, b) => L.find(l => (l.s === a && l.t === b) || (l.s === b && l.t === a));
const bary = (list, pos, LL) => {
  const out = {}; list.forEach((n, i) => { const v = LL.filter(l => l.t === n.id && pos[l.s] != null).map(l => pos[l.s]); out[n.id] = v.length ? v.reduce((a, c) => a + c, 0) / v.length : 1e4 + i; });
  return list.slice().sort((a, b) => out[a.id] - out[b.id]);
};

/* ---- G1 Company fan: the company on the hub; hard skills on the arc, then its tools, then its soft skills ---- */
function coFan(ct, svg, W, y, C) {
  const groups = [], g = S('g', { class: 'dr-pre' }, svg);
  const hl = H('div', 'g8-hl t-txt', ct, `<div class="g8-cn">${esc(C.r.title)}</div><div class="g8-crs">${rolesHTML(C.r)}</div><div class="g8-yb">${ybHTML(C.r, 200)}</div>${domTag(C)}`);
  const labW = Math.max(260, hl.offsetWidth), OX = labW + 90;
  const nH = C.hard.length, pH = 58, pT = 46, pS = 58;
  const R1 = nH ? Math.max(190, (nH - 1) / 2 * pH + 64) : 0;
  const hardW = nH ? Math.max(...C.hard.map(lw)) : 0, toolW = C.tool.length ? Math.max(...C.tool.map(lw)) : 0, softW = C.soft.length ? Math.max(...C.soft.map(lw)) : 0;
  const spare = W - (OX + R1 + hardW + toolW + softW) - 30, g1 = Math.max(110, Math.min(320, spare * .45)), g2 = Math.max(110, Math.min(360, spare * .55));
  const TX = OX + R1 + hardW + g1 + (nH ? 0 : 60), SX = TX + toolW + g2;
  [[0, nH ? OX + R1 - 10 : null], [1, TX], [2, SX]].forEach(([c, x]) => { if (x != null && (c !== 1 || C.tool.length) && (c !== 2 || C.soft.length)) colHead(ct, c, x, y); });
  const top = y + 64, body = Math.max(nH * pH, C.tool.length * pT, C.soft.length * pS, hl.offsetHeight + 40, 160), cy = Math.round(top + body / 2);
  css(hl, { left: labW - hl.offsetWidth, top: Math.round(cy - hl.offsetHeight / 2) });
  PD(g, 'f1-stem dr', `M${labW + 18},${cy}L${OX},${cy + .6}`);
  S('circle', { class: 'f1-ring', cx: OX, cy, r: 11 }, g); S('circle', { class: 't3-hub', cx: OX, cy, r: 5 }, g);
  if (nH > 1) { const a = Math.asin(Math.min(1, ((nH - 1) / 2 * pH + 18) / R1)); S('path', { class: 'f1-arc', d: `M${OX + R1 * Math.cos(a)},${cy - R1 * Math.sin(a)}A${R1},${R1} 0 0 1 ${OX + R1 * Math.cos(a)},${cy + R1 * Math.sin(a)}` }, g); }
  const hp = {}, he = C.hard.map((n, i) => {
    const dy = (i - (nH - 1) / 2) * pH, x = Math.round(OX + Math.sqrt(Math.max(0, R1 * R1 - dy * dy))), ty = Math.round(cy + dy);
    const e = vLabel(ct, n, {}); css(e, { left: x, top: ty - 11 }); hp[n.id] = i;
    const rl = rlOf(n.id, C.rid); regL(rl.k, PD(g, 't3-br dr', bez(OX + 6, cy, x - 14, ty + (dy ? 0 : .6)), { stroke: 'url(#g0)', style: '--dl:120ms' }));
    regN(n.id, S('circle', { class: 'f1-node', cx: x - 8, cy: ty, r: 3.5 }, g));
    return e;
  });
  const tools = bary(C.tool, hp, C.LL), tp = {};
  const te = tools.map((n, i) => {
    const ty = Math.round(cy + (i - (tools.length - 1) / 2) * pT), e = vLabel(ct, n, { cls: 't1-leaf' }); css(e, { left: TX, top: ty - 11 }); tp[n.id] = i;
    if (!nH) { const rl = rlOf(n.id, C.rid); regL(rl.k, PD(g, 't3-br dr', bez(OX + 6, cy, TX - 10, ty + (ty === cy ? .6 : 0)), { stroke: 'url(#g1)', style: '--dl:140ms' })); }
    return e;
  });
  C.LL.filter(l => hp[l.s] != null && tp[l.t] != null).forEach(l => {
    const a = he[hp[l.s]], b = te[tp[l.t]], ay = a.offsetTop + 11, by = b.offsetTop + 11;
    regL(l.k, PD(g, 't3-br dr', bez(a.offsetLeft + a.offsetWidth + 8, ay, TX - 10, by + (by === ay ? .6 : 0)), { stroke: 'url(#g1)', style: '--dl:260ms' }));
  });
  const softs = bary(C.soft, tp, C.LL), sp = {};
  const se = softs.map((n, j) => { const e = vLabel(ct, n, {}); css(e, { left: SX, top: Math.round(cy + (j - (softs.length - 1) / 2) * pS - 11) }); sp[n.id] = j; return e; });
  const lx = te.length ? Math.max(...te.map(e => e.offsetLeft + e.offsetWidth)) + 14 : TX;
  C.LL.filter(l => tp[l.s] != null && sp[l.t] != null).forEach(l => {
    const a = te[tp[l.s]], b = se[sp[l.t]], ay = a.offsetTop + 11, by = b.offsetTop + 11, m = (lx + SX - 10) / 2, e = by === ay ? .6 : 0;
    regL(l.k, PD(g, 't3-br dr', `M${a.offsetLeft + a.offsetWidth + 8},${ay}H${lx}C${m},${ay} ${m},${by + e} ${SX - 10},${by + e}`, { stroke: 'url(#g2)', style: '--dl:400ms' }));
  });
  groups.push({ g, y0: top, y1: top + body });
  return { y: top + body + 60, groups };
}

/* ---- G2 Filtered rows: the F1 rows cut to that company (its hard skills, with only its tools and soft skills) ---- */
function coRows(ct, svg, W, y, C) {
  y = coHead(ct, C, y);
  const labW = LABW(), OX = labW + 96, R0 = 190, SX = Math.min(W - SOFTW() - 40, OX + R0 + TOOLW() + 260);
  const p = { LL: C.LL, roles: [], dg: deg, nb: () => false }, shownT = new Set(), shownS = new Set(), groups = [];
  const G = { x0: 0, labRight: 1, labW, OX, R: R0, pT: 46, pS: 46, pC: 60, minH: 96, SX, guide: 1, hubRing: 1, stem: 'f1-stem', co: 'text', shownT, shownS };
  if (C.hard.length) {
    colHead(ct, 0, labW, y, null); ct.lastChild.style.left = (labW - ct.lastChild.offsetWidth) + 'px';
    colHead(ct, 1, OX + R0 - 10, y); colHead(ct, 2, SX, y); y += 70;
    C.hard.forEach((h, k) => {
      const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y }));
      groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt });
      y = r.top + r.hgt + 30; if (k < C.hard.length - 1) { S('path', { class: 'vk-gd', d: `M${labW - 60},${y}H${SX + SOFTW()}` }, svg); y += 34; }
    });
    y += 40;
  }
  y = moreBlock(ct, { tool: C.tool, soft: C.soft, roles: [], nb: () => false }, y, W, shownT, shownS, 5);
  return { y, groups };
}

/* ---- G3 Profile sheet: header, then hard skills | tools (two sub-columns) | soft skills, each with its evidence line here ---- */
function coSheet(ct, svg, W, y, C) {
  y = coHead(ct, C, y);
  const gap = 64, cw = (W - 3 * gap) / 4, cols = [[0, C.hard, [0]], [1, C.tool, [1, 2]], [2, C.soft, [3]]];
  const colX = k => k * (cw + gap);
  let end = y;
  cols.forEach(([c, list, sub]) => {
    if (!list.length) return;
    colHead(ct, c, colX(sub[0]), y);
    const half = Math.ceil(list.length / sub.length);
    sub.forEach((k, si) => {
      let yy = y + 56;
      list.slice(si * half, (si + 1) * half).forEach(n => {
        const e = vLabel(ct, n, {}); css(e, { left: colX(k), top: yy }); yy += 32;
        const ev = coEv(C.rid, n.id)[0];
        if (ev) { const t = H('div', 'g8-ev', ct, esc(ev.text)); css(t, { left: colX(k) + (n.type === 'tool' ? 32 : 19), top: yy, width: cw - 24 }); yy += t.offsetHeight + 8; }
        yy += 22;
      });
      end = Math.max(end, yy);
    });
  });
  [1, 3].forEach(k => S('path', { class: 'g8-cl', d: `M${colX(k) - gap / 2},${y}V${end - 10}` }, svg));
  return { y: end + 30, groups: [] };
}

/* ---- G4 Tiers: hard skills -> tools -> soft skills, top-down, joined by their links ---- */
function coTiers(ct, svg, W, y, C) {
  y = coHead(ct, C, y);
  vGrad(svg);
  const g = S('g', { class: 'dr-pre' }, svg), groups = [], top0 = y, pos = {}, el = {};
  const row = (c, list, yy) => {
    colHead(ct, c, 0, yy); yy += 48;
    const es = list.map(n => { const e = vLabel(ct, n, {}); el[n.id] = e; return e; });
    const n = es.length, slot = W / Math.max(1, n), maxw = Math.max(...es.map(e => e.offsetWidth), 0);
    const k = Math.max(1, Math.ceil((maxw + 30) / slot));
    if (k === 1) rowFit(es, 0, W, yy, 48);
    else es.forEach((e, i) => at(e, (i + .5) * slot, yy + (i % k) * 46, 0, W));
    es.forEach((e, i) => { pos[list[i].id] = midX(e); });
    return yy + (k - 1) * 46 + 22;
  };
  let hb = null;
  if (C.hard.length) { hb = row(0, C.hard, y); y = hb + 120; }
  const tools = C.hard.length ? (() => { const tp = {}; C.hard.forEach(n => tp[n.id] = 0); const k = {}; C.tool.forEach((n, i) => { const v = C.LL.filter(l => l.t === n.id && C.hard.some(h => h.id === l.s)).map(l => pos[l.s]); k[n.id] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 1e5 + i; }); return C.tool.slice().sort((a, b) => k[a.id] - k[b.id]); })() : C.tool;
  let tb = null;
  if (tools.length) { tb = row(1, tools, y); y = tb + 120; }
  const tpos = {}; tools.forEach(n => tpos[n.id] = midX(el[n.id]));
  const softs = (() => { const k = {}; C.soft.forEach((n, i) => { const v = C.LL.filter(l => l.t === n.id && tpos[l.s] != null).map(l => tpos[l.s]); k[n.id] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 1e5 + i; }); return C.soft.slice().sort((a, b) => k[a.id] - k[b.id]); })();
  if (softs.length) y = row(2, softs, y) + 40;
  C.LL.forEach(l => {
    const a = el[l.s], b = el[l.t]; if (!a || !b) return;
    const ta = N[l.s].type, tb2 = N[l.t].type; if (!((ta === 'hard' && tb2 === 'tool') || (ta === 'tool' && tb2 === 'soft'))) return;
    const x0 = midX(a), y0 = botY(a) + 6, x1 = gx(x0, midX(b)), y1 = b.offsetTop - 6;
    regL(l.k, PD(g, 't3-br dr', vbez(x0, y0, x1, y1), { stroke: `url(#${ta === 'hard' ? 'v1' : 'v2'})`, style: `--dl:${ta === 'hard' ? 120 : 320}ms` }));
  });
  groups.push({ g, y0: top0, y1: y });
  return { y: y + 20, groups };
}

/* ---- G5 Burst: the company at the centre; hard skills on the inner ring, tools on the middle ring, soft skills above and below ---- */
function coBurst(ct, svg, W, y, C) {
  const g = S('g', { class: 'dr-pre' }, svg), cx = Math.round(W / 2);
  const hub = H('div', 'g8-hub t-txt', ct, `<div class="g8-cn">${esc(C.r.title)}</div><div class="g8-crs">${rolesHTML(C.r)}</div><div class="g8-yb">${ybHTML(C.r, 180)}</div>${domTag(C)}`);
  const hw = hub.offsetWidth / 2, hh = hub.offsetHeight / 2, pH = 52, pT = 40;
  const split = list => { const k = Math.ceil(list.length / 2); return [list.slice(0, k), list.slice(k)]; };
  const [hR, hL] = split(C.hard), hDy = (Math.max(hR.length, 1) - 1) / 2 * pH;
  const R1 = Math.max(hw + 70, hDy + 80), hardW = C.hard.length ? Math.max(...C.hard.map(lw)) : 0;
  /* tools follow their hard skills' side; tools with no hard skill here fill the shorter side */
  const side = {}; hR.forEach((n, i) => side[n.id] = [1, i]); hL.forEach((n, i) => side[n.id] = [-1, i]);
  const key = C.tool.map((n, i) => { const v = C.LL.filter(l => l.t === n.id && side[l.s]).map(l => side[l.s]); const s = v.length ? Math.sign(v.reduce((a, b) => a + b[0], 0)) || 1 : 0; return { n, s, k: v.length ? v.reduce((a, b) => a + b[1], 0) / v.length : 1e4 + i }; });
  let tR = key.filter(x => x.s > 0), tL = key.filter(x => x.s < 0);
  key.filter(x => !x.s).forEach(x => (tR.length <= tL.length ? tR : tL).push(x));
  while (tR.length > tL.length + 2) tL.push(tR.pop()); while (tL.length > tR.length + 2) tR.push(tL.pop());
  tR = tR.sort((a, b) => a.k - b.k).map(x => x.n); tL = tL.sort((a, b) => a.k - b.k).map(x => x.n);
  const tDy = (Math.max(tR.length, tL.length, 1) - 1) / 2 * pT;
  const ext = (C.hard.length ? R1 + 14 + hardW : hw + 20) + 60, R2 = Math.round(Math.sqrt(ext * ext + tDy * tDy));
  const ry = Math.round(Math.max(tDy + 11, hDy + 11, hh) + 84);
  const cy = Math.round(y + 40 + ry + 22);
  css(hub, { left: Math.round(cx - hw), top: Math.round(cy - hh) });
  S('ellipse', { class: 'f1-ring', cx, cy, rx: Math.round(hw + 22), ry: Math.round(hh + 16) }, g);
  const el = {}, anc = {};
  const ring = (list, sgn, Rr, pitch, cls, dl, from) => {
    const dyM = (list.length - 1) / 2 * pitch;
    if (list.length > 1) { const a = Math.asin(Math.min(1, (dyM + 16) / Rr)); const xa = cx + sgn * Rr * Math.cos(a); S('path', { class: 'f1-arc', d: `M${xa},${cy - Rr * Math.sin(a)}A${Rr},${Rr} 0 0 ${sgn > 0 ? 1 : 0} ${xa},${cy + Rr * Math.sin(a)}` }, g); }
    list.forEach((n, i) => {
      const dy = (i - (list.length - 1) / 2) * pitch, x = Math.round(cx + sgn * Math.sqrt(Math.max(0, Rr * Rr - dy * dy))), ty = Math.round(cy + dy);
      const e = vLabel(ct, n, { cls }); css(e, { top: ty - 11 }); css(e, { left: sgn > 0 ? x + 14 : x - 14 - e.offsetWidth });
      regN(n.id, S('circle', { class: 'f1-node', cx: x, cy: ty, r: 3.5 }, g));
      el[n.id] = e; anc[n.id] = { x, y: ty, sgn, out: sgn > 0 ? e.offsetLeft + e.offsetWidth + 8 : e.offsetLeft - 8 };
      if (from) from(n, x, ty, sgn);
    });
  };
  const spoke = (n, x, ty, sgn) => {
    const ang = Math.atan2(ty - cy, x - cx), sx = cx + (hw + 22) * Math.cos(ang), sy = cy + (hh + 16) * Math.sin(ang);
    regL(rlOf(n.id, C.rid).k, PD(g, 'g8-sp dr', `M${sx.toFixed(1)},${sy.toFixed(1)}L${x - sgn * 5},${ty}`, { style: '--dl:100ms' }));
  };
  ring(hR, 1, R1, pH, '', 100, spoke); ring(hL, -1, R1, pH, '', 100, spoke);
  ring(tR, 1, R2, pT, 't1-leaf', 0, C.hard.length ? null : spoke); ring(tL, -1, R2, pT, 't1-leaf', 0, C.hard.length ? null : spoke);
  /* soft skills: a gentle arc above and below */
  const [sT, sB] = split(C.soft), sw = C.soft.length ? Math.max(...C.soft.map(lw)) + 60 : 0;
  [[sT, -1], [sB, 1]].forEach(([list, v]) => list.forEach((n, j) => {
    const x = cx + (j - (list.length - 1) / 2) * sw, ty = Math.round(cy + v * (ry - Math.abs(x - cx) * .1));
    const e = vLabel(ct, n, {}); css(e, { left: Math.round(x - e.offsetWidth / 2), top: ty - 11 });
    el[n.id] = e; anc[n.id] = { x, y: v < 0 ? ty + 14 : ty - 14, v };
  }));
  C.LL.forEach(l => {
    const a = anc[l.s], b = anc[l.t]; if (!a || !b) return;
    const ta = N[l.s].type, tb = N[l.t].type;
    if (ta === 'hard' && tb === 'tool') {
      if (a.sgn === b.sgn) regL(l.k, PD(g, 't3-br dr', bez(a.out, a.y, b.x - b.sgn * 6, b.y + (a.y === b.y ? .6 : 0)), { stroke: 'url(#g1)', style: '--dl:240ms' }));
      else { const ay = a.y < cy ? cy - ry + 40 : cy + ry - 40; regL(l.k, PD(g, 't3-br dr', `M${a.out},${a.y}C${a.out + a.sgn * 120},${a.y} ${cx + a.sgn * 80},${ay} ${cx},${ay}S${b.x - b.sgn * 140},${b.y} ${b.x - b.sgn * 6},${b.y}`, { stroke: 'url(#g1)', style: '--dl:240ms' })); }
    } else if (ta === 'tool' && tb === 'soft') {
      regL(l.k, PD(g, 't3-br dr', `M${a.out},${a.y}C${a.out + a.sgn * 70},${a.y} ${b.x},${b.y - b.v * 60} ${b.x},${b.y}`, { stroke: 'url(#g2)', style: '--dl:400ms' }));
    }
  });
  return { y: cy + ry + 60, groups: [{ g, y0: cy - ry, y1: cy + ry }] };
}

/* one renderer per variant: the bar, then the All view or the company view */
function rG(view) {
  return (d, W0, Hh) => {
    const W = W0 - 14;
    if (isSec(spotSec)) FX.dom = spotSec; else if (isSec(FX.dom)) FX.dom = null;
    if (FX.co && isSec(FX.dom) && !roleSecs[FX.co].has(FX.dom)) { FX.dom = null; spotSec = null; }
    VAR.panelCo = () => FX.co;
    VAR.onEsc = () => { if (bxActive()) bxSync(); else if (FX.dom || FX.co) setFX(null, null); };
    VAR.panelList = () => BX.sel.length && (VAR.id === 'B4' || VAR.id === 'B5') ? bxListHTML(BX.sel) : null;
    VAR.onPanel = () => {
      if (!panelEl) return;
      panelEl.querySelectorAll('.pdom [data-spot]').forEach(b => { const na = !!FX.co && !roleSecs[FX.co].has(b.dataset.spot); b.classList.toggle('g8-na', na); b.disabled = na; });
    };
    const BH = filterBar(d, W);
    const ct = H('div', 'vk-ct g8-ct g8-in', d), svg = S('svg', { class: 'abs', width: W, height: 10 }, ct); gradDefs(svg); f1Defs(svg);
    const g0 = S('linearGradient', { id: 'g0', x1: 0, x2: 1, y1: 0, y2: 0 }, svg.querySelector('defs'));
    [[0, .5], [1, .9]].forEach(([o, a]) => S('stop', { offset: o, 'stop-color': '#ff8a5c', 'stop-opacity': a }, g0));
    const y0 = BH + 40;
    const res = FX.co ? view(ct, svg, W, y0, coData(FX.co)) : allView(ct, svg, W, y0);
    svg.setAttribute('height', res.y + 20); css(ct, { width: W, height: res.y + 30 });
    ct.querySelectorAll('.t3-dm').forEach(e => { if (e.offsetLeft < 0) e.style.left = '0px'; });
    const scan = drawIn(d, res.groups); d.onscroll = scan;
    bxTag(ct); bxApply();
    const f = VAR.finish;
    const settle = () => { ct.classList.remove('g8-in'); ct.classList.add('g8-done'); };
    VAR.finish = () => { f && f(); settle(); };
    later(() => ct.classList.remove('g8-in'), 30); later(() => ct.classList.add('g8-done'), 560);
  };
}

/* ---------- r8 checks: every domain filter, every company view (alone and with each of its domains), and each route back ---------- */
function check8() {
  const out = { id: VAR.id, dom: [], co: [], back: [], panel: [] };
  const vis = e => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x && x !== stage; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.visibility === 'hidden' || +cs.opacity === 0 || cs.display === 'none') return false; } return true; };
  const probs = () => {
    VAR.finish && VAR.finish();
    const ct = diagEl.querySelector('.g8-ct'), bar = diagEl.querySelector('.g8-bar'), res = [];
    [[ct, '.it, .ro .tt, .ro .dt, .colh, .t-txt, .g8-ev, .f1-scale'], [bar, 'button, .g8-bl, .f3-li']].forEach(([root, q]) => {
      const els = [...root.querySelectorAll(q)].filter(vis);
      for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
        const a = els[i], b = els[j]; if (a.contains(b) || b.contains(a)) continue;
        const p = a.getBoundingClientRect(), r = b.getBoundingClientRect();
        if (p.left + 1 < r.right - 1 && r.left + 1 < p.right - 1 && p.top + 2 < r.bottom - 2 && r.top + 2 < p.bottom - 2) res.push('ovl ' + a.textContent.trim().slice(0, 20) + ' × ' + b.textContent.trim().slice(0, 20));
      }
    });
    const dr = diagEl.getBoundingClientRect();
    [...diagEl.querySelectorAll('.it, .ro, .colh, .t-txt, .g8-ev, path, circle, ellipse, button')].filter(vis).forEach(e => { const r = e.getBoundingClientRect(); if (r.left < dr.left - 1 || r.right > dr.right - 13) res.push('out ' + (e.textContent || e.tagName).trim().slice(0, 20)); });
    [...diagEl.querySelectorAll('*')].forEach(e => { if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 16) res.push('small ' + e.textContent.trim().slice(0, 20)); });
    if (panelEl.scrollHeight > panelEl.clientHeight + 1) res.push('panel overflow');
    if (document.documentElement.scrollWidth !== innerWidth) res.push('page width ' + document.documentElement.scrollWidth);
    return res;
  };
  const shown = () => new Set(Object.keys(REG.nodes).filter(id => N[id] && REG.nodes[id].some(e => !e.closest('.g8-bar'))));
  const full = () => { const s = shown(); return D.tools.every(n => s.has(n.id)) && D.hard.every(n => s.has(n.id)) && D.soft.every(n => s.has(n.id)); };
  const rowsH = () => new Set([...diagEl.querySelectorAll('.g8-ct .it.vk-big, .g8-ct .it[data-hk]')].map(e => e.dataset.n));
  [...D.sectors.map(s => s.id), 'more'].forEach(dom => {
    setFX(dom, null);
    const s = shown(), hs = rowsH(), p = probs();
    let bad = '';
    if (dom !== 'more') {
      const want = D.hard.filter(n => n.sec === dom).map(n => n.id);
      if (want.some(id => !hs.has(id)) || [...hs].some(id => N[id].sec !== dom)) bad += ' rows-wrong';
      areaItems(dom).forEach(n => { if (!s.has(n.id)) bad += ' miss:' + n.id; });
      if (!diagEl.querySelector(`.g8-db.on[data-dom="${dom}"]`) || !panelEl.querySelector(`.pdom [data-spot="${dom}"].on`)) bad += ' not-on';
    } else if (hs.size) bad += ' rows-in-more';
    out.dom.push(dom + ':' + (bad || ' ok') + (p.length ? ' | ' + p.join('; ') : ''));
  });
  ROLES.forEach(r => {
    [null, ...D.sectors.map(s => s.id).filter(sid => roleSecs[r.id].has(sid))].forEach(dom => {
      setFX(dom, r.id);
      const s = shown(), want = coData(r.id), p = probs();
      const miss = want.items.filter(n => !s.has(n.id)).map(n => n.id), extra = [...s].filter(id => !want.ids.has(id));
      const pc = panelEl.querySelector('h3') && panelEl.querySelector('h3').textContent === r.title;
      out.co.push(r.title + (dom ? '+' + dom : '') + ': ' + want.items.length + ' items' + (miss.length ? ' MISS ' + miss : '') + (extra.length ? ' EXTRA ' + extra : '') + (pc ? '' : ' NOPANEL') + (FX.co === r.id && FX.dom === dom ? '' : ' STATE') + (p.length ? ' | ' + p.join('; ') : ''));
    });
  });
  /* routes back to All: re-click, All, Esc (company and domain) */
  const click = q => diagEl.querySelector(q)?.click();
  const esc8 = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  const isAll = () => !FX.dom && !FX.co && !spotSec && full() && !!diagEl.querySelector('.g8-all.on');
  setFX(null, null);
  click('.g8-co[data-co="r-cat"]'); click('.g8-co[data-co="r-cat"]'); out.back.push('co reclick ' + isAll());
  click('.g8-co[data-co="r-cat"]'); click('.g8-all'); out.back.push('co All ' + isAll());
  click('.g8-co[data-co="r-cat"]'); esc8(); out.back.push('co Esc ' + isAll());
  click('.g8-db[data-dom="bi"]'); click('.g8-db[data-dom="bi"]'); out.back.push('dom reclick ' + isAll());
  click('.g8-db[data-dom="bi"]'); click('.g8-all'); out.back.push('dom All ' + isAll());
  click('.g8-db[data-dom="more"]'); esc8(); out.back.push('more Esc ' + isAll());
  click('.g8-co[data-co="r-tactile"]'); click('.g8-db[data-dom="de"]'); esc8(); out.back.push('co+dom Esc ' + isAll());
  panelEl.querySelector('.pdom [data-spot="ops"]').click(); const pOn = !!diagEl.querySelector('.g8-db.on[data-dom="ops"]'); panelEl.querySelector('.pdom [data-spot="ops"]').click(); out.back.push('panel sync ' + pOn + ' ' + isAll());
  /* lock inside a company view: Esc releases the lock first, then a second Esc clears the filter */
  click('.g8-co[data-co="r-bright"]'); const it = diagEl.querySelector('.g8-ct .it'); it.click(); const l1 = !!locked && stage.classList.contains('has-sel');
  esc8(); const l2 = !locked && FX.co === 'r-bright'; esc8(); out.back.push('lock/Esc ' + (l1 && l2 && isAll()));
  setFX(null, null);
  return out;
}
window.__sk8 = { check8, setFX, FX };

/* ================= round 9b r9: tight. G1's company fan, with the unlinked tools packed into a grid; five tighter All views ================= */
const bySecLab = (a, b) => SEC[a.sec].i - SEC[b.sec].i || a.label.localeCompare(b.label);
const shownNow = () => new Set(Object.keys(REG.nodes).filter(id => N[id] && REG.nodes[id].some(e => !e.closest('.g8-bar'))));
const careerR = { roles: ROLES.flatMap(r => r.roles) };
/* hub company lines: name | year bar (F1 style) | years; each one traces its company */
function coLines(p, list, trk = 90) {
  const box = H('div', 'h9-cls', p), nw = maxW(list.map(r => r.title), 17), yw = maxW(list.map(yrs), 16);
  list.forEach(r => {
    const e = H('div', 'h9-cl', box, `<b>${esc(r.title)}</b>${yearBar(r, trk)}<span class="dt">${esc(yrs(r))}</span>`);
    e.style.gridTemplateColumns = `${nw}px ${trk}px ${yw}px`; regN(r.id, e); bind(r.id, e);
  });
  return box;
}
const measure = (ct, html, fill) => { const e = H('div', 'g8-hl t-txt', ct, html); fill && fill(e); const w = e.offsetWidth; e.remove(); return w; };
const R1of = (nH, pH, minR = 190) => nH ? Math.max(minR, (nH - 1) / 2 * pH + 64) : 0;
const mx = (list, f) => list.length ? Math.max(...list.map(f)) : 0;

/* compact logo grid: tools (and any loose soft skills) in equal columns */
function grid9(ct, list, x, y, W, ncMax, gP) {
  if (!list.length) return { h: 0, w: 0 };
  const cw = mx(list, lw) + 40, nc = Math.max(1, Math.min(ncMax, Math.floor(W / cw), list.length));
  list.forEach((n, i) => { const e = vLabel(ct, n, { cls: 'h9-gt' }); css(e, { left: Math.round(x + (i % nc) * cw), top: y + Math.floor(i / nc) * gP }); });
  return { h: Math.ceil(list.length / nc) * gP, w: nc * cw };
}
function rest9(ct, y, W, tools, softs) {
  if (softs.length) { colHead(ct, 2, 0, y); y += 42; y += grid9(ct, softs.slice().sort(bySecLab), 0, y, W, 8, 36).h + 24; }
  if (tools.length) { moreHead(ct, 0, y, 'More tools'); y += 42; y += grid9(ct, tools.slice().sort(bySecLab), 0, y, W, 8, 36).h; }
  return y;
}

/* ---- the G1 fan, generalised: hub block | hard skills on an arc | linked tools in a column | soft skills.
   Tools with no skill link here pack into a grid under the linked tools (or a band under the whole fan). ---- */
function fan9(ct, svg, x0, W, y, F) {
  const g = S('g', { class: 'dr-pre' }, svg), X1 = x0 + W;
  const hl = H('div', 'g8-hl t-txt', ct, F.hub); F.onHub && F.onHub(hl);
  const pH = F.pH || 58, pT = F.pT || 46, pS = F.pS || 58, gP = F.gP || 38;
  const hard = F.hard, nH = hard.length;
  const isL = n => F.LL.some(l => l.s === n.id || l.t === n.id);
  const colT = F.tool.filter(isL), un = F.tool.filter(n => !isL(n)).sort(bySecLab);
  const labW = F.labW || Math.max(260, hl.offsetWidth), OX = x0 + labW + 90, R1 = R1of(nH, pH, F.minR);
  const hardW = mx(hard, lw), toolW = mx(colT, lw), softW = mx(F.soft, lw);
  let TX = F.TX, SX = F.SX;
  if (TX == null) {
    const spare = X1 - (OX + R1 + hardW + toolW + softW) - 30, g1 = Math.max(110, Math.min(320, spare * .45)), g2 = Math.max(110, Math.min(360, spare * .55));
    TX = OX + R1 + hardW + g1 + (nH ? 0 : 60); SX = TX + toolW + g2;
  }
  let top = y;
  if (F.heads !== false) {
    [[0, nH ? OX + R1 - 10 : null], [1, F.tool.length ? TX : null], [2, F.soft.length ? SX : null]].forEach(([c, x]) => { if (x != null) colHead(ct, c, x, y); });
    top = y + (F.headH || 64);
  }
  /* the tool block, in coordinates relative to its own top: linked column, soft skills centred on it, then the grid */
  const band = F.grid === 'band', cw = un.length ? mx(un, lw) + 40 : 0;
  const nc = un.length && !band ? Math.max(1, Math.min(F.gridCols || 3, Math.floor((X1 - TX) / cw), un.length)) : 0;
  const colH = colT.length * pT, cc = colH / 2, nS = F.soft.length, sTop = cc - nS * pS / 2, sBot = cc + nS * pS / 2;
  let gTop = colT.length ? colH + 26 : 0;
  if (nc && nS && TX + nc * cw > SX - 24) gTop = Math.max(gTop, sBot + 26);
  const bTop = Math.min(0, nS ? sTop : 0), bBot = Math.max(nc ? gTop + 40 + Math.ceil(un.length / nc) * gP : colH, nS ? sBot : 0), bH = bBot - bTop;
  const body = Math.round(Math.max(nH * pH, bH, hl.offsetHeight + 30, F.minBody || 160)), cy = Math.round(top + body / 2);
  const off = Math.round(cy - bH / 2 - bTop);
  css(hl, { left: x0 + labW - hl.offsetWidth, top: Math.round(cy - hl.offsetHeight / 2) });
  const spoke = (n, d, grad, dl) => {
    const p = PD(g, 't3-br h9-sp dr', d, { stroke: grad, style: '--dl:' + dl });
    if (F.rid) { const rl = rlOf(n.id, F.rid); if (rl) regL(rl.k, p); } else regN(n.id, p);
  };
  PD(g, 'f1-stem dr', `M${x0 + labW + 18},${cy}L${OX},${cy + .6}`);
  S('circle', { class: 'f1-ring', cx: OX, cy, r: 11 }, g); S('circle', { class: 't3-hub', cx: OX, cy, r: 5 }, g);
  if (nH > 1) { const a = Math.asin(Math.min(1, ((nH - 1) / 2 * pH + 18) / R1)); S('path', { class: 'f1-arc', d: `M${OX + R1 * Math.cos(a)},${cy - R1 * Math.sin(a)}A${R1},${R1} 0 0 1 ${OX + R1 * Math.cos(a)},${cy + R1 * Math.sin(a)}` }, g); }
  const hp = {}, he = hard.map((n, i) => {
    const dy = (i - (nH - 1) / 2) * pH, x = Math.round(OX + Math.sqrt(Math.max(0, R1 * R1 - dy * dy))), ty = Math.round(cy + dy);
    const e = vLabel(ct, n, {}); e.dataset.hk = 1; css(e, { left: x, top: ty - 11 }); hp[n.id] = i;
    spoke(n, bez(OX + 6, cy, x - 14, ty + (dy ? 0 : .6)), 'url(#g0)', '120ms');
    regN(n.id, S('circle', { class: 'f1-node', cx: x - 8, cy: ty, r: 3.5 }, g));
    return e;
  });
  const tools = bary(colT, hp, F.LL), tp = {};
  const te = tools.map((n, i) => {
    const ty = Math.round(off + (i + .5) * pT), e = vLabel(ct, n, { cls: 't1-leaf' }); css(e, { left: TX, top: ty - 11 }); tp[n.id] = i;
    if (!nH) spoke(n, bez(OX + 6, cy, TX - 10, ty + (ty === cy ? .6 : 0)), 'url(#g1)', '140ms');
    return e;
  });
  F.LL.filter(l => hp[l.s] != null && tp[l.t] != null).forEach(l => {
    const a = he[hp[l.s]], b = te[tp[l.t]], ay = a.offsetTop + 11, by = b.offsetTop + 11;
    regL(l.k, PD(g, 't3-br dr', bez(a.offsetLeft + a.offsetWidth + 8, ay, TX - 10, by + (by === ay ? .6 : 0)), { stroke: 'url(#g1)', style: '--dl:260ms' }));
  });
  const softs = bary(F.soft, tp, F.LL), sp = {};
  const se = softs.map((n, j) => { const e = vLabel(ct, n, {}); css(e, { left: SX, top: Math.round(off + cc + (j - (nS - 1) / 2) * pS - 11) }); sp[n.id] = j; return e; });
  const lx = te.length ? Math.max(...te.map(e => e.offsetLeft + e.offsetWidth)) + 14 : TX;
  F.LL.filter(l => tp[l.s] != null && sp[l.t] != null).forEach(l => {
    const a = te[tp[l.s]], b = se[sp[l.t]], ay = a.offsetTop + 11, by = b.offsetTop + 11, m = (lx + SX - 10) / 2, e = by === ay ? .6 : 0;
    regL(l.k, PD(g, 't3-br dr', `M${a.offsetLeft + a.offsetWidth + 8},${ay}H${lx}C${m},${ay} ${m},${by + e} ${SX - 10},${by + e}`, { stroke: 'url(#g2)', style: '--dl:400ms' }));
  });
  let end = top + body;
  if (nc) { const gy = off + gTop; moreHead(ct, TX, gy, 'More tools'); grid9(ct, un, TX, gy + 40, X1 - TX, nc, gP); }
  else if (band && un.length) { end += 22; moreHead(ct, x0, end, 'More tools'); end += 38; end += grid9(ct, un, x0, end, W, 9, gP).h; }
  return { y: end, top, body, groups: [{ g, y0: top, y1: top + body }] };
}
/* one geometry for a stack of fans, so their columns line up under one set of headers */
function fixGeo(W, fans, pH) {
  const labW = Math.max(260, ...fans.map(f => f.hubW)), OX = labW + 90;
  const isL = (f, n) => f.LL.some(l => l.s === n.id || l.t === n.id);
  let TX = Math.max(...fans.map(f => OX + R1of(f.hard.length, pH) + mx(f.hard, lw) + (f.hard.length ? 0 : 60))) + 110;
  const toolW = Math.max(...fans.map(f => mx(f.tool.filter(n => isL(f, n)), lw))), softW = Math.max(...fans.map(f => mx(f.soft, lw)));
  const spare = Math.max(0, W - (TX + toolW + 110 + softW) - 30);
  TX += Math.min(200, spare * .45);
  return { labW, TX, SX: TX + toolW + 110 + Math.min(240, spare * .55), OX, maxR: Math.max(...fans.map(f => R1of(f.hard.length, pH))) };
}
function stackHeads(ct, G, y, anyHard) {
  if (anyHard) colHead(ct, 0, G.OX + G.maxR - 10, y);
  colHead(ct, 1, G.TX, y); colHead(ct, 2, G.SX, y);
}

/* ---- company view (all five): G1, with the unlinked tools in a grid under the linked ones ---- */
function coFan9(ct, svg, W, y, C) {
  const hub = `<div class="g8-cn">${esc(C.r.title)}</div><div class="g8-crs">${rolesHTML(C.r)}</div><div class="g8-yb">${ybHTML(C.r, 200)}</div>${domTag(C)}`;
  const r = fan9(ct, svg, 0, W, y, { hub, hard: C.hard, tool: C.tool, soft: C.soft, LL: C.LL, rid: C.rid, gridCols: 3 });
  return { y: r.y + 60, groups: r.groups };
}

/* ---- a domain's fan: its hard skills, the tools they link to, the soft skills those tools link to ---- */
function domFanData(sec, extraT, extraS) {
  const hard = D.hard.map(x => N[x.id]).filter(n => n.sec === sec).sort((a, b) => (deg[b.id] || 0) - (deg[a.id] || 0));
  const hs = new Set(hard.map(n => n.id)), ht = L.filter(l => hs.has(l.s) && N[l.t].type === 'tool'), ts = new Set(ht.map(l => l.t));
  const tsl = L.filter(l => ts.has(l.s) && N[l.t].type === 'soft'), ss = new Set(tsl.map(l => l.t));
  const tool = [...ts].map(id => N[id]).concat(extraT.filter(n => !ts.has(n.id)));
  const soft = D.soft.map(x => N[x.id]).filter(n => ss.has(n.id)).concat(extraS.filter(n => !ss.has(n.id)));
  const cos = ROLES.filter(r => roleSecs[r.id].has(sec));
  const hub = `<div class="g8-cn"><em>${SEC[sec].num}</em>${esc(SEC[sec].name)}</div>`;
  return { sec, hard, tool, soft, LL: ht.concat(tsl), hub, onHub: e => coLines(e, cos) };
}
const tightP = { pH: 50, pT: 40, pS: 50, gP: 36, headH: 56 };

/* H1: one big fan. All: the whole career on the hub. A domain: that domain on the hub. */
function allH1(ct, svg, W, y) {
  const sec = isSec(FX.dom) ? FX.dom : null;
  if (sec) {
    const F = domFanData(sec, D.tools.map(x => N[x.id]).filter(n => n.sec === sec), D.soft.map(x => N[x.id]).filter(n => n.sec === sec));
    const r = fan9(ct, svg, 0, W, y, Object.assign({}, tightP, F, { grid: 'band' }));
    return { y: r.y + 40, groups: r.groups };
  }
  const hub = `<div class="g8-cn">All companies</div><div class="g8-yb"><span class="dt">${Y0}</span>${yearBar(careerR, 200)}<span class="dt">${Y1 - 1}</span></div>`;
  const r = fan9(ct, svg, 0, W, y, Object.assign({}, tightP, { pT: 34, pS: 54, headH: 50, hub, onHub: e => coLines(e, ROLES), hard: hsort({ hard: D.hard.map(x => N[x.id]), dg: deg }), tool: D.tools.map(x => N[x.id]), soft: D.soft.map(x => N[x.id]), LL: L, grid: 'band' }));
  return { y: r.y - 26, groups: r.groups }; /* fits one 1140px screen: the last grid row's labels end 14px above r.y */
}

/* H2: four domain fans, stacked, columns aligned */
function allH2(ct, svg, W, y) {
  const sec = isSec(FX.dom) ? FX.dom : null, secs = sec ? [sec] : D.sectors.map(s => s.id);
  /* All: a domain's grid holds its tools that no fan links; one domain: every tool of that domain not in its column */
  const linkedAny = new Set(L.filter(l => N[l.s].type === 'hard').map(l => l.t));
  const fans = secs.map(s => {
    const own = D.tools.map(x => N[x.id]).filter(n => n.sec === s && (sec || !linkedAny.has(n.id)));
    const F = domFanData(s, own, sec ? D.soft.map(x => N[x.id]).filter(n => n.sec === s) : []);
    F.hubW = measure(ct, F.hub, F.onHub); return F;
  });
  const G = fixGeo(W, fans, tightP.pH), groups = [];
  stackHeads(ct, G, y, true); y += tightP.headH;
  fans.forEach((F, k) => {
    const r = fan9(ct, svg, 0, W, y, Object.assign({}, tightP, F, { heads: false, labW: G.labW, TX: G.TX, SX: G.SX, gridCols: 4 }));
    groups.push(...r.groups); y = r.y + 30;
    if (k < fans.length - 1) { S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 30; }
  });
  const s = shownNow();
  y = rest9(ct, y + 20, W, D.tools.map(x => N[x.id]).filter(n => !s.has(n.id) && (!sec || n.sec === sec)), D.soft.map(x => N[x.id]).filter(n => !s.has(n.id) && (!sec || n.sec === sec)));
  return { y: y + 40, groups };
}

/* H3: the F1 rows, compressed: one-line companies, 26px pitch, soft skills and companies pulled in */
function allH3(ct, svg, W, y) {
  const sec = isSec(FX.dom) ? FX.dom : null;
  const p = { hard: D.hard.map(x => N[x.id]), tool: D.tools.map(x => N[x.id]), soft: D.soft.map(x => N[x.id]), LL: L, dg: deg, roles: ROLES, RLs: RL, nb: () => false };
  const nw = maxW(ROLES.map(r => r.title), 18), trk = 90; ct.style.setProperty('--h9nw', nw + 'px');
  const labW = LABW(), OX = labW + 80, R = 130, SX = OX + R + TOOLW() + 100, CX = SX + SOFTW() + 70;
  const coW = 4 + 14 + nw + 14 + trk + 12 + YRSW() + 6;
  const shownT = new Set(), shownS = new Set(), groups = [];
  const G = { x0: 0, labRight: 1, labW, OX, R, pT: 26, pS: 26, pC: 26, minH: 76, SX, CX, coW, co: 'span', coCls: 'h9-c1 h9-c1w', trk, guide: 1, hubRing: 1, stem: 'f1-stem', shownT, shownS };
  const hs = hsort(p).filter(h => !sec || h.sec === sec);
  colHead(ct, 0, labW, y, null); ct.lastChild.style.left = (labW - ct.lastChild.offsetWidth) + 'px';
  colHead(ct, 1, OX + R - 10, y); colHead(ct, 2, SX, y); colHead(ct, 3, CX, y);
  const trkX = CX + 4 + 14 + nw + 14;
  const ax = H('div', 'f1-scale', ct, `<span class="dt">${Y0}</span><i class="f1-trk" style="width:${trk}px"></i><span class="dt">${Y1 - 1}</span>`); css(ax, { left: trkX - tw(String(Y0), 16) - 12, top: y + 30 });
  y += 72;
  hs.forEach((h, k) => {
    const r = fanRow(ct, svg, h, treeOf(h, p), p, Object.assign({}, G, { top: y }));
    groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt });
    y = r.top + r.hgt + 14; if (k < hs.length - 1) { S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 14; }
  });
  y = rest9(ct, y + 34, W, p.tool.filter(n => !shownT.has(n.id) && (!sec || n.sec === sec)), p.soft.filter(n => !shownS.has(n.id) && (!sec || n.sec === sec)));
  return { y: y + 40, groups };
}

/* H4: one small fan per hard skill, two per row; each fan's companies sit under it as one-line year bars */
function allH4(ct, svg, W, y) {
  const sec = isSec(FX.dom) ? FX.dom : null;
  const p = { hard: D.hard.map(x => N[x.id]), tool: D.tools.map(x => N[x.id]), soft: D.soft.map(x => N[x.id]), LL: L, dg: deg, roles: ROLES, RLs: RL, nb: () => false };
  const hs = hsort(p).filter(h => !sec || h.sec === sec), gap = 44, hw = (W - gap) / 2, trk = 80;
  const labW = Math.max(maxW(D.hard.map(n => n.label), 22), maxW(D.sectors.map((s, i) => String(i + 1).padStart(2, '0') + ' ' + s.name.toUpperCase()), 16, 30));
  const shownT = new Set(), shownS = new Set(), groups = [];
  for (let k = 0; k < hs.length; k += 2) {
    let bot = y;
    hs.slice(k, k + 2).forEach((h, j) => {
      const x0 = j ? hw + gap : 0, T = treeOf(h, p), rs = T.rs; T.rs = [];
      const G = { x0, labRight: 1, labW, OX: x0 + labW + 40, R: 96, pT: 30, pS: 30, pC: 30, minH: 84, guide: 1, hubRing: 1, stem: 'f1-stem', co: 'text', shownT, shownS };
      const r = fanRow(ct, svg, h, T, p, Object.assign(G, { top: y }));
      const cs = H('div', 'h9-cs', ct); css(cs, { left: G.OX - 4, top: r.top + r.hgt + 18, width: x0 + hw - G.OX + 4 });
      rs.forEach(rr => {
        const e = H('div', 'ro t-role h9-c1', cs, `<i class="mk"></i><span class="tx"><span class="tt">${esc(rr.title)}</span><span class="f1-sp">${yearBar(rr, trk)}<span class="dt">${esc(yrs(rr))}</span></span></span>`);
        regN(rr.id, e); bind(rr.id, e);
      });
      groups.push({ g: r.g, y0: r.top, y1: r.top + r.hgt });
      bot = Math.max(bot, r.top + r.hgt + 18 + cs.offsetHeight);
    });
    y = bot + 26; if (k + 2 < hs.length) { S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 30; }
  }
  y = rest9(ct, y + 30, W, p.tool.filter(n => !shownT.has(n.id) && (!sec || n.sec === sec)), p.soft.filter(n => !shownS.has(n.id) && (!sec || n.sec === sec)));
  return { y: y + 40, groups };
}

/* H5: all nine company fans, compact, most recent first, Data Central last; columns aligned */
function allH5(ct, svg, W, y) {
  const sec = isSec(FX.dom) ? FX.dom : null, P = { pH: 44, pT: 38, pS: 44, gP: 34 };
  const fans = ROLES.map(r => coData(r.id)).filter(C => C.items.length).map(C => {
    const hub = `<div class="g8-cn">${esc(C.r.title)}</div><div class="g8-crs">${rolesHTML(C.r)}</div><div class="g8-yb">${ybHTML(C.r, 180)}</div>`;
    return { C, hub, hard: C.hard, tool: C.tool, soft: C.soft, LL: C.LL, rid: C.rid, hubW: measure(ct, hub) };
  });
  const G = fixGeo(W, fans, P.pH), groups = [];
  stackHeads(ct, G, y, true); y += 56;
  fans.forEach((F, k) => {
    const r = fan9(ct, svg, 0, W, y, Object.assign({}, P, F, { heads: false, labW: G.labW, TX: G.TX, SX: G.SX, gridCols: 4, minBody: 120 }));
    groups.push(...r.groups); y = r.y + 24;
    if (k < fans.length - 1) { S('path', { class: 'vk-gd', d: `M0,${y}H${W}` }, svg); y += 26; }
  });
  const s = shownNow();
  y = rest9(ct, y + 40, W, D.tools.map(x => N[x.id]).filter(n => !s.has(n.id) && (!sec || n.sec === sec)), D.soft.map(x => N[x.id]).filter(n => !s.has(n.id) && (!sec || n.sec === sec)));
  return { y: y + 40, groups };
}

/* one renderer per variant: r8's bar and behaviour; the company view is coFan9; 'More tools' keeps r8's leftover block */
function rH(allFn) {
  return (d, W0, Hh) => {
    const W = W0 - 14;
    if (isSec(spotSec)) FX.dom = spotSec; else if (isSec(FX.dom)) FX.dom = null;
    if (FX.co && isSec(FX.dom) && !roleSecs[FX.co].has(FX.dom)) { FX.dom = null; spotSec = null; }
    VAR.panelCo = () => FX.co;
    VAR.onEsc = () => { if (bxActive()) bxSync(); else if (FX.dom || FX.co) setFX(null, null); };
    VAR.panelList = () => BX.sel.length && (VAR.id === 'B4' || VAR.id === 'B5') ? bxListHTML(BX.sel) : null;
    VAR.onPanel = () => {
      if (!panelEl) return;
      panelEl.querySelectorAll('.pdom [data-spot]').forEach(b => { const na = !!FX.co && !roleSecs[FX.co].has(b.dataset.spot); b.classList.toggle('g8-na', na); b.disabled = na; });
    };
    const BH = filterBar(d, W);
    const ct = H('div', 'vk-ct g8-ct g8-in', d), svg = S('svg', { class: 'abs', width: W, height: 10 }, ct); gradDefs(svg); f1Defs(svg);
    const g0 = S('linearGradient', { id: 'g0', x1: 0, x2: 1, y1: 0, y2: 0 }, svg.querySelector('defs'));
    [[0, .5], [1, .9]].forEach(([o, a]) => S('stop', { offset: o, 'stop-color': '#ff8a5c', 'stop-opacity': a }, g0));
    const y0 = BH + 40;
    const res = FX.co ? coFan9(ct, svg, W, y0, coData(FX.co)) : FX.dom === 'more' ? allView(ct, svg, W, y0) : allFn(ct, svg, W, y0);
    svg.setAttribute('height', res.y + 20); css(ct, { width: W, height: res.y + 30 });
    ct.querySelectorAll('.t3-dm').forEach(e => { if (e.offsetLeft < 0) e.style.left = '0px'; });
    const scan = drawIn(d, res.groups); d.onscroll = scan;
    bxTag(ct); bxApply();
    const f = VAR.finish;
    const settle = () => { ct.classList.remove('g8-in'); ct.classList.add('g8-done'); };
    VAR.finish = () => { f && f(); settle(); };
    later(() => ct.classList.remove('g8-in'), 30); later(() => ct.classList.add('g8-done'), 560);
  };
}

/* ================= r14: legend buttons on H1 (B1-B5) =================
   B1 hide/show a column · B2 spotlight one column · B3 pick two types, only their links
   B4 list one type in the left panel · B5 spotlight + panel list, a second pick shows the pair */
const BX = { hide: new Set(), sel: [] };
const BT = ['hard', 'tool', 'soft', 'role'];
const BXL = { B1: 'Show', B2: 'Spotlight', B3: 'Pick two', B4: 'List', B5: 'Explore' };
const bxActive = () => !!(BX.hide.size || BX.sel.length);
const bxReset = () => { BX.hide.clear(); BX.sel = []; };
const bxPairMode = () => VAR.id === 'B3' || VAR.id === 'B5';
function bxLegend(lg) {
  H('span', 'micro g8-bl bx-lb', lg, BXL[VAR.id]);
  const all = H('button', 'bx-b bx-all micro', lg, 'All'); all.dataset.bx = 'all';
  all.addEventListener('click', ev => { ev.stopPropagation(); bxSync(); });
  BT.forEach((t, c) => {
    const b = H('button', 'bx-b micro t-' + t + ' f3-li', lg, `<i class="dot"></i>${COLNAME[c]}`); b.dataset.bx = t;
    b.addEventListener('click', ev => { ev.stopPropagation(); bxClick(t); });
  });
  bxButtons(lg);
}
function bxButtons(root) {
  (root || stage).querySelectorAll('[data-bx]').forEach(b => {
    const t = b.dataset.bx;
    if (t === 'all') { b.classList.toggle('on', !bxActive()); return; }
    b.classList.toggle('bx-x', BX.hide.has(t));
    b.classList.toggle('on', BX.sel.includes(t));
  });
}
function bxClick(t) {
  const m = VAR.id;
  if (m === 'B1') { if (BX.hide.has(t)) BX.hide.delete(t); else if (BX.hide.size < 3) BX.hide.add(t); }
  else if (bxPairMode()) { const i = BX.sel.indexOf(t); if (i >= 0) BX.sel.splice(i, 1); else { BX.sel.push(t); if (BX.sel.length > 2) BX.sel.shift(); } }
  else BX.sel = BX.sel[0] === t ? [] : [t];
  bxSync(true);
}
/* keep = false clears the legend (Esc, All) */
function bxSync(keep) {
  if (!keep) bxReset();
  if (locked) { locked = null; apply(null); }
  bxApply(); renderPanel(); bxButtons();
  const all = stage.querySelector('.g8-all'); if (all) all.classList.toggle('on', !FX.dom && !FX.co && !bxActive());
}
/* tag every drawn piece with its type (nodes) or the two types it joins (links) */
function bxTag(ct) {
  const cn = ct.querySelector('.g8-hl .g8-cn'), hubRole = !(cn && cn.querySelector('em'));
  const hubT = hubRole ? 'role' : 'hub';
  for (const id in REG.nodes) REG.nodes[id].forEach(e => {
    if (!ct.contains(e)) return;
    const t = R[id] ? 'role' : N[id].type;
    if (e.classList.contains('h9-sp')) e.dataset.bp = hubT + ' ' + t; else e.dataset.bt = t;
  });
  for (const k in REG.links) REG.links[k].forEach(e => {
    if (!ct.contains(e)) return;
    e.dataset.bp = (RLK[k] ? ['role', N[RLK[k].item].type] : [N[LK[k].s].type, N[LK[k].t].type]).join(' ');
  });
  ct.querySelectorAll('.colh').forEach(e => { const t = BT.find(x => e.classList.contains('t-' + x)); if (t) e.dataset.bt = t; });
  if (hubRole) ct.querySelectorAll('.g8-hl, .f1-stem, .f1-ring, .t3-hub').forEach(e => e.dataset.bt = 'role');
  ct.querySelectorAll('.f1-arc').forEach(e => e.dataset.bt = 'hard');
}
function bxApply() {
  const ct = diagEl && diagEl.querySelector('.g8-ct'); if (!ct) return;
  ct.querySelectorAll('.bx-ov').forEach(e => e.remove());
  const m = VAR.id, sel = BX.sel, pair = bxPairMode() && sel.length === 2, spot = (m === 'B2' || m === 'B3' || m === 'B5') && sel.length === 1;
  ct.querySelectorAll('[data-bt],[data-bp]').forEach(e => {
    let hide = false, dim = false, lit = false;
    const bt = e.dataset.bt, ts = (bt || e.dataset.bp).split(' ');
    if (m === 'B1') hide = ts.some(t => BX.hide.has(t));
    else if (pair) {
      if (bt) dim = !sel.includes(bt);
      else { hide = e.classList.contains('h9-sp') || !(ts[0] !== ts[1] && sel.includes(ts[0]) && sel.includes(ts[1])); lit = !hide; }
    } else if (spot) {
      if (bt) dim = bt !== sel[0];
      else { dim = !ts.includes(sel[0]); lit = !dim; }
    }
    e.classList.toggle('bx-hide', hide); e.classList.toggle('bx-dim', dim); e.classList.toggle('bx-lit', lit);
  });
  if (pair) bxPairLines(ct, sel);
}
/* pairs the fan does not draw (companies to items, hard skills to soft skills): draw them for this view */
function bxPairLines(ct, sel) {
  const key = sel.slice().sort((a, b) => BT.indexOf(a) - BT.indexOf(b)).join(' ');
  if (key === 'hard tool' || key === 'tool soft' || (key === 'hard role' && FX.co)) return;
  const svg = ct.querySelector('svg.abs'), cr = ct.getBoundingClientRect();
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left - cr.left, r: r.right - cr.left, y: r.top - cr.top + r.height / 2 }; };
  const itEl = id => (REG.nodes[id] || []).find(e => e.classList.contains('it') && ct.contains(e));
  const roEl = rid => FX.co ? (FX.co === rid ? ct.querySelector('.g8-hl') : null) : (REG.nodes[rid] || []).find(e => e.classList.contains('h9-cl') && ct.contains(e));
  const pairs = [], drawn = k => REG.links[k];
  if (key === 'hard soft') {
    const seen = new Set();
    L.filter(l => drawn(l.k) && N[l.s].type === 'hard' && N[l.t].type === 'tool').forEach(a =>
      L.filter(b => drawn(b.k) && b.s === a.t && N[b.t].type === 'soft').forEach(b => { const k = a.s + '|' + b.t; if (!seen.has(k)) { seen.add(k); pairs.push([itEl(a.s), itEl(b.t), 1]); } }));
  } else {
    const t = key.split(' ')[0];
    RL.filter(l => N[l.item].type === t).forEach(l => pairs.push([roEl(l.role), itEl(l.item), l.n]));
  }
  const g = S('g', { class: 'bx-ov' }, svg), rl = key !== 'hard soft';
  pairs.forEach(([a, b, n]) => {
    if (!a || !b) return;
    const A = box(a), B = box(b), [p, q] = A.l <= B.l ? [A, B] : [B, A];
    S('path', { class: 'bx-ln' + (rl ? ' bx-rl' : ''), d: bez(p.r + 8, p.y, q.l - 10, q.y), 'stroke-width': rl ? Math.min(4, 1 + n * .5).toFixed(1) : 1.6 }, g);
  });
}
/* panel list: that type's items, most linked first, two to a row; a name traces it */
function bxListHTML(types) {
  const inView = id => (REG.nodes[id] || []).some(e => diagEl.contains(e) && !e.closest('.g8-bar'));
  const COL = { hard: 'var(--accent)', tool: 'var(--cyan)', soft: 'var(--muted)', role: 'var(--accent-warm)' };
  const secs = types.slice().sort((a, b) => BT.indexOf(a) - BT.indexOf(b)).map(t => {
    const c = BT.indexOf(t);
    let items = t === 'role' ? ROLES.map(r => ({ id: r.id, label: r.title, n: RL.filter(l => l.role === r.id).length, mk: '<i class="dot t-role"></i>' }))
      : Object.values(N).filter(n => n.type === t).map(n => ({ id: n.id, label: n.label, n: deg[n.id] || 0, mk: mark(n) }));
    const vis = items.filter(x => inView(x.id)); if (vis.length) items = vis;
    items.sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
    const max = Math.max(1, ...items.map(x => x.n)), two = items.length > (types.length > 1 ? 4 : 10);
    const rows = items.map(x => `<div class="arow" data-go="${x.id}"><span>${x.mk}${esc(x.label)}</span><i class="bar2"><s style="width:${(x.n / max * 100).toFixed(1)}%;background:${COL[t]}"></s></i><b>${x.n}</b></div>`).join('');
    return `<div class="sec"><div class="micro"><span class="bx-ty t-${t}"><i class="dot"></i>${COLNAME[c]} · ${items.length}</span><span>${t === 'role' ? 'skills used' : 'links'}</span></div><div class="rows bx-rows${two ? '' : ' bx-r1'}">${rows}</div></div>`;
  }).join('');
  const two = types.length > 1;
  return `<div class="${two ? 'bx-two' : ''}"><button class="rel" data-rel>Clear</button><div class="micro" style="color:var(--accent)">Legend list</div>
    <p class="empty">${two ? 'Click a name to trace it.' : 'Click a name to trace it. Esc or All clears the list.'}</p>${secs}</div>`;
}

/* ================= variations ================= */
const VB = { logo: 'brand', dom: 'panel', focus: 'zoom', roles: 'trace', render: rH(allH1) };
const VARS = [
  { ...VB, id: 'B1', name: 'Hide / show' }
];

/* ================= layout: nothing in the map scrolls on its own (Stephen 2026-12-06: Fit A, Narrow A) =================
   The fan is drawn at its full height and the page grows to hold it.
   At WIDE and up: the 700px sidebar (panel, Projects, Case studies) with the fan beside it.
   Under WIDE: the fan runs full width, then the panel, Projects and Case studies. */
const PW = 700, GAP = 48, WIDE = 2320, MINW = 1760, FMIN = 1700, W3 = 1600;
let PLIM = Infinity, SIDE = false, AV = 0, FH = 0, sideEl = null;
const MOVE = ['projects', 'case-studies'].map(id => document.getElementById(id)).filter(Boolean);
const skSec = stage && stage.closest('section');

function renderOnce() {
  REG = { nodes: {}, links: {} };
  TIM.forEach(clearTimeout); TIM = [];
  VAR.after = VAR.finish = VAR.animState = VAR.onSpot = VAR.onPanel = VAR.panelCo = VAR.onEsc = VAR.panelList = null;
  diagEl.innerHTML = ''; diagEl.onscroll = null;
  css(diagEl, { width: DW, height: 'auto', transform: '' });
  VAR.render(diagEl, DW, DH);
  const ct = diagEl.querySelector('.g8-ct');
  return ct ? ct.offsetHeight : diagEl.scrollHeight;
}
/* draws the fan at its full height; when the space is narrower than the fan, it is drawn wider and scaled down to fit */
function renderDiag() {
  const k = Math.min(1, AV / (SIDE ? FMIN : MINW));
  DW = Math.round(AV / k); DH = 0;
  const h = renderOnce();
  /* the box stops one filter-bar height short of the drawing, so the sticky bar lets go where the fan ends (the drawing overflows into that space) */
  const bh = (diagEl.querySelector('.g8-bar') || {}).offsetHeight || 0;
  css(diagEl, { height: h - bh, transform: k < 1 ? `scale(${k})` : '', transformOrigin: '0 0' });
  FH = Math.ceil(h * k);
  /* the filter bar sticks under the site's sticky nav while the page scrolls past the fan */
  const bar = diagEl.querySelector('.g8-bar'), nav = document.querySelector('.sh-nav');
  if (bar) bar.style.top = (nav && getComputedStyle(nav).position !== 'static' ? nav.offsetHeight : 0) / k + 'px';
  PLIM = SIDE ? FH : Infinity;
  if (diagEl.onscroll) diagEl.onscroll();
  layout();
}
/* the stage holds everything: the fan, the panel, and in the sidebar Projects and Case studies under the panel */
function layout() {
  if (!panelEl || !diagEl) return;
  const ph = panelEl.offsetHeight;
  stage.style.marginBottom = '';
  if (SIDE) {
    css(sideEl, { top: ph + 40 });
    stage.style.height = Math.max(FH, ph + 40 + sideEl.offsetHeight) + 'px';
  } else {
    css(panelEl, { top: FH + 24 });
    stage.style.height = FH + 24 + ph + 'px';
  }
}

function mount(i) {
  VAR = VARS[i]; locked = null; spotSec = null; FX.dom = FX.co = null; bxReset();
  if (skSec && MOVE.length) skSec.after(...MOVE);
  if (sideEl) { sideEl.remove(); sideEl = null; }
  stage.innerHTML = ''; stage.className = 'v' + VAR.id + (VAR.rlhov ? ' rlhov' : ''); panelEl = null;
  const SW = stage.clientWidth;
  SIDE = SW >= WIDE;
  stage.classList.toggle('skm-side', SIDE); stage.classList.toggle('skm-narrow', !SIDE); stage.classList.toggle('skm-w3', !SIDE && SW >= W3);
  diagEl = H('div', 'diag', stage);
  if (SIDE) {
    /* the panel on the left with Projects and Case studies under it, the fan beside them */
    AV = SW - PW - GAP; css(diagEl, { left: PW + GAP });
    makePanel({ left: 0, top: 0, width: PW });
    sideEl = H('div', 'skm-more', stage.parentNode); css(sideEl, { left: 0, width: PW }); sideEl.append(...MOVE);
  } else {
    /* the fan takes the full width (scaled down when the window is narrower than the fan), the panel below it */
    AV = SW; css(diagEl, { left: 0 });
    makePanel({ left: 0, top: 0, width: SW }); /* full width; its sections sit in columns (skills-map.css) */
  }
  renderDiag(); renderPanel();
}
const stageBoot = () => { if (stage) mount(0); };
document.fonts.ready.then(stageBoot);
addEventListener('scroll', () => { if (diagEl && diagEl.onscroll) diagEl.onscroll(); }, { passive: true });
let rw = innerWidth;
addEventListener('resize', () => { if (Math.abs(innerWidth - rw) < 40) return; rw = innerWidth; clearTimeout(window.__skmT); window.__skmT = setTimeout(stageBoot, 250); });
})();
