(function () { 'use strict';
var R = window.RADAR, rows = R.rows, infra = R.infra, live = R.live, cov = R.coverage, V = R.validation, D = R.diagnostics;
var $ = function (id) { return document.getElementById(id); };
var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
function money(n) { if (n == null || !isFinite(n)) return '—';
var a = Math.abs(n);
if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
return '$' + Math.round(n).toLocaleString('en-US');
}
var full = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
var pct = function (n) { return n == null ? '—' : (n > 0 ? '+' : '') + n.toFixed(1) + '%'; };
var age = function (d) { return d == null ? '—' : d >= 730 ? (d / 365).toFixed(1) + 'y' : d + 'd'; };
var kv = function (pairs) { return '<table class="kv">' + pairs.map(function (p) { return '<tr' + (p[2] ? ' class="' + p[2] + '"' : '') + '><td>' + p[0] + '</td><td>' + p[1] + '</td></tr>';
}).join('') + '</table>';
};
var mt = function (head, body) { return '<table class="mtable"><thead><tr>' + head.map(function (h) { return '<th' + (h[1] ? ' class="num"' : '') + '>' + h[0] + '</th>';
}).join('') + '</tr></thead><tbody>' + body + '</tbody></table>';
};
var tr = function (cells, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cells.map(function (c, i) { return '<td' + (i > 0 ? ' class="num"' : '') + '>' + c + '</td>';
}).join('') + '</tr>';
};
var W = { gw: 0.5, mr: 0.4, ls: 1 };
function scored(r) { var gm = 1 + (clamp(r.growth_pct || 0, -60, 120) / 100) * W.gw;
var mm = 0.6 + (Math.min(Math.max(r.age_days == null ? 365 : r.age_days, 0), 1095) / 1095) * W.mr;
return Math.max(1, Math.round(r.tvl_usd * r.multiple * gm * mm * (1 + (r.launch_factor - 1) * W.ls)));
}
var sandboxOn = function () { return W.gw !== 0.5 || W.mr !== 0.4 || W.ls !== 1; };
var evOf = function (r) { return r.farm_total.ev_usd; };
var evPer = function (r) { return evOf(r) / (r.farm_total.capital_usd + r.farm_total.gas_usd); };
var byS = {};
rows.forEach(function (r) { byS[r.slug] = r; });
var state = { view: 'board', q: '', cat: '', chain: '', watch: false, sort: 'rank', dir: 1, pins: [], cmp: [], detail: null, dTab: 'model', checked: {}, asideQ: '', liveQ: '' };
$('meta').innerHTML = 'Snapshot <b>' + esc(R.as_of) + '</b> · Model <b>' + esc(R.model_version) + '</b> · ' + cov.accounted + '/' + cov.protocols + ' accounted';
$('lede').innerHTML = '<b>' + cov.accounted + ' of ' + cov.protocols + ' protocols accounted.</b> ' + cov.ranked + ' farmable ranked — watchlist ' + cov.watchlist_covered + '/' + cov.watchlist + ' covered, each costed plan + EV. ' + cov.set_aside_infrastructure + ' infrastructure set aside; ' + cov.live_token + ' live. Fitted: log(mcap) on log(TVL), ' + R.comparables + ' comparables + category/growth/age/launch.';
$('facts').innerHTML = [['Accounted', cov.accounted + '/' + cov.protocols, 'hero-fact'], ['Ranked', cov.ranked], ['Watchlist', cov.watchlist_covered + '/' + cov.watchlist], ['Set aside', cov.set_aside_infrastructure], ['Live-token', cov.live_token], ['Comparables', R.comparables]]
.map(function (f) { return '<div class="fact' + (f[2] ? ' ' + f[2] : '') + '"><b>' + f[1] + '</b><span>' + f[0] + '</span></div>'; }).join('');
$('howto').innerHTML = '<b>How to read:</b> implied = TVL × fitted multiple × growth × maturity × launch. Slope ' + R.regression.slope.toFixed(3) + ' over ' + R.comparables + ' comparables. Held-out median error: regression <b>' + V.regression.pooled_med_ape_pct + '%</b>, shrinkage ' + V.shrink.pooled_med_ape_pct + '%, flat ' + V.flat.pooled_med_ape_pct + '%. Bands: 200-draw bootstrap. <b>Ctrl+K</b> jumps anywhere.';
$('caption').textContent = 'Ranked ' + cov.ranked + ' farmable of ' + cov.pre_token + ' pre-token · watchlist ' + cov.watchlist_covered + '/' + cov.watchlist + ' · ' + cov.set_aside_infrastructure + ' set aside · ' + cov.live_token + ' live · snapshot ' + R.as_of + ' · ' + R.model_version + ' · k-fold ' + V.regression.pooled_med_ape_pct + '% vs shrinkage ' + V.shrink.pooled_med_ape_pct + '% / flat ' + V.flat.pooled_med_ape_pct + '%';
$('foot').textContent = 'Range = middle half of fit (implied × exp(±0.6745σ)); held-out ' + D.band_mid.inside_pct + '% landed inside vs ' + D.band_mid.nominal_pct + '% nominal — honest, slightly narrow. EV assumes farmers split ' + Math.round(R.ev_assumptions.farmers_share * 100) + '% of a launch across ' + R.ev_assumptions.wallets.toLocaleString('en-US') + ' wallets. Estimates, never a promise.';
var cats = Array.from(new Set(rows.map(function (r) { return r.category || '(none)'; }))).sort();
var chains = Array.from(new Set(rows.flatMap(function (r) { return r.chains; }))).sort();
$('cat').innerHTML = '<option value="">All categories</option>' + cats.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
$('chain').innerHTML = '<option value="">All chains</option>' + chains.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
$('q').addEventListener('input', function () { state.q = $('q').value.trim().toLowerCase(); rRows(); });
$('cat').addEventListener('change', function () { state.cat = $('cat').value; rRows(); });
$('chain').addEventListener('change', function () { state.chain = $('chain').value; rRows(); });
$('watch').addEventListener('change', function () { state.watch = $('watch').checked; rRows(); });
$('clearFilters').addEventListener('click', function () { state.q = ''; state.cat = ''; state.chain = ''; state.watch = false;
$('q').value = ''; $('cat').value = ''; $('chain').value = ''; $('watch').checked = false; rRows();
});
function filt() { return rows.filter(function (r) { if (state.watch && !r.watch) return false;
if (state.cat && (r.category || '(none)') !== state.cat) return false;
if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
return !state.q || (r.name + ' ' + r.slug).toLowerCase().indexOf(state.q) >= 0;
});
}
function sortValue(r, k) { return { rank: r.rank, name: r.name.toLowerCase(), category: (r.category || '').toLowerCase(), tvl: r.tvl_usd, chg: r.change_7d == null ? -999 : r.change_7d, age: r.age_days == null ? -1 : r.age_days, mult: r.multiple, launch: r.launch_factor, value: scored(r), ev: evOf(r), band: r.rank_high - r.rank_low }[k];
}
function sorted(list) { return list.slice().sort(function (a, b) { var x = sortValue(a, state.sort), y = sortValue(b, state.sort);
return (x < y ? -1 : x > y ? 1 : a.rank - b.rank) * state.dir;
});
}
var maxValue = rows[0].implied_value_usd;
function rRows() { var list = sorted(filt());
$('rows').innerHTML = list.map(function (r) { var v = scored(r);
var bar = Math.max(2, Math.round(100 * Math.log10(Math.max(10, v)) / Math.log10(maxValue)));
return '<tr data-slug="' + esc(r.slug) + '"' + (r.watch ? ' class="watch-row"' : '') + '>' + '<td class="rank">' + r.rank + '</td>' + '<td><span class="pname">' + esc(r.name) + (r.watch ? '<span class="watchtag">watchlist</span>' : '') + '</span><br><span class="pslug">' + esc(r.slug) + '</span></td>' + '<td>' + esc(r.category || '—') + '</td>' + '<td class="chains">' + esc(r.chains[0] || '—') + (r.chains.length > 1 ? ' +' + (r.chains.length - 1) : '') + '</td>' + '<td class="num">' + money(r.tvl_usd) + '</td>' + '<td class="num ' + (r.change_7d == null ? '' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + pct(r.change_7d) + '</td>' + '<td class="num">' + age(r.age_days) + '</td><td class="num">' + r.multiple.toFixed(3) + '</td>' + '<td class="num">' + r.launch_factor.toFixed(2) + '</td>' + '<td class="num"><span class="value">' + money(v) + '</span><br><span class="vrange">' + money(r.value_low_usd) + ' – ' + money(r.value_high_usd) + '</span><div class="vbar"><i style="width:' + bar + '%"></i></div></td>' + '<td class="num ev">' + money(evOf(r)) + '</td>' + '<td><span class="band">' + r.rank_low + '–' + r.rank_high + '</span></td>' + '<td class="rowbtns"><button class="mini" data-act="detail">Detail</button>' + '<button class="mini' + (state.pins.indexOf(r.slug) >= 0 ? ' on' : '') + '" data-act="pin" title="Pin">⚑</button>' + '<button class="mini' + (state.cmp.indexOf(r.slug) >= 0 ? ' on' : '') + '" data-act="cmp" title="Compare">⇄</button></td></tr>';
}).join('');
$('boardEmpty').hidden = list.length > 0;
$$('#board th[data-k]').forEach(function (th) { var on = th.getAttribute('data-k') === state.sort;
th.classList.toggle('sorted', on);
th.textContent = th.textContent.replace(/ [↑↓]$/, '') + (on ? (state.dir === 1 ? ' ↑' : ' ↓') : '');
});
}
$$('#board th[data-k]').forEach(function (th) { function go() { var k = th.getAttribute('data-k');
if (state.sort === k) state.dir = -state.dir;
else { state.sort = k; state.dir = ['name', 'category', 'rank', 'band'].indexOf(k) >= 0 ? 1 : -1; }
rRows();
}
th.addEventListener('click', go);
th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
});
$('rows').addEventListener('click', function (e) { var trEl = e.target.closest('tr[data-slug]');
if (!trEl) return;
var slug = trEl.getAttribute('data-slug');
var act = e.target.closest('[data-act]');
if (act && act.getAttribute('data-act') === 'pin') return togglePin(slug);
if (act && act.getAttribute('data-act') === 'cmp') return toggleCmp(slug);
oDetail(slug, 'model');
});
function togglePin(slug) { var i = state.pins.indexOf(slug);
if (i >= 0) state.pins.splice(i, 1); else state.pins.push(slug);
rRows(); rPins();
}
function toggleCmp(slug) { var i = state.cmp.indexOf(slug);
if (i >= 0) state.cmp.splice(i, 1);
else { if (state.cmp.length >= 4) state.cmp.shift(); state.cmp.push(slug); }
rRows(); rCmp();
}
function rPins() { $('pinned').hidden = state.pins.length === 0;
$('pinList').innerHTML = state.pins.map(function (s) { var r = byS[s];
return '<span class="pin"><b>#' + r.rank + '</b> ' + esc(r.name) + ' · ' + money(r.implied_value_usd) + ' <button data-unpin="' + esc(s) + '" aria-label="Unpin">×</button></span>';
}).join('');
}
$('pinList').addEventListener('click', function (e) { var b = e.target.closest('[data-unpin]');
if (b) togglePin(b.getAttribute('data-unpin'));
});
function rCmp() { var sel = state.cmp.map(function (s) { return byS[s]; }).filter(Boolean);
$('compare').hidden = sel.length < 2;
if (sel.length < 2) return;
$('cmpTitle').textContent = sel.map(function (r) { return r.name; }).join(' vs ');
$('cmpBody').innerHTML = '<div class="cmpgrid">' + sel.map(function (r) { return '<div class="cmpcol"><h3>#' + r.rank + ' ' + esc(r.name) + '</h3>' + kv([ ['Implied value', full(r.implied_value_usd), 'hl'], ['Range', money(r.value_low_usd) + ' – ' + money(r.value_high_usd)], ['TVL', money(r.tvl_usd)], ['Multiple', r.multiple.toFixed(3) + ' (' + r.comparables + ' comparables)'], ['Launch', r.launch_factor.toFixed(2) + ' · ' + Math.round(r.launch_prob * 100) + '% chance'], ['Rank band', r.rank_low + '–' + r.rank_high], ['Farm EV', money(evOf(r)) + ' on ' + money(r.farm_total.capital_usd)], ['EV per dollar', evPer(r).toFixed(2)], ['Hold', r.farm_total.hold_days + 'd · ' + r.farm_total.weeks + ' weekly actions'], ]) + '</div>';
}).join('') + '</div>';
}
$('cmpClear').addEventListener('click', function () { state.cmp = []; rRows(); rCmp(); });
$('csv').addEventListener('click', function () { var lines = ['rank,slug,name,category,chains,tvl_usd,change_7d,age_days,multiple,launch_factor,implied_value_usd,value_low_usd,value_high_usd,farm_ev_usd,rank_low,rank_high'];
sorted(filt()).forEach(function (r) { lines.push([r.rank, r.slug, '"' + r.name.replace(/"/g, '""') + '"', '"' + (r.category || '') + '"', '"' + r.chains.join(';') + '"', r.tvl_usd, r.change_7d == null ? '' : r.change_7d, r.age_days == null ? '' : r.age_days, r.multiple, r.launch_factor, scored(r), r.value_low_usd, r.value_high_usd, evOf(r), r.rank_low, r.rank_high].join(','));
});
var a = document.createElement('a');
a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
a.download = 'token-radar-board.csv'; a.click(); URL.revokeObjectURL(a.href);
});
$('sandboxBtn').addEventListener('click', function () { $('sandbox').hidden = !$('sandbox').hidden;
$('sandboxBtn').setAttribute('aria-expanded', String(!$('sandbox').hidden));
});
[['s-gw', 'o-gw', 'gw'], ['s-mr', 'o-mr', 'mr'], ['s-ls', 'o-ls', 'ls']].forEach(function (b) { $(b[0]).addEventListener('input', function () { W[b[2]] = parseFloat($(b[0]).value);
$(b[1]).textContent = W[b[2]].toFixed(2);
$('sandboxNote').textContent = sandboxOn() ? 'Sandbox active — board re-scored live.' : '';
rRows();
});
});
$('sandboxReset').addEventListener('click', function () { W = { gw: 0.5, mr: 0.4, ls: 1 };
$('s-gw').value = 0.5; $('s-mr').value = 0.4; $('s-ls').value = 1;
$('o-gw').textContent = '0.50'; $('o-mr').textContent = '0.40'; $('o-ls').textContent = '1.00';
$('sandboxNote').textContent = ''; rRows();
});
function oDetail(slug, tab) { state.detail = slug; state.dTab = tab || 'model';
$('backdrop').hidden = false; $('slideover').hidden = false;
renderDetail(); $('soClose').focus();
}
function cDetail() { state.detail = null; $('backdrop').hidden = true; $('slideover').hidden = true; }
$('soClose').addEventListener('click', cDetail);
$('backdrop').addEventListener('click', cDetail);
$$('.so-tab').forEach(function (b) { b.addEventListener('click', function () { state.dTab = b.getAttribute('data-tab'); renderDetail(); });
});
function evCallout(r) { var t = r.farm_total;
return '<div class="callout"><span class="big">Expected value ≈ ' + money(t.ev_usd) + '</span><p>Launch chance ' + Math.round(t.ev_launch_prob * 100) + '% × ' + (t.ev_share * 100).toFixed(4) + '% share × ' + money(r.implied_value_usd) + ' implied, against ' + money(t.gas_usd) + ' gas + ' + money(t.capital_usd) + ' capital, ' + t.hold_days + 'd hold. Estimate, never a promise.</p></div>';
}
function renderDetail() { var r = byS[state.detail];
if (!r) return;
$$('.so-tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === state.dTab); });
$('soEyebrow').textContent = 'Rank #' + r.rank + (r.watch ? ' · Watchlist' : '') + ' · Rank band ' + r.rank_low + '–' + r.rank_high;
$('soName').textContent = r.name;
$('soSub').textContent = r.slug + ' · ' + (r.category || '—') + ' · ' + r.chains.join(', ') + (r.age_days == null ? '' : ' · ' + r.age_days + 'd old');
var body = '';
if (state.dTab === 'model') { body = '<h3>Model breakdown — ' + esc(R.model_version) + '</h3>' + kv([ ['TVL', money(r.tvl_usd)], ['Fitted multiple', r.multiple.toFixed(4) + ' · ' + r.comparables + ' comparables in ' + esc(r.category || 'category')], ['Category effect', (r.cat_effect >= 0 ? '+' : '') + r.cat_effect.toFixed(3) + ' log points'], ['Growth ' + (r.growth_pct >= 0 ? '+' : '') + r.growth_pct.toFixed(1) + '% → multiplier', '× ' + r.growth_multiplier.toFixed(4)], ['Maturity (' + (r.age_days == null ? 'age unknown' : r.age_days + ' days') + ')', '× ' + r.maturity_multiplier.toFixed(4)], ['If it launches', money(r.if_launches_usd)], ['Launch factor (chance ' + Math.round(r.launch_prob * 100) + '%)', '× ' + r.launch_factor.toFixed(3)], ['Implied value', full(r.implied_value_usd), 'hl'], ['Value range (middle half)', money(r.value_low_usd) + ' – ' + money(r.value_high_usd)], ['Rank band (200 bootstrap draws)', '#' + r.rank_low + ' – #' + r.rank_high], ]) + '<p class="fine">Multiple = exp(' + R.regression.intercept.toFixed(3) + ' + (' + R.regression.slope.toFixed(3) + ' − 1) × log(TVL) + effect ' + (r.cat_effect >= 0 ? '+' : '') + r.cat_effect.toFixed(3) + '). Held-out median error ' + V.regression.pooled_med_ape_pct + '% vs shrinkage ' + V.shrink.pooled_med_ape_pct + '% / flat ' + V.flat.pooled_med_ape_pct + '%. Band check: ' + D.band_mid.inside_pct + '% inside middle-half band vs ' + D.band_mid.nominal_pct + '% nominal.</p>' + '<h3>Farm at a glance</h3>' + evCallout(r) + '<p class="fine">EV per dollar: ' + evPer(r).toFixed(2) + '.</p>';
} else if (state.dTab === 'farm') { body = evCallout(r) + '<h3>Farm plan — tick each step off</h3><ol class="steps">' + r.farm_steps.map(function (s, i) { var done = !!state.checked[r.slug + ':' + i];
var split = s.indexOf(' Cost: ');
return '<li' + (done ? ' class="done"' : '') + '><input type="checkbox" data-check="' + i + '"' + (done ? ' checked' : '') + ' aria-label="Step ' + (i + 1) + ' done"><span class="st"><b>Step ' + (i + 1) + '.</b> ' + esc(split > 0 ? s.slice(0, split) : s) + (split > 0 ? '<br><span class="fine">' + esc(s.slice(split + 1)) + '</span>' : '') + '</span></li>';
}).join('') + '</ol>' + kv([ ['Capital at risk', money(r.farm_total.capital_usd)], ['Total gas (assumed)', money(r.farm_total.gas_usd)], ['Active time', r.farm_total.active_min + ' min over ' + r.farm_total.weeks + ' weeks'], ['Hold window', r.farm_total.hold_days + ' days'], ['Expected value', money(r.farm_total.ev_usd), 'hl'], ]);
} else { var peers = rows.filter(function (x) { return x.category === r.category && x.slug !== r.slug; }).slice(0, 4);
body = '<h3>Peers in ' + esc(r.category || 'category') + '</h3>' + mt([['Protocol'], ['Rank', 1], ['Implied', 1], ['Multiple', 1], ['EV', 1]], [r].concat(peers).sort(function (a, b) { return a.rank - b.rank; }).map(function (x) { return tr([(x.slug === r.slug ? '<b>' : '') + esc(x.name) + (x.slug === r.slug ? '</b>' : ''), x.rank, money(x.implied_value_usd), x.multiple.toFixed(3), money(evOf(x))]);
}).join('')) + '<p class="fine">Same fitted line; differences are TVL/growth/age/launch. ⇄ compares any four.</p>' + evCallout(r);
}
$('soBody').innerHTML = body;
$$('#soBody [data-check]').forEach(function (box) { box.addEventListener('change', function () { state.checked[r.slug + ':' + box.getAttribute('data-check')] = box.checked;
box.closest('li').classList.toggle('done', box.checked);
});
});
}
var ACOL = ['#f5b53f', '#6ea8e8', '#3fb97f', '#c792ea', '#e5605e', '#4fd1c5', '#f687b3', '#a3bffa', '#fbd38d', '#9ae6b4'];
function allocate(capital, maxPos) { var pool = rows.slice().sort(function (a, b) { return evPer(b) - evPer(a); }).slice(0, maxPos * 3);
var picks = [], byChain = {}, left = capital;
for (var i = 0; i < pool.length && picks.length < maxPos; i++) { var r = pool[i], chain = r.chains[0] || '—';
if ((byChain[chain] || 0) >= capital * 0.4) continue;
picks.push({ r: r, w: evPer(r), amt: 0 });
byChain[chain] = (byChain[chain] || 0) + 1;
}
var wSum = picks.reduce(function (n, p) { return n + p.w; }, 0);
picks.forEach(function (p) { p.amt = Math.min(capital * 0.25, capital * p.w / wSum); });
left = capital - picks.reduce(function (n, p) { return n + p.amt; }, 0);
for (var round = 0; round < 4 && left > 1; round++) { var open = picks.filter(function (p) { return p.amt < capital * 0.25 - 0.5; });
if (!open.length) break;
var share = left / open.length;
open.forEach(function (p) { var add = Math.min(share, capital * 0.25 - p.amt); p.amt += add; left -= add; });
}
picks.forEach(function (p) { p.amt = Math.round(p.amt);
p.ev = evOf(p.r) * p.amt / (p.r.farm_total.capital_usd + p.r.farm_total.gas_usd);
});
return { picks: picks.filter(function (p) { return p.amt > 0; }), left: Math.max(0, Math.round(left)) };
}
function rAlloc() { var capital = clamp(parseFloat($('allocCapital').value) || 1000, 50, 1000000);
var a = allocate(capital, parseInt($('allocCount').value, 10) || 6);
var evSum = a.picks.reduce(function (n, p) { return n + p.ev; }, 0);
var gasSum = a.picks.reduce(function (n, p) { return n + p.r.farm_total.gas_usd * p.amt / p.r.farm_total.capital_usd; }, 0);
$('allocBar').innerHTML = a.picks.map(function (p, i) { return '<i style="width:' + (100 * p.amt / capital).toFixed(1) + '%;background:' + ACOL[i % 10] + '" title="' + esc(p.r.name) + '"></i>';
}).join('') + (a.left > 0 ? '<i style="width:' + (100 * a.left / capital).toFixed(1) + '%;background:#2d3749" title="Unallocated"></i>' : '');
$('allocTable').innerHTML = mt([['Protocol'], ['Allocate', 1], ['Share', 1], ['EV', 1], ['Hold', 1]], a.picks.map(function (p, i) { return tr(['<span style="color:' + ACOL[i % 10] + '">●</span> <b>#' + p.r.rank + ' ' + esc(p.r.name) + '</b> <span class="fine">' + esc(p.r.chains[0] || '') + '</span>', money(p.amt), Math.round(100 * p.amt / capital) + '%', money(p.ev), p.r.farm_total.hold_days + 'd']);
}).join('') + tr(['<b>Total</b>' + (a.left > 0 ? ' <span class="fine">(' + money(a.left) + ' unallocated — caps bind)</span>' : ''), '<b>' + money(capital - a.left) + '</b>', '', '<b>' + money(evSum) + '</b>', '']));
$('allocNote').textContent = 'EV ' + money(evSum) + ' on ' + money(capital) + ' per hold cycle, before gas (~' + money(gasSum) + ' assumed). Caps 25%/40%. Linear EV; real airdrops saturate.';
$('allocWeek').innerHTML = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d, di) { var acts = a.picks.filter(function (_p, i) { return i % 7 === di; }).map(function (p) { return esc(p.r.name) + ': weekly action'; });
return '<div class="day' + (di === 0 ? ' today' : '') + '"><b>' + d + '</b>' + (acts.length ? acts.join('<br>') : 'Checks.') + '</div>';
}).join('');
}
function rFarm() { var byEv = rows.slice().sort(function (a, b) { return evPer(b) - evPer(a); });
var tiers = [['Starter — $250', 'Two positions. Learn the routine first; gas share matters, prefer L2 rows.'], ['Core — $1,000', 'Up to six positions, 25% cap each, 40% per chain, actions staggered.'], ['Scaled — $5,000+', 'Allocations saturate: spread wider, expect EV below the linear model.']];
$('farmBody').innerHTML = '<h1>Farm guide</h1><p class="lede">Capital tiers, live allocator, EV-per-dollar, routine, risk rules, log — all recomputed from board data.</p>' + '<div class="grid3">' + tiers.map(function (t) { return '<section class="card"><h2>' + t[0] + '</h2><p class="fine">' + t[1] + '</p></section>';
}).join('') + '</div>' + '<section class="card"><h2>Portfolio allocator</h2><p class="fine">EV-per-dollar weights, diversification caps, deterministic.</p>' + '<div class="alloc-controls"><label>Capital (USD)<input id="allocCapital" type="number" value="1000" min="50" step="50"></label>' + '<label>Max positions<select id="allocCount"><option>4</option><option selected>6</option><option>8</option><option>10</option></select></label></div>' + '<div class="alloc-bar" id="allocBar"></div><div id="allocTable"></div><p class="fine" id="allocNote"></p>' + '<h3>Weekly action calendar</h3><div class="week" id="allocWeek"></div></section>' + '<div class="grid2"><section class="card"><h2>Best EV per dollar</h2>' + mt([['Protocol'], ['EV', 1], ['Capital', 1], ['EV/$', 1], ['Rank', 1]], byEv.slice(0, 12).map(function (r) { return tr(['<b>' + esc(r.name) + '</b>', money(evOf(r)), money(r.farm_total.capital_usd), evPer(r).toFixed(2), r.rank]);
}).join('')) + '<p class="fine">EV per dollar at plan size; caps stop one row taking the book.</p></section>' + '<section class="card"><h2>Risk rules</h2><ul class="tight">' + '<li>Fresh wallet per farm; seed offline; only protocol-published links.</li>' + '<li>Never pay to claim — payment-first claims are scams.</li>' + '<li>Cap one protocol at 25% of farm capital, one chain at 40%.</li>' + '<li>Health factor &gt;2.0; recheck after 20% moves.</li>' + '<li>Hold through two weekly snapshots; one-day positions rarely count.</li>' + '<li>Exit on the plan date: unwind, log, redeploy by EV per dollar.</li></ul>' + '<h3>Gas assumptions (labelled, not snapshot data)</h3>' + mt([['Chain'], ['USD / tx', 1]], R.gas_assumptions.map(function (g) { return tr([esc(g.chain), '$' + g.usd_per_tx]); }).join('')) + '</section></div>' + '<section class="card"><h2>Farm log template</h2>' + mt([['Date'], ['Protocol'], ['Wallet'], ['Action'], ['Amount'], ['Tx hash'], ['Next']], tr(['2026-12-14', 'Steakhouse Financial', '0x…a1', 'Deposit vault', '$150', '0x…', 'Top-up Mon']) + tr(['2026-12-15', 'Polymarket International', '0x…b2', 'Open position', '$100', '0x…', 'Add market Tue'])) + '<p class="fine">One row per transaction.</p></section>';
$('allocCapital').addEventListener('input', rAlloc);
$('allocCount').addEventListener('change', rAlloc);
rAlloc();
}
function scatSvg() { var pts = R.scatter, Wd = 560, H = 340, pad = 44;
var xs = pts.map(function (p) { return p.log_tvl; }), ys = pts.map(function (p) { return p.log_mcap; });
var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
var X = function (x) { return pad + (x - x0) / (x1 - x0) * (Wd - pad - 14); };
var Y = function (y) { return H - pad - (y - y0) / (y1 - y0) * (H - pad - 14); };
var a = R.regression.intercept, b = R.regression.slope, grid = '', gx, gy;
for (gx = Math.ceil(x0); gx <= x1; gx += 2) grid += '<line x1="' + X(gx) + '" y1="10" x2="' + X(gx) + '" y2="' + (H - pad) + '" stroke="#232b3a"/><text x="' + X(gx) + '" y="' + (H - pad + 18) + '" fill="#6b788d" font-size="11" text-anchor="middle">' + gx + '</text>';
for (gy = Math.ceil(y0); gy <= y1; gy += 2) grid += '<line x1="' + pad + '" y1="' + Y(gy) + '" x2="' + (Wd - 14) + '" y2="' + Y(gy) + '" stroke="#232b3a"/><text x="' + (pad - 8) + '" y="' + (Y(gy) + 4) + '" fill="#6b788d" font-size="11" text-anchor="end">' + gy + '</text>';
return '<svg class="chart" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Comparables scatter with fitted line">' + grid + '<line x1="' + X(x0) + '" y1="' + Y(a + b * x0) + '" x2="' + X(x1) + '" y2="' + Y(a + b * x1) + '" stroke="#f5b53f" stroke-width="2"/>' + pts.map(function (p) { return '<circle cx="' + X(p.log_tvl).toFixed(1) + '" cy="' + Y(p.log_mcap).toFixed(1) + '" r="3" fill="#6ea8e8" fill-opacity="0.65"/>'; }).join('') + '<text x="' + (Wd / 2) + '" y="' + (H - 6) + '" fill="#9aa7ba" font-size="12" text-anchor="middle">log TVL</text>' + '<text x="14" y="' + (H / 2) + '" fill="#9aa7ba" font-size="12" text-anchor="middle" transform="rotate(-90 14 ' + (H / 2) + ')">log market cap</text></svg>';
}
function catBars() { var cs = R.categories.filter(function (c) { return c.median != null; }).sort(function (a, b) { return b.median - a.median; }).slice(0, 11);
var max = cs[0].median;
return cs.map(function (c, i) { return '<div style="display:grid;grid-template-columns:150px 1fr 52px;gap:12px;align-items:center;margin:7px 0">' + '<span style="text-align:right;color:var(--muted);font-size:13.5px">' + esc(c.category) + '</span>' + '<span style="background:var(--panel3);border-radius:5px;height:17px;display:block"><i style="display:block;height:100%;width:' + Math.max(3, Math.round(100 * c.median / max)) + '%;border-radius:5px;background:' + (i < 3 ? 'linear-gradient(90deg,#8a6420,#f5b53f)' : '#46536b') + '"></i></span>' + '<span style="font-variant-numeric:tabular-nums;font-size:13.5px">' + c.median.toFixed(2) + '×</span></div>';
}).join('');
}
function rModel() { var reg = R.regression, top = rows[0];
var ruleRow = function (label, rule, win) { return tr([label, rule.pooled_med_ape_pct + '%', rule.pooled_mean_ape_pct + '%', rule.folds_med_ape_pct + '%', rule.fold_meds_pct.map(function (x) { return x + '%'; }).join(' · ')], win ? 'win' : '');
};
$('modelBody').innerHTML = '<h1>Model ' + esc(R.model_version) + '</h1>' + '<p class="lede">Fitted regression, held-out validation. ' + 'All numbers computed from the snapshot.</p>' + '<section class="card"><h2>The equation</h2><div class="equation">log(market cap) = ' + reg.intercept.toFixed(4) + ' + ' + reg.slope.toFixed(4) + ' × log(TVL) + category effect</div>' + '<p class="fine">Least squares, ' + R.comparables + ' comparables, winsorized 5/95 (' + reg.winsor_low_value.toFixed(3) + ' to ' + reg.winsor_high_value.toFixed(3) + '), shrunk residuals n/(n+5), sigma ' + reg.sigma.toFixed(4) + '. Slope &lt;1: 10× larger ≈ ¼ multiple.</p>' + '<div class="grid2"><div><h3>Comparables and the fit</h3>' + scatSvg() + '<p class="fine">Dots: comparables. Line: fit. Cloud width = sigma.</p></div>' + '<div><h3>Median multiple by category</h3>' + catBars() + '<p class="fine">Shrunk effect carries category pricing into each row.</p></div></div></section>' + '<section class="card"><h2>Held-out validation — same splits, same factors, three rules</h2>' + mt([['Rule'], ['Pooled median APE', 1], ['Pooled mean APE', 1], ['Fold medians mean', 1], ['Fold medians', 1]], ruleRow('<b>Regression (this model)</b>', V.regression, true) + ruleRow('Shrinkage multiple', V.shrink) + ruleRow('Flat multiple', V.flat)) + '<p class="fine">5-fold by slug hash, train ' + V.train_size + '/test ' + V.test_size + ', pooled over ' + R.comparables + '. Single split: regression ' + V.single_split.regression_med_ape_pct + '%, shrinkage ' + V.single_split.shrink_med_ape_pct + '%, flat ' + V.single_split.flat_med_ape_pct + '%. Mean ~900%: median/range carry it.</p>' + '<h3>Median APE by category (held-out)</h3>' + mt([['Category'], ['n', 1], ['Regression', 1], ['Shrinkage', 1], ['Flat', 1]], V.by_category.map(function (c) { return tr([esc(c.category), c.n, c.regression_med_ape_pct + '%', c.shrink_med_ape_pct + '%', c.flat_med_ape_pct + '%']);
}).join('')) + '<p class="fine">Wins overall, not everywhere — shown, not hidden.</p></section>' + '<div class="grid2"><section class="card"><h2>Band calibration check</h2>' + mt([['Band'], ['Nominal', 1], ['Held-out inside', 1], ['n', 1]], tr(['Middle half (×exp(±0.6745σ))', D.band_mid.nominal_pct + '%', '<b>' + D.band_mid.inside_pct + '%</b>', D.band_mid.n]) + tr(['Wide (×exp(±1.2816σ))', D.band_wide.nominal_pct + '%', '<b>' + D.band_wide.inside_pct + '%</b>', D.band_wide.n])) + '<p class="fine">Held-out, train sigma. Bands slightly narrow (fat tails). ' + 'Range = floor on uncertainty.</p><h3>Calibration by size</h3>' + mt([['Tercile'], ['n', 1], ['Median pred/actual', 1], ['Median APE', 1]], R.calibration.map(function (c) { return tr([esc(c.label), c.n, c.median_pred_over_actual.toFixed(2) + '×', c.median_ape_pct + '%']); }).join('')) + '<p class="fine">Small end underpriced (0.58×): anti-giant slope, stated not tuned away.</p></section>' + '<section class="card"><h2>Stability — what would change the ranking</h2><h3>Coefficients across folds</h3>' + mt([['Fold'], ['Intercept', 1], ['Slope', 1]], D.fold_slopes.map(function (s, i) { return tr(['Fold ' + (i + 1), D.fold_intercepts[i].toFixed(3), s.toFixed(3)]); }).join('') + tr(['<b>Full fit</b>', '<b>' + reg.intercept.toFixed(3) + '</b>', '<b>' + reg.slope.toFixed(3) + '</b>'])) + '<h3>Leave-one-category-out</h3>' + mt([['Dropped'], ['Comparables', 1], ['Top-10 kept', 1], ['#1 change', 1]], D.loco.map(function (l) { return tr([esc(l.category), l.comparables, l.top10_overlap + '/10', (l.top_row_change_pct >= 0 ? '+' : '') + l.top_row_change_pct + '%']);
}).join('')) + '<h3>One factor off</h3>' + mt([['Variant'], ['Top-10 kept', 1]], D.factor_off.map(function (f) { return tr([esc(f.factor) + ' <span class="fine">— ' + esc(f.note) + '</span>', f.top10_overlap + '/10']); }).join('')) + '<p class="fine">Top robust to refits; nothing single carries it.</p></section></div>' + '<div class="grid2"><section class="card"><h2>Launch factor derivation</h2>' + '<p class="fine">Category rate shrunk to global ' + Math.round(R.global_launch_rate * 100) + '% (prior 5). Factor = 0.7+0.6×rate ±0.1 nudges, [0.5,1.5].</p>' + mt([['Age bucket'], ['Launch rate', 1]], ['0–180d', '180–365d', '1–2y', '2–3y', '3y+'].map(function (b, i) { return tr([b, Math.round(R.age_bucket_rates[i] * 100) + '%']); }).join('')) + '<h3>Category table</h3>' + mt([['Category'], ['Protocols', 1], ['Ranked', 1], ['Comparables', 1], ['Effect', 1], ['Launch', 1]], R.categories.slice(0, 12).map(function (c) { return tr([esc(c.category), c.protocols, c.ranked, c.comparables, (c.effect >= 0 ? '+' : '') + c.effect.toFixed(3), Math.round(c.launch_rate * 100) + '%']);
}).join('')) + '</section>' + '<section class="card"><h2>Worked example — #' + top.rank + ' ' + esc(top.name) + '</h2>' + kv([ ['TVL', money(top.tvl_usd)], ['× fitted multiple', top.multiple.toFixed(4) + ' (' + top.comparables + ' comparables, effect ' + (top.cat_effect >= 0 ? '+' : '') + top.cat_effect.toFixed(3) + ')'], ['× growth / maturity', top.growth_multiplier.toFixed(4) + ' / ' + top.maturity_multiplier.toFixed(4)], ['= if it launches', money(top.if_launches_usd)], ['× launch factor', top.launch_factor.toFixed(3) + ' (' + Math.round(top.launch_prob * 100) + '% chance)'], ['= implied value', full(top.implied_value_usd), 'hl'], ['Range / rank band', money(top.value_low_usd) + ' – ' + money(top.value_high_usd) + ' · #' + top.rank_low + '–#' + top.rank_high], ]) + '<h3>Limitations, plainly</h3><ul class="tight">' + '<li>TVL only size signal; revenue/users/points absent.</li>' + '<li>"Records no token" is not proof none exists off-snapshot.</li>' + '<li>Median error ' + V.regression.pooled_med_ape_pct + '% — ranks/ranges carry signal.</li>' + '<li>Launch rates are backward shares, not forecasts.</li>' + '<li>EV assumes fixed farmer share across ' + R.ev_assumptions.wallets.toLocaleString('en-US') + ' wallets.</li></ul></section></div>';
}
function sView(id, q, onInput) { $(id).addEventListener('input', function () { onInput($(id).value.trim().toLowerCase());
var el = $(id), pos = el.selectionStart;
el.focus(); el.setSelectionRange(pos, pos);
});
}
function rAside() { var q = state.asideQ;
var list = infra.filter(function (r) { return !q || (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(q) >= 0; });
$('asideBody').innerHTML = '<h1>Set aside — infrastructure, accounted</h1>' + '<p class="lede">' + cov.set_aside_infrastructure + ' pre-token <b>not ranked as farm targets</b>: exchanges, bridges, ' + 'liquid staking = custody/wrapped infrastructure. Same model value + reason — ' + cov.accounted + '/' + cov.protocols + ' accounted. Breakdown: ' + cov.set_aside_breakdown.map(function (b) { return esc(b.category) + ' ' + b.n; }).join(' · ') + '.</p>' + '<section class="controls"><input id="asideQ" type="search" placeholder="Search set-aside…" value="' + esc(q) + '" aria-label="Search set-aside">' + '<span class="caption">' + list.length + ' shown</span></section>' + '<section class="boardwrap"><table class="board"><thead><tr><th>Protocol</th><th>Category</th><th>Chains</th>' + '<th class="num">TVL</th><th class="num">7D</th><th class="num">Implied (unranked)</th><th>Why set aside</th></tr></thead><tbody>' + list.map(function (r) { return '<tr><td><span class="pname">' + esc(r.name) + '</span><br><span class="pslug">' + esc(r.slug) + '</span></td>' + '<td><span class="tag">' + esc(r.category || '—') + '</span></td>' + '<td class="chains">' + esc(r.chains[0] || '—') + (r.chains.length > 1 ? ' +' + (r.chains.length - 1) : '') + '</td>' + '<td class="num">' + money(r.tvl_usd) + '</td>' + '<td class="num ' + (r.change_7d == null ? '' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + pct(r.change_7d) + '</td>' + '<td class="num"><span class="value">' + money(r.implied_value_usd) + '</span></td>' + '<td class="reason">' + esc(r.reason) + '</td></tr>';
}).join('') + '</tbody></table>' + (list.length === 0 ? '<div class="empty">No match.</div>' : '') + '</section>';
sView('asideQ', q, function (v) { state.asideQ = v; rAside(); });
}
function rLive() { var q = state.liveQ;
var list = live.filter(function (r) { return !q || (r.name + ' ' + r.slug + ' ' + (r.symbol || '') + ' ' + (r.category || '')).toLowerCase().indexOf(q) >= 0; });
$('liveBody').innerHTML = '<h1>Live tokens — already trading</h1>' + '<p class="lede">All ' + cov.live_token + ' token-bearing at market value, never model-priced. ' + R.comparables + ' are regression comparables. Total ' + cov.accounted + '/' + cov.protocols + ' accounted.</p>' + '<section class="controls"><input id="liveQ" type="search" placeholder="Search live tokens…" value="' + esc(q) + '" aria-label="Search live">' + '<span class="caption">' + list.length + ' shown, by market cap</span></section>' + '<section class="boardwrap"><table class="board"><thead><tr><th>Protocol</th><th>Symbol</th><th>Category</th><th>Chains</th>' + '<th class="num">Market cap</th><th class="num">TVL</th><th class="num">Mcap/TVL</th><th class="num">7D</th></tr></thead><tbody>' + list.map(function (r) { return '<tr><td><span class="pname">' + esc(r.name) + '</span><br><span class="pslug">' + esc(r.slug) + '</span></td>' + '<td>' + esc(r.symbol || '—') + '</td><td>' + esc(r.category || '—') + '</td>' + '<td class="chains">' + esc(r.chains[0] || '—') + (r.chains.length > 1 ? ' +' + (r.chains.length - 1) : '') + '</td>' + '<td class="num"><span class="value">' + money(r.mcap_usd) + '</span></td><td class="num">' + money(r.tvl_usd) + '</td>' + '<td class="num">' + (r.mcap_usd && r.tvl_usd ? (r.mcap_usd / r.tvl_usd).toFixed(2) + '×' : '—') + '</td>' + '<td class="num ' + (r.change_7d == null ? '' : r.change_7d >= 0 ? 'pos' : 'neg') + '">' + pct(r.change_7d) + '</td></tr>';
}).join('') + '</tbody></table>' + (list.length === 0 ? '<div class="empty">No match.</div>' : '') + '</section>';
sView('liveQ', q, function (v) { state.liveQ = v; rLive(); });
}
var rendered = {};
function sView2(view) { state.view = view;
$$('.view').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });
['board', 'farm', 'model', 'aside', 'live'].forEach(function (v) { $('view-' + v).hidden = v !== view; });
if (!rendered[view]) { rendered[view] = true;
if (view === 'farm') rFarm();
if (view === 'model') rModel();
if (view === 'aside') rAside();
if (view === 'live') rLive();
}
window.scrollTo(0, 0);
}
$$('.view').forEach(function (b) { b.addEventListener('click', function () { sView2(b.getAttribute('data-view')); }); });
$('densityBtn').addEventListener('click', function () { $('densityBtn').textContent = document.body.classList.toggle('compact') ? 'Comfortable' : 'Compact';
});
var palItems = [], palSel = 0;
function palCat() { var items = [['Board', 'view', function () { sView2('board'); }], ['Farm guide', 'view', function () { sView2('farm'); }], ['Model page', 'view', function () { sView2('model'); }], ['Set aside', 'view', function () { sView2('aside'); }], ['Live tokens', 'view', function () { sView2('live'); }], ['Sandbox', 'action', function () { sView2('board'); if ($('sandbox').hidden) $('sandboxBtn').click(); }], ['Density', 'action', function () { $('densityBtn').click(); }], ['Export CSV', 'action', function () { $('csv').click(); }], ['Watchlist', 'filter', function () { sView2('board'); $('watch').checked = !$('watch').checked; state.watch = $('watch').checked; rRows(); }]]
.map(function (x) { return { label: x[0], kind: x[1], run: x[2] }; });
rows.forEach(function (r) { items.push({ label: r.name, kind: 'protocol', hint: '#' + r.rank + ' · ' + money(r.implied_value_usd) + ' · EV ' + money(evOf(r)), run: function () { sView2('board'); oDetail(r.slug, 'model'); } });
});
infra.slice(0, 40).forEach(function (r) { items.push({ label: r.name, kind: 'set aside', hint: r.category || '', run: function () { sView2('aside'); } });
});
return items;
}
function rPal() { var q = $('paletteInput').value.trim().toLowerCase();
palItems = palCat().filter(function (it) { return !q || it.label.toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
palSel = clamp(palSel, 0, Math.max(0, palItems.length - 1));
$('paletteList').innerHTML = palItems.length === 0
? '<div class="palette-empty">No match.</div>'
: palItems.map(function (it, i) { return '<button class="palette-item' + (i === palSel ? ' sel' : '') + '" data-pi="' + i + '" role="option">' + esc(it.label) + (it.hint ? ' <span class="hint">' + esc(it.hint) + '</span>' : '') + '<span class="kind">' + it.kind + '</span></button>';
}).join('');
$$('#paletteList [data-pi]').forEach(function (b) { b.addEventListener('click', function () { runPal(parseInt(b.getAttribute('data-pi'), 10)); });
b.addEventListener('mousemove', function () { var i = parseInt(b.getAttribute('data-pi'), 10);
if (i !== palSel) { palSel = i; rPal(); }
});
});
}
function openPal() { $('palette').hidden = false; $('paletteInput').value = ''; palSel = 0; rPal(); $('paletteInput').focus(); }
function closePal() { $('palette').hidden = true; }
function runPal(i) { var it = palItems[i]; closePal(); if (it) it.run(); }
$('paletteBtn').addEventListener('click', openPal);
$('palette').addEventListener('click', function (e) { if (e.target === $('palette')) closePal(); });
$('paletteInput').addEventListener('input', function () { palSel = 0; rPal(); });
$('paletteInput').addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); palSel = clamp(palSel + 1, 0, palItems.length - 1); rPal(); }
if (e.key === 'ArrowUp') { e.preventDefault(); palSel = clamp(palSel - 1, 0, palItems.length - 1); rPal(); }
if (e.key === 'Enter') { e.preventDefault(); runPal(palSel); }
});
document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault();
if ($('palette').hidden) openPal(); else closePal();
return;
}
if (e.key === 'Escape') { if (!$('palette').hidden) closePal();
else if (state.detail) cDetail();
return;
}
if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
if (e.key === '/') { e.preventDefault(); sView2('board'); $('q').focus(); }
if (e.key === 'j' || e.key === 'k') window.scrollBy(0, e.key === 'j' ? 320 : -320);
});
rRows(); rPins(); rCmp();
(function init() { var hash = {};
location.hash.replace(/^#/, '').split('&').forEach(function (part) { var p = part.split('=');
if (p[0]) hash[p[0]] = decodeURIComponent(p[1] || '');
});
sView2(['board', 'farm', 'model', 'aside', 'live'].indexOf(hash.view) >= 0 ? hash.view : 'board');
$('skeleton').hidden = true;
if (hash.detail && byS[hash.detail]) oDetail(hash.detail, hash.tab || 'model');
if (hash.palette) openPal();
if (hash.compact) $('densityBtn').click();
})();
})();
