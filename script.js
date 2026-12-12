'use strict';
/* ===== LOGIKA PERHITUNGAN (murni, tanpa DOM) ===== */
const UNITS = {
  kg:{t:'massa',f:1000,l:'Kg'}, gram:{t:'massa',f:1,l:'Gram'},
  liter:{t:'volume',f:1000,l:'Liter'}, ml:{t:'volume',f:1,l:'Ml'},
  pcs:{t:'pcs',f:1,l:'Pcs'}, butir:{t:'butir',f:1,l:'Butir'}, bungkus:{t:'bungkus',f:1,l:'Bungkus'}
};
const EXTRAS = {minyak:'Minyak goreng',gas:'Gas',listrik:'Listrik',air:'Air',kemasan:'Kemasan',tenaga:'Tenaga kerja',transport:'Transportasi',lain:'Biaya lainnya'};
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const rp = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Math.round(n||0));

// Biaya satu bahan = (jumlah dipakai dalam satuan dasar / jumlah beli dalam satuan dasar) x harga beli
function ingCost(g){
  const q = num(g.qty), bq = num(g.buyQty), p = num(g.price);
  const u = UNITS[g.unit], b = UNITS[g.buyUnit];
  if (q < 0 || p < 0 || bq < 0) return {v:0, err:'Nilai tidak boleh negatif'};
  if (!u || !b || u.t !== b.t) return {v:0, err:'Satuan tidak cocok'};
  if (bq === 0) return {v:0, err:'Isi jumlah beli'};
  return {v:(q * u.f) / (bq * b.f) * p};
}
function compute(c){
  const rows = c.ings.map(ingCost);
  const errs = rows.filter(r => r.err).length;
  const batch = Math.max(0, num(c.batch)), yp = Math.max(0, num(c.yieldPer));
  const bahan = rows.reduce((s,r) => s + r.v, 0) * batch;
  const extra = Object.keys(EXTRAS).reduce((s,k) => s + Math.max(0, num(c.extras[k])), 0) * batch;
  const total = bahan + extra, output = batch * yp;
  const hpp = output > 0 ? total / output : 0;
  const m = Math.max(0, num(c.markup)), step = num(c.round);
  let price = hpp * (1 + m / 100);
  if (step > 0) price = Math.round(price / step) * step;
  if (price < hpp) price = step > 0 ? Math.ceil(hpp / step) * step : hpp; // harga jual tidak boleh di bawah HPP
  const profitUnit = price - hpp;
  return {rows, errs, bahan, extra, total, output, hpp, price, profitUnit, profitTotal: profitUnit * output, margin: price > 0 ? profitUnit / price * 100 : 0};
}
//--UI--
/* ===== DATA & PENYIMPANAN ===== */
const I = (name,qty,unit,price,buyQty,buyUnit) => ({name,qty,unit,price,buyQty,buyUnit});
const EX = o => o;
// Harga di bawah hanya CONTOH demonstrasi, bukan harga pasar aktual.
const SEED = [
 {
  id:'s1',
  seed:1,
  image:'images/french-fries.jpg',
  color:'#F9E3B4',
  name:'French Fries / Kentang Goreng',
  cat:'Gorengan',
  desc:'Kentang goreng renyah, cocok untuk jualan porsi cup.',
  yieldPer:8,
  ings:[
   I('Kentang',1,'kg',18000,1,'kg'),
   I('Tepung maizena',50,'gram',9000,500,'gram'),
   I('Garam',5,'gram',3000,250,'gram')
  ],
  extras:EX({
   minyak:12000,
   gas:4000,
   kemasan:8000
  })
 },

 {
  id:'s2',
  seed:1,
  image:'images/potato-wedges.jpg',
  color:'#F3D9B1',
  name:'Potato Wedges',
  cat:'Gorengan',
  desc:'Kentang potong bergelombang berbumbu paprika.',
  yieldPer:6,
  ings:[
   I('Kentang',1,'kg',18000,1,'kg'),
   I('Tepung terigu',100,'gram',12000,1,'kg'),
   I('Bumbu paprika',10,'gram',8000,50,'gram')
  ],
  extras:EX({
   minyak:12000,
   gas:4000,
   kemasan:6000
  })
 },

 {
  id:'s3',
  seed:1,
  image:'images/cheese-balls.jpg',
  color:'#FBE7A6',
  name:'Potato Cheese Balls',
  cat:'Camilan',
  desc:'Bola kentang isi keju, lumer di dalam.',
  yieldPer:20,
  ings:[
   I('Kentang',500,'gram',18000,1,'kg'),
   I('Keju cheddar',150,'gram',18000,160,'gram'),
   I('Tepung terigu',50,'gram',12000,1,'kg'),
   I('Telur',1,'butir',28000,10,'butir'),
   I('Tepung panir',100,'gram',15000,500,'gram')
  ],
  extras:EX({
   minyak:10000,
   gas:3000,
   kemasan:7000
  })
 },

 {
  id:'s4',
  seed:1,
  image:'images/croquette.jpg',
  color:'#EBD3B0',
  name:'Potato Croquette',
  cat:'Camilan',
  desc:'Kroket kentang isi ayam dan wortel.',
  yieldPer:12,
  ings:[
   I('Kentang',500,'gram',18000,1,'kg'),
   I('Ayam cincang',150,'gram',38000,1,'kg'),
   I('Wortel',50,'gram',14000,1,'kg'),
   I('Telur',2,'butir',28000,10,'butir'),
   I('Tepung panir',100,'gram',15000,500,'gram'),
   I('Margarin',20,'gram',8000,200,'gram')
  ],
  extras:EX({
   minyak:10000,
   gas:3000,
   kemasan:6000
  })
 },

 {
  id:'s5',
  seed:1,
  image:'images/mashed-potato.jpg',
  color:'#F4EBD0',
  name:'Mashed Potato',
  cat:'Lauk / Side dish',
  desc:'Kentang tumbuk lembut dengan susu dan mentega.',
  yieldPer:5,
  ings:[
   I('Kentang',750,'gram',18000,1,'kg'),
   I('Susu cair',150,'ml',18000,1,'liter'),
   I('Mentega',40,'gram',22000,200,'gram'),
   I('Garam',5,'gram',3000,250,'gram'),
   I('Lada',2,'gram',7000,50,'gram')
  ],
  extras:EX({
   gas:3000,
   kemasan:5000
  })
 },

 {
  id:'s6',
  seed:1,
  image:'images/potato-chips.jpg',
  color:'#F7DDA8',
  name:'Potato Chips',
  cat:'Camilan',
  desc:'Keripik kentang tipis dengan bumbu balado.',
  yieldPer:10,
  ings:[
   I('Kentang',1000,'gram',18000,1,'kg'),
   I('Garam',10,'gram',3000,250,'gram'),
   I('Bumbu balado',20,'gram',6000,100,'gram')
  ],
  extras:EX({
   minyak:15000,
   gas:4000,
   kemasan:10000
  })
 }
];
const K = {r:'pc_recipes', h:'pc_history', p:'pc_prefs'};
const load = (k,d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const save = (k,v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { toast('Penyimpanan penuh. Hapus data lama dulu.'); return false; } };
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = n => `<i data-lucide="${n}"></i>`;
const icons = () => window.lucide && lucide.createIcons();
const blank = () => I('', '', 'gram', '', '', 'kg');
const customs = () => load(K.r, []);
const allRecipes = () => [...SEED, ...customs()];
const findRecipe = id => allRecipes().find(r => r.id === id);
const $ = (s,r=document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
let calcState = null, form = null, view = 'home';

function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); }
function openSheet(html){ $('#panel').innerHTML = html; $('#sheet').hidden = false; icons(); }
function closeSheet(){ $('#sheet').hidden = true; }
function confirmBox(msg){
  return new Promise(res => {
    openSheet(`<h3>${esc(msg)}</h3><p class="mute" style="margin:6px 0 16px">Tindakan ini tidak dapat dibatalkan.</p><div class="row"><button class="btn danger" id="cy">Ya, hapus</button><button class="btn ghost" id="cn">Batal</button></div>`);
    $('#cy').onclick = () => { closeSheet(); res(true); };
    $('#cn').onclick = () => { closeSheet(); res(false); };
  });
}
const art = r => `
  style="background:${r.color || '#F3D9B1'}"
`;

