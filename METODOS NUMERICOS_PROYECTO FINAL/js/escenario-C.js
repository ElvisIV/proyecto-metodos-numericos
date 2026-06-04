/**
 * escenario-C.js - Versión robusta (autocrea elementos faltantes)
 */

'use strict';

(function EscenarioC() {
  // DOM Elements
  const casoSelect = document.getElementById('c-caso-select');
  const productoSelect = document.getElementById('c-producto-select');
  const inputDias = document.getElementById('c-input-dias');
  const inputPrecios = document.getElementById('c-input-precios');
  const diaSlider = document.getElementById('c-dia-evaluar-slider');
  const diaValSpan = document.getElementById('c-dia-evaluar-val');
  const metodoSelect = document.getElementById('c-metodo-comparar');
  const btnRun = document.getElementById('c-btn-run');
  const resultsDiv = document.getElementById('c-results');

  const kpiBar = document.getElementById('c-kpi-bar');
  const tableBody = document.getElementById('c-table-body');
  const splinesBody = document.getElementById('c-splines-body');
  const interpretationDiv = document.getElementById('c-interpretation');
  const tablaDiaSpan = document.getElementById('c-tabla-dia');

  let chartMain = null;
  let chartErrors = null;
  let resultadosVisibles = false;

  let ultimaSimulacion = {
    puntos: null, lagrangeFn: null, newtonFn: null, splineEval: null,
    lagrangeVal: 0, newtonVal: 0, splineVal: 0, diaEval: 12, tramos: null
  };

  // PRODUCTOS
  const PRODUCTOS = {
    papa: { nombre: '🥔 Papa', dias: [1,5,10,15,20,30], precios: [8,10,13,16,19,22] },
    arroz: { nombre: '🍚 Arroz', dias: [1,5,10,15,20,30], precios: [10,12,15,20,28,35] },
    carne: { nombre: '🥩 Carne', dias: [1,5,10,15,20,30], precios: [30,35,42,50,55,60] },
    aceite: { nombre: '🫒 Aceite', dias: [1,5,10,15,20,30], precios: [12,14,18,22,28,32] },
    carburante: { nombre: '⛽ Carburante', dias: [1,5,10,15,20,30], precios: [4,4.5,5.2,6,7.2,8.5] },
    personalizado: { nombre: '✏️ Personalizado', dias: [1,5,10,15,20,30], precios: [8,10,13,16,19,22] }
  };

  const CASOS = {
    ideal: { label: '📊 Caso Ideal', descripcion: 'Tendencia suavemente creciente, datos consistentes.' },
    estres: { label: '⚠️ Caso de Estrés', descripcion: 'Volatilidad alta: picos de demanda y bloqueos logísticos.' },
    mal: { label: '💀 Caso Mal Condicionado', descripcion: 'Datos casi singulares, oscilaciones extremas (Fenómeno de Runge).' }
  };

  function aplicarCaso(dias, precios, casoKey) {
    if (casoKey === 'ideal') return { dias: [...dias], precios: [...precios] };
    if (casoKey === 'estres') {
      return {
        dias: [1,4,8,12,18,25,30],
        precios: [precios[0], precios[0]*1.5, precios[1]*0.9, precios[2]*1.3, precios[3]*0.85, precios[4]*1.6, precios[5]*0.95]
      };
    }
    return {
      dias: [1,6,7,8,9,14,20,28],
      precios: [precios[0], precios[0]*1.9, precios[0]*1.1, precios[1]*2.0, precios[1]*1.2, precios[2]*2.5, precios[3]*0.7, precios[4]*1.4]
    };
  }

  // ==================== ALGORITMOS ====================
  function lagrange(x, puntos) {
    let res = 0;
    for (let i = 0; i < puntos.length; i++) {
      let term = puntos[i].y;
      for (let j = 0; j < puntos.length; j++) if (j !== i) term *= (x - puntos[j].x) / (puntos[i].x - puntos[j].x);
      res += term;
    }
    return res;
  }

  function diferenciasDivididas(puntos) {
    const n = puntos.length, tabla = [];
    for (let i = 0; i < n; i++) tabla.push([puntos[i].y]);
    for (let j = 1; j < n; j++)
      for (let i = 0; i < n - j; i++)
        tabla[i][j] = (tabla[i+1][j-1] - tabla[i][j-1]) / (puntos[i+j].x - puntos[i].x);
    return tabla[0];
  }

  function newtonEval(x, puntos, coef) {
    let res = coef[0], prod = 1;
    for (let i = 1; i < coef.length; i++) { prod *= (x - puntos[i-1].x); res += coef[i] * prod; }
    return res;
  }

  function splinesCubicosNaturales(puntos) {
    const n = puntos.length;
    const h = [], alpha = [];
    for (let i = 0; i < n-1; i++) { h[i] = puntos[i+1].x - puntos[i].x; alpha[i] = (3 / h[i]) * (puntos[i+1].y - puntos[i].y); }
    const l = new Array(n).fill(1), mu = new Array(n).fill(0), z = new Array(n).fill(0);
    for (let i = 1; i < n-1; i++) {
      l[i] = 2 * (puntos[i+1].x - puntos[i-1].x) - h[i-1] * mu[i-1];
      mu[i] = h[i] / l[i];
      z[i] = (alpha[i] - h[i-1] * z[i-1]) / l[i];
    }
    const c = new Array(n).fill(0), b = new Array(n).fill(0), d = new Array(n).fill(0);
    for (let j = n-2; j >= 0; j--) {
      c[j] = z[j] - mu[j] * c[j+1];
      b[j] = (puntos[j+1].y - puntos[j].y) / h[j] - h[j] * (c[j+1] + 2 * c[j]) / 3;
      d[j] = (c[j+1] - c[j]) / (3 * h[j]);
    }
    const tramos = [];
    for (let i = 0; i < n-1; i++) tramos.push({ x0: puntos[i].x, x1: puntos[i+1].x, a: puntos[i].y, b: b[i], c: c[i], d: d[i] });
    const evaluar = (x) => {
      if (x < puntos[0].x) x = puntos[0].x;
      if (x > puntos[n-1].x) x = puntos[n-1].x;
      for (let i = 0; i < n-1; i++)
        if (x >= tramos[i].x0 && x <= tramos[i].x1) { const dx = x - tramos[i].x0; return tramos[i].a + tramos[i].b * dx + tramos[i].c * dx * dx + tramos[i].d * dx * dx * dx; }
      return puntos[n-1].y;
    };
    return { tramos, evaluar };
  }

  // ==================== RENDERIZADO ====================
  function actualizarPorSelector() {
    if (!ultimaSimulacion.puntos || !resultadosVisibles) return;
    const metodo = metodoSelect.value;
    const valor = metodo === 'lagrange' ? ultimaSimulacion.lagrangeVal : metodo === 'newton' ? ultimaSimulacion.newtonVal : ultimaSimulacion.splineVal;
    const metodoNombre = metodo === 'lagrange' ? 'Lagrange' : metodo === 'newton' ? 'Newton' : 'Spline Cúbico';
    const puntos = ultimaSimulacion.puntos;
    const diaEval = ultimaSimulacion.diaEval;
    
    let precioReal = null;
    for (let p of puntos) if (Math.abs(p.x - diaEval) < 0.01) { precioReal = p.y; break; }
    const error = precioReal ? Math.abs(valor - precioReal) : null;
    
    kpiBar.innerHTML = `
      <div class="kpi-card" style="border:2px solid #f59e0b; background:rgba(245,158,11,0.1)">
        <span class="kpi-label">🎯 MÉTODO SELECCIONADO: ${metodoNombre.toUpperCase()}</span>
        <span class="kpi-value" style="font-size:1.8rem;">${valor.toFixed(4)} Bs</span>
        <span class="kpi-sub">Día ${diaEval} ${precioReal ? `| Real: ${precioReal.toFixed(2)} Bs | Error: ${error?.toFixed(4)} Bs` : ''}</span>
      </div>
      <div class="kpi-card"><span class="kpi-label">📊 PUNTOS</span><span class="kpi-value">${puntos.length}</span><span class="kpi-sub">Rango [${puntos[0].x}, ${puntos[puntos.length-1].x}]</span></div>
      <div class="kpi-card"><span class="kpi-label">📉 DISPERSIÓN</span><span class="kpi-value">${(Math.max(...puntos.map(p=>p.y)) - Math.min(...puntos.map(p=>p.y))).toFixed(2)} Bs</span></div>
      <div class="kpi-card"><span class="kpi-label">🔧 CAMBIE MÉTODO</span><span class="kpi-value" style="font-size:0.9rem;">↓ selector ↓</span></div>
    `;
    
    const filas = tableBody.querySelectorAll('tr');
    const metodos = ['lagrange', 'newton', 'spline'];
    filas.forEach((f, i) => {
      if (metodos[i] === metodo) { f.style.backgroundColor = 'rgba(245,158,11,0.2)'; f.style.borderLeft = '4px solid #f59e0b'; }
      else { f.style.backgroundColor = ''; f.style.borderLeft = ''; }
    });
  }

  function renderTablaComparativa(diaEval, lv, nv, sv) {
    tableBody.innerHTML = `
      <tr><td><strong>Lagrange</strong></td><td>${lv.toFixed(4)} Bs</td><td>Polinomio global</td><td>${ultimaSimulacion.puntos.length > 8 ? '⚠️ Puede oscilar' : '✅ Exacto'}</td></tr>
      <tr><td><strong>Newton</strong></td><td>${nv.toFixed(4)} Bs</td><td>Diferencias divididas</td><td>${ultimaSimulacion.puntos.length > 8 ? '⚠️ Puede oscilar' : '✅ Eficiente'}</td></tr>
      <tr><td><strong>Spline Cúbico</strong></td><td>${sv.toFixed(4)} Bs</td><td>Segmentos C²</td><td>✅ Más suave</td></tr>
    `;
    tablaDiaSpan.innerText = diaEval;
  }

  function renderTablaSplines(tramos) {
    if (!tramos || tramos.length === 0) { splinesBody.innerHTML = '<tr><td colspan="5">No hay splines</td></tr>'; return; }
    splinesBody.innerHTML = tramos.map(t => `<tr><td>[${t.x0.toFixed(2)}, ${t.x1.toFixed(2)}]</td><td>${t.d.toFixed(6)}</td><td>${t.c.toFixed(6)}</td><td>${t.b.toFixed(6)}</td><td>${t.a.toFixed(4)}</td></tr>`).join('');
  }

  // Función robusta: crea el elemento si no existe
  function obtenerProductosBody() {
    let productosBody = document.getElementById('c-productos-body');
    if (!productosBody && resultsDiv) {
      const newPanel = document.createElement('div');
      newPanel.className = 'panel table-panel';
      newPanel.innerHTML = `
        <h3 class="panel-title">📊 Comparación entre Productos — Incremento de precios</h3>
        <div class="table-scroll">
          <table class="sim-table">
            <thead><tr><th>Producto</th><th>Precio inicial</th><th>Precio final</th><th>Variación absoluta</th><th>Incremento %</th><th>Ranking</th></tr></thead>
            <tbody id="c-productos-body"></tbody>
          </table>
        </div>
      `;
      const interpretationPanel = document.querySelector('#c-results .interpretation-panel');
      if (interpretationPanel) {
        resultsDiv.insertBefore(newPanel, interpretationPanel);
      } else {
        resultsDiv.appendChild(newPanel);
      }
      productosBody = document.getElementById('c-productos-body');
    }
    return productosBody;
  }

  function renderTablaProductos(productoActual) {
    const productosBody = obtenerProductosBody();
    if (!productosBody) return null;

    const items = ['papa', 'arroz', 'carne', 'aceite', 'carburante'];
    const results = items.map(k => {
      const p = PRODUCTOS[k];
      const inc = ((p.precios[p.precios.length-1] - p.precios[0]) / p.precios[0] * 100).toFixed(1);
      return { key: k, nombre: p.nombre, inicial: p.precios[0], final: p.precios[p.precios.length-1], inc, esActual: k === productoActual };
    });
    results.sort((a,b) => parseFloat(b.inc) - parseFloat(a.inc));
    const mayor = results[0];
    productosBody.innerHTML = results.map(r => `
      <tr>
        <td>${r.nombre} ${r.esActual ? '✅' : ''}</td>
        <td>${r.inicial.toFixed(2)} Bs</td>
        <td>${r.final.toFixed(2)} Bs</td>
        <td>${(r.final - r.inicial).toFixed(2)} Bs</td>
        <td style="font-weight:bold; ${parseFloat(r.inc) > 50 ? 'color:#ef4444' : 'color:#34d399'}">${r.inc}%</td>
        <td>${r.key === mayor.key ? '🏆 MAYOR' : '-'}</td>
      </tr>
    `).join('');
    return mayor;
  }

  function renderGraficos(puntos, lf, nf, sf) {
    const canvasMain = document.getElementById('c-chart-main');
    const canvasErrors = document.getElementById('c-chart-errors');
    if (!canvasMain || !canvasErrors) {
      console.error('No se encontraron los canvas para los gráficos');
      return;
    }

    if (chartMain) { try { chartMain.destroy(); } catch(e) {} chartMain = null; }
    if (chartErrors) { try { chartErrors.destroy(); } catch(e) {} chartErrors = null; }

    const xMin = puntos[0].x, xMax = puntos[puntos.length-1].x;
    const step = (xMax - xMin) / 100;
    const xs = [], ls = [], ns = [], ss = [];
    for (let x = xMin; x <= xMax + 1e-8; x += step) {
      xs.push(x.toFixed(2));
      ls.push(lf(x));
      ns.push(nf(x));
      ss.push(sf(x));
    }
    if (parseFloat(xs[xs.length-1]) !== xMax) {
      xs.push(xMax.toFixed(2));
      ls.push(lf(xMax));
      ns.push(nf(xMax));
      ss.push(sf(xMax));
    }

    try {
      chartMain = new Chart(canvasMain, {
        type: 'line',
        data: {
          labels: xs,
          datasets: [
            { label: 'Lagrange', data: ls, borderColor: '#f59e0b', borderWidth: 1.5, pointRadius: 0, tension: 0.1 },
            { label: 'Newton', data: ns, borderColor: '#10b981', borderWidth: 1.5, pointRadius: 0, tension: 0.1 },
            { label: 'Spline', data: ss, borderColor: '#06b6d4', borderWidth: 2, pointRadius: 0, tension: 0.1 },
            { label: 'Datos', data: puntos.map(p => ({ x: p.x, y: p.y })), type: 'scatter', borderColor: '#ef4444', backgroundColor: '#ef4444', pointRadius: 5, showLine: false }
          ]
        },
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 9 } } } }, scales: { x: { title: { display: true, text: 'Días', color: '#94a3b8' } }, y: { title: { display: true, text: 'Precio (Bs)', color: '#94a3b8' } } } }
      });

      chartErrors = new Chart(canvasErrors, {
        type: 'line',
        data: {
          labels: xs,
          datasets: [
            { label: '|Lagrange - Spline|', data: ls.map((v,i)=>Math.abs(v-ss[i])), borderColor: '#f97316', fill: true, borderWidth: 1.5, tension: 0.1 },
            { label: '|Newton - Spline|', data: ns.map((v,i)=>Math.abs(v-ss[i])), borderColor: '#8b5cf6', fill: true, borderWidth: 1.5, tension: 0.1 }
          ]
        },
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 9 } } } }, scales: { x: { title: { display: true, text: 'Días', color: '#94a3b8' } }, y: { title: { display: true, text: 'Diferencia (Bs)', color: '#94a3b8' } } } }
      });
    } catch(err) {
      console.error('Error al crear los gráficos:', err);
    }
  }

  function renderInterpretacion(casoKey, puntos, lv, nv, sv, diaEval, mayorProducto, productoActual) {
    const caso = CASOS[casoKey];
    const producto = PRODUCTOS[productoActual];
    const rango = (Math.max(...puntos.map(p=>p.y)) - Math.min(...puntos.map(p=>p.y))).toFixed(2);
    const incremento = ((puntos[puntos.length-1].y - puntos[0].y) / puntos[0].y * 100).toFixed(1);
    const diferencia = Math.max(Math.abs(lv - sv), Math.abs(nv - sv)).toFixed(2);
    const tendencia = puntos[puntos.length-1].y > puntos[0].y ? 'creciente' : 'decreciente';
    
    interpretationDiv.innerHTML = `
      <div class="interp-item alert-info">
        <div class="interp-q">📌 CASO SELECCIONADO: ${caso.label}</div>
        <div class="interp-a">${caso.descripcion}</div>
      </div>
      <div class="interp-item">
        <div class="interp-q">📈 ¿CUÁL SERÍA EL PRECIO APROXIMADO EN UN DÍA SIN DATO? (DÍA ${diaEval})</div>
        <div class="interp-a">Según <strong>Spline Cúbico</strong>: ${sv.toFixed(2)} Bs. <strong>Lagrange</strong> estima ${lv.toFixed(2)} Bs y <strong>Newton</strong> ${nv.toFixed(2)} Bs. La diferencia entre métodos es de hasta <strong>${diferencia} Bs</strong>.</div>
      </div>
      <div class="interp-item">
        <div class="interp-q">📊 ¿CÓMO SE COMPORTA LA CURVA DE PRECIOS DURANTE EL MES?</div>
        <div class="interp-a">La tendencia general es <strong>${tendencia}</strong>. El precio varía en un rango de <strong>${rango} Bs</strong>. Los Splines capturan mejor los cambios de pendiente que los polinomios globales.</div>
      </div>
      <div class="interp-item">
        <div class="interp-q">🥔 ¿QUÉ PRODUCTO TUVO MAYOR INCREMENTO?</div>
        <div class="interp-a">De todos los productos analizados, <strong>${mayorProducto.nombre}</strong> tuvo el mayor incremento con <strong>${mayorProducto.inc}%</strong> (de ${mayorProducto.inicial.toFixed(2)} a ${mayorProducto.final.toFixed(2)} Bs).<br>El producto actual (${producto.nombre}) incrementó un <strong>${incremento}%</strong>.</div>
      </div>
      <div class="interp-item">
        <div class="interp-q">🔍 ¿QUÉ TAN CONFIABLE ES LA INTERPOLACIÓN?</div>
        <div class="interp-a">Para datos suaves, los tres métodos funcionan bien, pero Spline ofrece la mejor suavidad. El número de condición del sistema empeora con más puntos: con ${puntos.length} puntos, el error de redondeo puede crecer. Spline es más estable numéricamente.</div>
      </div>
      <div class="interp-item">
        <div class="interp-q">⚠️ ¿QUÉ PASA SI LOS DATOS SON MUY DISPERSOS O HAY OUTLIERS?</div>
        <div class="interp-a">En el caso "${caso.label}", la dispersión es ${rango} Bs. Lagrange y Newton generan oscilaciones artificiales entre puntos. Spline, al ser local, respeta mejor la tendencia sin sobreajustar ruido.</div>
      </div>
      <div class="interp-item alert-success">
        <div class="interp-q">✅ CONCLUSIÓN PARA LA TOMA DE DECISIONES</div>
        <div class="interp-a">Para modelar precios en contextos de crisis con datos dispersos, <strong>se recomienda usar Splines Cúbicos Naturales</strong>. Proporcionan la curva más realista y evitan las oscilaciones peligrosas de los polinomios de grado alto.</div>
      </div>
    `;
  }

  function cargarProducto() {
    const prod = PRODUCTOS[productoSelect.value];
    inputDias.value = prod.dias.join(', ');
    inputPrecios.value = prod.precios.join(', ');
  }

  function ejecutarSimulacion() {
    let dias = inputDias.value.split(',').map(v => parseFloat(v.trim()));
    let precios = inputPrecios.value.split(',').map(v => parseFloat(v.trim()));
    
    if (dias.length !== precios.length || dias.some(isNaN) || precios.some(isNaN)) {
      alert('Error: Datos inválidos');
      return false;
    }
    
    const datos = aplicarCaso(dias, precios, casoSelect.value);
    dias = datos.dias;
    precios = datos.precios;
    const puntos = dias.map((x,i) => ({ x, y: precios[i] })).sort((a,b) => a.x - b.x);
    const diaEval = parseFloat(diaSlider.value);
    diaValSpan.innerText = diaEval;
    
    let lf, nf, sf, tramos;
    try {
      lf = (x) => lagrange(x, puntos);
      const coefNewton = diferenciasDivididas(puntos);
      nf = (x) => newtonEval(x, puntos, coefNewton);
      const splineObj = splinesCubicosNaturales(puntos);
      tramos = splineObj.tramos;
      sf = splineObj.evaluar;
    } catch (err) {
      console.error(err);
      alert('Error en cálculos numéricos');
      return false;
    }
    
    const lv = lf(diaEval), nv = nf(diaEval), sv = sf(diaEval);
    ultimaSimulacion = { puntos, lagrangeFn: lf, newtonFn: nf, splineEval: sf, lagrangeVal: lv, newtonVal: nv, splineVal: sv, diaEval, tramos };
    
    resultsDiv.classList.remove('hidden');
    resultadosVisibles = true;
    
    const mayorProducto = renderTablaProductos(productoSelect.value);
    renderTablaComparativa(diaEval, lv, nv, sv);
    renderTablaSplines(tramos);
    requestAnimationFrame(() => renderGraficos(puntos, lf, nf, sf));
    renderInterpretacion(casoSelect.value, puntos, lv, nv, sv, diaEval, mayorProducto, productoSelect.value);
    actualizarPorSelector();
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  // Eventos
  casoSelect.addEventListener('change', () => { if (resultadosVisibles) ejecutarSimulacion(); });
  productoSelect.addEventListener('change', () => { cargarProducto(); if (resultadosVisibles) ejecutarSimulacion(); });
  diaSlider.addEventListener('input', () => { diaValSpan.innerText = diaSlider.value; });
  metodoSelect.addEventListener('change', () => actualizarPorSelector());
  
  btnRun.addEventListener('click', async () => {
    const originalText = btnRun.innerHTML;
    btnRun.innerHTML = '⏳ Calculando...';
    btnRun.disabled = true;
    try {
      await new Promise(resolve => setTimeout(resolve, 10));
      ejecutarSimulacion();
    } catch (err) {
      console.error('Error inesperado:', err);
      alert('Error inesperado. Consulta la consola (F12).');
    } finally {
      btnRun.innerHTML = originalText;
      btnRun.disabled = false;
    }
  });
  
  cargarProducto();
})();