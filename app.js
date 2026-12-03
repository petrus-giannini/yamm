/*
 * yamm (Yet Another Mind Map) — PWA serverless per mappe mentali a grafo
 * Grafo D3 force-directed con modifica di nodi, gruppi e link,
 * salvataggio locale, import/export JSON e scambio tra telefoni via QR.
 *
 * Copyright (C) 2026 Pietro
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version. See COPYING.
 */
'use strict';
{

// ═══════════════════════════════════════════════════════════════════════════
//  COSTANTI
// ═══════════════════════════════════════════════════════════════════════════
const GRAPH_JSON_URL = 'graph.json';            // demo, nella stessa root della pagina
const LS_MAP   = 'mgraph_map_v1';               // mappa corrente
const LS_THEME = 'mgraph_theme_v1';
const UNDO_MAX = 50;
const INFO_MAX = 20000;                         // caratteri massimi del campo informazioni
const QR_PREFIX = 'MG1';
const QR_CHUNK  = 480;                          // caratteri di dati per codice QR
const QR_FRAME_MS = 450;                        // durata di ogni codice nella sequenza

const PALETTE = ["#4fc3f7","#66bb6a","#ffa726","#ef5350","#ab47bc","#26c6da",
                 "#ff8a65","#d4e157","#f06292","#9575cd","#4db6ac","#ffd54f"];
// Colori proposti nel selettore del colore di gruppo
const SWATCHES = [...PALETTE,
                 "#1e88e5","#2e7d32","#ef6c00","#c62828","#6a1b9a","#00838f",
                 "#8d6e63","#9e9d24","#ad1457","#5e35b1","#00695c","#78909c"];

const CAN_HOVER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const IS_NARROW = () => window.matchMedia('(max-width: 600px)').matches;

const FALLBACK_DATA = {
  name: "Les Misérables (demo)",
  nodes: [
    {id:"Valjean",group:1},{id:"Myriel",group:1},{id:"Fantine",group:2},
    {id:"Cosette",group:2},{id:"Marius",group:3},{id:"Javert",group:1},
    {id:"Thénardier",group:4},{id:"Madame Thénardier",group:4},
    {id:"Éponine",group:4},{id:"Enjolras",group:3},{id:"Courfeyrac",group:3},
    {id:"Combeferre",group:3},{id:"Pontmercy",group:3},{id:"Gavroche",group:4},
    {id:"Gillenormand",group:5},{id:"Fauchelevent",group:1},
    {id:"Bamatabois",group:5},{id:"Champmathieu",group:5},{id:"Brujon",group:4},
    {id:"Gueulemer",group:4},{id:"Babet",group:4},{id:"Claquesous",group:4},
    {id:"Montparnasse",group:4},{id:"Toussaint",group:2},{id:"Simplice",group:2},
    {id:"Perpetue",group:2},{id:"Fameuil",group:3},{id:"Blacheville",group:3},
    {id:"Dahlia",group:2},{id:"Zéphine",group:2}
  ],
  links: [
    {source:"Valjean",target:"Myriel",value:10},{source:"Valjean",target:"Fantine",value:8},
    {source:"Valjean",target:"Cosette",value:9},{source:"Valjean",target:"Javert",value:7},
    {source:"Valjean",target:"Thénardier",value:5},{source:"Valjean",target:"Fauchelevent",value:4},
    {source:"Valjean",target:"Champmathieu",value:3},{source:"Valjean",target:"Toussaint",value:3},
    {source:"Valjean",target:"Gavroche",value:2},{source:"Valjean",target:"Enjolras",value:2},
    {source:"Fantine",target:"Cosette",value:6},{source:"Fantine",target:"Javert",value:5},
    {source:"Fantine",target:"Bamatabois",value:3},{source:"Fantine",target:"Simplice",value:4},
    {source:"Fantine",target:"Perpetue",value:3},{source:"Fantine",target:"Dahlia",value:2},
    {source:"Fantine",target:"Zéphine",value:2},{source:"Cosette",target:"Marius",value:8},
    {source:"Cosette",target:"Thénardier",value:4},{source:"Cosette",target:"Madame Thénardier",value:3},
    {source:"Marius",target:"Éponine",value:6},{source:"Marius",target:"Enjolras",value:5},
    {source:"Marius",target:"Gillenormand",value:4},{source:"Marius",target:"Pontmercy",value:3},
    {source:"Marius",target:"Courfeyrac",value:4},{source:"Thénardier",target:"Madame Thénardier",value:7},
    {source:"Thénardier",target:"Éponine",value:5},{source:"Thénardier",target:"Gavroche",value:4},
    {source:"Thénardier",target:"Javert",value:3},{source:"Thénardier",target:"Brujon",value:4},
    {source:"Thénardier",target:"Gueulemer",value:4},{source:"Thénardier",target:"Babet",value:4},
    {source:"Thénardier",target:"Claquesous",value:4},{source:"Thénardier",target:"Montparnasse",value:3},
    {source:"Enjolras",target:"Courfeyrac",value:5},{source:"Enjolras",target:"Combeferre",value:5},
    {source:"Enjolras",target:"Gavroche",value:3},{source:"Courfeyrac",target:"Combeferre",value:4},
    {source:"Courfeyrac",target:"Fameuil",value:3},{source:"Courfeyrac",target:"Blacheville",value:3},
    {source:"Brujon",target:"Gueulemer",value:4},{source:"Brujon",target:"Babet",value:4},
    {source:"Babet",target:"Gueulemer",value:3},{source:"Claquesous",target:"Montparnasse",value:3},
    {source:"Myriel",target:"Fauchelevent",value:2}
  ]
};

const $ = id => document.getElementById(id);

// ═══════════════════════════════════════════════════════════════════════════
//  STATO
// ═══════════════════════════════════════════════════════════════════════════
let mapName = 'Mappa';
let groups  = [];          // [{id, name}]
let nodes   = [];          // [{id, label, group, x, y, ...}]  (oggetti della simulazione)
let links   = [];          // [{source, target, value}]
let selectedId = null;
let selectedGroup = null;  // id del gruppo selezionato (selezione per gruppo)
let sheetMode  = 'view';   // 'view' | 'edit' | 'group'
let editMode   = false;
let paused     = false;
let lastGroup  = null;
let hoverNode  = null;
const undoStack = [];

// ═══════════════════════════════════════════════════════════════════════════
//  UTILITÀ
// ═══════════════════════════════════════════════════════════════════════════
const idOf = x => (x && typeof x === 'object') ? x.id : x;
const linkKey = l => `${idOf(l.source)}\u0000${idOf(l.target)}`;
const autoColor  = gid => PALETTE[(Math.max(1, gid) - 1) % PALETTE.length];
const groupColor = gid => { const g = groups.find(x => x.id === gid); return (g && g.color) || autoColor(gid); };
const isHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const nodeColor  = d => groupColor(d.group);
const nodeRadius = d => 4 + Math.sqrt(Math.max(1, d.degree || 0)) * 3;
const groupName  = gid => (groups.find(g => g.id === gid) || {name: `Gruppo ${gid}`}).name;
const nodeById   = id => nodes.find(n => n.id === id);
const newId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function linkIndex(a, b) {
  return links.findIndex(l => {
    const s = idOf(l.source), t = idOf(l.target);
    return (s === a && t === b) || (s === b && t === a);
  });
}
function neighborsOf(id) {
  const out = [];
  links.forEach(l => {
    const s = idOf(l.source), t = idOf(l.target);
    if (s === id) out.push(t); else if (t === id) out.push(s);
  });
  return out.map(nodeById).filter(Boolean);
}
function computeDegrees() {
  const deg = {};
  links.forEach(l => {
    const s = idOf(l.source), t = idOf(l.target);
    deg[s] = (deg[s] || 0) + 1; deg[t] = (deg[t] || 0) + 1;
  });
  nodes.forEach(n => { n.degree = deg[n.id] || 0; });
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
function fileName() {
  const base = (mapName || 'mappa').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'mappa';
  return `${base}.json`;
}

// ═══════════════════════════════════════════════════════════════════════════
//  TEMA (stile mappa mentale)
// ═══════════════════════════════════════════════════════════════════════════
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'light' ? '#eef1f7' : '#0c0e12');
  try { localStorage.setItem(LS_THEME, t); } catch (e) {}
}
try {
  const saved = localStorage.getItem(LS_THEME);
  if (saved === 'light' || saved === 'dark') applyTheme(saved);
} catch (e) {}
$('btn-theme').addEventListener('click', e => {
  e.stopPropagation();
  const cur = document.documentElement.getAttribute('data-theme') || 'dark';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
});

