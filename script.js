/* ============================================
   SIMULADOR CRÉDITO PERSONAL BANAMEX
   Amortización constante + IVA 16%
   Fiel al formato Excel original
   ============================================ */
'use strict';

const IVA = 0.16;

/* ── Formato moneda MXN ─────────────────── */
function fmt(n) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN',
    minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(n);
}
function fmtPct(n) { return n.toFixed(1) + '%'; }
function fmtNum(n) { return n.toFixed(2); }

/* ── Calcular comisión e indicadores ─────── */
function actualizarIndicadores() {
  const monto      = parseFloat(document.getElementById('monto').value) || 0;
  const comPct     = parseFloat(document.getElementById('comision-pct').value) || 0;
  const plazo      = parseInt(document.getElementById('plazo').value) || 12;
  const tasaAnual  = parseFloat(document.getElementById('tasa').value) || 0;

  // Comisión con IVA: porcentaje sobre el monto autorizado, más IVA
  const comisionBase   = monto * (comPct / 100);
  const comisionConIVA = comisionBase * (1 + IVA);

  // Total a financiar = monto autorizado + comisión con IVA
  // (el cliente recibe el monto pero su deuda inicial incluye la comisión)
  const totalFinanciar = monto + comisionConIVA;

  document.getElementById('comision-monto').value  = fmtNum(comisionConIVA);
  document.getElementById('total-financiar').value = fmtNum(totalFinanciar);

  // Pago por mil: pago mensual que generaría un crédito de $1,000
  // Usando el primer pago de amortización constante sobre $1,000
  const tasaMensual = (tasaAnual / 100) / 12;
  const capitalPM   = 1000 / plazo;
  const interesPM   = 1000 * tasaMensual;
  const ivaPM       = interesPM * IVA;
  const ppm         = capitalPM + interesPM + ivaPM;

  document.getElementById('pago-por-mil').value = fmtNum(ppm);
}

/* ── Listeners para actualizar en tiempo real */
['monto', 'tasa', 'comision-pct', 'plazo'].forEach(id => {
  document.getElementById(id).addEventListener('change', actualizarIndicadores);
  document.getElementById(id).addEventListener('input',  actualizarIndicadores);
});
actualizarIndicadores(); // ejecutar al cargar

/* ── Botón COTIZA ────────────────────────── */
document.getElementById('btn-cotizar').addEventListener('click', procesarCotizacion);

/* ── Botón LIMPIAR ───────────────────────── */
document.getElementById('btn-limpiar').addEventListener('click', () => {
  document.getElementById('nombre').value    = '';
  document.getElementById('monto').value     = '';
  document.getElementById('comision-pct').value = '1';
  document.getElementById('plazo').value     = '36';
  document.getElementById('tasa').value      = '25';
  document.getElementById('cat').value       = '';
  actualizarIndicadores();
  document.getElementById('cotizacion-section').style.display = 'none';
  document.querySelector('#tabla-amort tbody').innerHTML = '';
});

/* ── FUNCIÓN PRINCIPAL ───────────────────── */
function procesarCotizacion() {
  const nombre     = document.getElementById('nombre').value.trim() || '—';
  const monto      = parseFloat(document.getElementById('monto').value);
  const comPct     = parseFloat(document.getElementById('comision-pct').value);
  const plazo      = parseInt(document.getElementById('plazo').value);
  const tasaAnual  = parseFloat(document.getElementById('tasa').value);
  const cat        = parseFloat(document.getElementById('cat').value) || 29;

  if (!monto || monto <= 0) { alert('⚠️ Ingresa un monto autorizado válido.'); return; }

  const tasaMensual    = (tasaAnual / 100) / 12;
  const comisionConIVA = monto * (comPct / 100) * (1 + IVA);
  const totalFinanciar = monto + comisionConIVA;
  const ppm            = parseFloat(document.getElementById('pago-por-mil').value);

  // ── Generar tabla de amortización ──────
  const filas   = generarAmortizacion(totalFinanciar, tasaMensual, plazo);

  // ── Llenar cabecera de cotización ──────
  document.getElementById('cot-nombre').textContent   = nombre.toUpperCase();
  document.getElementById('cot-plazo').textContent    = plazo + ' meses';
  document.getElementById('cot-tasa').textContent     = tasaAnual + '% Anual';
  document.getElementById('cot-ppm').textContent      = fmt(ppm);
  document.getElementById('cot-monto').textContent    = fmt(monto);
  document.getElementById('cot-comision').textContent = fmt(comisionConIVA);
  document.getElementById('cot-total').textContent    = fmt(totalFinanciar);
  document.getElementById('cot-cat').textContent      = fmtPct(cat);
  document.getElementById('cot-fecha').textContent    = fechaHoy();

  // ── Renderizar tabla ───────────────────
  renderizarTabla(filas);

  // ── Mostrar sección ────────────────────
  const seccion = document.getElementById('cotizacion-section');
  seccion.style.display = 'block';
  setTimeout(() => seccion.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
}

/* ── AMORTIZACIÓN CONSTANTE ─────────────── */
function generarAmortizacion(totalFinanciar, tasaMensual, plazo) {
  const capitalFijo = totalFinanciar / plazo;
  let saldo         = totalFinanciar;
  const filas       = [];

  for (let mes = 1; mes <= plazo; mes++) {
    const interes     = saldo * tasaMensual;
    const ivaInteres  = interes * IVA;
    const pagoFijo    = capitalFijo;           // Pago Fijo Mensual (capital)
    const pagoTotal   = pagoFijo + interes + ivaInteres;

    saldo -= capitalFijo;
    if (Math.abs(saldo) < 0.005) saldo = 0;

    filas.push({ mes, saldo: saldo + capitalFijo, capital: capitalFijo, interes, ivaInteres, pagoFijo, pagoTotal, saldoFinal: saldo });
  }
  return filas;
}

/* ── RENDERIZAR TABLA ────────────────────── */
function renderizarTabla(filas) {
  const tbody    = document.querySelector('#tabla-amort tbody');
  const fragment = document.createDocumentFragment();
  tbody.innerHTML = '';

  filas.forEach(f => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${f.mes}</td>
      <td>${fmt(f.saldo)}</td>
      <td>${fmt(f.capital)}</td>
      <td>${fmt(f.interes)}</td>
      <td>${fmt(f.pagoFijo)}</td>
      <td>${fmt(f.ivaInteres)}</td>
      <td>${fmt(f.pagoTotal)}</td>
      <td><input type="number" min="0" step="100" placeholder="" aria-label="Prepago mes ${f.mes}"></td>
    `;
    fragment.appendChild(tr);
  });
  tbody.appendChild(fragment);
}

/* ── FECHA HOY ───────────────────────────── */
function fechaHoy() {
  return new Date().toLocaleDateString('es-MX', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