const emo = r => r.image
  ? `<img src="${esc(r.image)}" alt="${esc(r.name)}" class="product-image" onerror="this.style.display='none'">`
  : (r.emoji || '🥔');

/* ===== NAVIGASI ===== */
function go(v){
  view = v;
  $$('.view').forEach(e => e.classList.toggle('on', e.id === 'v-' + v));
  const tab = v === 'form' ? 'recipes' : v;
  $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === tab));
  ({home:renderHome, calc:renderCalc, recipes:renderRecipes, form:renderForm, history:renderHistory})[v]();
  icons(); window.scrollTo(0,0);
}

/* ===== BERANDA ===== */
function recipeCard(r){
  return `<div class="card rc">
    <div class="art" ${art(r)}>${emo(r)}</div>
    <div class="bd">
      <h3>${esc(r.name)}</h3>
      <p>${esc(r.desc || r.cat || '')}</p>
      <button class="btn sm" data-act="calc" data-id="${r.id}">
        ${ico('calculator')} Hitung HPP
      </button>
    </div>
  </div>`;
}
function histItem(h){
  return `<div class="card item"><div style="flex:1;min-width:0"><b>${esc(h.calc.name)}</b><div class="mute">${esc(h.date)}</div><div class="mute">HPP ${rp(h.res.hpp)} · Jual ${rp(h.res.price)}</div></div><button class="btn ghost sm" data-act="histview" data-id="${h.id}">Detail</button></div>`;
}
function renderHome(){
  const h = load(K.h, []), c = customs(), hr = new Date().getHours();
  const sap = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Selamat siang' : hr < 18 ? 'Selamat sore' : 'Selamat malam';
  $('#v-home').innerHTML = `
  <div class="card hero"><div class="mute" style="color:#fff;opacity:.85">${sap}! 👋</div><h1>PotatoCost</h1>
    <p>Hitung modal, HPP per porsi, harga jual, dan estimasi untung olahan kentang kamu.</p>
    <button class="btn" data-act="calc">${ico('calculator')} Mulai hitung HPP</button></div>
  <div class="grid" style="grid-template-columns:1fr 1fr"><div class="stat"><b>${c.length}</b>Resep tersimpan</div><div class="stat"><b>${h.length}</b>Perhitungan di riwayat</div></div>
  <h2>Pilih olahan kentang</h2><div class="grid">${SEED.map(recipeCard).join('')}</div>
  <div class="row between"><h2>Resep buatanmu</h2><button class="btn ghost sm" data-act="newrecipe">+ Buat Resep Sendiri</button></div>
  ${c.length ? `<div class="grid">${c.slice(0,3).map(recipeCard).join('')}</div>` : `<div class="card mute">Belum ada resep. Buat resep pertamamu agar bisa dipakai ulang.</div>`}
  <h2>Perhitungan terakhir</h2>
  ${h.length ? h.slice(0,3).map(histItem).join('') : `<div class="card mute">Belum ada riwayat. Simpan hasil dari kalkulator untuk melihatnya di sini.</div>`}`;
}