// ═══════════════════════════════════════════════════════════════════════════
//  D3: SVG, ZOOM, SIMULAZIONE
// ═══════════════════════════════════════════════════════════════════════════
const canvasEl = $('canvas');
let W = 360, H = 600;
const svg   = d3.select('#svg');
const gEl   = svg.append('g');
const linkG = gEl.append('g').attr('class', 'links');
const nodeG = gEl.append('g').attr('class', 'nodes');
let linkSel = linkG.selectAll('line');
let nodeSel = nodeG.selectAll('g.node');

function measure() {
  W = canvasEl.clientWidth || 360;
  H = canvasEl.clientHeight || 600;
  svg.attr('viewBox', [0, 0, W, H]);
}
measure();

const zoom = d3.zoom().scaleExtent([0.1, 8])
  .on('zoom', ({transform}) => gEl.attr('transform', transform));
svg.call(zoom).on('dblclick.zoom', null);

const simulation = d3.forceSimulation([])
  .force('link',      d3.forceLink([]).id(d => d.id).distance(60).strength(0.4))
  .force('charge',    d3.forceManyBody().strength(-200).distanceMax(400))
  .force('collision', d3.forceCollide().radius(d => nodeRadius(d) + 4))
  .force('x',         d3.forceX(W / 2).strength(0.05))
  .force('y',         d3.forceY(H / 2).strength(0.05))
  .on('tick', ticked)
  .on('end', () => saveNow());

function ticked() {
  linkSel
    .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
    .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
  nodeSel.attr('transform', d => `translate(${d.x || 0},${d.y || 0})`);
}

function reheat(alpha) {
  if (paused) { ticked(); return; }
  simulation.alpha(Math.max(simulation.alpha(), alpha)).restart();
}

const drag = d3.drag()
  .on('start', (e, d) => {
    if (!e.active && !paused) simulation.alphaTarget(0.3).restart();
    d.fx = d.x; d.fy = d.y;
  })
  .on('drag', (e, d) => {
    d.fx = e.x; d.fy = e.y;
    if (paused) { d.x = e.x; d.y = e.y; ticked(); }
  })
  .on('end', (e, d) => {
    if (!e.active) simulation.alphaTarget(0);
    d.fx = null; d.fy = null;
    scheduleSave();
  });

// ═══════════════════════════════════════════════════════════════════════════
//  RENDER
// ═══════════════════════════════════════════════════════════════════════════
const tooltip = $('tooltip');

function update(alpha = 0.3) {
  const ids = new Set(nodes.map(n => n.id));
  links = links.filter(l => ids.has(idOf(l.source)) && ids.has(idOf(l.target)));
  computeDegrees();

  simulation.nodes(nodes);
  simulation.force('link').links(links);

  linkSel = linkG.selectAll('line').data(links, linkKey).join('line')
    .attr('class', 'link')
    .attr('stroke-width', d => Math.sqrt(d.value || 1) * 0.6 + 0.4);

  nodeSel = nodeG.selectAll('g.node').data(nodes, d => d.id).join(enter => {
    const g = enter.append('g').attr('class', 'node').call(drag);
    g.append('circle').attr('class', 'hit');
    g.append('circle').attr('class', 'dot');
    g.append('text').attr('y', '0.32em');
    return g;
  });
  nodeSel.select('.hit').attr('r', d => nodeRadius(d) + (CAN_HOVER ? 4 : 14));
  nodeSel.select('.dot')
    .attr('r', nodeRadius)
    .attr('fill', nodeColor)
    .attr('stroke', d => d3.color(nodeColor(d)).brighter(0.5))
    .attr('stroke-opacity', 0.7);
  nodeSel.select('text').attr('x', d => nodeRadius(d) + 4).text(d => d.label);

  nodeSel.on('click', onNodeClick);
  if (CAN_HOVER) {
    nodeSel
      .on('mouseover', (event, d) => {
        tooltip.replaceChildren(el('strong', '', d.label), el('br'),
          el('span', 'dim', `${groupName(d.group)}  ·  ${d.degree} connessioni`));
        tooltip.style.opacity = '1';
        hoverNode = d; refreshHighlight();
      })
      .on('mousemove', event => {
        tooltip.style.left = (event.pageX - tooltip.offsetWidth / 2) + 'px';
        tooltip.style.top  = (event.pageY - tooltip.offsetHeight - 14) + 'px';
      })
      .on('mouseout', () => {
        tooltip.style.opacity = '0';
        hoverNode = null; refreshHighlight();
      });
  }

  ticked();
  refreshHighlight();
  buildLegend();
  $('s-nodes').textContent = nodes.length;
  $('s-links').textContent = links.length;
  $('map-title').textContent = mapName;
  document.title = `${mapName} — yamm`;
  document.body.classList.toggle('empty', nodes.length === 0);
  if (alpha > 0) reheat(alpha);
  scheduleSave();
}

function refreshHighlight() {
  const focus = (selectedId && nodeById(selectedId)) || hoverNode;
  let ids = null, touches;
  if (focus) {
    ids = new Set([focus.id]);
    neighborsOf(focus.id).forEach(n => ids.add(n.id));
    touches = l => idOf(l.source) === focus.id || idOf(l.target) === focus.id;
  } else if (selectedGroup !== null) {
    // Selezione per gruppo: in evidenza i nodi del gruppo e i link interni
    ids = new Set(nodes.filter(n => n.group === selectedGroup).map(n => n.id));
    touches = l => ids.has(idOf(l.source)) && ids.has(idOf(l.target));
  } else {
    touches = () => false;
  }
  nodeSel
    .classed('selected', d => d.id === selectedId)
    .classed('link-source', d => editMode && sheetMode === 'edit' && d.id === selectedId);
  // In modalità modifica gli altri nodi restano leggibili, anche se attenuati
  const dimDot  = editMode ? 0.35 : 0.12;
  const dimText = editMode ? 0.6  : 0.1;
  const dimLink = editMode ? 0.15 : 0.05;
  nodeSel.select('.dot').attr('fill-opacity', d => !ids ? 0.9 : ids.has(d.id) ? 1 : dimDot);
  nodeSel.select('text').attr('fill-opacity', d => !ids ? 1 : ids.has(d.id) ? 1 : dimText);
  linkSel
    .classed('highlighted', l => !!touches(l))
    .attr('stroke-opacity', l => !ids ? 1 : touches(l) ? 1 : dimLink);
}

function groupCount(gid) { return nodes.reduce((s, n) => s + (n.group === gid ? 1 : 0), 0); }

