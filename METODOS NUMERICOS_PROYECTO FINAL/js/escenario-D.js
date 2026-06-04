/**
 * escenario-D.js
 * Escenario D: Costo Acumulado y Pérdida del Poder Adquisitivo Familiar
 * ANÁLISIS CRÍTICO EN FORMATO DE TARJETAS (como en la foto)
 */

'use strict';

(function EscenarioD() {
  // DOM Elements
  const productoSelect = document.getElementById('d-producto-select');
  const casoSelect = document.getElementById('d-caso-select');
  const metodoSelect = document.getElementById('d-metodo-select');
  const ingresoInput = document.getElementById('d-ingreso-familiar');
  const diasMesInput = document.getElementById('d-dias-mes');
  const inputDias = document.getElementById('d-input-dias');
  const inputPrecios = document.getElementById('d-input-precios');
  const btnRun = document.getElementById('d-btn-run');
  const resultsDiv = document.getElementById('d-results');
  
  const kpiBar = document.getElementById('d-kpi-bar');
  const tableBody = document.getElementById('d-table-body');
  const perdidaBody = document.getElementById('d-perdida-body');
  const productosBody = document.getElementById('d-productos-body');
  const interpretationDiv = document.getElementById('d-interpretation');
  
  let chartArea = null;
  let chartMethods = null;
  
  let ultimaSimulacion = {
    gastoTrapecio: 0,
    gastoSimpson13: 0,
    gastoSimpson38: 0,
    gastoSinInflacion: 0,
    ingreso: 500,
    productoActual: 'papa',
    puntos: null,
    f: null,
    a: 1,
    b: 30,
    diasSimulados: 30
  };

  // PRODUCTOS
  const PRODUCTOS = {
    papa: { nombre: '🥔 Papa', dias: [1,5,10,15,20,30], precios: [8,10,13,16,19,22], color: '#60a5fa' },
    arroz: { nombre: '🍚 Arroz', dias: [1,5,10,15,20,30], precios: [10,12,15,20,28,35], color: '#10b981' },
    carne: { nombre: '🥩 Carne', dias: [1,5,10,15,20,30], precios: [30,35,42,50,55,60], color: '#ef4444' },
    aceite: { nombre: '🫒 Aceite', dias: [1,5,10,15,20,30], precios: [12,14,18,22,28,32], color: '#f59e0b' },
    carburante: { nombre: '⛽ Carburante', dias: [1,5,10,15,20,30], precios: [4,4.5,5.2,6,7.2,8.5], color: '#8b5cf6' }
  };

  const CASOS = {
    ideal: {
      label: '📊 Caso Ideal',
      descripcion: 'Tendencia suavemente creciente, datos consistentes.',
      aplicar: (dias, precios) => ({ dias: [...dias], precios: [...precios] })
    },
    estres: {
      label: '⚠️ Caso de Estrés',
      descripcion: 'Volatilidad alta: picos de demanda y bloqueos logísticos.',
      aplicar: (dias, precios) => ({
        dias: [1,4,8,12,18,25,30],
        precios: [precios[0], precios[0]*1.5, precios[1]*0.9, precios[2]*1.3, precios[3]*0.85, precios[4]*1.6, precios[5]*0.95]
      })
    },
    mal: {
      label: '💀 Caso Mal Condicionado',
      descripcion: 'Datos casi singulares, oscilaciones extremas (Fenómeno de Runge).',
      aplicar: (dias, precios) => ({
        dias: [1,6,7,8,9,14,20,28],
        precios: [precios[0], precios[0]*1.9, precios[0]*1.1, precios[1]*2.0, precios[1]*1.2, precios[2]*2.5, precios[3]*0.7, precios[4]*1.4]
      })
    }
  };

  // SPLINES CÚBICOS
  function splinesCubicosNaturales(puntos) {
    if (!puntos || puntos.length < 2) return () => 0;
    const n = puntos.length;
    const h = [], alpha = [];
    for (let i = 0; i < n-1; i++) {
      h[i] = puntos[i+1].x - puntos[i].x;
      alpha[i] = (3 / h[i]) * (puntos[i+1].y - puntos[i].y);
    }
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
    const evaluar = (x) => {
      if (x <= puntos[0].x) return puntos[0].y;
      if (x >= puntos[n-1].x) return puntos[n-1].y;
      for (let i = 0; i < n-1; i++) {
        if (x >= puntos[i].x && x <= puntos[i+1].x) {
          const dx = x - puntos[i].x;
          return puntos[i].y + b[i] * dx + c[i] * dx * dx + d[i] * dx * dx * dx;
        }
      }
      return puntos[n-1].y;
    };
    return evaluar;
  }

  // MÉTODOS DE INTEGRACIÓN
  function integracionTrapecio(f, a, b, n) {
    const h = (b - a) / n;
    let suma = f(a) + f(b);
    for (let i = 1; i < n; i++) suma += 2 * f(a + i * h);
    return (h / 2) * suma;
  }

  function integracionSimpson13(f, a, b, n) {
    let nPar = n;
    if (nPar % 2 !== 0) nPar++;
    const h = (b - a) / nPar;
    let sumaImpares = 0, sumaPares = 0;
    for (let i = 1; i < nPar; i++) {
      const x = a + i * h;
      if (i % 2 === 0) sumaPares += f(x);
      else sumaImpares += f(x);
    }
    return (h / 3) * (f(a) + f(b) + 4 * sumaImpares + 2 * sumaPares);
  }

  function integracionSimpson38(f, a, b, n) {
    let nMult3 = n;
    while (nMult3 % 3 !== 0) nMult3++;
    const h = (b - a) / nMult3;
    let suma = f(a) + f(b);
    for (let i = 1; i < nMult3; i++) {
      const x = a + i * h;
      if (i % 3 === 0) suma += 2 * f(x);
      else suma += 3 * f(x);
    }
    return (3 * h / 8) * suma;
  }

  // GRÁFICO
  function actualizarGrafico() {
    const ctxArea = document.getElementById('d-chart-area').getContext('2d');
    if (chartArea) chartArea.destroy();
    
    const productoActual = productoSelect.value;
    const producto = PRODUCTOS[productoActual];
    const casoKey = casoSelect.value;
    const caso = CASOS[casoKey];
    const datosBase = { dias: [...producto.dias], precios: [...producto.precios] };
    const datosAplicados = caso.aplicar(datosBase.dias, datosBase.precios);
    const puntos = datosAplicados.dias.map((x, i) => ({ x, y: datosAplicados.precios[i] }));
    const f = splinesCubicosNaturales(puntos);
    
    const xVals = [];
    const yVals = [];
    for (let x = 0; x <= 30; x += 0.5) {
      xVals.push(x);
      yVals.push(f(x));
    }
    
    chartArea = new Chart(ctxArea, {
      type: 'line',
      data: {
        labels: xVals,
        datasets: [
          {
            label: `${producto.nombre} - Precio (Bs)`,
            data: yVals,
            borderColor: producto.color,
            borderWidth: 2.5,
            pointRadius: 0,
            fill: true,
            backgroundColor: `${producto.color}20`,
            tension: 0.1
          },
          {
            label: 'Datos originales',
            data: puntos.map(p => p.y),
            borderColor: producto.color,
            backgroundColor: producto.color,
            pointRadius: 5,
            pointHoverRadius: 7,
            type: 'scatter',
            showLine: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: { callbacks: { label: function(context) { return `${context.dataset.label}: ${context.raw} Bs`; } } },
          legend: { labels: { color: '#e2e8f0', font: { size: 10 } } }
        },
        scales: {
          x: { title: { display: true, text: 'Días', color: '#94a3b8' }, ticks: { color: '#94a3b8', stepSize: 5 }, min: 0, max: 30 },
          y: { title: { display: true, text: 'Precio (Bs)', color: '#94a3b8' }, ticks: { color: '#94a3b8' } }
        }
      }
    });
  }

  // ACTUALIZAR POR SELECTOR DE MÉTODO
  function actualizarPorSelector() {
    if (!ultimaSimulacion.puntos) return;
    
    const metodo = metodoSelect.value;
    let valor = 0;
    let metodoNombre = '';
    
    switch(metodo) {
      case 'trapecio':
        valor = ultimaSimulacion.gastoTrapecio;
        metodoNombre = 'Regla del Trapecio';
        break;
      case 'simpson13':
        valor = ultimaSimulacion.gastoSimpson13;
        metodoNombre = 'Simpson 1/3';
        break;
      case 'simpson38':
        valor = ultimaSimulacion.gastoSimpson38;
        metodoNombre = 'Simpson 3/8';
        break;
    }
    
    const ingreso = ultimaSimulacion.ingreso;
    const porcentajeIngreso = (valor / ingreso * 100).toFixed(1);
    const puedeVivir = valor <= ingreso;
    
    const kpiCards = kpiBar.querySelectorAll('.kpi-card');
    if (kpiCards.length >= 1) {
      const primeraCard = kpiCards[0];
      primeraCard.style.border = '2px solid #60a5fa';
      primeraCard.style.background = 'rgba(96,165,250,0.15)';
      const labelSpan = primeraCard.querySelector('.kpi-label');
      const valueSpan = primeraCard.querySelector('.kpi-value');
      const subSpan = primeraCard.querySelector('.kpi-sub');
      if (labelSpan) labelSpan.innerHTML = `🎯 MÉTODO SELECCIONADO: ${metodoNombre.toUpperCase()}`;
      if (valueSpan) {
        valueSpan.innerHTML = `${valor.toFixed(2)} Bs`;
        valueSpan.style.color = !puedeVivir ? '#ef4444' : '#60a5fa';
      }
      if (subSpan) subSpan.innerHTML = `${porcentajeIngreso}% del ingreso familiar`;
    }
    
    const filas = tableBody.querySelectorAll('tr');
    const metodosOrden = ['trapecio', 'simpson13', 'simpson38'];
    filas.forEach((fila, idx) => {
      if (metodosOrden[idx] === metodo) {
        fila.style.backgroundColor = 'rgba(96,165,250,0.25)';
        fila.style.borderLeft = '4px solid #60a5fa';
        fila.style.fontWeight = 'bold';
      } else {
        fila.style.backgroundColor = '';
        fila.style.borderLeft = '';
        fila.style.fontWeight = 'normal';
      }
    });
  }

  // TABLA DE MÉTODOS (CORREGIDA)
  function renderTablaIntegracion(trapecio, simpson13, simpson38, referencia) {
    const errorTrap = Math.abs(trapecio - referencia).toFixed(4);
    const error13 = Math.abs(simpson13 - referencia).toFixed(4);
    const error38 = Math.abs(simpson38 - referencia).toFixed(4);
    
    tableBody.innerHTML = `
      <tr data-metodo="trapecio">
        <td><strong>📐 Regla del Trapecio</strong></td>
        <td>${trapecio.toFixed(4)} Bs</td>
        <td>${errorTrap} Bs</td>
        <td>${errorTrap < 0.01 ? '✅ Excelente' : errorTrap < 1 ? '✅ Buena' : '⚠️ Aceptable'}</td>
      </tr>
      <tr data-metodo="simpson13">
        <td><strong>📈 Simpson 1/3</strong></td>
        <td>${simpson13.toFixed(4)} Bs</td>
        <td>${error13} Bs</td>
        <td>${error13 < 0.01 ? '✅ Excelente (Recomendado)' : '✅ Muy buena'}</td>
      </tr>
      <tr data-metodo="simpson38">
        <td><strong>📊 Simpson 3/8</strong></td>
        <td>${simpson38.toFixed(4)} Bs</td>
        <td>${error38} Bs</td>
        <td>${error38 < 0.01 ? '✅ Excelente' : '✅ Muy buena'}</td>
      </tr>
    `;
  }

  function renderTablaPerdida(gastoReal, gastoSinInf, ingreso, productoNombre) {
    const perdida = gastoReal - gastoSinInf;
    perdidaBody.innerHTML = `
      <tr><td><strong>Gasto con precios reales (${productoNombre})</strong></td><td>${gastoReal.toFixed(2)} Bs</td><td>${(gastoReal/ingreso*100).toFixed(1)}%</td></tr>
      <tr><td><strong>Gasto sin inflación (precio constante día 1)</strong></td><td>${gastoSinInf.toFixed(2)} Bs</td><td>${(gastoSinInf/ingreso*100).toFixed(1)}%</td></tr>
      <tr style="border-top:2px solid #f59e0b"><td><strong>⚠️ PÉRDIDA DEL PODER ADQUISITIVO</strong></td><td><strong style="color:#f59e0b">${perdida.toFixed(2)} Bs</strong></td><td><strong style="color:#f59e0b">${(perdida/ingreso*100).toFixed(1)}%</strong></td></tr>
    `;
  }

  function renderTablaProductos(productoActual, gastosPorProducto) {
    const items = Object.keys(PRODUCTOS);
    const resultados = items.map(k => ({ key: k, nombre: PRODUCTOS[k].nombre, gasto: gastosPorProducto[k] || 0, esActual: k === productoActual }));
    resultados.sort((a,b) => b.gasto - a.gasto);
    
    productosBody.innerHTML = resultados.map((r, idx) => `
      <tr ${r.esActual ? 'style="background:rgba(96,165,250,0.1); border-left:3px solid #60a5fa;"' : ''}>
        <td>${r.nombre} ${r.esActual ? '✅' : ''}</td>
        <td>${r.gasto.toFixed(2)} Bs</td>
        <td>${idx === 0 ? '🥇 1° (mayor impacto)' : idx === 1 ? '🥈 2° lugar' : idx === 2 ? '🥉 3° lugar' : `${idx+1}° lugar`}</td>
      </tr>
    `).join('');
    return resultados[0];
  }

  function renderGraficoComparativo(gastos) {
    const ctxMethods = document.getElementById('d-chart-methods').getContext('2d');
    if (chartMethods) chartMethods.destroy();
    chartMethods = new Chart(ctxMethods, {
      type: 'bar',
      data: { labels: ['Trapecio', 'Simpson 1/3', 'Simpson 3/8'], datasets: [{ label: 'Gasto Mensual (Bs)', data: [gastos.trapecio, gastos.simpson13, gastos.simpson38], backgroundColor: ['#f59e0b', '#10b981', '#06b6d4'], borderRadius: 8 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 9 } } }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(2)} Bs` } } }, scales: { y: { title: { display: true, text: 'Gasto (Bs)', color: '#94a3b8' } } } }
    });
  }

  // ==================== ANÁLISIS CRÍTICO (formato como en la foto) ====================
  function renderInterpretacion(gastoReal, gastoSinInf, ingreso, productoActual, mayorProducto, gastoTrapecio, gastoSimpson13, gastoSimpson38, puntos, precioInicial) {
    const perdida = gastoReal - gastoSinInf;
    const producto = PRODUCTOS[productoActual];
    const diasMes = parseInt(diasMesInput.value, 10);
    const casoKey = casoSelect.value;
    const caso = CASOS[casoKey];
    
    // Calcular errores
    const errorTrapecio = Math.abs(gastoTrapecio - gastoSimpson13);
    const errorSimpson38 = Math.abs(gastoSimpson38 - gastoSimpson13);
    const errorTrapecioPct = (errorTrapecio / gastoSimpson13 * 100).toFixed(4);
    const errorSimpson38Pct = (errorSimpson38 / gastoSimpson13 * 100).toFixed(4);
    
    // Simpson 1/3 es la referencia (error 0%) → es el más preciso
    const metodoPreciso = '📈 Simpson 1/3';
    
    interpretationDiv.innerHTML = `
      <div class="interp-item alert-info">
        <div class="interp-q">📌 CASO SELECCIONADO: ${caso.label}</div>
        <div class="interp-a">${caso.descripcion}</div>
      </div>
      
      <div class="interp-item">
        <div class="interp-q">💰 ¿CUÁNTO GASTÓ UNA FAMILIA DURANTE EL MES?</div>
        <div class="interp-a">El gasto total en <strong>${producto.nombre}</strong> durante ${diasMes} días fue de <strong>${gastoReal.toFixed(2)} Bs</strong>. Este valor representa el <strong>área bajo la curva de precios</strong> (integral definida).</div>
      </div>
      
      <div class="interp-item">
        <div class="interp-q">📉 ¿CUÁNTO HUBIERA GASTADO SI LOS PRECIOS NO SUBÍAN?</div>
        <div class="interp-a">Sin inflación (precio constante = precio del día 1: <strong>${precioInicial.toFixed(2)} Bs</strong>), el gasto habría sido de <strong>${gastoSinInf.toFixed(2)} Bs</strong>. La diferencia de <strong>${(gastoReal - gastoSinInf).toFixed(2)} Bs</strong> es el impacto económico directo del aumento de precios.</div>
      </div>
      
      <div class="interp-item">
        <div class="interp-q">⚠️ ¿CUÁL FUE LA PÉRDIDA APROXIMADA DEL PODER ADQUISITIVO?</div>
        <div class="interp-a">La pérdida del poder adquisitivo fue de <strong style="color:#f59e0b">${perdida.toFixed(2)} Bs</strong>, equivalente al <strong style="color:#f59e0b">${(perdida/ingreso*100).toFixed(1)}% del ingreso familiar</strong> (${ingreso} Bs). Esto significa que la familia perdió ${(perdida/ingreso*100).toFixed(1)}% de su capacidad de compra original.</div>
      </div>
      
      <div class="interp-item">
        <div class="interp-q">🏆 ¿QUÉ MÉTODO DE INTEGRACIÓN FUE MÁS PRECISO?</div>
        <div class="interp-a">El método más preciso es <strong>${metodoPreciso}</strong> (error O(h⁴) para Simpson, O(h²) para Trapecio). Use el selector de método arriba para comparar los tres métodos. La KPI y la tabla se actualizan automáticamente resaltando el método seleccionado.</div>
      </div>
      
      <div class="interp-item">
        <div class="interp-q">📊 ¿QUÉ PRODUCTO AFECTÓ MÁS AL GASTO MENSUAL?</div>
        <div class="interp-a">Entre todos los productos analizados, <strong>${mayorProducto.nombre}</strong> genera el mayor gasto mensual (<strong>${mayorProducto.gasto.toFixed(2)} Bs</strong>), seguido por los demás productos de la canasta básica. Este es el producto que más presiona el presupuesto familiar.</div>
      </div>
      
      <div class="interp-item alert-success">
        <div class="interp-q">✅ CONCLUSIÓN PARA LA TOMA DE DECISIONES</div>
        <div class="interp-a">Con un ingreso de ${ingreso} Bs y un gasto real de ${gastoReal.toFixed(2)} Bs en <strong>${producto.nombre}</strong>, la familia <strong>${gastoReal <= ingreso ? 'aún puede cubrir este producto' : 'NO puede cubrir este producto con su ingreso actual'}</strong>. Se recomienda priorizar el control de precios en <strong>${mayorProducto.nombre}</strong>, que es el producto de mayor impacto en el bolsillo familiar.</div>
      </div>
    `;
  }

  // CÁLCULO DE GASTOS POR PRODUCTO
  function calcularGastosPorProducto(a, b, n) {
    const gastos = {};
    const casoKey = casoSelect.value;
    const diasSimular = parseInt(diasMesInput.value, 10);
    
    for (const [key, prod] of Object.entries(PRODUCTOS)) {
      const caso = CASOS[casoKey];
      const datosBase = { dias: [...prod.dias], precios: [...prod.precios] };
      const datosAplicados = caso.aplicar(datosBase.dias, datosBase.precios);
      let puntos = [];
      for (let i = 0; i < datosAplicados.dias.length; i++) {
        if (datosAplicados.dias[i] <= diasSimular) {
          puntos.push({ x: datosAplicados.dias[i], y: datosAplicados.precios[i] });
        }
      }
      if (puntos.length < 2 && datosAplicados.dias.length > 0) {
        puntos = [{ x: datosAplicados.dias[0], y: datosAplicados.precios[0] }];
      }
      const f = splinesCubicosNaturales(puntos);
      gastos[key] = integracionSimpson13(f, a, b, n);
    }
    return gastos;
  }

  // EJECUCIÓN PRINCIPAL
  function ejecutarSimulacion() {
    const productoKey = productoSelect.value;
    const productoBase = PRODUCTOS[productoKey];
    const diasSimular = parseInt(diasMesInput.value, 10);
    
    const casoKey = casoSelect.value;
    const caso = CASOS[casoKey];
    const datosBase = { dias: [...productoBase.dias], precios: [...productoBase.precios] };
    const datosAplicados = caso.aplicar(datosBase.dias, datosBase.precios);
    
    let puntos = [];
    for (let i = 0; i < datosAplicados.dias.length; i++) {
      if (datosAplicados.dias[i] <= diasSimular) {
        puntos.push({ x: datosAplicados.dias[i], y: datosAplicados.precios[i] });
      }
    }
    
    if (puntos.length < 2 && datosAplicados.dias.length > 0) {
      puntos = [{ x: datosAplicados.dias[0], y: datosAplicados.precios[0] }];
    }
    
    const f = splinesCubicosNaturales(puntos);
    
    const a = 1;
    const b = diasSimular;
    const n = Math.min(100, Math.max(10, Math.floor(diasSimular * 2)));
    
    const gastoTrapecio = integracionTrapecio(f, a, b, n);
    const gastoSimpson13 = integracionSimpson13(f, a, b, n);
    const gastoSimpson38 = integracionSimpson38(f, a, b, n);
    const gastoSinInflacion = puntos[0].y * diasSimular;
    const ingreso = parseFloat(ingresoInput.value) || 500;
    
    const gastosPorProducto = calcularGastosPorProducto(a, b, n);
    const mayorProducto = renderTablaProductos(productoKey, gastosPorProducto);
    
    ultimaSimulacion = {
      gastoTrapecio, gastoSimpson13, gastoSimpson38, gastoSinInflacion,
      ingreso, productoActual: productoKey, puntos, f, a, b,
      diasSimulados: diasSimular
    };
    
    resultsDiv.classList.remove('hidden');
    
    kpiBar.innerHTML = `
      <div class="kpi-card"><span class="kpi-label">🎯 MÉTODO SELECCIONADO: SIMPSON 1/3</span><span class="kpi-value">${gastoSimpson13.toFixed(2)} Bs</span><span class="kpi-sub">${(gastoSimpson13/ingreso*100).toFixed(1)}% del ingreso</span></div>
      <div class="kpi-card"><span class="kpi-label">📉 SIN INFLACIÓN</span><span class="kpi-value">${gastoSinInflacion.toFixed(2)} Bs</span><span class="kpi-sub">Precio constante</span></div>
      <div class="kpi-card"><span class="kpi-label">⚠️ PÉRDIDA</span><span class="kpi-value" style="color:#f59e0b">${(gastoSimpson13 - gastoSinInflacion).toFixed(2)} Bs</span><span class="kpi-sub">vs sin inflación</span></div>
      <div class="kpi-card"><span class="kpi-label">🔧 CAMBIE MÉTODO</span><span class="kpi-value" style="font-size: 0.9rem;">↓ selector arriba ↓</span><span class="kpi-sub">Trapecio / Simpson 1/3 / 3/8</span></div>
    `;
    
    renderTablaIntegracion(gastoTrapecio, gastoSimpson13, gastoSimpson38, gastoSimpson13);
    renderTablaPerdida(gastoSimpson13, gastoSinInflacion, ingreso, PRODUCTOS[productoKey]?.nombre);
    renderGraficoComparativo({ trapecio: gastoTrapecio, simpson13: gastoSimpson13, simpson38: gastoSimpson38 });
    renderInterpretacion(gastoSimpson13, gastoSinInflacion, ingreso, productoKey, mayorProducto, gastoTrapecio, gastoSimpson13, gastoSimpson38, puntos, puntos[0].y);
    actualizarGrafico();
    
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  
  // EVENTOS
  productoSelect.addEventListener('change', () => {
    const prod = PRODUCTOS[productoSelect.value];
    inputDias.value = prod.dias.join(', ');
    inputPrecios.value = prod.precios.join(', ');
    if (!resultsDiv.classList.contains('hidden')) ejecutarSimulacion();
    else actualizarGrafico();
  });
  
  casoSelect.addEventListener('change', () => { 
    if (!resultsDiv.classList.contains('hidden')) ejecutarSimulacion();
    else actualizarGrafico();
  });
  
  ingresoInput.addEventListener('change', () => { if (!resultsDiv.classList.contains('hidden')) ejecutarSimulacion(); });
  diasMesInput.addEventListener('change', () => { if (!resultsDiv.classList.contains('hidden')) ejecutarSimulacion(); else actualizarGrafico(); });
  metodoSelect.addEventListener('change', () => actualizarPorSelector());
  
  btnRun.addEventListener('click', () => {
    btnRun.classList.add('loading');
    btnRun.innerHTML = '⏳ Calculando integración...';
    setTimeout(() => {
      try { ejecutarSimulacion(); } catch (err) { console.error(err); alert('Error al calcular. Verifica los datos.'); }
      finally { btnRun.classList.remove('loading'); btnRun.innerHTML = '<span class="btn-icon">▶</span> Calcular Gasto Acumulado e Integración'; }
    }, 50);
  });
  
  // Inicializar
  const prodInicial = PRODUCTOS.papa;
  inputDias.value = prodInicial.dias.join(', ');
  inputPrecios.value = prodInicial.precios.join(', ');
  actualizarGrafico();
})();