/* ===== EDITOR BAHAN (dipakai kalkulator & form resep) ===== */
const opts = sel => Object.entries(UNITS).map(([k,u]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${u.l}</option>`).join('');
function rowHTML(g,i){
  const n = (f,ph) => `<input data-f="${f}" type="number" inputmode="decimal" min="0" step="any" placeholder="${ph}" value="${esc(g[f])}">`;
  return `<div class="ing" data-i="${i}">
   <input data-f="name" placeholder="Nama bahan, mis. Kentang" value="${esc(g.name)}" aria-label="Nama bahan">
   <div class="r2"><label>Jumlah dipakai ${n('qty','0')}</label><label>Satuan<select data-f="unit">${opts(g.unit)}</select></label></div>
   <div class="r3"><label>Harga beli (Rp) ${n('price','0')}</label><label>Untuk jumlah ${n('buyQty','1')}</label><label>Satuan beli<select data-f="buyUnit">${opts(g.buyUnit)}</select></label></div>
   <div class="foot"><span>Biaya: <b class="cost"></b></span><button type="button" class="icon-btn" data-del aria-label="Hapus bahan">${ico('trash-2')}</button></div></div>`;
}
function editor(box, list, onchange){
  const paint = () => $$('.ing', box).forEach((el,i) => { const c = ingCost(list[i]), o = $('.cost', el); o.textContent = c.err || rp(c.v); o.classList.toggle('bad', !!c.err); });
  const draw = () => { box.innerHTML = list.map(rowHTML).join('') + `<button type="button" class="btn ghost block" data-add>+ Tambah bahan</button>`; icons(); paint(); };
  box.oninput = e => { const t = e.target, row = t.closest('.ing'); if (!row || !t.dataset.f) return; list[+row.dataset.i][t.dataset.f] = t.value; paint(); onchange && onchange(); };
  box.onclick = e => {
    if (e.target.closest('[data-add]')) { list.push(blank()); draw(); onchange && onchange(); }
    const d = e.target.closest('[data-del]');
    if (d) { list.splice(+d.closest('.ing').dataset.i, 1); draw(); onchange && onchange(); }
  };
  draw();
}

/* ===== KALKULATOR ===== */
function newCalc(r){
  const p = load(K.p, {markup:40, round:500});
  return {name:r ? r.name : '', recipeId:r ? r.id : null, batch:1, yieldPer:r ? r.yieldPer : 1,
    ings:clone(r ? r.ings : [blank()]), extras:{...(r ? r.extras : {})}, markup:p.markup, round:p.round};
}
function openCalc(src){ calcState = src || newCalc(null); go('calc'); }
function renderCalc(){
  if (!calcState) calcState = newCalc(null);
  const c = calcState, v = (x) => esc(x);
  const f = (k,label,val,extra='') => `<div class="fld"><label>${label}<input data-k="${k}" type="number" inputmode="decimal" min="0" step="any" value="${v(val)}" ${extra}></label></div>`;
  $('#v-calc').innerHTML = `<h1>Kalkulator HPP</h1><p class="mute">Hasilnya dihitung otomatis setiap kamu mengetik.</p>
  <h2>1. Informasi produksi</h2><div class="card">
    <div class="fld"><label>Nama produk<input data-k="name" placeholder="mis. Kentang goreng original" value="${v(c.name)}"></label></div>
    <div class="r2">${f('batch','Jumlah batch',c.batch)}${f('yieldPer','Hasil per batch (porsi/kemasan)',c.yieldPer)}</div>
    <p class="mute">Bahan dan biaya tambahan di bawah diisi untuk 1 batch.</p></div>
  <h2>2. Bahan baku</h2><div class="card" id="calc-ings"></div>
  <h2>3. Biaya tambahan (per batch)</h2><div class="card extras">${Object.entries(EXTRAS).map(([k,l]) => `<label>${l} (Rp)<input data-x="${k}" type="number" inputmode="decimal" min="0" step="any" value="${v(c.extras[k] ?? '')}"></label>`).join('')}</div>
  <h2>4. Hasil HPP</h2><div class="card res" id="res-hpp"></div>
  <h2>5. Harga jual</h2><div class="card"><div class="r2">${f('markup','Target keuntungan (%)',c.markup)}
    <label>Pembulatan<select data-k="round"><option value="0">Tanpa</option><option value="500">Rp500</option><option value="1000">Rp1.000</option></select></label></div></div>
  <div class="card res" id="res-price"></div>
  <div class="row sticky"><button class="btn sage" style="flex:1" data-act="savehist">${ico('save')} Simpan ke riwayat</button><button class="btn ghost" data-act="resetcalc">${ico('rotate-ccw')} Ulangi</button></div>`;
  $('[data-k="round"]').value = String(c.round);
  editor($('#calc-ings'), c.ings, updateRes);
  updateRes(); icons();
}
function updateRes(){
  const c = calcState, r = compute(c), L = (a,b) => `<div class="line"><span>${a}</span><b>${b}</b></div>`;
  $('#res-hpp').innerHTML = (r.errs ? `<div class="warn">${r.errs} bahan belum valid (satuan tidak cocok atau nilai kosong/negatif). Biayanya belum dihitung.</div>` : '')
    + (r.output <= 0 ? `<div class="warn">Isi jumlah batch dan hasil per batch lebih dari 0 agar HPP bisa dihitung.</div>` : '')
    + L('Total biaya bahan baku', rp(r.bahan)) + L('Total biaya tambahan', rp(r.extra)) + L('Total biaya produksi', rp(r.total)) + L('Jumlah hasil produksi', r.output.toLocaleString('id-ID') + ' porsi')
    + `<div class="big"><span>HPP per porsi/kemasan</span><b>${rp(r.hpp)}</b></div>`;
  $('#res-price').innerHTML = `<div class="big or"><span>Rekomendasi harga jual</span><b>${rp(r.price)}</b></div>`
    + L('HPP per unit', rp(r.hpp)) + L('Target keuntungan', num(c.markup) + '%') + L('Keuntungan per unit', rp(r.profitUnit))
    + L('Estimasi keuntungan total', rp(r.profitTotal)) + L('Profit margin', r.margin.toFixed(1).replace('.', ',') + '%');
}
document.addEventListener('input', e => {
  if (!calcState || view !== 'calc') return;
  const t = e.target;
  if (t.dataset.k) calcState[t.dataset.k] = t.value;
  else if (t.dataset.x) calcState.extras[t.dataset.x] = t.value;
  else return;
  if (t.dataset.k === 'markup' || t.dataset.k === 'round') save(K.p, {markup:calcState.markup, round:calcState.round});
  updateRes();
});

/* ===== RESEP SAYA ===== */
function renderRecipes(){
  const c = customs();
  $('#v-recipes').innerHTML = `<div class="row between"><h1>Resep Saya</h1><button class="btn" data-act="newrecipe">+ Buat Resep Sendiri</button></div>
  ${c.length ? c.map(r => `<div class="card"><div class="item"><div class="art" ${art(r)}>${emo(r)}</div><div style="flex:1;min-width:0"><h3>${esc(r.name)}</h3><div class="mute">${esc(r.cat)} · ${r.ings.length} bahan</div></div></div>
   <div class="row" style="margin-top:12px"><button class="btn sm" data-act="calc" data-id="${r.id}">${ico('calculator')} Hitung HPP</button><button class="btn ghost sm" data-act="viewrecipe" data-id="${r.id}">Detail</button><button class="btn ghost sm" data-act="editrecipe" data-id="${r.id}">Edit</button><button class="btn danger sm" data-act="delrecipe" data-id="${r.id}">Hapus</button></div></div>`).join('')
   : `<div class="card mute" style="margin-top:14px">Belum ada resep buatanmu. Tekan "+ Buat Resep Sendiri" untuk mulai.</div>`}`;
}
function renderForm(){
  const f = form, cats = ['Gorengan','Camilan','Lauk / Side dish','Frozen food','Lainnya'];
  $('#v-form').innerHTML = `<h1>${f.id ? 'Edit resep' : 'Buat resep sendiri'}</h1>
  <div class="card"><div class="fld"><label>Nama produk<input id="f-name" value="${esc(f.name)}" placeholder="mis. Kentang spiral"></label></div>
   <div class="fld"><label>Kategori<select id="f-cat">${cats.map(c => `<option ${c === f.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
   <div class="fld"><label>Hasil per batch (porsi/kemasan)<input id="f-yield" type="number" inputmode="decimal" min="0" step="any" value="${esc(f.yieldPer)}"></label></div>
   <div class="fld"><label>Deskripsi (opsional)<textarea id="f-desc">${esc(f.desc)}</textarea></label></div>
   <div class="fld"><label>Foto produk (opsional)<input id="f-img" type="file" accept="image/*"></label>${f.img ? `<div class="art" style="height:90px;margin-top:8px;border-radius:12px;background:url(${f.img}) center/cover"></div>` : ''}</div></div>
  <h2>Bahan baku</h2><div class="card" id="f-ings"></div>
  <div class="row"><button class="btn sage" style="flex:1" data-act="saverecipe">${ico('save')} Simpan resep</button><button class="btn ghost" data-act="go" data-v="recipes">Batal</button></div>`;
  editor($('#f-ings'), f.ings, () => {});
  $('#f-img').onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, 480 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); form.img = cv.toDataURL('image/jpeg', .7); readForm(); renderForm(); }; im.src = rd.result; };
    rd.readAsDataURL(file);
  };
}
function readForm(){ form.name = $('#f-name').value; form.cat = $('#f-cat').value; form.yieldPer = $('#f-yield').value; form.desc = $('#f-desc').value; }
function saveRecipe(){
  readForm();
  if (!form.name.trim()) return toast('Nama produk wajib diisi.');
  if (num(form.yieldPer) <= 0) return toast('Hasil per batch harus lebih dari 0.');
  const ings = form.ings.filter(g => g.name.trim());
  if (!ings.length) return toast('Tambahkan minimal satu bahan bernama.');
  if (ings.some(g => ingCost(g).err)) return toast('Periksa bahan: ada satuan/nilai yang belum valid.');
  const list = customs(), rec = {...form, name:form.name.trim(), ings, yieldPer:num(form.yieldPer), id:form.id || 'c' + Date.now()};
  const i = list.findIndex(r => r.id === rec.id);
  i >= 0 ? list[i] = rec : list.unshift(rec);
  if (save(K.r, list)) { toast('Resep disimpan.'); go('recipes'); }
}