function buildLegend() {
  const box = $('legend-items');
  box.replaceChildren();
  groups.forEach(g => {
    const cnt = groupCount(g.id);
    const item = el('button', 'leg-item' + (g.id === selectedGroup ? ' active' : '') + (cnt ? '' : ' empty-group'));
    item.setAttribute('aria-pressed', String(g.id === selectedGroup));
    item.title = `Seleziona i nodi di «${g.name}»`;
    const dot = el('span', 'leg-dot'); dot.style.background = groupColor(g.id);
    item.append(dot, el('span', 'leg-name', g.name), el('span', 'leg-count', String(cnt)));
    item.addEventListener('click', ev => {
      ev.stopPropagation();
      if (selectedGroup === g.id) deselect(); else selectGroup(g.id);
    });
    box.append(item);
  });
}

function fitView(animate = true) {
  const pts = nodes.filter(n => Number.isFinite(n.x) && Number.isFinite(n.y));
  let t = d3.zoomIdentity;
  if (pts.length) {
    const x0 = d3.min(pts, n => n.x), x1 = d3.max(pts, n => n.x);
    const y0 = d3.min(pts, n => n.y), y1 = d3.max(pts, n => n.y);
    const padX = 70, padY = 40;
    const k = Math.min(2, Math.min(W / (x1 - x0 + 2 * padX), H / (y1 - y0 + 2 * padY)));
    t = d3.zoomIdentity.translate(W / 2 - k * (x0 + x1) / 2, H / 2 - k * (y0 + y1) / 2).scale(k);
  }
  try {
    if (animate) svg.transition().duration(450).call(zoom.transform, t);
    else svg.call(zoom.transform, t);
  } catch (e) { /* ambienti senza SVG completo */ }
}

// ═══════════════════════════════════════════════════════════════════════════
//  DATI: SERIALIZZAZIONE, CARICAMENTO, PERSISTENZA
// ═══════════════════════════════════════════════════════════════════════════
function serialize() {
  return {
    format: 'yamm',          // i file con il vecchio "mappe-a-grafo" restano leggibili
    version: 1,
    name: mapName,
    groups: groups.map(g => g.color ? {id: g.id, name: g.name, color: g.color} : {id: g.id, name: g.name}),
    nodes: nodes.map(n => {
      const o = {id: n.id, label: n.label, group: n.group};
      if (n.info) o.info = n.info;
      if (Number.isFinite(n.x) && Number.isFinite(n.y)) { o.x = Math.round(n.x); o.y = Math.round(n.y); }
      return o;
    }),
    links: links.map(l => ({source: idOf(l.source), target: idOf(l.target), value: l.value || 1}))
  };
}

