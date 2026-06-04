/**
 * escenario-E.js
 * Escenario E: Raíces de Ecuaciones No Lineales
 * Análisis unificado - Conclusiones integradas
 */

'use strict';

(function EscenarioE() {
  // DOM Elements
  const funcionSelect = document.getElementById('e-funcion-select');
  const ingresoInput = document.getElementById('e-ingreso');
  const aInput = document.getElementById('e-a');
  const bInput = document.getElementById('e-b');
  const tolInput = document.getElementById('e-tol');
  const x0Input = document.getElementById('e-x0');
  
  const btnBiseccion = document.getElementById('e-btn-biseccion');
  const btnNewton = document.getElementById('e-btn-newton');
  const btnSecante = document.getElementById('e-btn-secante');
  
  const resultsDiv = document.getElementById('e-results');
  const kpiBar = document.getElementById('e-kpi-bar');
  const tablaTitulo = document.getElementById('e-tabla-titulo');
  const tablaHead = document.getElementById('e-tabla-head');
  const tablaBody = document.getElementById('e-tabla-body');
  const comparacionBody = document.getElementById('e-comparacion-body');
  const funcionInfo = document.getElementById('e-funcion-info');
  const interpretationDiv = document.getElementById('e-interpretation');
  
  let chartFuncion = null;
  let resultados = { biseccion: null, newton: null, secante: null };
  let f, df, funcionActual = 'gasto';
  
  // ==================== FUNCIONES ====================
  function actualizarFuncion() {
    const seleccion = funcionSelect.value;
    funcionActual = seleccion;
    const ingreso = parseFloat(ingresoInput.value) || 500;
    
    if (seleccion === 'gasto') {
      f = function(x) { return (x * x) / 200 - ingreso; };
      df = function(x) { return (2 * x) / 200; };
      const raizEsp = Math.sqrt(ingreso * 200);
      funcionInfo.innerHTML = `
        <p><strong>💰 f(x) = (x²/200) - ${ingreso}</strong></p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          📖 <strong>¿Qué representa?</strong> El gasto acumulado de una familia crece cuadráticamente (x²/200). 
          El ingreso familiar es de <strong>${ingreso} Bs</strong>. Buscamos el <strong>día x</strong> donde el gasto iguala al ingreso.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          🎯 <strong>¿Qué significa la raíz?</strong> Cuando f(x) = 0, el gasto acumulado = ingreso. 
          Ese es el <strong>día de quiebra familiar</strong>.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-tertiary); margin: 0;">
          📌 <strong>Raíz esperada:</strong> x ≈ ${raizEsp.toFixed(2)} días (aproximadamente ${(raizEsp/30).toFixed(1)} meses).
        </p>
      `;
      aInput.value = 1;
      bInput.value = Math.ceil(raizEsp * 1.3);
      x0Input.value = Math.ceil(raizEsp / 2);
    } 
    else if (seleccion === 'combustible') {
      f = function(x) { return x / 2 - 10; };
      df = function(x) { return 0.5; };
      funcionInfo.innerHTML = `
        <p><strong>⛽ f(x) = x/2 - 10</strong></p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          📖 <strong>¿Qué representa?</strong> Consumo diario de combustible = x/2, reposición constante = 10 unidades por día.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          🎯 <strong>¿Qué significa la raíz?</strong> Cuando f(x) = 0, el consumo diario iguala la reposición. 
          Ese es el <strong>día crítico de agotamiento de reservas</strong>.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-tertiary); margin: 0;">
          📌 <strong>Raíz exacta:</strong> x = 20 días.
        </p>
      `;
      aInput.value = 1;
      bInput.value = 40;
      x0Input.value = 20;
    } 
    else {
      f = function(x) { return x - 35; };
      df = function(x) { return 1; };
      funcionInfo.innerHTML = `
        <p><strong>📢 f(x) = x - 35</strong></p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          📖 <strong>¿Qué representa?</strong> Modelo de umbral social. Para valores pequeños hay estabilidad, 
          para valores grandes hay masificación de protestas.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0;">
          🎯 <strong>¿Qué significa la raíz?</strong> Cuando f(x) = 0, se alcanza el <strong>umbral crítico</strong>. 
          Antes: sistema estable. Después: conflicto social masificado.
        </p>
        <p style="font-size: 0.85rem; color: var(--text-tertiary); margin: 0;">
          📌 <strong>Raíz exacta:</strong> x = 35 (umbral de masificación).
        </p>
      `;
      aInput.value = 1;
      bInput.value = 70;
      x0Input.value = 35;
    }
  }
  
  // ==================== MÉTODOS NUMÉRICOS ====================
  function biseccion(f, a, b, tol, maxIter = 50) {
    let fa = f(a), fb = f(b);
    if (fa * fb >= 0) return { raiz: null, iteraciones: [], error: 'No hay cambio de signo' };
    let iteraciones = [];
    let c = a;
    for (let i = 0; i < maxIter; i++) {
      c = (a + b) / 2;
      let fc = f(c);
      let error = Math.abs(b - a) / 2;
      iteraciones.push({ iter: i + 1, a: a.toFixed(6), b: b.toFixed(6), c: c.toFixed(6), fc: fc.toExponential(4), error: error.toExponential(4) });
      if (Math.abs(fc) < tol || error < tol) break;
      if (fa * fc < 0) { b = c; fb = fc; }
      else { a = c; fa = fc; }
    }
    return { raiz: c, iteraciones: iteraciones, error: Math.abs(f(c)) };
  }
  
  function newtonRaphson(f, df, x0, tol, maxIter = 50) {
    let iteraciones = [];
    let x = x0;
    for (let i = 0; i < maxIter; i++) {
      let fx = f(x), dfx = df(x);
      if (Math.abs(dfx) < 1e-12) return { raiz: null, iteraciones: [], error: 'Derivada cero' };
      let x1 = x - fx / dfx;
      let error = Math.abs(x1 - x);
      iteraciones.push({ iter: i + 1, x: x.toFixed(6), fx: fx.toExponential(4), x1: x1.toFixed(6), error: error.toExponential(4) });
      if (Math.abs(fx) < tol || error < tol) return { raiz: x1, iteraciones: iteraciones, error: error };
      x = x1;
    }
    return { raiz: x, iteraciones: iteraciones, error: 'Max iter' };
  }
  
  function secante(f, x0, x1, tol, maxIter = 50) {
    let iteraciones = [];
    let x_prev = x0, x_curr = x1;
    for (let i = 0; i < maxIter; i++) {
      let f_prev = f(x_prev), f_curr = f(x_curr);
      let denom = f_curr - f_prev;
      if (Math.abs(denom) < 1e-12) return { raiz: null, iteraciones: [], error: 'Denom cero' };
      let x_next = x_curr - f_curr * (x_curr - x_prev) / denom;
      let error = Math.abs(x_next - x_curr);
      iteraciones.push({ iter: i + 1, x_prev: x_prev.toFixed(6), x_curr: x_curr.toFixed(6), x_next: x_next.toFixed(6), f_curr: f_curr.toExponential(4), error: error.toExponential(4) });
      if (Math.abs(f_curr) < tol || error < tol) return { raiz: x_next, iteraciones: iteraciones, error: error };
      x_prev = x_curr;
      x_curr = x_next;
    }
    return { raiz: x_curr, iteraciones: iteraciones, error: 'Max iter' };
  }
  
  // ==================== RENDERIZADO ====================
  function renderTablaIteraciones(iteraciones, metodo) {
    if (!iteraciones || iteraciones.length === 0) {
      tablaBody.innerHTML = '<tr><td colspan="6">No hay iteraciones</td></tr>';
      return;
    }
    if (metodo === 'biseccion') {
      tablaHead.innerHTML = '<tr><th>Iter</th><th>a</th><th>b</th><th>c (raíz)</th><th>f(c)</th><th>Error</th></tr>';
      tablaBody.innerHTML = iteraciones.map(it => `<tr><td>${it.iter}</td><td>${it.a}</td><td>${it.b}</td><td><strong>${it.c}</strong></td><td>${it.fc}</td><td>${it.error}</td></tr>`).join('');
    } else if (metodo === 'newton') {
      tablaHead.innerHTML = '<tr><th>Iter</th><th>xₙ</th><th>f(xₙ)</th><th>xₙ₊₁</th><th>Error</th></tr>';
      tablaBody.innerHTML = iteraciones.map(it => `<tr><td>${it.iter}</td><td>${it.x}</td><td>${it.fx}</td><td><strong>${it.x1}</strong></td><td>${it.error}</td></tr>`).join('');
    } else {
      tablaHead.innerHTML = '<tr><th>Iter</th><th>xₙ₋₁</th><th>xₙ</th><th>xₙ₊₁</th><th>f(xₙ)</th><th>Error</th></tr>';
      tablaBody.innerHTML = iteraciones.map(it => `<tr><td>${it.iter}</td><td>${it.x_prev}</td><td>${it.x_curr}</td><td><strong>${it.x_next}</strong></td><td>${it.f_curr}</td><td>${it.error}</td></tr>`).join('');
    }
  }
  
  function renderComparacion() {
    const nombres = { biseccion: '📐 Bisección', newton: '⚡ Newton-Raphson', secante: '📊 Secante' };
    const orden = { biseccion: 'Lineal O(1/2)', newton: 'Cuadrática O(h²)', secante: 'Superlineal O(1.618)' };
    comparacionBody.innerHTML = ['biseccion', 'newton', 'secante'].map(m => {
      const r = resultados[m];
      if (r && r.raiz) {
        return `<tr><td><strong>${nombres[m]}</strong></td><td>${parseFloat(r.raiz).toFixed(6)}</td><td>${r.iteraciones.length}</td><td>${parseFloat(r.error).toExponential(4)}</td><td>${orden[m]}</td></tr>`;
      }
      return `<tr><td><strong>${nombres[m]}</strong></td><td colspan="4">No ejecutado</td></tr>`;
    }).join('');
  }
  
  function renderKPIs(raiz, metodo, iteraciones, error) {
    const nombres = { biseccion: 'Bisección', newton: 'Newton-Raphson', secante: 'Secante' };
    const colores = { biseccion: '#8b5cf6', newton: '#10b981', secante: '#f59e0b' };
    kpiBar.innerHTML = `
      <div class="kpi-card" style="border:2px solid ${colores[metodo]};background:${colores[metodo]}20">
        <span class="kpi-label">🎯 ${nombres[metodo]}</span>
        <span class="kpi-value" style="color:${colores[metodo]}">${parseFloat(raiz).toFixed(6)}</span>
        <span class="kpi-sub">Raíz encontrada</span>
      </div>
      <div class="kpi-card"><span class="kpi-label">📊 Iteraciones</span><span class="kpi-value">${iteraciones}</span><span class="kpi-sub">Hasta convergencia</span></div>
      <div class="kpi-card"><span class="kpi-label">⚠️ Error final</span><span class="kpi-value">${parseFloat(error).toExponential(4)}</span><span class="kpi-sub">Tolerancia alcanzada</span></div>
    `;
  }
  
  function renderGrafico(raiz) {
    const ctx = document.getElementById('e-chart-funcion').getContext('2d');
    if (chartFuncion) chartFuncion.destroy();
    const a = parseFloat(aInput.value);
    const b = parseFloat(bInput.value);
    const xVals = [], yVals = [];
    for (let x = a; x <= b; x += (b - a) / 200) { xVals.push(x); yVals.push(f(x)); }
    chartFuncion = new Chart(ctx, {
      type: 'line',
      data: {
        labels: xVals,
        datasets: [
          { label: 'f(x)', data: yVals, borderColor: '#f472b6', borderWidth: 2.5, pointRadius: 0, tension: 0.1 },
          { label: `Raíz en x = ${parseFloat(raiz).toFixed(4)}`, data: [{ x: raiz, y: 0 }], type: 'scatter', borderColor: '#ef4444', backgroundColor: '#ef4444', pointRadius: 8, pointStyle: 'crossRot', showLine: false },
          { label: 'y = 0', data: xVals.map(() => 0), borderColor: '#94a3b8', borderWidth: 1, pointRadius: 0, borderDash: [5, 5] }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 10 } } } },
        scales: { x: { title: { display: true, text: 'x (días / umbral)', color: '#94a3b8' } }, y: { title: { display: true, text: 'f(x)', color: '#94a3b8' } } }
      }
    });
  }
  
  // ==================== ANÁLISIS COMPLETO (UNIFICADO) ====================
  // ==================== ANÁLISIS COMPLETO (CON SCROLL EN CARDS LARGAS) ====================
  function renderAnalisisCompleto(ingreso, x0Usado) {
    const biseccion = resultados.biseccion;
    const newton = resultados.newton;
    const secante = resultados.secante;
    
    let biseccionIter = biseccion ? biseccion.iteraciones.length : 'No ejecutado';
    let newtonIter = newton ? newton.iteraciones.length : 'No ejecutado';
    let secanteIter = secante ? secante.iteraciones.length : 'No ejecutado';
    let biseccionRaiz = biseccion ? biseccion.raiz.toFixed(4) : '-';
    
    // Determinar más rápido
    let masRapido = '';
    let iterRapido = '';
    if (typeof biseccionIter === 'number' && typeof newtonIter === 'number' && typeof secanteIter === 'number') {
      if (newtonIter < secanteIter && newtonIter < biseccionIter) {
        masRapido = 'Newton-Raphson';
        iterRapido = newtonIter;
      } else if (secanteIter < newtonIter && secanteIter < biseccionIter) {
        masRapido = 'Secante';
        iterRapido = secanteIter;
      } else {
        masRapido = 'Bisección';
        iterRapido = biseccionIter;
      }
    }
    
    let funcionNombre = funcionSelect.value;
    let significado = '';
    let raizEntera = Math.ceil(parseFloat(biseccionRaiz));
    if (funcionNombre === 'gasto') significado = `día ${raizEntera} es el umbral de quiebra familiar (el gasto acumulado supera al ingreso de ${ingreso} Bs)`;
    else if (funcionNombre === 'combustible') significado = `día 20 es el punto crítico de agotamiento de reservas de combustible`;
    else significado = `valor 35 es el umbral de masificación social (cambio de estabilidad a conflicto)`;
    
    interpretationDiv.innerHTML = `
      <!-- Tarjeta 1: Resultados -->
      <div class="interp-item alert-info" style="max-height: 180px;">
        <div class="interp-q">📌 RESULTADOS OBTENIDOS</div>
        <div class="interp-a">${funcionInfo.innerHTML}</div>
      </div>
      
      <!-- Tarjeta 2: Interpretación de la raíz -->
      <div class="interp-item" style="max-height: 160px;">
        <div class="interp-q">🎯 INTERPRETACIÓN DE LA RAÍZ (UMBRAL CRÍTICO)</div>
        <div class="interp-a">La raíz encontrada es <strong>x = ${biseccionRaiz}</strong>. Esto significa que el <strong>${significado}</strong>. Antes de este punto el sistema es estable, después entra en crisis.</div>
      </div>
      
      <!-- Tarjeta 3: Velocidad de convergencia -->
      <div class="interp-item" style="max-height: 220px;">
        <div class="interp-q">⚡ VELOCIDAD DE CONVERGENCIA</div>
        <div class="interp-a">
          <strong>Resultados numéricos:</strong><br>
          • 📐 <strong>Bisección:</strong> ${biseccionIter} iteraciones<br>
          • ⚡ <strong>Newton-Raphson:</strong> ${newtonIter} iteraciones<br>
          • 📊 <strong>Secante:</strong> ${secanteIter} iteraciones<br><br>
          <strong>Conclusión:</strong> El método más rápido es <strong>${masRapido}</strong> con ${iterRapido} iteraciones. Newton-Raphson tiene <strong>convergencia cuadrática O(h²)</strong>.
        </div>
      </div>
      
      <!-- Tarjeta 4: Robustez -->
      <div class="interp-item" style="max-height: 200px;">
        <div class="interp-q">🛡️ ROBUSTEZ (¿Cuál es más confiable?)</div>
        <div class="interp-a">
          • <strong>Bisección:</strong> ✅ <strong>MUY ROBUSTO</strong>. Siempre converge si hay cambio de signo. Es el más confiable.<br>
          • <strong>Newton-Raphson:</strong> ⚠️ <strong>MENOS ROBUSTO</strong>. Requiere buena condición inicial (x₀ = ${x0Usado}). Puede diverger.<br>
          • <strong>Secante:</strong> ✅ <strong>MODERADAMENTE ROBUSTO</strong>. Buen equilibrio.
        </div>
      </div>
      
      <!-- Tarjeta 5: Sensibilidad a condición inicial -->
      <div class="interp-item" style="max-height: 160px;">
        <div class="interp-q">🎯 SENSIBILIDAD A LA CONDICIÓN INICIAL</div>
        <div class="interp-a">
          • <strong>Bisección:</strong> <strong>INSENSIBLE</strong>. Solo requiere cambio de signo.<br>
          • <strong>Newton-Raphson:</strong> <strong>MUY SENSIBLE</strong>. Si se prueba x₀ = -100, el método puede diverger.<br>
          • <strong>Secante:</strong> <strong>MODERADAMENTE SENSIBLE</strong>.
        </div>
      </div>
      
      <!-- Tarjeta 6: Orden de convergencia -->
      <div class="interp-item" style="max-height: 180px;">
        <div class="interp-q">📈 ORDEN DE CONVERGENCIA ESTIMADO</div>
        <div class="interp-a">
          • <strong>Bisección:</strong> Lineal O(1/2) → El error se reduce a la mitad<br>
          • <strong>Newton-Raphson:</strong> Cuadrática O(h²) → Dígitos se duplican (el más rápido)<br>
          • <strong>Secante:</strong> Superlineal O(1.618) → Velocidad intermedia
        </div>
      </div>
      
      <!-- Tarjeta 7: Conclusiones y recomendaciones (CON SCROLL) -->
      <div class="interp-item alert-success" style="max-height: 320px; overflow-y: auto;">
        <div class="interp-q">✅ CONCLUSIONES Y RECOMENDACIONES</div>
        <div class="interp-a">
          <strong>1. Sobre los métodos numéricos:</strong><br>
          • <strong>Bisección:</strong> Más robusto, pero más lento (${biseccionIter} iteraciones).<br>
          • <strong>Newton-Raphson:</strong> Más rápido (${newtonIter} iteraciones), pero sensible a la condición inicial.<br>
          • <strong>Secante:</strong> Buen equilibrio (${secanteIter} iteraciones).<br><br>
          
          <strong>2. Sobre el umbral crítico:</strong><br>
          • La raíz (${biseccionRaiz}) es el <strong>punto de inflexión</strong> donde el sistema entra en crisis.<br>
          • Las autoridades deben tomar medidas <strong>antes de alcanzar este umbral</strong> (día ${raizEntera}).<br><br>
          
          <strong>3. Recomendación práctica:</strong><br>
          • Primero usar <strong>Bisección</strong> para acotar la raíz, luego usar ese valor como condición inicial para <strong>Newton-Raphson</strong> para obtener precisión rápida.<br><br>
          
          <strong>4. Resumen de convergencia:</strong><br>
          • Bisección: Orden lineal O(1/2) → lento pero seguro<br>
          • Newton-Raphson: Orden cuadrático O(h²) → muy rápido pero delicado<br>
          • Secante: Orden superlineal O(1.618) → buen equilibrio
        </div>
      </div>
      
      <!-- Tarjeta 8: Limitaciones del modelo (CON SCROLL) -->
      <div class="interp-item" style="max-height: 250px; overflow-y: auto;">
        <div class="interp-q">⚠️ LIMITACIONES DEL MODELO</div>
        <div class="interp-a">
          • <strong>Modelos simplificados:</strong> Las funciones (cuadrática, lineal) son aproximaciones simples de la realidad. Un modelo real requeriría funciones más complejas.<br>
          • <strong>Datos ideales:</strong> Se asume que los datos son exactos y sin ruido. En la realidad, los datos de precios y consumos tienen incertidumbre.<br>
          • <strong>Newton-Raphson:</strong> Puede diverger si la condición inicial no es adecuada. Se recomienda usarlo solo después de haber acotado la raíz.<br>
          • <strong>Bisección:</strong> Requiere que f(a) y f(b) tengan signos opuestos. Si no se cumple, el método no funciona.
        </div>
      </div>
    `;
  }
  // ==================== EJECUCIÓN ====================
  function ejecutarMetodo(metodo) {
    actualizarFuncion();
    const a = parseFloat(aInput.value);
    const b = parseFloat(bInput.value);
    const tol = parseFloat(tolInput.value);
    const x0 = parseFloat(x0Input.value);
    const ingreso = parseFloat(ingresoInput.value);
    
    let resultado, key;
    if (metodo === 'biseccion') {
      resultado = biseccion(f, a, b, tol);
      key = 'biseccion';
    } else if (metodo === 'newton') {
      resultado = newtonRaphson(f, df, x0, tol);
      key = 'newton';
    } else {
      resultado = secante(f, a, b, tol);
      key = 'secante';
    }
    
    if (!resultado.raiz) { alert(`Error: ${resultado.error}`); return; }
    
    resultados[key] = { raiz: resultado.raiz, iteraciones: resultado.iteraciones, error: resultado.error };
    resultsDiv.classList.remove('hidden');
    
    renderTablaIteraciones(resultado.iteraciones, key);
    tablaTitulo.innerText = `📋 Tabla de Iteraciones - ${metodo === 'biseccion' ? 'Bisección' : metodo === 'newton' ? 'Newton-Raphson' : 'Secante'}`;
    renderKPIs(resultado.raiz, key, resultado.iteraciones.length, resultado.error);
    renderComparacion();
    renderGrafico(resultado.raiz);
    renderAnalisisCompleto(ingreso, x0);
    
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  
  // ==================== EVENTOS ====================
  btnBiseccion.addEventListener('click', () => ejecutarMetodo('biseccion'));
  btnNewton.addEventListener('click', () => ejecutarMetodo('newton'));
  btnSecante.addEventListener('click', () => ejecutarMetodo('secante'));
  
  funcionSelect.addEventListener('change', () => { actualizarFuncion(); });
  ingresoInput.addEventListener('change', () => { if (funcionSelect.value === 'gasto') actualizarFuncion(); });
  
  actualizarFuncion();
})();