/* ===== RIWAYAT ===== */
function renderHistory(){
  const h = load(K.h, []);
  $('#v-history').innerHTML = `<h1>Riwayat</h1><p class="mute">Setiap catatan menyimpan harga saat dihitung, jadi tidak berubah walau harga bahan naik.</p>` +
  (h.length ? h.map(x => `<div class="card"><div class="row between"><b>${esc(x.calc.name)}</b><span class="mute">${esc(x.date)}</span></div>
   <div class="line"><span>Produksi</span><b>${x.res.output.toLocaleString('id-ID')} porsi</b></div><div class="line"><span>Total biaya</span><b>${rp(x.res.total)}</b></div>
   <div class="line"><span>HPP / unit</span><b>${rp(x.res.hpp)}</b></div><div class="line"><span>Harga jual</span><b>${rp(x.res.price)}</b></div><div class="line"><span>Estimasi untung</span><b>${rp(x.res.profitTotal)}</b></div>
   <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-act="histview" data-id="${x.id}">Detail</button><button class="btn sm" data-act="histredo" data-id="${x.id}">Hitung ulang</button><button class="btn danger sm" data-act="histdel" data-id="${x.id}">Hapus</button></div></div>`).join('')
  : `<div class="card mute" style="margin-top:14px">Belum ada riwayat. Tekan "Simpan ke riwayat" di kalkulator.</div>`);
}
function histDetail(x){
  const L = (a,b) => `<div class="line"><span>${a}</span><b>${b}</b></div>`;
  const rows = x.calc.ings.map((g,i) => L(`${esc(g.name || 'Bahan')} <span class="mute">${esc(g.qty)} ${UNITS[g.unit].l} (beli ${esc(g.buyQty)} ${UNITS[g.buyUnit].l} = ${rp(num(g.price))})</span>`, rp(x.res.rows[i].v * num(x.calc.batch)))).join('');
  const ex = Object.entries(EXTRAS).filter(([k]) => num(x.calc.extras[k]) > 0).map(([k,l]) => L(l, rp(num(x.calc.extras[k]) * num(x.calc.batch)))).join('');
  openSheet(`<h3>${esc(x.calc.name)}</h3><p class="mute">${esc(x.date)} · ${num(x.calc.batch)} batch</p><h2>Bahan</h2>${rows}<h2>Biaya tambahan</h2>${ex || '<p class="mute">Tidak ada.</p>'}<h2>Hasil</h2>
   ${L('Total biaya produksi', rp(x.res.total))}${L('HPP per unit', rp(x.res.hpp))}${L('Harga jual', rp(x.res.price))}${L('Profit margin', x.res.margin.toFixed(1).replace('.', ',') + '%')}
   <button class="btn ghost block" style="margin-top:14px" data-act="close">Tutup</button>`);
}

