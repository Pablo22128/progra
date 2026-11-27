(function () {
  'use strict';

  const METODOS_MAT = ['Efectivo', 'Transferencia', 'Tarjeta de débito', 'Tarjeta de crédito', 'Mercado Pago', 'Cheque', 'Cuenta corriente', 'Otro'];
  const KEY = { mat: 'gastosObra.materiales', alb: 'gastosObra.albanil' };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pesos = n => '$ ' + Number(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const hoyISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const nombreMes = ym => { const [y, m] = ym.split('-'); const s = new Date(+y, +m - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const fechaCorta = iso => { const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- Almacenamiento ----------
  function cargar(tipo) { try { return JSON.parse(localStorage.getItem(KEY[tipo])) || []; } catch { return []; } }
  function guardar(tipo, datos) {
    try { localStorage.setItem(KEY[tipo], JSON.stringify(datos)); }
    catch { toast('⚠️ No se pudo guardar en este dispositivo'); }
  }
  const datos = { mat: cargar('mat'), alb: cargar('alb') };
  const filtro = { mat: 'todos', alb: 'todos', res: 'todos' };

  // ---------- Pestañas ----------
  $$('.tab').forEach(b => b.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.toggle('active', x === b));
    $$('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + b.dataset.tab));
    if (b.dataset.tab === 'resumen') renderResumen();
  }));

  // ---------- Formularios ----------
  const forms = { mat: $('#mat-form'), alb: $('#alb-form') };
  forms.mat.metodo.innerHTML = METODOS_MAT.map(m => `<option>${m}</option>`).join('');

  function resetForm(tipo) {
    const f = forms[tipo];
    f.reset();
    f.id.value = '';
    f.fecha.value = hoyISO();
    $('.cancel-edit', f).hidden = true;
    $('button[type=submit]', f).textContent = tipo === 'mat' ? 'Registrar gasto' : 'Registrar pago';
  }

  function setMetodo(tipo, valor) {
    const f = forms[tipo];
    if (tipo === 'mat') f.metodo.value = METODOS_MAT.includes(valor) ? valor : 'Otro';
    else $$('input[name=metodo]', f).forEach(r => { r.checked = r.value === valor; });
  }

  // Interpretar texto → completar formulario
  function aplicarTexto(tipo, texto) {
    if (!texto.trim()) return;
    const r = ParserGastos.interpretar(texto, tipo === 'mat' ? 'materiales' : 'albanil');
    const f = forms[tipo];
    if (r.monto) f.monto.value = r.monto;
    if (r.metodo) setMetodo(tipo, r.metodo);
    if (r.fecha) f.fecha.value = r.fecha;
    if (tipo === 'mat') {
      if (r.descripcion) f.descripcion.value = r.descripcion;
      if (r.proveedor) f.proveedor.value = r.proveedor;
    } else {
      if (r.albanil) f.albanil.value = r.albanil;
      else if (!f.albanil.value && datos.alb.length) f.albanil.value = datos.alb[datos.alb.length - 1].albanil;
      if (r.concepto) f.concepto.value = r.concepto;
    }
    const falta = [];
    if (!f.monto.value) falta.push('monto');
    if (tipo === 'alb' && !f.albanil.value) falta.push('nombre del albañil');
    if (tipo === 'mat' && !r.metodo) falta.push('forma de pago (quedó “' + f.metodo.value + '”)');
    $(`#${tipo}-mic-status`).textContent = falta.length ? '⚠️ Revisá: ' + falta.join(', ') : '✅ Revisá los datos y tocá “Registrar”.';
  }

  ['mat', 'alb'].forEach(tipo => {
    const ta = $(`#${tipo}-texto`);
    let t;
    ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => aplicarTexto(tipo, ta.value), 350); });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); aplicarTexto(tipo, ta.value); forms[tipo].requestSubmit(); }
    });

    forms[tipo].addEventListener('submit', e => {
      e.preventDefault();
      const f = forms[tipo];
      const reg = {
        id: f.id.value || uid(),
        fecha: f.fecha.value,
        monto: Math.round(parseFloat(f.monto.value) * 100) / 100,
        metodo: tipo === 'mat' ? f.metodo.value : ($('input[name=metodo]:checked', f) || {}).value || 'Efectivo',
        texto: ta.value.trim() || undefined
      };
      if (!(reg.monto > 0)) { toast('Ingresá un monto válido'); return; }
      if (tipo === 'mat') { reg.descripcion = f.descripcion.value.trim(); reg.proveedor = f.proveedor.value.trim(); }
      else { reg.albanil = f.albanil.value.trim(); reg.concepto = f.concepto.value.trim(); }

      const lista = datos[tipo];
      const i = lista.findIndex(x => x.id === reg.id);
      if (i >= 0) { reg.creado = lista[i].creado; lista[i] = reg; } else { reg.creado = new Date().toISOString(); lista.push(reg); }
      guardar(tipo, lista);
      toast(i >= 0 ? '✏️ Cambios guardados' : `✅ Registrado: ${pesos(reg.monto)} (${reg.metodo})`);
      ta.value = '';
      $(`#${tipo}-mic-status`).textContent = '';
      resetForm(tipo);
      render(tipo);
    });

    $('.cancel-edit', forms[tipo]).addEventListener('click', () => resetForm(tipo));
    resetForm(tipo);
  });

  // ---------- Dictado por voz ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let reconActivo = null;
  $$('.mic').forEach(btn => {
    const tipo = btn.dataset.target;
    const status = $(`#${tipo}-mic-status`);
    const ta = $(`#${tipo}-texto`);
    if (!SR) {
      btn.addEventListener('click', () => {
        status.textContent = 'Tu navegador no permite dictado directo. Usá el micrófono del teclado de tu celular para dictar en el cuadro de texto, o abrí la app en Chrome.';
        ta.focus();
      });
      return;
    }
    btn.addEventListener('click', () => {
      if (reconActivo) { reconActivo.stop(); return; }
      const rec = new SR();
      rec.lang = 'es-AR';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      const base = ta.value ? ta.value.trim() + ' ' : '';
      rec.onstart = () => { reconActivo = rec; btn.classList.add('grabando'); status.textContent = '🔴 Escuchando… hablá ahora'; };
      rec.onresult = ev => {
        let txt = '';
        for (const r of ev.results) txt += r[0].transcript;
        ta.value = base + txt;
        if (ev.results[ev.results.length - 1].isFinal) aplicarTexto(tipo, ta.value);
      };
      rec.onerror = ev => {
        status.textContent = ev.error === 'not-allowed' || ev.error === 'service-not-allowed'
          ? '⚠️ Permití el uso del micrófono para dictar.'
          : ev.error === 'no-speech' ? 'No se escuchó nada. Probá de nuevo.' : '⚠️ Error de dictado: ' + ev.error;
      };
      rec.onend = () => {
        reconActivo = null; btn.classList.remove('grabando');
        if (status.textContent.startsWith('🔴')) status.textContent = '';
        if (ta.value.trim()) aplicarTexto(tipo, ta.value);
      };
      try { rec.start(); } catch (e) { status.textContent = '⚠️ No se pudo iniciar el micrófono'; }
    });
  });

  // ---------- Filtros por mes ----------
  function mesesDisponibles() {
    const set = new Set([...datos.mat, ...datos.alb].map(x => x.fecha.slice(0, 7)));
    return [...set].sort().reverse();
  }
  function renderFiltros() {
    const meses = mesesDisponibles();
    $$('.filtro-mes').forEach(sel => {
      const t = sel.dataset.target;
      if (filtro[t] !== 'todos' && !meses.includes(filtro[t])) filtro[t] = 'todos';
      sel.innerHTML = '<option value="todos">Todos los meses</option>' + meses.map(m => `<option value="${m}">${nombreMes(m)}</option>`).join('');
      sel.value = filtro[t];
    });
  }
  $$('.filtro-mes').forEach(sel => sel.addEventListener('change', () => {
    filtro[sel.dataset.target] = sel.value;
    if (sel.dataset.target === 'res') renderResumen(); else renderLista(sel.dataset.target);
  }));
  const filtrar = (lista, f) => f === 'todos' ? lista : lista.filter(x => x.fecha.startsWith(f));

  // ---------- Listas ----------
  function totalesPorMetodo(lista) {
    const t = {};
    for (const x of lista) t[x.metodo] = (t[x.metodo] || 0) + x.monto;
    return t;
  }
  function htmlTotales(lista) {
    const total = lista.reduce((a, x) => a + x.monto, 0);
    const porM = totalesPorMetodo(lista);
    return `<div class="total-grande"><span>Total</span><strong>${pesos(total)}</strong></div>` +
      `<div class="chips">${Object.entries(porM).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<span class="chip">${esc(m)}: <b>${pesos(v)}</b></span>`).join('')}</div>`;
  }

  function renderLista(tipo) {
    const lista = filtrar(datos[tipo], filtro[tipo]).slice().sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || '').localeCompare(a.creado || ''));
    $(`#${tipo}-totales`).innerHTML = lista.length ? htmlTotales(lista) : '';
    const ul = $(`#${tipo}-lista`);
    if (!lista.length) { ul.innerHTML = `<li class="vacio">Todavía no hay ${tipo === 'mat' ? 'gastos' : 'pagos'} registrados${filtro[tipo] !== 'todos' ? ' en este mes' : ''}.</li>`; return; }
    ul.innerHTML = lista.map(x => {
      const titulo = tipo === 'mat' ? (x.descripcion || 'Materiales') : `${x.albanil}${x.concepto ? ' · ' + x.concepto : ''}`;
      const sub = [fechaCorta(x.fecha), x.metodo, tipo === 'mat' && x.proveedor ? x.proveedor : ''].filter(Boolean).map(esc).join(' · ');
      return `<li data-id="${x.id}">
        <div class="item-main"><div class="item-tit">${esc(titulo)}</div><div class="item-sub">${sub}</div></div>
        <div class="item-monto">${pesos(x.monto)}</div>
        <div class="item-acc"><button class="icon" data-acc="edit" aria-label="Editar">✏️</button><button class="icon" data-acc="del" aria-label="Borrar">🗑️</button></div>
      </li>`;
    }).join('');
  }

  ['mat', 'alb'].forEach(tipo => {
    $(`#${tipo}-lista`).addEventListener('click', e => {
      const b = e.target.closest('button[data-acc]'); if (!b) return;
      const id = b.closest('li').dataset.id;
      const reg = datos[tipo].find(x => x.id === id); if (!reg) return;
      if (b.dataset.acc === 'del') {
        if (!confirm(`¿Borrar este registro de ${pesos(reg.monto)}?`)) return;
        datos[tipo] = datos[tipo].filter(x => x.id !== id);
        guardar(tipo, datos[tipo]); render(tipo); toast('🗑️ Registro borrado');
      } else {
        const f = forms[tipo];
        f.id.value = reg.id; f.fecha.value = reg.fecha; f.monto.value = reg.monto; setMetodo(tipo, reg.metodo);
        if (tipo === 'mat') { f.descripcion.value = reg.descripcion || ''; f.proveedor.value = reg.proveedor || ''; }
        else { f.albanil.value = reg.albanil || ''; f.concepto.value = reg.concepto || ''; }
        $('.cancel-edit', f).hidden = false;
        $('button[type=submit]', f).textContent = 'Guardar cambios';
        f.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  });

  function renderAlbaniles() {
    const nombres = [...new Set(datos.alb.map(x => x.albanil).filter(Boolean))];
    $('#albaniles').innerHTML = nombres.map(n => `<option value="${esc(n)}">`).join('');
  }

  // ---------- Resumen ----------
  function renderResumen() {
    const mat = filtrar(datos.mat, filtro.res), alb = filtrar(datos.alb, filtro.res);
    const tm = mat.reduce((a, x) => a + x.monto, 0), ta = alb.reduce((a, x) => a + x.monto, 0);
    const porMetodo = totalesPorMetodo([...mat, ...alb]);
    const porAlb = {};
    for (const x of alb) porAlb[x.albanil] = (porAlb[x.albanil] || 0) + x.monto;
    const porProv = {};
    for (const x of mat) if (x.proveedor) porProv[x.proveedor] = (porProv[x.proveedor] || 0) + x.monto;
    const filas = obj => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${pesos(v)}</td></tr>`).join('');
    $('#resumen').innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>🧱 Materiales</span><strong>${pesos(tm)}</strong><small>${mat.length} gastos</small></div>
        <div class="kpi"><span>👷 Albañil</span><strong>${pesos(ta)}</strong><small>${alb.length} pagos</small></div>
        <div class="kpi total"><span>Total obra</span><strong>${pesos(tm + ta)}</strong></div>
      </div>
      ${Object.keys(porMetodo).length ? `<h3>Por forma de pago</h3><table>${filas(porMetodo)}</table>` : ''}
      ${Object.keys(porAlb).length ? `<h3>Por albañil</h3><table>${filas(porAlb)}</table>` : ''}
      ${Object.keys(porProv).length ? `<h3>Por proveedor</h3><table>${filas(porProv)}</table>` : ''}
      ${!mat.length && !alb.length ? '<p class="vacio">Sin registros.</p>' : ''}`;
  }

  function render(tipo) {
    renderFiltros();
    if (tipo) renderLista(tipo); else { renderLista('mat'); renderLista('alb'); }
    renderAlbaniles();
    if ($('#tab-resumen').classList.contains('active')) renderResumen();
  }

  // ---------- Exportar / importar ----------
  function descargar(nombre, contenido, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenido], { type: mime }));
    a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const csvCelda = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function csv(cols, filas) {
    return '﻿' + [cols.map(c => c[0]).join(';'), ...filas.map(f => cols.map(c => csvCelda(c[1](f))).join(';'))].join('\n');
  }
  const montoCSV = x => String(x.monto).replace('.', ',');
  $('#exp-csv-mat').addEventListener('click', () => descargar(`materiales_${hoyISO()}.csv`,
    csv([['Fecha', x => fechaCorta(x.fecha)], ['Descripción', x => x.descripcion], ['Proveedor', x => x.proveedor], ['Forma de pago', x => x.metodo], ['Monto', montoCSV]],
      datos.mat.slice().sort((a, b) => a.fecha.localeCompare(b.fecha))), 'text/csv;charset=utf-8'));
  $('#exp-csv-alb').addEventListener('click', () => descargar(`albanil_${hoyISO()}.csv`,
    csv([['Fecha', x => fechaCorta(x.fecha)], ['Albañil', x => x.albanil], ['Concepto', x => x.concepto], ['Forma de pago', x => x.metodo], ['Monto', montoCSV]],
      datos.alb.slice().sort((a, b) => a.fecha.localeCompare(b.fecha))), 'text/csv;charset=utf-8'));
  $('#exp-json').addEventListener('click', () => descargar(`gastos-obra-backup_${hoyISO()}.json`,
    JSON.stringify({ app: 'gastos-obra', version: 1, materiales: datos.mat, albanil: datos.alb }, null, 2), 'application/json'));
  $('#imp-json').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const j = JSON.parse(await file.text());
      if (!Array.isArray(j.materiales) || !Array.isArray(j.albanil)) throw new Error('formato');
      if (!confirm(`La copia tiene ${j.materiales.length} gastos de materiales y ${j.albanil.length} pagos al albañil. ¿Reemplazar los datos actuales?`)) return;
      datos.mat = j.materiales; datos.alb = j.albanil;
      guardar('mat', datos.mat); guardar('alb', datos.alb); render(); renderResumen();
      toast('✅ Copia restaurada');
    } catch { toast('⚠️ El archivo no es una copia válida'); }
    finally { e.target.value = ''; }
  });

  // ---------- Toast ----------
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }

  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
