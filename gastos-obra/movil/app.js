(function () {
  'use strict';
  const METODOS_MAT = ['Efectivo', 'Transferencia', 'Tarjeta de débito', 'Tarjeta de crédito', 'Mercado Pago', 'Cheque', 'Cuenta corriente', 'Otro'];
  const COL = { mat: 'materiales', alb: 'albanil' };
  const $ = id => document.getElementById(id);
  const pesos = n => '$ ' + Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
  const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const nombreMes = ym => { const [y, m] = ym.split('-'); const s = new Date(+y, +m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fechaCorta = iso => { const [y, m, d] = String(iso).split('-'); return `${d}/${m}/${y}`; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const ICON_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  const ICON_STOP = '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  const ICON_EDIT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>';
  const ICON_DEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';

  const datos = { mat: [], alb: [] };
  const cargado = { mat: false, alb: false };
  const filtro = { mat: 'todos', alb: 'todos', res: 'todos' };
  const editando = { mat: null, alb: null };
  let store = null;

  // ---------- Almacenamiento: nube (db) con respaldo local ----------
  const local = {
    leer(t) { try { return JSON.parse(localStorage.getItem('go.' + t)) || []; } catch { return []; } },
    escribir(t) { try { localStorage.setItem('go.' + t, JSON.stringify(datos[t])); } catch { /* sin almacenamiento */ } }
  };

  function usarLocal(motivo) {
    store = {
      async guardar(t, reg) { const i = datos[t].findIndex(x => x.id === reg.id); if (i >= 0) datos[t][i] = reg; else datos[t].push(reg); local.escribir(t); render(); },
      async borrar(t, id) { datos[t] = datos[t].filter(x => x.id !== id); local.escribir(t); render(); }
    };
    ['mat', 'alb'].forEach(t => { datos[t] = local.leer(t); cargado[t] = true; });
    $('sync').textContent = 'Solo en este dispositivo';
    $('aviso').textContent = motivo;
    $('aviso').hidden = false;
    render();
  }

  async function iniciarStore() {
    const db = window.claude ? await window.claude.use('db') : null;
    if (!db) { usarLocal('No se pudo conectar con tu cuenta, así que los datos se guardan solo en este navegador. Abrí la app desde claude.ai con tu sesión iniciada para guardarlos en la nube.'); return; }
    store = {
      guardar: (t, reg) => db.collection(COL[t]).doc(reg.id).set(reg),
      borrar: (t, id) => db.collection(COL[t]).doc(id).delete()
    };
    const timer = setTimeout(() => { $('sync').textContent = 'Sin conexión: puede estar desactualizado'; }, 10000);
    ['mat', 'alb'].forEach(t => {
      db.collection(COL[t]).onSnapshot(snap => {
        datos[t] = snap.docs.map(d => ({ ...d.data(), id: d.id }));
        cargado[t] = true;
        if (!snap.metadata.fromCache) { clearTimeout(timer); $('sync').textContent = 'Guardado en la nube'; }
        render();
      }, err => {
        clearTimeout(timer);
        cargado[t] = true;
        $('sync').textContent = 'Error de conexión';
        $('aviso').textContent = 'No se pudieron leer los registros (' + err.code + '). Recargá la página más tarde.';
        $('aviso').hidden = false;
        render();
      });
    });
  }

  // ---------- Pestañas ----------
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
    ['mat', 'alb', 'res'].forEach(t => { $('panel-' + t).hidden = t !== b.dataset.tab; });
    try { localStorage.setItem('go.tab', b.dataset.tab); } catch { }
    render();
  }));
  try { const t = localStorage.getItem('go.tab'); if (t && $('tab-btn-' + t)) $('tab-btn-' + t).click(); } catch { }

  // ---------- Formularios ----------
  $('mat-metodo').innerHTML = METODOS_MAT.map(m => `<option>${m}</option>`).join('');
  let metodoAlb = 'Efectivo';
  function setMetodo(t, v) {
    if (t === 'mat') $('mat-metodo').value = METODOS_MAT.includes(v) ? v : 'Otro';
    else { metodoAlb = v === 'Transferencia' ? 'Transferencia' : 'Efectivo'; document.querySelectorAll('#alb-metodo button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === metodoAlb))); }
  }
  document.querySelectorAll('#alb-metodo button').forEach(b => b.addEventListener('click', () => setMetodo('alb', b.dataset.v)));

  function status(t, msg, cls) { const el = $(t + '-status'); el.textContent = msg || ''; el.className = 'status' + (cls ? ' ' + cls : ''); }

  function resetForm(t) {
    $(t + '-form').reset();
    $(t + '-fecha').value = hoyISO();
    setMetodo(t, 'Efectivo');
    editando[t] = null;
    $(t + '-cancel').hidden = true;
    $(t + '-submit').textContent = t === 'mat' ? 'Registrar gasto' : 'Registrar pago';
  }

  function aplicarTexto(t) {
    const texto = $(t + '-texto').value;
    if (!texto.trim()) return;
    const r = ParserGastos.interpretar(texto, t === 'mat' ? 'materiales' : 'albanil');
    if (r.monto) $(t + '-monto').value = r.monto;
    if (r.metodo) setMetodo(t, r.metodo);
    if (r.fecha) $(t + '-fecha').value = r.fecha;
    if (t === 'mat') {
      if (r.descripcion) $('mat-descripcion').value = r.descripcion;
      if (r.proveedor) $('mat-proveedor').value = r.proveedor;
    } else {
      if (r.albanil) $('alb-albanil').value = r.albanil;
      else if (!$('alb-albanil').value && datos.alb.length) $('alb-albanil').value = ultimo(datos.alb).albanil || '';
      if (r.concepto) $('alb-concepto').value = r.concepto;
    }
    const falta = [];
    if (!$(t + '-monto').value) falta.push('el monto');
    if (t === 'alb' && !$('alb-albanil').value) falta.push('el nombre');
    if (!r.metodo) falta.push('la forma de pago (quedó ' + (t === 'mat' ? $('mat-metodo').value : metodoAlb) + ')');
    if (falta.length) status(t, 'Revisá ' + falta.join(', ') + '.', 'warn');
    else status(t, 'Revisá los datos y tocá Registrar.', 'good');
  }
  const ultimo = l => l.slice().sort((a, b) => (a.creado || '').localeCompare(b.creado || '')).pop();

  ['mat', 'alb'].forEach(t => {
    const ta = $(t + '-texto');
    let tm;
    ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => aplicarTexto(t), 400); });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); aplicarTexto(t); $(t + '-form').requestSubmit(); } });
    $(t + '-cancel').addEventListener('click', () => resetForm(t));

    $(t + '-form').addEventListener('submit', async e => {
      e.preventDefault();
      if (!store) { status(t, 'Esperá a que termine de conectar.', 'warn'); return; }
      const monto = Math.round(parseFloat($(t + '-monto').value) * 100) / 100;
      if (!(monto > 0)) { status(t, 'Ingresá un monto mayor a cero.', 'warn'); return; }
      const previo = editando[t] ? datos[t].find(x => x.id === editando[t]) : null;
      const reg = {
        id: editando[t] || uid(),
        fecha: $(t + '-fecha').value || hoyISO(),
        monto,
        metodo: t === 'mat' ? $('mat-metodo').value : metodoAlb,
        creado: previo?.creado || new Date().toISOString()
      };
      if (ta.value.trim()) reg.texto = ta.value.trim(); else if (previo?.texto) reg.texto = previo.texto;
      if (t === 'mat') { reg.descripcion = $('mat-descripcion').value.trim(); reg.proveedor = $('mat-proveedor').value.trim(); }
      else { reg.albanil = $('alb-albanil').value.trim(); reg.concepto = $('alb-concepto').value.trim(); }
      const btn = $(t + '-submit'); btn.disabled = true;
      try {
        await store.guardar(t, reg);
        toast(previo ? 'Cambios guardados' : `Registrado: ${pesos(reg.monto)} en ${reg.metodo.toLowerCase()}`);
        ta.value = ''; status(t, ''); resetForm(t);
      } catch (err) {
        status(t, err?.code === 'quota_exceeded' ? 'Se llenó el espacio de la app. Borrá registros viejos.' : 'No se pudo guardar. Revisá la conexión y probá de nuevo.', 'warn');
      } finally { btn.disabled = false; }
    });
    resetForm(t);
  });

  // ---------- Dictado ----------
  document.querySelectorAll('.mic').forEach(b => { b.innerHTML = ICON_MIC; });
  let dict = null, dictTarget = null;
  document.querySelectorAll('.mic').forEach(btn => btn.addEventListener('click', () => {
    const t = btn.dataset.t;
    if (!dict) {
      $(t + '-texto').focus();
      status(t, 'Para dictar acá, tocá el micrófono del teclado del celular y hablá.', '');
      return;
    }
    if (dict.active()) { dict.stop().catch(() => { }); return; }
    dictTarget = t;
    dict.start({ language: 'es' }).catch(err => {
      const msg = {
        not_granted: 'No hay permiso para el micrófono. Usá el micrófono del teclado.',
        dismissed: 'Tocá el micrófono de nuevo y aceptá el permiso.',
        unavailable: 'El dictado no está disponible acá. Usá el micrófono del teclado.',
        rate_limited: 'El micrófono está ocupado. Probá en unos segundos.'
      }[err?.code];
      if (err?.code !== 'stopped') status(t, msg || 'No se pudo usar el micrófono. Probá de nuevo.', 'warn');
      if (err?.code === 'not_granted' || err?.code === 'unavailable') { dict = null; }
    });
  }));

  async function iniciarDictado() {
    const d = window.claude ? await window.claude.use('dictation') : null;
    if (!d) return;
    dict = d;
    let base = '';
    d.onState(({ state, reason }) => {
      const t = dictTarget; if (!t) return;
      const btn = $(t + '-mic');
      const on = state !== 'idle';
      btn.classList.toggle('on', on);
      btn.innerHTML = on ? ICON_STOP : ICON_MIC;
      btn.setAttribute('aria-label', on ? 'Terminar dictado' : 'Dictar por voz');
      if (state === 'starting') base = $(t + '-texto').value;
      if (state === 'listening') status(t, 'Escuchando… hablá y tocá el cuadrado para terminar.', '');
      if (state === 'idle') {
        if (reason === 'unavailable') { dict = null; status(t, 'El dictado no está disponible acá. Usá el micrófono del teclado.', 'warn'); }
        else if (reason === 'upstream_error') status(t, 'Falló el micrófono. Probá de nuevo.', 'warn');
        else if ($(t + '-texto').value.trim()) aplicarTexto(t);
        else if (reason === 'stopped' || reason === 'viewer_stopped') status(t, 'No se escuchó nada. Probá de nuevo.', '');
      }
    });
    d.onPartial(({ text }) => {
      const t = dictTarget; if (!t || !text) return;
      $(t + '-texto').value = (base ? base + ' ' : '') + text.trim();
    });
    d.onFinal(({ text }) => {
      const t = dictTarget; if (!t) return;
      const ta = $(t + '-texto');
      base = (base ? base + ' ' : '') + text.trim();
      ta.value = base;
      aplicarTexto(t);
    });
  }

  // ---------- Render ----------
  const filtrar = (l, f) => f === 'todos' ? l : l.filter(x => String(x.fecha).startsWith(f));
  const ordenar = l => l.slice().sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || (b.creado || '').localeCompare(a.creado || ''));
  function porClave(l, k) { const o = {}; for (const x of l) { const c = x[k] || '—'; o[c] = (o[c] || 0) + (x.monto || 0); } return Object.entries(o).sort((a, b) => b[1] - a[1]); }
  const suma = l => l.reduce((a, x) => a + (x.monto || 0), 0);

  function renderFiltros() {
    const meses = [...new Set([...datos.mat, ...datos.alb].map(x => String(x.fecha).slice(0, 7)))].sort().reverse();
    document.querySelectorAll('.filtro').forEach(sel => {
      const t = sel.dataset.t;
      if (filtro[t] !== 'todos' && !meses.includes(filtro[t])) filtro[t] = 'todos';
      sel.innerHTML = '<option value="todos">Todos los meses</option>' + meses.map(m => `<option value="${m}">${nombreMes(m)}</option>`).join('');
      sel.value = filtro[t];
    });
  }
  document.querySelectorAll('.filtro').forEach(sel => sel.addEventListener('change', () => { filtro[sel.dataset.t] = sel.value; render(); }));

  function renderLista(t) {
    if (!cargado[t]) return;
    const l = ordenar(filtrar(datos[t], filtro[t]));
    $(t + '-totales').innerHTML = l.length ? `<div class="total"><span>Total${filtro[t] !== 'todos' ? ' del mes' : ''}</span><strong>${pesos(suma(l))}</strong></div>
      <div class="chips">${porClave(l, 'metodo').map(([m, v]) => `<span class="chip">${esc(m)}: <b>${pesos(v)}</b></span>`).join('')}</div>` : '';
    const ul = $(t + '-lista');
    if (!l.length) {
      ul.innerHTML = `<li class="vacio">${filtro[t] !== 'todos' ? 'No hay registros en este mes.' : t === 'mat' ? 'Todavía no cargaste gastos. Escribí o dictá el primero arriba.' : 'Todavía no cargaste pagos. Escribí o dictá el primero arriba.'}</li>`;
      return;
    }
    ul.innerHTML = l.map(x => {
      const tit = t === 'mat' ? (x.descripcion || 'Materiales') : `${x.albanil || 'Albañil'}${x.concepto ? ' · ' + x.concepto : ''}`;
      const sub = [fechaCorta(x.fecha), t === 'mat' ? x.proveedor : ''].filter(Boolean).map(esc).join(' · ');
      return `<li data-id="${esc(x.id)}"><div class="it-main"><div class="it-tit">${esc(tit)}</div><div class="it-sub"><span class="met">${esc(x.metodo)}</span> ${sub}</div></div>
        <div class="it-monto">${pesos(x.monto)}</div>
        <button class="ico" data-a="edit" aria-label="Editar">${ICON_EDIT}</button><button class="ico" data-a="del" aria-label="Borrar">${ICON_DEL}</button></li>`;
    }).join('');
  }

  ['mat', 'alb'].forEach(t => $(t + '-lista').addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const id = b.closest('li').dataset.id;
    const reg = datos[t].find(x => x.id === id); if (!reg) return;
    if (b.dataset.a === 'edit') {
      editando[t] = id;
      $(t + '-monto').value = reg.monto; $(t + '-fecha').value = reg.fecha; setMetodo(t, reg.metodo);
      if (t === 'mat') { $('mat-descripcion').value = reg.descripcion || ''; $('mat-proveedor').value = reg.proveedor || ''; }
      else { $('alb-albanil').value = reg.albanil || ''; $('alb-concepto').value = reg.concepto || ''; }
      $(t + '-cancel').hidden = false; $(t + '-submit').textContent = 'Guardar cambios';
      $(t + '-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!b.classList.contains('confirm')) {
      b.classList.add('confirm'); b.textContent = '¿Borrar?';
      setTimeout(() => { if (b.isConnected) { b.classList.remove('confirm'); b.innerHTML = ICON_DEL; } }, 3500);
      return;
    }
    try { await store.borrar(t, id); toast('Registro borrado'); if (editando[t] === id) resetForm(t); }
    catch { toast('No se pudo borrar. Probá de nuevo.'); }
  }));

  function renderResumen() {
    const m = filtrar(datos.mat, filtro.res), a = filtrar(datos.alb, filtro.res);
    const tabla = (titulo, filas) => filas.length ? `<h3>${titulo}</h3><table>${filas.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${pesos(v)}</td></tr>`).join('')}</table>` : '';
    $('resumen').innerHTML = `<div class="kpis">
        <div class="kpi"><span>Materiales</span><strong>${pesos(suma(m))}</strong><small>${m.length} ${m.length === 1 ? 'gasto' : 'gastos'}</small></div>
        <div class="kpi"><span>Albañil</span><strong>${pesos(suma(a))}</strong><small>${a.length} ${a.length === 1 ? 'pago' : 'pagos'}</small></div>
        <div class="kpi all"><span>Total de la obra</span><strong>${pesos(suma(m) + suma(a))}</strong></div></div>
      ${tabla('Por forma de pago', porClave([...m, ...a], 'metodo'))}
      ${tabla('Por albañil', porClave(a, 'albanil'))}
      ${tabla('Por proveedor', porClave(m.filter(x => x.proveedor), 'proveedor'))}`;
  }

  function render() {
    renderFiltros();
    renderLista('mat'); renderLista('alb');
    if (!$('panel-res').hidden) renderResumen();
    $('albaniles').innerHTML = [...new Set(datos.alb.map(x => x.albanil).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('');
    $('proveedores').innerHTML = [...new Set(datos.mat.map(x => x.proveedor).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('');
  }

  // ---------- Exportar ----------
  let downloads = null;
  const celda = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function csv(cols, filas) { return '﻿' + [cols.map(c => c[0]).join(';'), ...filas.map(f => cols.map(c => celda(c[1](f))).join(';'))].join('\n'); }
  const montoCSV = x => String(x.monto).replace('.', ',');
  async function exportar(t) {
    if (!downloads) { toast('Descargar no está disponible en esta app. Abrí la página en el navegador.'); return; }
    const filas = datos[t].slice().sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
    const data = t === 'mat'
      ? csv([['Fecha', x => fechaCorta(x.fecha)], ['Descripción', x => x.descripcion], ['Proveedor', x => x.proveedor], ['Forma de pago', x => x.metodo], ['Monto', montoCSV]], filas)
      : csv([['Fecha', x => fechaCorta(x.fecha)], ['Albañil', x => x.albanil], ['Concepto', x => x.concepto], ['Forma de pago', x => x.metodo], ['Monto', montoCSV]], filas);
    try { await downloads.save({ filename: `${t === 'mat' ? 'materiales' : 'albanil'}_${hoyISO()}.csv`, data }); }
    catch (err) { if (err?.code === 'host_unavailable') toast('Esta app no puede guardar archivos. Abrí la página en el navegador.'); }
  }
  $('exp-mat').addEventListener('click', () => exportar('mat'));
  $('exp-alb').addEventListener('click', () => exportar('alb'));

  // ---------- Toast ----------
  let tt;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2800); }

  render();
  iniciarStore();
  iniciarDictado();
  (async () => { downloads = window.claude ? await window.claude.use('downloads') : null; })();
})();