/* ===== AKSI ===== */
document.addEventListener('click', async e => {
  if (e.target === $('#sheet')) return closeSheet();
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.dataset.id, a = b.dataset.act, h = load(K.h, []);
  if (a === 'go') go(b.dataset.v);
  else if (a === 'close') closeSheet();
  else if (a === 'calc') { const r = id && findRecipe(id); openCalc(r ? newCalc(r) : (view === 'calc' ? calcState : null)); }
  else if (a === 'newrecipe') { form = {id:null, name:'', cat:'Gorengan', desc:'', img:'', yieldPer:'', ings:[blank()]}; go('form'); }
  else if (a === 'editrecipe') { form = clone(findRecipe(id)); go('form'); }
  else if (a === 'saverecipe') saveRecipe();
  else if (a === 'viewrecipe') {
    const r = findRecipe(id); closeSheet();
    openSheet(`<h3>${esc(r.name)}</h3><p class="mute">${esc(r.cat)} · hasil ${r.yieldPer} porsi/batch</p><p>${esc(r.desc)}</p><h2>Bahan</h2>${r.ings.map(g => `<div class="line"><span>${esc(g.name)}</span><b>${esc(g.qty)} ${UNITS[g.unit].l}</b></div>`).join('')}
     <div class="row" style="margin-top:14px"><button class="btn" data-act="calc" data-id="${r.id}">Hitung HPP</button><button class="btn ghost" data-act="close">Tutup</button></div>`);
  }
  else if (a === 'delrecipe') { if (await confirmBox('Hapus resep ini?')) { save(K.r, customs().filter(r => r.id !== id)); toast('Resep dihapus.'); renderRecipes(); icons(); } }
  else if (a === 'savehist') {
    const c = calcState, r = compute(c);
    if (!c.name.trim()) return toast('Isi nama produk dulu.');
    if (r.output <= 0) return toast('Jumlah batch dan hasil harus lebih dari 0.');
    if (r.errs) return toast('Perbaiki bahan yang belum valid.');
    h.unshift({id:'h' + Date.now(), date:new Date().toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}), calc:clone(c), res:r});
    if (save(K.h, h)) toast('Tersimpan di riwayat.');
  }
  else if (a === 'resetcalc') { if (await confirmBox('Kosongkan semua isian kalkulator?')) { calcState = newCalc(null); renderCalc(); } }
  else if (a === 'histview') { closeSheet(); histDetail(h.find(x => x.id === id)); }
  else if (a === 'histredo') { calcState = clone(h.find(x => x.id === id).calc); go('calc'); toast('Silakan ubah data lalu hitung ulang.'); }
  else if (a === 'histdel') { if (await confirmBox('Hapus catatan riwayat ini?')) { save(K.h, h.filter(x => x.id !== id)); renderHistory(); } }
});
window.addEventListener('load', () => go('home'));