// Accetta sia il formato dell'app sia il vecchio graph.json ({id, group})
function normalize(data) {
  if (!data || !Array.isArray(data.nodes)) throw new Error('Il file non contiene una mappa valida (manca "nodes").');
  const outNodes = [], seen = new Set();
  for (const n of data.nodes) {
    if (!n || typeof n !== 'object') continue;
    const id = String(n.id ?? '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    let g = Math.floor(Number(n.group));
    if (!Number.isFinite(g) || g < 1) g = 1;
    const o = {id, label: String(n.label ?? n.name ?? n.id).slice(0, 80) || id, group: g};
    if (typeof n.info === 'string' && n.info.trim()) o.info = n.info.slice(0, INFO_MAX);
    if (Number.isFinite(n.x) && Number.isFinite(n.y)) { o.x = n.x; o.y = n.y; }
    outNodes.push(o);
  }
  const outLinks = [], lk = new Set();
  for (const l of (Array.isArray(data.links) ? data.links : [])) {
    if (!l) continue;
    const s = String(idOf(l.source) ?? ''), t = String(idOf(l.target) ?? '');
    if (!seen.has(s) || !seen.has(t) || s === t) continue;
    const k = s < t ? `${s}\u0000${t}` : `${t}\u0000${s}`;
    if (lk.has(k)) continue;
    lk.add(k);
    let v = Number(l.value);
    if (!Number.isFinite(v) || v <= 0) v = 1;
    outLinks.push({source: s, target: t, value: v});
  }
  const outGroups = [], gseen = new Set();
  for (const g of (Array.isArray(data.groups) ? data.groups : [])) {
    const id = Math.floor(Number(g && g.id));
    if (!Number.isFinite(id) || id < 1 || gseen.has(id)) continue;
    gseen.add(id);
    const og = {id, name: String(g.name ?? `Gruppo ${id}`).slice(0, 40) || `Gruppo ${id}`};
    if (isHex(g.color)) og.color = g.color.toLowerCase();
    outGroups.push(og);
  }
  for (const n of outNodes) {
    if (!gseen.has(n.group)) { gseen.add(n.group); outGroups.push({id: n.group, name: `Gruppo ${n.group}`}); }
  }
  if (!outGroups.length) outGroups.push({id: 1, name: 'Gruppo 1'});
  outGroups.sort((a, b) => a.id - b.id);
  const name = String(data.name ?? 'Mappa').trim().slice(0, 80) || 'Mappa';
  return {name, groups: outGroups, nodes: outNodes, links: outLinks};
}

function loadData(data, opts = {}) {
  const m = normalize(data);
  endInfoEdit();
  mapName = m.name; groups = m.groups; nodes = m.nodes; links = m.links;
  hoverNode = null;
  if (!nodeById(selectedId)) { selectedId = null; }
  if (!groups.some(g => g.id === selectedGroup)) { selectedGroup = null; }
  const hasPos = nodes.length > 0 && nodes.every(n => 'x' in n);
  update(0);
  if (!paused) simulation.alpha(hasPos ? 0.05 : 1).restart();
  renderSheet();
  if (!opts.keepView) {
    if (hasPos) fitView(false);
    else setTimeout(() => fitView(true), 1400);
  }
}

let saveTimer = null;
function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 500); }
function saveNow() {
  clearTimeout(saveTimer);
  try { localStorage.setItem(LS_MAP, JSON.stringify(serialize())); } catch (e) {}
}
window.addEventListener('pagehide', () => { if (typeof commitInfo === 'function') commitInfo(); saveNow(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { if (typeof commitInfo === 'function') commitInfo(); saveNow(); }
});

async function loadDemo() {
  try {
    const r = await fetch(GRAPH_JSON_URL);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    if (!data.nodes) throw new Error('JSON non valido');
    if (!data.name) data.name = 'Les Misérables (demo)';
    return data;
  } catch (e) {
    return FALLBACK_DATA;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
//  ANNULLA
// ═══════════════════════════════════════════════════════════════════════════
const snapshot = () => JSON.stringify(serialize());
function pushUndo(snap) {
  undoStack.push(snap || snapshot());
  if (undoStack.length > UNDO_MAX) undoStack.shift();
  $('btn-undo').disabled = false;
}
function undo() {
  const s = undoStack.pop();
  $('btn-undo').disabled = undoStack.length === 0;
  if (!s) return;
  loadData(JSON.parse(s), {keepView: true});
  toast('Modifica annullata');
}
$('btn-undo').addEventListener('click', e => { e.stopPropagation(); undo(); });

// ═══════════════════════════════════════════════════════════════════════════
//  OPERAZIONI SUL GRAFO
// ═══════════════════════════════════════════════════════════════════════════
function viewCenter() {
  const t = d3.zoomTransform(svg.node());
  return t.invert([W / 2, H / 2]);
}

function addNode({x, y, linkTo, group} = {}) {
  pushUndo();
  if (!groups.length) groups.push({id: 1, name: 'Gruppo 1'});
  let grp = group ?? (linkTo ? linkTo.group : (selectedGroup ?? lastGroup));
  if (!groups.some(g => g.id === grp)) grp = groups[0].id;
  if (x === undefined) {
    if (linkTo && Number.isFinite(linkTo.x)) {
      const a = Math.random() * 2 * Math.PI;
      x = linkTo.x + 50 * Math.cos(a); y = linkTo.y + 50 * Math.sin(a);
    } else {
      [x, y] = viewCenter();
      x += (Math.random() - 0.5) * 30; y += (Math.random() - 0.5) * 30;
    }
  }
  const n = {id: newId(), label: 'Nuovo nodo', group: grp, x, y};
  nodes.push(n);
  if (linkTo) links.push({source: linkTo.id, target: n.id, value: 1});
  update(0.3);
  if (sheetMin) setSheetMin(false, false);
  select(n.id, 'edit');
  const inp = $('se-name');
  inp.focus(); inp.select();
  return n;
}

function deleteNode(id) {
  const n = nodeById(id);
  if (!n) return;
  pushUndo();
  nodes = nodes.filter(x => x.id !== id);
  links = links.filter(l => idOf(l.source) !== id && idOf(l.target) !== id);
  deselect();
  update(0.2);
  toast(`Nodo «${n.label}» eliminato`, 'Annulla', undo);
}

function toggleLink(a, b) {
  if (a === b) return;
  const na = nodeById(a), nb = nodeById(b);
  if (!na || !nb) return;
  pushUndo();
  const i = linkIndex(a, b);
  if (i >= 0) {
    links.splice(i, 1);
    toast(`Scollegati: ${na.label} — ${nb.label}`, 'Annulla', undo);
  } else {
    links.push({source: a, target: b, value: 1});
    toast(`Collegati: ${na.label} — ${nb.label}`, 'Annulla', undo);
  }
  update(0.3);
  renderSheet();
}

function setGroup(id, gid) {
  const n = nodeById(id);
  if (!n || n.group === gid) return;
  pushUndo();
  n.group = gid; lastGroup = gid;
  update(0);
  renderSheet();
}

// assign: true = il nuovo gruppo viene assegnato al nodo aperto in modifica
function addGroup(name, {assign = false} = {}) {
  pushUndo();
  const id = (d3.max(groups, g => g.id) || 0) + 1;
  groups.push({id, name: (name || '').trim().slice(0, 40) || `Gruppo ${id}`});
  const n = assign ? nodeById(selectedId) : null;
  if (n) n.group = id;
  lastGroup = id;
  update(0);
  if (n) renderSheet();
  else {
    if (sheetMin) setSheetMin(false, false);
    selectGroup(id);
    const inp = $('sg-name');
    inp.focus(); inp.select();
  }
  return id;
}

// Un gruppo si elimina solo quando non ha più nodi
function deleteGroup(gid) {
  const g = groups.find(x => x.id === gid);
  if (!g) return;
  const cnt = groupCount(gid);
  if (cnt > 0) {
    toast(`«${g.name}» ha ancora ${cnt} ${cnt === 1 ? 'nodo' : 'nodi'}: spostali o eliminali prima`);
    return;
  }
  pushUndo();
  groups = groups.filter(x => x.id !== gid);
  if (lastGroup === gid) lastGroup = null;
  deselect();
  update(0);
  toast(`Gruppo «${g.name}» eliminato`, 'Annulla', undo);
}

// ═══════════════════════════════════════════════════════════════════════════
//  PANNELLO DI DETTAGLIO (nodo / gruppo), RIDUCIBILE A ICONA
// ═══════════════════════════════════════════════════════════════════════════
const sheet = $('sheet');
const LS_SHEET_MIN = 'mgraph_sheet_min_v1';
let sheetMin = false;
try { sheetMin = localStorage.getItem(LS_SHEET_MIN) === '1'; } catch (e) {}

function setSheetMin(on, remember = true) {
  if (on) commitInfo();
  sheetMin = on;
  if (remember) { try { localStorage.setItem(LS_SHEET_MIN, on ? '1' : '0'); } catch (e) {} }
  if (on && document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
  renderSheet();
}
$('sheet-min').addEventListener('click', e => { e.stopPropagation(); setSheetMin(!sheetMin); });
$('sheet-bar').addEventListener('click', e => { e.stopPropagation(); setSheetMin(false); });

function applySheetFrame(title, sub, color) {
  sheet.classList.toggle('min', sheetMin);
  $('sheet-min').textContent = sheetMin ? '▴' : '▾';
  $('sheet-min').setAttribute('aria-label', sheetMin ? 'Espandi il pannello' : 'Riduci a icona');
  $('sheet-min').title = sheetMin ? 'Espandi' : 'Riduci a icona';
  $('sb-dot').style.background = color;
  $('sb-title').textContent = title;
  $('sb-sub').textContent = sub;
}

// ── Elenchi verticali: ricerca + "Mostra tutti" ──
const LIST_ROWS = 4;                    // righe visibili prima dello scorrimento
let listState = {};                     // id elenco -> {q, all}
const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function renderList(id, items, {emptyText, onPick, onRemove, removeLabel}) {
  const root = $(id);
  const st = listState[id] || (listState[id] = {q: '', all: false});
  const search = root.querySelector('.list-search');
  const ul = root.querySelector('.list-items');
  const more = root.querySelector('.list-more');
  search.hidden = items.length <= LIST_ROWS && !st.q;
  if (document.activeElement !== search) search.value = st.q;
  const q = fold(st.q.trim());
  const shown = q ? items.filter(n => fold(n.label).includes(q)) : items;
  ul.replaceChildren();
  ul.classList.toggle('all', st.all);
  if (!items.length) ul.append(el('li', 'none', emptyText));
  else if (!shown.length) ul.append(el('li', 'none', 'Nessun risultato'));
  shown.forEach(n => {
    const li = el('li');
    const pick = el('button', 'pick');
    pick.type = 'button';
    const dot = el('span', 'cdot'); dot.style.background = nodeColor(n);
    pick.append(dot, el('span', '', n.label));
    pick.addEventListener('click', ev => { ev.stopPropagation(); onPick(n); });
    li.append(pick);
    if (onRemove) {
      const rm = el('button', 'rm', '×');
      rm.type = 'button';
      rm.title = `${removeLabel} ${n.label}`;
      rm.setAttribute('aria-label', `${removeLabel} ${n.label}`);
      rm.addEventListener('click', ev => { ev.stopPropagation(); onRemove(n); });
      li.append(rm);
    }
    ul.append(li);
  });
  more.hidden = shown.length <= LIST_ROWS;
  more.textContent = st.all ? 'Mostra meno' : `Mostra tutti (${shown.length})`;
}
['svn', 'sel', 'sgn'].forEach(id => {
  const root = $(id);
  root.querySelector('.list-search').addEventListener('input', e => {
    (listState[id] || (listState[id] = {q: '', all: false})).q = e.target.value;
    renderSheet();
  });
  root.querySelector('.list-more').addEventListener('click', e => {
    e.stopPropagation();
    const st = listState[id] || (listState[id] = {q: '', all: false});
    st.all = !st.all;
    renderSheet();
  });
});
const byLabel = (a, b) => a.label.localeCompare(b.label, 'it');

function select(id, mode) {
  commitInfo();
  if (document.activeElement === $('sg-name')) $('sg-name').blur();
  if (id !== selectedId) listState = {};
  selectedId = id;
  selectedGroup = null;
  sheetMode = mode || (editMode ? 'edit' : 'view');
  $('se-newgroup').hidden = true;
  renderSheet();
  refreshHighlight();
  buildLegend();
}
function selectGroup(gid) {
  commitInfo();
  if (document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
  if (gid !== selectedGroup) listState = {};
  selectedId = null;
  selectedGroup = gid;
  sheetMode = 'group';
  renderSheet();
  refreshHighlight();
  buildLegend();
}
function deselect() {
  commitInfo();
  if (document.activeElement && sheet.contains(document.activeElement)) document.activeElement.blur();
  selectedId = null;
  selectedGroup = null;
  listState = {};
  renderSheet();
  refreshHighlight();
  buildLegend();
}

function renderSheet() {
  if (selectedGroup !== null && !selectedId) { renderGroupSheet(); return; }
  const d = nodeById(selectedId);
  sheet.classList.remove('group-view');
  if (!d) { sheet.classList.remove('visible', 'min'); return; }
  sheet.classList.add('visible');
  sheet.classList.toggle('edit-view', sheetMode === 'edit');
  const color = nodeColor(d);
  const nb = neighborsOf(d.id).sort(byLabel);
  applySheetFrame(d.label, `${groupName(d.group)} · ${nb.length} ${nb.length === 1 ? 'vicino' : 'vicini'}`, color);
  if (sheetMin) return;
  placeInfo(d);

  if (sheetMode === 'view') {
    $('sv-dot').style.background = color;
    $('sv-name').textContent = d.label;
    $('sv-group').textContent = groupName(d.group);
    $('sv-degree').textContent = `— ${nb.length}`;
    renderList('svn', nb, {emptyText: 'Nessun vicino', onPick: n => select(n.id, 'view')});
    return;
  }

  // Vista modifica
  $('se-dot').style.background = color;
  const inp = $('se-name');
  if (document.activeElement !== inp) inp.value = d.label;

  const gbox = $('se-groups');
  gbox.replaceChildren();
  groups.forEach(g => {
    const c = el('button', 'chip' + (g.id === d.group ? ' on' : ''));
    const dot = el('span', 'cdot'); dot.style.background = groupColor(g.id);
    c.append(dot, el('span', '', g.name));
    c.setAttribute('aria-pressed', String(g.id === d.group));
    c.addEventListener('click', ev => { ev.stopPropagation(); setGroup(d.id, g.id); });
    gbox.append(c);
  });
  const add = el('button', 'chip add', '+ Gruppo');
  add.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = $('se-newgroup');
    f.hidden = !f.hidden;
    if (!f.hidden) { $('se-newgroup-name').value = ''; $('se-newgroup-name').focus(); }
  });
  gbox.append(add);

  renderList('sel', nb, {
    emptyText: 'Nessun collegamento',
    onPick: n => select(n.id),
    onRemove: n => toggleLink(d.id, n.id),
    removeLabel: 'Scollega'
  });
  $('se-link-hint').textContent = editMode
    ? `— ${nb.length} · tocca un altro nodo per collegarlo`
    : `— ${nb.length} · attiva ✎ per collegare toccando i nodi`;
}

function renderGroupSheet() {
  const g = groups.find(x => x.id === selectedGroup);
  if (!g) { selectedGroup = null; sheet.classList.remove('visible', 'min'); return; }
  sheet.classList.add('visible', 'group-view');
  sheet.classList.remove('edit-view');
  const color = groupColor(g.id);
  const members = nodes.filter(n => n.group === g.id).sort(byLabel);
  applySheetFrame(g.name, `Gruppo · ${members.length} ${members.length === 1 ? 'nodo' : 'nodi'}`, color);
  if (sheetMin) return;
  $('sg-dot').style.background = color;
  $('sg-color-sw').style.background = color;
  const inp = $('sg-name');
  if (document.activeElement !== inp) inp.value = g.name;
  $('sg-count').textContent = `— ${members.length}`;
  renderList('sgn', members, {emptyText: 'Nessun nodo', onPick: n => select(n.id)});
  $('sg-delete').disabled = members.length > 0;
  $('sg-hint').textContent = members.length
    ? 'Si può eliminare solo un gruppo senza nodi: sposta i nodi in un altro gruppo o eliminali.'
    : '';
}

// ═══════════════════════════════════════════════════════════════════════════
//  CAMPO INFORMAZIONI (Markdown) — modificabile con doppio clic / doppio tocco
// ═══════════════════════════════════════════════════════════════════════════
const infoBlock = $('info-block');
const infoView  = $('info-view');
const infoEdit  = $('info-edit');
const infoText  = $('info-text');
let infoEditing = false, infoNodeId = null;

// I link si aprono fuori dall'app; l'HTML è sempre ripulito (le mappe possono arrivare da altri)
if (window.DOMPurify && DOMPurify.addHook) {
  DOMPurify.addHook('afterSanitizeAttributes', node => {
    if (node.tagName === 'A' && node.getAttribute('href')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}
function renderMarkdown(md) {
  if (!md) return '';
  if (!window.marked || !window.DOMPurify) {            // librerie mancanti: testo semplice
    const tmp = document.createElement('div'); tmp.textContent = md;
    return tmp.innerHTML.replace(/\n/g, '<br>');
  }
  const html = marked.parse(md, {gfm: true, breaks: true});
  return DOMPurify.sanitize(html, {USE_PROFILE: {html: true}, FORBID_TAGS: ['style', 'form', 'input', 'button']});
}

function placeInfo(d) {
  const slot = sheet.querySelector(sheetMode === 'edit' ? '#sheet-edit .info-slot' : '#sheet-view .info-slot');
  if (slot && infoBlock.parentNode !== slot) slot.append(infoBlock);
  if (infoEditing && infoNodeId !== d.id) commitInfo();
  if (!infoEditing) {
    infoView.innerHTML = renderMarkdown(d.info || '');   // HTML ripulito da DOMPurify
    infoView.hidden = false;
    infoEdit.hidden = true;
  }
  $('info-hint').textContent = infoEditing ? '— Markdown' : '— doppio tocco per modificare';
}

function startInfoEdit() {
  const d = nodeById(selectedId);
  if (!d || infoEditing || sheetMin) return;
  infoEditing = true; infoNodeId = d.id;
  infoText.value = d.info || '';
  infoView.hidden = true;
  infoEdit.hidden = false;
  sheet.classList.add('info-editing');
  $('info-hint').textContent = '— Markdown';
  infoText.focus();
  try { infoText.setSelectionRange(infoText.value.length, infoText.value.length); } catch (e) {}
}
function endInfoEdit() {
  if (!infoEditing) return;
  infoEditing = false;
  sheet.classList.remove('info-editing');
  infoEdit.hidden = true;
  infoView.hidden = false;
  if (document.activeElement === infoText) infoText.blur();
}
// Salva la modifica in corso (chiamata anche cambiando selezione o chiudendo)
function commitInfo() {
  if (!infoEditing) return;
  const d = nodeById(infoNodeId);
  const v = infoText.value.replace(/\s+$/, '').slice(0, INFO_MAX);
  endInfoEdit();
  if (d && v !== (d.info || '')) {
    pushUndo();
    if (v) d.info = v; else delete d.info;
    scheduleSave();
    toast('Informazioni salvate', 'Annulla', undo);
  }
  if (d && d.id === selectedId) renderSheet();
}
function cancelInfo() { endInfoEdit(); renderSheet(); }

// Doppio clic (mouse) e doppio tocco (touch, rilevato a mano perché non affidabile ovunque)
infoView.addEventListener('dblclick', e => { e.preventDefault(); startInfoEdit(); });
let lastTap = 0;
infoView.addEventListener('pointerup', e => {
  if (e.pointerType === 'mouse') return;
  if (e.target.closest && e.target.closest('a')) return;      // un tocco su un link lo apre
  const now = e.timeStamp;
  if (now - lastTap < 350) { lastTap = 0; e.preventDefault(); startInfoEdit(); }
  else lastTap = now;
});
infoView.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target === infoView) { e.preventDefault(); startInfoEdit(); }
});
infoBlock.addEventListener('click', e => e.stopPropagation());
$('info-save').addEventListener('click', e => { e.stopPropagation(); commitInfo(); });
$('info-cancel').addEventListener('click', e => { e.stopPropagation(); cancelInfo(); });
infoText.addEventListener('keydown', e => {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelInfo(); }
  else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commitInfo(); }
});

// Barra di formattazione: agisce sul testo selezionato
function mdApply(kind) {
  const ta = infoText;
  const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value, sel = v.slice(a, b);
  let ins, s0, s1;
  if (kind === 'bold' || kind === 'italic') {
    const m = kind === 'bold' ? '**' : '*';
    const t = sel || (kind === 'bold' ? 'grassetto' : 'corsivo');
    ins = m + t + m; s0 = a + m.length; s1 = s0 + t.length;
  } else if (kind === 'link') {
    const t = sel || 'testo';
    ins = `[${t}](https://)`; s0 = a + t.length + 3; s1 = s0 + 8;
  } else if (kind === 'heading') {
    // Titolo sulla riga corrente: # -> ## -> ### -> nessuno
    const lineStart = v.lastIndexOf('\n', a - 1) + 1;
    let lineEnd = v.indexOf('\n', lineStart); if (lineEnd < 0) lineEnd = v.length;
    const line = v.slice(lineStart, lineEnd);
    const m = /^(#{1,6})\s+/.exec(line);
    const text = m ? line.slice(m[0].length) : line;
    const level = m ? m[1].length : 0;
    const next = level === 0 ? '# ' : level === 1 ? '## ' : level === 2 ? '### ' : '';
    const body = text || (next ? 'Titolo' : '');
    ta.setRangeText(next + body, lineStart, lineEnd, 'end');
    if (!text && next) ta.setSelectionRange(lineStart + next.length, lineStart + next.length + body.length);
    ta.focus();
    const lbl = next ? `Titolo di livello ${next.trim().length}` : 'Nessun titolo';
    $('info-hint').textContent = `— ${lbl}`;
    return;
  } else {
    const prefix = '- ';
    const lineStart = v.lastIndexOf('\n', a - 1) + 1;
    const block = v.slice(lineStart, b) || '';
    const out = (block || 'voce').split('\n').map(l => prefix + l).join('\n');
    ta.setRangeText(out, lineStart, b, 'end');
    ta.focus();
    return;
  }
  ta.setRangeText(ins, a, b, 'end');
  ta.setSelectionRange(s0, s1);
  ta.focus();
}
infoEdit.querySelectorAll('[data-md]').forEach(btn => {
  btn.addEventListener('pointerdown', e => e.preventDefault());   // non togliere il fuoco al testo
  btn.addEventListener('click', e => { e.stopPropagation(); mdApply(btn.dataset.md); });
});

// Rinomina: un solo passo di "annulla" per ogni sessione di scrittura
let renameSnap = null, renameOrig = null;
$('se-name').addEventListener('focus', () => {
  const d = nodeById(selectedId);
  renameSnap = snapshot(); renameOrig = d ? d.label : null;
});
$('se-name').addEventListener('input', e => {
  const d = nodeById(selectedId);
  if (!d) return;
  const v = e.target.value.slice(0, 80);
  d.label = v.trim() || d.label;
  nodeSel.filter(n => n.id === d.id).select('text').text(d.label);
  scheduleSave();
});
$('se-name').addEventListener('blur', e => {
  const d = nodeById(selectedId);
  if (d && !e.target.value.trim()) { e.target.value = d.label; }
  if (d && renameSnap && d.label !== renameOrig) pushUndo(renameSnap);
  renameSnap = null;
});
$('se-name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

$('se-newgroup').addEventListener('submit', e => {
  e.preventDefault();
  addGroup($('se-newgroup-name').value, {assign: true});
  $('se-newgroup').hidden = true;
});

// Gruppo: rinomina (un passo di "annulla" per sessione di scrittura), elimina, nuovo nodo
let gRenameSnap = null, gRenameOrig = null;
$('sg-name').addEventListener('focus', () => {
  const g = groups.find(x => x.id === selectedGroup);
  gRenameSnap = snapshot(); gRenameOrig = g ? g.name : null;
});
$('sg-name').addEventListener('input', e => {
  const g = groups.find(x => x.id === selectedGroup);
  if (!g) return;
  const v = e.target.value.trim().slice(0, 40);
  if (v) g.name = v;
  buildLegend();
  scheduleSave();
});
$('sg-name').addEventListener('blur', e => {
  const g = groups.find(x => x.id === selectedGroup) || groups.find(x => x.name === e.target.value.trim());
  if (g && !e.target.value.trim()) e.target.value = g.name;
  if (gRenameSnap && g && g.name !== gRenameOrig) pushUndo(gRenameSnap);
  gRenameSnap = null;
});
$('sg-name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('sg-delete').addEventListener('click', e => { e.stopPropagation(); deleteGroup(selectedGroup); });
$('sg-addnode').addEventListener('click', e => {
  e.stopPropagation();
  const gid = selectedGroup;
  if (gid !== null) addNode({group: gid});
});
$('sv-group').addEventListener('click', e => {
  e.stopPropagation();
  const d = nodeById(selectedId);
  if (d) selectGroup(d.group);
});
$('leg-add').addEventListener('click', e => { e.stopPropagation(); addGroup(''); });

// ── Colore del gruppo: selettore con colori proposti e colore personalizzato ──
let colorGroupId = null, colorSnap = null, colorOrig = null;
function setGroupColor(c) {
  const g = groups.find(x => x.id === colorGroupId);
  if (!g) return;
  if (c && isHex(c)) g.color = c.toLowerCase(); else delete g.color;
  update(0);
  renderSheet();
  renderColorDialog();
}
function renderColorDialog() {
  const g = groups.find(x => x.id === colorGroupId);
  if (!g) return;
  const cur = groupColor(g.id).toLowerCase();
  $('cd-dot').style.background = cur;
  $('cd-name').textContent = g.name;
  $('cd-custom').value = cur;
  const box = $('cd-swatches');
  box.replaceChildren();
  SWATCHES.forEach(c => {
    const b = el('button');
    b.type = 'button';
    b.style.background = c;
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(c.toLowerCase() === cur));
    b.setAttribute('aria-label', `Colore ${c}`);
    b.title = c;
    b.addEventListener('click', ev => { ev.stopPropagation(); setGroupColor(c); });
    box.append(b);
  });
  $('cd-auto').disabled = !g.color;
}
$('sg-color').addEventListener('click', e => {
  e.stopPropagation();
  const g = groups.find(x => x.id === selectedGroup);
  if (!g) return;
  colorGroupId = g.id; colorSnap = snapshot(); colorOrig = g.color || null;
  renderColorDialog();
  openOverlay('color-dlg');
});
$('cd-custom').addEventListener('input', e => setGroupColor(e.target.value));
$('cd-auto').addEventListener('click', e => { e.stopPropagation(); setGroupColor(null); });
function closeColorDialog() {
  const g = groups.find(x => x.id === colorGroupId);
  if (g && colorSnap && (g.color || null) !== colorOrig) pushUndo(colorSnap);
  colorGroupId = null; colorSnap = null;
}

$('sheet-close').addEventListener('click', e => { e.stopPropagation(); deselect(); });
$('sv-edit').addEventListener('click', e => { e.stopPropagation(); select(selectedId, 'edit'); });
$('sv-delete').addEventListener('click', e => { e.stopPropagation(); deleteNode(selectedId); });
$('se-delete').addEventListener('click', e => { e.stopPropagation(); deleteNode(selectedId); });
$('sv-addlinked').addEventListener('click', e => {
  e.stopPropagation();
  const d = nodeById(selectedId);
  if (d) addNode({linkTo: d});
});
$('se-done').addEventListener('click', e => {
  e.stopPropagation();
  if (editMode) deselect();
  else { $('se-name').blur(); select(selectedId, 'view'); }
});
sheet.addEventListener('click', e => e.stopPropagation());

// ═══════════════════════════════════════════════════════════════════════════
//  INTERAZIONE SUL GRAFO
// ═══════════════════════════════════════════════════════════════════════════
function onNodeClick(event, d) {
  event.stopPropagation();
  if (editMode && selectedId && sheetMode === 'edit' && selectedId !== d.id) {
    if (document.activeElement === $('se-name')) $('se-name').blur();
    toggleLink(selectedId, d.id);
    return;
  }
  if (selectedId === d.id && !editMode) { deselect(); return; }
  select(d.id);
}

function eventToGraph(event) {
  const rect = svg.node().getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (W / (rect.width || W));
  const sy = (event.clientY - rect.top) * (H / (rect.height || H));
  return d3.zoomTransform(svg.node()).invert([sx, sy]);
}

svg.on('click', event => {
  if (event.defaultPrevented) return;     // fine di un trascinamento/zoom
  if (selectedId || selectedGroup !== null) { deselect(); return; }
  if (editMode) {
    const [x, y] = eventToGraph(event);
    addNode({x, y});
  }
});

function setEditMode(on) {
  commitInfo();
  editMode = on;
  document.body.classList.toggle('editing', on);
  $('btn-edit').setAttribute('aria-pressed', String(on));
  if (selectedId) { sheetMode = on ? 'edit' : 'view'; if (!on) $('se-name').blur(); renderSheet(); }
  refreshHighlight();
  toast(on ? 'Modalità modifica attiva' : 'Modalità consultazione');
}
$('btn-edit').addEventListener('click', e => { e.stopPropagation(); setEditMode(!editMode); });

// ═══════════════════════════════════════════════════════════════════════════
//  CONTROLLI
// ═══════════════════════════════════════════════════════════════════════════
$('btn-add').addEventListener('click', e => { e.stopPropagation(); addNode(); });
$('btn-fit').addEventListener('click', e => { e.stopPropagation(); fitView(true); });
$('btn-zoom-in').addEventListener('click', e => { e.stopPropagation(); svg.transition().duration(300).call(zoom.scaleBy, 1.4); });
$('btn-zoom-out').addEventListener('click', e => { e.stopPropagation(); svg.transition().duration(300).call(zoom.scaleBy, 0.7); });
$('btn-pause').addEventListener('click', function (e) {
  e.stopPropagation();
  paused = !paused;
  this.textContent = paused ? '▶' : '⏸';
  this.setAttribute('aria-label', paused ? 'Riprendi simulazione' : 'Pausa simulazione');
  if (paused) simulation.stop(); else simulation.alpha(0.3).restart();
});

// Legenda richiudibile (chiusa di default su schermi stretti)
const legendEl = $('legend');
function setLegend(open) {
  legendEl.classList.toggle('collapsed', !open);
  $('leg-toggle').setAttribute('aria-expanded', String(open));
}
setLegend(!IS_NARROW());
$('leg-toggle').addEventListener('click', e => { e.stopPropagation(); setLegend(legendEl.classList.contains('collapsed')); });

window.addEventListener('resize', () => {
  measure();
  simulation.force('x', d3.forceX(W / 2).strength(0.05));
  simulation.force('y', d3.forceY(H / 2).strength(0.05));
  reheat(0.2);
});

document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName);
  if (e.key === 'Escape') {
    const open = document.querySelector('.overlay:not([hidden])');
    if (open) closeOverlay(open); else deselect();
  } else if (!typing && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault(); undo();
  } else if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
    e.preventDefault(); deleteNode(selectedId);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════════════════════════════════
let toastTimer = null;
function toast(msg, actionLabel, fn) {
  $('toast-text').textContent = msg;
  const b = $('toast-action');
  if (actionLabel) {
    b.hidden = false; b.textContent = actionLabel;
    b.onclick = ev => { ev.stopPropagation(); hideToast(); fn(); };
  } else b.hidden = true;
  $('toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2200);
}
function hideToast() { $('toast').classList.remove('visible'); }

// ═══════════════════════════════════════════════════════════════════════════
//  OVERLAY E MENU
// ═══════════════════════════════════════════════════════════════════════════
function openOverlay(id) {
  document.querySelectorAll('.overlay:not([hidden])').forEach(o => closeOverlay(o));
  $(id).hidden = false;
}
function closeOverlay(o) {
  o.hidden = true;
  if (o.id === 'qr-send') stopSend();
  if (o.id === 'qr-recv') stopRecv();
  if (o.id === 'menu') $('map-name').blur();
  if (o.id === 'color-dlg') closeColorDialog();
}
document.querySelectorAll('.overlay').forEach(o => {
  o.addEventListener('click', e => { if (e.target === o) closeOverlay(o); });
  o.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeOverlay(o)));
});

$('btn-menu').addEventListener('click', e => {
  e.stopPropagation();
  $('map-name').value = mapName;
  $('m-share').disabled = !navigator.canShare;
  openOverlay('menu');
});

// Nome mappa
let nameSnap = null, nameOrig = null;
$('map-name').addEventListener('focus', () => { nameSnap = snapshot(); nameOrig = mapName; });
$('map-name').addEventListener('input', e => {
  mapName = e.target.value.trim().slice(0, 80) || 'Mappa';
  $('map-title').textContent = mapName;
  document.title = `${mapName} — yamm`;
  scheduleSave();
});
$('map-name').addEventListener('blur', e => {
  if (!e.target.value.trim()) e.target.value = mapName;
  if (nameSnap && mapName !== nameOrig) pushUndo(nameSnap);
  nameSnap = null;
});
$('map-name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

// Salva JSON
$('m-export').addEventListener('click', () => {
  const json = JSON.stringify(serialize(), null, 2);
  const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
  const a = document.createElement('a');
  a.href = url; a.download = fileName();
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast(`Salvato ${fileName()}`);
});

// Apri JSON
$('m-import').addEventListener('click', () => $('file-input').click());
$('file-input').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    replaceMap(data, `Aperta «%»`);
    closeOverlay($('menu'));
  } catch (err) {
    toast(`File non valido: ${err.message}`);
  }
});

