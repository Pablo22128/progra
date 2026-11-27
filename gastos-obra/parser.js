/* Interpreta un texto libre (escrito o dictado) y extrae monto, forma de pago,
   fecha, proveedor y descripción. Funciona en el navegador y en Node (tests). */
(function (global) {
  const UNIDADES = {
    cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7,
    ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
    dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
    veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24,
    veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
    treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
    cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300,
    cuatrocientos: 400, cuatrocientas: 400, quinientos: 500, quinientas: 500,
    seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700,
    ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
    medio: 0.5, media: 0.5
  };

  const METODOS = [
    { valor: 'Transferencia', re: /\b(transferencia|transferi|transfer[ií]|por transf|transf\b|cbu|alias)/ },
    { valor: 'Mercado Pago', re: /\b(mercado ?pago|mp\b|qr\b)/ },
    { valor: 'Tarjeta de débito', re: /\b(tarjeta de debito|debito)\b/ },
    { valor: 'Tarjeta de crédito', re: /\b(tarjeta de credito|credito|en cuotas|cuotas)\b/ },
    { valor: 'Tarjeta de crédito', re: /\btarjeta\b/ },
    { valor: 'Cheque', re: /\b(cheque|echeq|e-cheq)\b/ },
    { valor: 'Cuenta corriente', re: /\b(cuenta corriente|a cuenta|fiado)\b/ },
    { valor: 'Efectivo', re: /\b(efectivo|cash|en mano|billete|contado)\b/ }
  ];

  const sinAcentos = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

  /** Convierte "85.000", "85,5", "1.250.000,50" a número. */
  function numeroDesdeTexto(raw) {
    let s = raw.trim();
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    else s = s.replace(',', '.');
    return parseFloat(s);
  }

  /** Convierte una secuencia de palabras numéricas en número ("ochenta y cinco mil"). */
  function palabrasANumero(tokens) {
    let total = 0, actual = 0, usado = false;
    for (const t of tokens) {
      if (t === 'y') continue;
      if (/^\d+([.,]\d+)?$/.test(t)) { actual += numeroDesdeTexto(t); usado = true; continue; }
      if (t in UNIDADES) {
        if ((t === 'medio' || t === 'media') && (total || actual)) {
          // "un millón y medio" se maneja en el multiplicador
          actual += 0.5; usado = true; continue;
        }
        actual += UNIDADES[t]; usado = true; continue;
      }
      if (t === 'mil') { total += (actual || 1) * 1000; actual = 0; usado = true; continue; }
      if (t === 'millon' || t === 'millones' || t === 'palo' || t === 'palos') {
        total += (actual || 1) * 1e6; actual = 0; usado = true; continue;
      }
      return null;
    }
    return usado ? total + actual : null;
  }

  const ES_NUM_PALABRA = t => t in UNIDADES || t === 'y' || t === 'mil' || t === 'millon' ||
    t === 'millones' || /^\d+([.,]\d+)?$/.test(t);

  /**
   * Busca el monto. Prioriza: "$ 85.000", "85 mil", "85k", número precedido de
   * "por/pague/total/monto", y si no, el número más grande del texto.
   */
  function extraerMonto(textoNorm) {
    const candidatos = [];

    // $ 85.000 / $85000 / 85.000 pesos
    const reSigno = /\$\s*(\d[\d.,]*)(\s*(mil|k|millones|millon|palos?|lucas?))?/g;
    let m;
    while ((m = reSigno.exec(textoNorm))) {
      let n = numeroDesdeTexto(m[1]);
      n = aplicarSufijo(n, m[3]);
      candidatos.push({ n, peso: 3, ini: m.index, fin: m.index + m[0].length });
    }

    // 85 mil / 85k / 1,5 millones / 20 lucas
    const reSuf = /(\d[\d.,]*)\s*(mil|k|millones|millon|palos?|lucas?)\b/g;
    while ((m = reSuf.exec(textoNorm))) {
      const n = aplicarSufijo(numeroDesdeTexto(m[1]), m[2]);
      candidatos.push({ n, peso: 2, ini: m.index, fin: m.index + m[0].length });
    }

    // número seguido de "pesos"
    const rePesos = /(\d[\d.,]*)\s*(pesos|mangos|\$)/g;
    while ((m = rePesos.exec(textoNorm))) {
      candidatos.push({ n: numeroDesdeTexto(m[1]), peso: 3, ini: m.index, fin: m.index + m[0].length });
    }

    // Números en palabras ("ochenta y cinco mil", "150 mil", "un millón")
    const tokens = [];
    const reTok = /[a-z0-9.,]+/g;
    while ((m = reTok.exec(textoNorm))) tokens.push({ t: m[0].replace(/[.,]$/, ''), ini: m.index, fin: m.index + m[0].length });
    for (let i = 0; i < tokens.length; i++) {
      if (!ES_NUM_PALABRA(tokens[i].t) || tokens[i].t === 'y') continue;
      let j = i;
      while (j + 1 < tokens.length && ES_NUM_PALABRA(tokens[j + 1].t)) j++;
      // permitir "y medio" al final
      if (j + 2 < tokens.length && tokens[j + 1].t === 'y' && /^medi[oa]$/.test(tokens[j + 2].t)) j += 2;
      let seq = tokens.slice(i, j + 1).map(x => x.t);
      while (seq.length && seq[seq.length - 1] === 'y') { seq.pop(); j--; }
      const n = palabrasANumero(seq);
      if (n != null && seq.some(x => !/^\d/.test(x) || seq.length > 1)) {
        candidatos.push({ n, peso: n >= 1000 ? 2 : 1, ini: tokens[i].ini, fin: tokens[j].fin });
      }
      i = j;
    }

    // Números sueltos
    const reNum = /\b\d[\d.,]*\b/g;
    while ((m = reNum.exec(textoNorm))) {
      const n = numeroDesdeTexto(m[0]);
      const antes = textoNorm.slice(Math.max(0, m.index - 14), m.index);
      const peso = /(por|pague|pagu[eé]|total|monto|salio|costo|son|de)\s*$/.test(antes) ? 1.5 : 0.5;
      candidatos.push({ n, peso, ini: m.index, fin: m.index + m[0].length });
    }

    const validos = candidatos.filter(c => isFinite(c.n) && c.n > 0);
    if (!validos.length) return null;
    // Cantidad seguida de unidad ("10 bolsas") no es monto
    const UNIDADES_MAT = /^\s*(bolsas?|bolsones?|kg|kilos?|metros?|m2|m3|mts?|unidades?|u\b|ladrillos?|bloques?|chapas?|varillas?|hierros?|caños?|canos?|latas?|litros?|lts?|baldes?|rollos?|tablas?|tirantes?|placas?|cajas?|pallets?|palets?|viajes?|camiones?|toneladas?|tn\b|dias?|jornales?|horas?|x\b)/;
    const filtrados = validos.filter(c => !(c.peso < 2 && UNIDADES_MAT.test(textoNorm.slice(c.fin))));
    const pool = filtrados.length ? filtrados : validos;
    pool.sort((a, b) => b.peso - a.peso || b.n - a.n);
    return pool[0];
  }

  function aplicarSufijo(n, suf) {
    if (!suf) return n;
    if (/^(mil|k|lucas?)$/.test(suf)) return n * 1000;
    if (/^(millon|millones|palos?)$/.test(suf)) return n * 1e6;
    return n;
  }

  function extraerMetodo(textoNorm) {
    for (const met of METODOS) if (met.re.test(textoNorm)) return met.valor;
    return null;
  }

  function extraerFecha(textoNorm, hoy) {
    const d = new Date(hoy || Date.now());
    if (/\banteayer\b/.test(textoNorm)) d.setDate(d.getDate() - 2);
    else if (/\bayer\b/.test(textoNorm)) d.setDate(d.getDate() - 1);
    else {
      const m = textoNorm.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
      if (m) {
        const dia = +m[1], mes = +m[2] - 1;
        let anio = m[3] ? +m[3] : d.getFullYear();
        if (anio < 100) anio += 2000;
        if (dia >= 1 && dia <= 31 && mes >= 0 && mes <= 11) return fechaISO(new Date(anio, mes, dia));
      }
    }
    return fechaISO(d);
  }

  function fechaISO(d) {
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function extraerProveedor(textoOriginal) {
    const m = textoOriginal.match(/\b(?:en|del|de la|al|a la)\s+((?:corral[oó]n|ferreter[ií]a|pinturer[ií]a|sanitarios|maderera|hierros|casa|distribuidora|el|la|los)\s+[^,.;\n]+?)(?=\s+(?:en efectivo|por transferencia|con|por|a|pagado|pague|\$|\d)|[,.;\n]|$)/i);
    if (!m) return '';
    return capitalizar(m[1].trim());
  }

  function extraerAlbanil(textoOriginal) {
    const m = textoOriginal.match(/\b(?:a|al albañil|albañil|para)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)/);
    if (m) return m[1];
    const m2 = textoOriginal.match(/\b(?:a|para)\s+([a-záéíóúñ]{3,})\b(?!\s+(?:cuenta|la|el))/i);
    if (m2 && !/^(cuenta|semana|transferencia|efectivo|mano|traves)$/i.test(m2[1])) return capitalizar(m2[1]);
    return '';
  }

  function extraerConcepto(textoNorm) {
    if (/\badelanto\b/.test(textoNorm)) return 'Adelanto';
    if (/\bsaldo\b/.test(textoNorm)) return 'Saldo final';
    if (/\bsemana|semanal\b/.test(textoNorm)) return 'Pago semanal';
    if (/\bjornal|dias?\b/.test(textoNorm)) return 'Jornales';
    if (/\bquincena\b/.test(textoNorm)) return 'Quincena';
    return '';
  }

  /** Limpia la descripción quitando monto, forma de pago, fecha y proveedor. */
  function limpiarDescripcion(texto, quitar) {
    let s = ' ' + texto + ' ';
    for (const q of quitar) if (q) s = s.replace(q, ' ');
    s = s
      .replace(/(?<![\p{L}\d])((en|por|con) )?(efectivo|transferencia|tarjeta( de (debito|débito|credito|crédito))?|d[eé]bito|cr[eé]dito|mercado ?pago|cuotas|cheque)(?![\p{L}\d])/giu, ' ')
      .replace(/(?<![\p{L}\d])(hoy|ayer|anteayer)(?![\p{L}\d])/giu, ' ')
      .replace(/(?<![\p{L}\d])(pagu[eé]|pagado|compr[eé]|gast[eé]|registr[aá]|anot[aá]|sal(i[oó])|cost[oó])(?![\p{L}\d])/giu, ' ')
      .replace(/\s+(por|de|a|en|y|con|un total de|total)\s*$/i, ' ')
      .replace(/^\s*(de|por|en|y|con)\s+/i, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .replace(/[,.;:\s]+$/, '')
      .replace(/^[,.;:\s]+/, '');
    s = s.replace(/\s+(por|de|a|en|y|con|el|la)$/i, '').trim();
    return capitalizar(s);
  }

  function capitalizar(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function interpretar(texto, tipo, hoy) {
    const original = (texto || '').trim();
    const norm = sinAcentos(original.toLowerCase());
    const monto = extraerMonto(norm);
    const metodo = extraerMetodo(norm);
    const fecha = extraerFecha(norm, hoy);
    const res = { monto: monto ? Math.round(monto.n * 100) / 100 : null, metodo, fecha };

    // Fragmento original que corresponde al monto (mismos índices, ya que sinAcentos preserva longitud tras toLowerCase en la mayoría de los casos)
    const fragMonto = monto ? original.slice(monto.ini, monto.fin) : null;
    const fragFecha = (norm.match(/\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/) || [])[0];

    if (tipo === 'albanil') {
      res.albanil = extraerAlbanil(original);
      res.concepto = extraerConcepto(norm);
      if (res.metodo && res.metodo !== 'Transferencia') res.metodo = 'Efectivo';
    } else {
      res.proveedor = extraerProveedor(original);
      const quitarProv = res.proveedor ? new RegExp('\\b(en|del|de la|al|a la)\\s+' + escapar(res.proveedor), 'i') : null;
      res.descripcion = limpiarDescripcion(original, [fragMonto, fragFecha, quitarProv, /\$/g, /\bpesos\b/gi]);
    }
    return res;
  }

  function escapar(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  const api = { interpretar, palabrasANumero, numeroDesdeTexto };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.ParserGastos = api;
})(typeof window !== 'undefined' ? window : globalThis);