// Condividi file (menu Condividi del sistema: Bluetooth, AirDrop, app…)
$('m-share').addEventListener('click', async () => {
  const json = JSON.stringify(serialize(), null, 2);
  for (const type of ['application/json', 'text/plain']) {
    const f = new File([json], fileName(), {type});
    if (navigator.canShare && navigator.canShare({files: [f]})) {
      try { await navigator.share({files: [f], title: mapName}); }
      catch (err) { if (err.name !== 'AbortError') toast('Condivisione non riuscita'); }
      return;
    }
  }
  toast('Condivisione di file non disponibile qui: usa il QR o "Salva JSON"');
});

// Nuova mappa / demo
$('m-new').addEventListener('click', () => {
  replaceMap({name: 'Nuova mappa', groups: [{id: 1, name: 'Gruppo 1'}], nodes: [], links: []}, 'Nuova mappa creata');
  closeOverlay($('menu'));
});
$('m-demo').addEventListener('click', async () => {
  replaceMap(await loadDemo(), 'Caricata «%»');
  closeOverlay($('menu'));
});

function replaceMap(data, msg) {
  normalize(data);                 // valida prima di toccare lo stato
  pushUndo();
  selectedId = null;
  loadData(data);
  toast(msg.replace('%', mapName), 'Annulla', undo);
}

// ═══════════════════════════════════════════════════════════════════════════
//  SCAMBIO PEER-TO-PEER VIA QR (offline, nessun server)
//  Mittente: mostra una sequenza ciclica di codici QR con la mappa compressa.
//  Destinatario: li legge con la fotocamera, ricompone e apre la mappa.
// ═══════════════════════════════════════════════════════════════════════════
function b64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(str) {
  const s = atob(str), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
async function pipeBytes(bytes, transform) {
  const stream = new Blob([bytes]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function encodeMap() {
  const plain = new TextEncoder().encode(JSON.stringify(serialize()));
  if ('CompressionStream' in window) {
    try { return 'z' + b64(await pipeBytes(plain, new CompressionStream('deflate-raw'))); } catch (e) {}
  }
  return 'p' + b64(plain);
}
async function decodeMap(payload) {
  let bytes = unb64(payload.slice(1));
  if (payload[0] === 'z') bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw'));
  else if (payload[0] !== 'p') throw new Error('formato sconosciuto');
  return JSON.parse(new TextDecoder().decode(bytes));
}
function makeFrames(payload) {
  const sid = Math.random().toString(36).slice(2, 7);
  const n = Math.max(1, Math.ceil(payload.length / QR_CHUNK));
  return Array.from({length: n}, (_, i) =>
    `${QR_PREFIX}:${sid}:${i + 1}/${n}:${payload.slice(i * QR_CHUNK, (i + 1) * QR_CHUNK)}`);
}
function parseFrame(text) {
  const m = /^MG1:([a-z0-9]+):(\d+)\/(\d+):([A-Za-z0-9+/=]*)$/.exec(text);
  if (!m) return null;
  const i = +m[2], n = +m[3];
  if (!n || i < 1 || i > n || n > 500) return null;
  return {sid: m[1], i, n, data: m[4]};
}
function qrSvg(text) {
  const qr = qrcode(0, 'L');
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({cellSize: 4, margin: 2, scalable: true});
}

// ── Invio ──
let sendTimer = null, wakeLock = null;
$('m-qr-send').addEventListener('click', async () => {
  if (!nodes.length) { toast('La mappa è vuota: niente da inviare'); return; }
  openOverlay('qr-send');
  $('qs-code').replaceChildren();
  $('qs-meta').textContent = 'Preparazione…';
  try {
    const frames = makeFrames(await encodeMap());
    const svgs = frames.map(qrSvg);
    let i = 0;
    const show = () => {
      $('qs-code').innerHTML = svgs[i];                 // SVG generato localmente
      $('qs-meta').textContent = frames.length > 1
        ? `Codice ${i + 1} di ${frames.length} · ${nodes.length} nodi, ${links.length} link`
        : `${nodes.length} nodi, ${links.length} link`;
      i = (i + 1) % frames.length;
    };
    show();
    if (frames.length > 1) sendTimer = setInterval(show, QR_FRAME_MS);
    try { if (navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {}
  } catch (err) {
    $('qs-meta').textContent = `Errore nella preparazione: ${err.message}`;
  }
});
function stopSend() {
  clearInterval(sendTimer); sendTimer = null;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}

// ── Ricezione ──
let recv = null;
const video = $('qr-video');
function setRecvStatus(t) { $('qr-status').textContent = t; }

$('m-qr-recv').addEventListener('click', async () => {
  openOverlay('qr-recv');
  $('qr-progress').style.width = '0%';
  setRecvStatus('Avvio fotocamera…');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setRecvStatus('Fotocamera non disponibile qui: apri l\'app installata o il sito in HTTPS.');
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false
    });
  } catch (err) {
    setRecvStatus('Accesso alla fotocamera negato o non disponibile.');
    return;
  }
  if ($('qr-recv').hidden) { stream.getTracks().forEach(t => t.stop()); return; }
  video.srcObject = stream;
  try { await video.play(); } catch (e) {}
  recv = {stream, sid: null, n: 0, parts: new Map(), canvas: document.createElement('canvas'), raf: 0, last: 0, done: false};
  setRecvStatus('Inquadra il codice dell\'altro telefono…');
  scanLoop();
});

function scanLoop() {
  if (!recv) return;
  recv.raf = requestAnimationFrame(scanLoop);
  const now = performance.now();
  if (now - recv.last < 110 || video.readyState < 2) return;
  recv.last = now;
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return;
  const scale = Math.min(1, 800 / Math.max(vw, vh));
  const w = Math.round(vw * scale), h = Math.round(vh * scale);
  const c = recv.canvas;
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const ctx = c.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(video, 0, 0, w, h);
  const code = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, {inversionAttempts: 'dontInvert'});
  if (code && code.data) onFrame(code.data);
}

function onFrame(text) {
  if (!recv || recv.done) return;
  const f = parseFrame(text);
  if (!f) { setRecvStatus('Questo codice non è una mappa.'); return; }
  if (recv.sid !== f.sid) { recv.sid = f.sid; recv.n = f.n; recv.parts.clear(); }
  if (!recv.parts.has(f.i) && navigator.vibrate) navigator.vibrate(15);
  recv.parts.set(f.i, f.data);
  const got = recv.parts.size;
  $('qr-progress').style.width = `${Math.round(100 * got / recv.n)}%`;
  setRecvStatus(recv.n > 1 ? `Ricevuti ${got} di ${recv.n} codici…` : 'Ricevuto');
  if (got === recv.n) finishRecv();
}

async function finishRecv() {
  const r = recv;
  r.done = true;
  let payload = '';
  for (let i = 1; i <= r.n; i++) payload += r.parts.get(i);
  try {
    const data = await decodeMap(payload);
    normalize(data);
    stopRecv();
    closeOverlay($('qr-recv'));
    replaceMap(data, `Ricevuta «%»`);
    if (navigator.vibrate) navigator.vibrate(80);
  } catch (err) {
    r.done = false; r.sid = null; r.parts.clear();
    setRecvStatus('Dati non validi, riprovo: tieni inquadrato il codice.');
  }
}

function stopRecv() {
  if (!recv) return;
  cancelAnimationFrame(recv.raf);
  recv.stream.getTracks().forEach(t => t.stop());
  video.srcObject = null;
  recv = null;
}

// ═══════════════════════════════════════════════════════════════════════════
//  AVVIO
// ═══════════════════════════════════════════════════════════════════════════
async function checkSharedFile() {
  const params = new URLSearchParams(location.search);
  if (!params.has('shared')) return;
  history.replaceState(null, '', location.pathname);
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open('mg-share');
    const res = await cache.match('shared-map');
    if (!res) { toast('Nessun file ricevuto'); return; }
    await cache.delete('shared-map');
    replaceMap(JSON.parse(await res.text()), 'Ricevuta «%»');
  } catch (err) {
    toast(`File condiviso non valido: ${err.message}`);
  }
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => { /* es. anteprima senza service worker */ });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

async function init() {
  let loaded = false;
  try {
    const s = localStorage.getItem(LS_MAP);
    if (s) { loadData(JSON.parse(s)); loaded = true; }
  } catch (e) { loaded = false; }
  if (!loaded) loadData(await loadDemo());
  await checkSharedFile();
  registerSW();
}
init();

}
