/**
 * escenario-G.js
 * Escenario G: Modelo de Difusión de Opinión y Descontento Social
 * Algoritmo: Runge-Kutta de 4to Orden (RK4) — Sistema de EDOs acopladas
 *
 * Modelo:
 *   N'(t) = -a·N·M + b·D
 *   M'(t) =  a·N·M - c·M·D
 *   D'(t) =  k·M   - r·D
 */

'use strict';

(function EscenarioG() {

  /* ── Referencias DOM ──────────────────────────────────── */
  const inN0       = document.getElementById('g-N0');
  const inM0       = document.getElementById('g-M0');
  const inD0       = document.getElementById('g-D0');
  const inA        = document.getElementById('g-a');
  const inB        = document.getElementById('g-b');
  const inC        = document.getElementById('g-c');
  const inK        = document.getElementById('g-k');
  const inR        = document.getElementById('g-r');
  const inTmax     = document.getElementById('g-tmax');
  const inH        = document.getElementById('g-h');
  const selEscen   = document.getElementById('g-escenario');
  const btnRun     = document.getElementById('g-btn-run');
  const resultsDiv = document.getElementById('g-results');

  /* ── Chart instances ──────────────────────────────────── */
  let chartMain  = null;
  let chartPhase = null;
  let chartRates = null;

  /* ══════════════════════════════════════════════════════ */
  /*  ESCENARIOS PREDEFINIDOS                               */
  /* ══════════════════════════════════════════════════════ */
  const ESCENARIOS = {
    escalada: {
      N0: 900, M0: 80, D0: 10,
      a: 0.002, b: 0.01, c: 0.001, k: 0.05, r: 0.03,
      tmax: 60, h: 0.5
    },
    mediacion: {
      N0: 700, M0: 150, D0: 100,
      a: 0.001, b: 0.08, c: 0.005, k: 0.2, r: 0.04,
      tmax: 50, h: 0.5
    },
    sin_mediadores: {
      N0: 800, M0: 100, D0: 0,
      a: 0.0015, b: 0.02, c: 0.002, k: 0.0, r: 0.0,
      tmax: 50, h: 0.5
    },
    estabilizacion: {
      N0: 600, M0: 200, D0: 80,
      a: 0.001, b: 0.06, c: 0.004, k: 0.15, r: 0.05,
      tmax: 80, h: 0.5
    }
  };

  /* ══════════════════════════════════════════════════════ */
  /*  SISTEMA DE EDOs                                       */
  /* ══════════════════════════════════════════════════════ */

  /**
   * Derivadas del modelo social acoplado
   * @param {number} t - tiempo
   * @param {number} N - neutros
   * @param {number} M - manifestantes
   * @param {number} D - mediadores
   * @param {object} p - parámetros {a, b, c, k, r}
   * @returns {{dN, dM, dD}}
   */
  function derivadas(t, N, M, D, p) {
    // Clamp para evitar poblaciones negativas en las derivadas
    const Nc = Math.max(0, N);
    const Mc = Math.max(0, M);
    const Dc = Math.max(0, D);

    const dN = -p.a * Nc * Mc + p.b * Dc;
    const dM =  p.a * Nc * Mc - p.c * Mc * Dc;
    const dD =  p.k * Mc       - p.r * Dc;

    return { dN, dM, dD };
  }

  /* ══════════════════════════════════════════════════════ */
  /*  RUNGE-KUTTA DE 4TO ORDEN (RK4)                        */
  /* ══════════════════════════════════════════════════════ */

  /**
   * Integra el sistema con RK4 desde t=0 hasta t=tmax con paso h
   * @returns {Array} Array de objetos {t, N, M, D, dN, dM, dD}
   */
  function rk4(N0, M0, D0, params, tmax, h) {
    const steps = Math.round(tmax / h);
    const resultado = [];

    let t = 0, N = N0, M = M0, D = D0;

    for (let i = 0; i <= steps; i++) {
      // Derivadas en el punto actual (para la tabla)
      const dr = derivadas(t, N, M, D, params);
      resultado.push({
        t: +t.toFixed(4),
        N: Math.max(0, N),
        M: Math.max(0, M),
        D: Math.max(0, D),
        dN: dr.dN,
        dM: dr.dM,
        dD: dr.dD
      });

      if (i === steps) break;

      /* --- k1 --- */
      const k1 = derivadas(t,       N,          M,          D,          params);
      /* --- k2 --- */
      const k2 = derivadas(t + h/2, N + h/2*k1.dN, M + h/2*k1.dM, D + h/2*k1.dD, params);
      /* --- k3 --- */
      const k3 = derivadas(t + h/2, N + h/2*k2.dN, M + h/2*k2.dM, D + h/2*k2.dD, params);
      /* --- k4 --- */
      const k4 = derivadas(t + h,   N + h*k3.dN,   M + h*k3.dM,   D + h*k3.dD,   params);

      /* --- Actualización RK4 --- */
      N = N + (h / 6) * (k1.dN + 2*k2.dN + 2*k3.dN + k4.dN);
      M = M + (h / 6) * (k1.dM + 2*k2.dM + 2*k3.dM + k4.dM);
      D = D + (h / 6) * (k1.dD + 2*k2.dD + 2*k3.dD + k4.dD);

      // Conservar positividad
      N = Math.max(0, N);
      M = Math.max(0, M);
      D = Math.max(0, D);

      t += h;
    }

    return resultado;
  }

  /* ══════════════════════════════════════════════════════ */
  /*  KPI BAR                                               */
  /* ══════════════════════════════════════════════════════ */

  function renderKPIs(datos, params, N0, M0, D0) {
    const bar = document.getElementById('g-kpi-bar');
    const ultimo = datos[datos.length - 1];
    const total0 = N0 + M0 + D0;
    const totalF = ultimo.N + ultimo.M + ultimo.D;

    const pctMf = totalF > 0 ? (ultimo.M / totalF * 100).toFixed(1) : '0.0';
    const pctM0 = total0 > 0 ? (M0 / total0 * 100).toFixed(1) : '0.0';

    // Pico de manifestantes
    const maxM  = Math.max(...datos.map(d => d.M));
    const tPico = datos.find(d => d.M >= maxM - 0.01)?.t?.toFixed(1) ?? '?';

    const mfCambio = ultimo.M > M0 ? 'danger' : 'success';
    const tendencia = ultimo.M > M0 * 1.05
      ? 'Escalada 📈' : ultimo.M < M0 * 0.5
      ? 'Desescalada 📉' : 'Estabilización ↔';

    bar.innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Manifestantes finales M(t_max)</span>
        <span class="kpi-value ${mfCambio}">${ultimo.M.toFixed(0)}</span>
        <span class="kpi-sub">Inicio: ${M0} | ${pctMf}% de la población</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Pico de manifestantes</span>
        <span class="kpi-value warning">${maxM.toFixed(0)}</span>
        <span class="kpi-sub">Alcanzado en t = ${tPico} días</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Neutros finales N(t_max)</span>
        <span class="kpi-value">${ultimo.N.toFixed(0)}</span>
        <span class="kpi-sub">Inicio: ${N0}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Mediadores finales D(t_max)</span>
        <span class="kpi-value info" style="color:var(--accent-g)">${ultimo.D.toFixed(0)}</span>
        <span class="kpi-sub">Inicio: ${D0}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Tendencia del conflicto</span>
        <span class="kpi-value" style="font-size:1rem; color:var(--text-primary)">${tendencia}</span>
        <span class="kpi-sub">% manifestantes: ${pctM0}% → ${pctMf}%</span>
      </div>
    `;
  }

  /* ══════════════════════════════════════════════════════ */
  /*  TABLA DE DATOS                                        */
  /* ══════════════════════════════════════════════════════ */

  function renderTabla(datos) {
    const tbody = document.getElementById('g-table-body');
    tbody.innerHTML = '';

    // Muestra cada 5 pasos
    const paso = Math.max(1, Math.round(datos.length / 40));

    datos.filter((_, i) => i % paso === 0 || i === datos.length - 1)
      .forEach(row => {
        const total = row.N + row.M + row.D;
        const pctM  = total > 0 ? (row.M / total * 100).toFixed(1) : '0.0';
        const mCls  = parseFloat(pctM) > 40 ? 'cell-danger'
                    : parseFloat(pctM) > 20 ? 'cell-warning' : 'cell-success';

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${row.t.toFixed(1)}</td>
          <td>${row.N.toFixed(1)}</td>
          <td class="${mCls}">${row.M.toFixed(1)}</td>
          <td style="color:var(--accent-g)">${row.D.toFixed(1)}</td>
          <td>${total.toFixed(1)}</td>
          <td class="${mCls}">${pctM}%</td>
        `;
        tbody.appendChild(tr);
      });
  }

  /* ══════════════════════════════════════════════════════ */
  /*  GRÁFICOS                                              */
  /* ══════════════════════════════════════════════════════ */

  const CHART_OPTS = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    plugins: {
      legend: {
        labels: {
          color: '#8b90a8',
          font: { family: "'IBM Plex Mono', monospace", size: 11 }
        }
      }
    },
    scales: {
      x: {
        ticks: { color: '#8b90a8', font: { size: 10 }, maxTicksLimit: 12 },
        grid: { color: 'rgba(255,255,255,0.05)' }
      },
      y: {
        ticks: { color: '#8b90a8', font: { size: 10 } },
        grid: { color: 'rgba(255,255,255,0.05)' }
      }
    }
  };

  /** Gráfico principal: N(t), M(t), D(t) vs tiempo */
  function renderChartMain(datos) {
    const ctx = document.getElementById('g-chart-main').getContext('2d');
    if (chartMain) chartMain.destroy();

    // Submuestreo para performance (máx 200 puntos)
    const step = Math.max(1, Math.floor(datos.length / 200));
    const sample = datos.filter((_, i) => i % step === 0);

    const labels = sample.map(d => d.t.toFixed(1));

    chartMain = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'N(t) — Neutros',
            data: sample.map(d => +d.N.toFixed(2)),
            borderColor: '#4caf82',
            backgroundColor: 'rgba(76,175,130,0.1)',
            tension: 0.3,
            pointRadius: 0,
            borderWidth: 2.5,
            fill: true
          },
          {
            label: 'M(t) — Manifestantes',
            data: sample.map(d => +d.M.toFixed(2)),
            borderColor: '#e05252',
            backgroundColor: 'rgba(224,82,82,0.1)',
            tension: 0.3,
            pointRadius: 0,
            borderWidth: 2.5,
            fill: true
          },
          {
            label: 'D(t) — Mediadores',
            data: sample.map(d => +d.D.toFixed(2)),
            borderColor: '#3ecfcf',
            backgroundColor: 'rgba(62,207,207,0.08)',
            tension: 0.3,
            pointRadius: 0,
            borderWidth: 2,
            fill: true
          }
        ]
      },
      options: {
        ...CHART_OPTS,
        scales: {
          ...CHART_OPTS.scales,
          x: { ...CHART_OPTS.scales.x, title: { display: true, text: 'Tiempo (días)', color: '#8b90a8' } },
          y: { ...CHART_OPTS.scales.y, title: { display: true, text: 'Población', color: '#8b90a8' } }
        }
      }
    });
  }

  /** Diagrama de fase N vs M */
  function renderChartPhase(datos) {
    const ctx = document.getElementById('g-chart-phase').getContext('2d');
    if (chartPhase) chartPhase.destroy();

    const step = Math.max(1, Math.floor(datos.length / 300));
    const sample = datos.filter((_, i) => i % step === 0);

    // Gradiente de color por tiempo (inicio=azul, fin=rojo)
    const n = sample.length;
    const pts = sample.map((d, i) => ({
      x: +d.N.toFixed(2),
      y: +d.M.toFixed(2)
    }));

    chartPhase = new Chart(ctx, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Trayectoria (N, M)',
          data: pts,
          borderColor: '#f0a500',
          backgroundColor: pts.map((_, i) => {
            const t = i / n;
            const r = Math.round(62  + (224-62)*t);
            const g = Math.round(207 + (82-207)*t);
            const b = Math.round(207 + (82-207)*t);
            return `rgba(${r},${g},${b},0.6)`;
          }),
          pointRadius: 2.5,
          showLine: true,
          tension: 0.1,
          borderWidth: 1.5
        }]
      },
      options: {
        ...CHART_OPTS,
        scales: {
          x: { ...CHART_OPTS.scales.x, title: { display: true, text: 'N(t) — Neutros', color: '#8b90a8' } },
          y: { ...CHART_OPTS.scales.y, title: { display: true, text: 'M(t) — Manifestantes', color: '#8b90a8' } }
        }
      }
    });
  }

  /** Gráfico de tasas de cambio dN/dt, dM/dt, dD/dt */
  function renderChartRates(datos) {
    const ctx = document.getElementById('g-chart-rates').getContext('2d');
    if (chartRates) chartRates.destroy();

    const step = Math.max(1, Math.floor(datos.length / 200));
    const sample = datos.filter((_, i) => i % step === 0);
    const labels = sample.map(d => d.t.toFixed(1));

    chartRates = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: "dN/dt",
            data: sample.map(d => +d.dN.toFixed(4)),
            borderColor: '#4caf82',
            borderWidth: 1.5,
            tension: 0.3,
            pointRadius: 0
          },
          {
            label: "dM/dt",
            data: sample.map(d => +d.dM.toFixed(4)),
            borderColor: '#e05252',
            borderWidth: 1.5,
            tension: 0.3,
            pointRadius: 0
          },
          {
            label: "dD/dt",
            data: sample.map(d => +d.dD.toFixed(4)),
            borderColor: '#3ecfcf',
            borderWidth: 1.5,
            tension: 0.3,
            pointRadius: 0
          }
        ]
      },
      options: {
        ...CHART_OPTS,
        scales: {
          x: { ...CHART_OPTS.scales.x, title: { display: true, text: 'Tiempo (días)', color: '#8b90a8' } },
          y: {
            ...CHART_OPTS.scales.y,
            title: { display: true, text: 'Tasa de cambio (población/día)', color: '#8b90a8' }
          }
        }
      }
    });
  }

  /* ══════════════════════════════════════════════════════ */
  /*  INTERPRETACIÓN CRÍTICA                                */
  /* ══════════════════════════════════════════════════════ */

  function renderInterpretacion(datos, params, N0, M0, D0) {
    const contenedor = document.getElementById('g-interpretation');
    const ultimo = datos[datos.length - 1];
    const maxM   = Math.max(...datos.map(d => d.M));
    const tPico  = datos.find(d => d.M >= maxM - 0.01)?.t?.toFixed(1) ?? '?';
    const totalF = ultimo.N + ultimo.M + ultimo.D;
    const pctM_fin = totalF > 0 ? (ultimo.M / totalF * 100).toFixed(1) : '0.0';
    const pctM_ini = (N0 + M0 + D0) > 0 ? (M0 / (N0+M0+D0) * 100).toFixed(1) : '0.0';

    const seEstabiliza = Math.abs(datos[datos.length-1].M - datos[Math.floor(datos.length*0.8)].M) < M0 * 0.05;
    const crece = ultimo.M > M0 * 1.1;
    const seExtingue = ultimo.M < M0 * 0.1;
    const sinMediadores = D0 === 0 && params.k === 0;

    // ¿Qué parámetro es más crítico?
    const rContagio = params.a * N0 * M0;
    const rDialogo  = params.c * M0 * D0;
    const dominaContagio = rContagio > rDialogo;

    const preguntas = [
      {
        q: '¿El conflicto tiende a estabilizarse?',
        a: seEstabiliza
          ? `<strong>Sí, el sistema alcanza un equilibrio</strong>. Al final de la simulación (t = ${datos[datos.length-1].t.toFixed(0)} días), los manifestantes se estabilizan en torno a <strong>${ultimo.M.toFixed(0)} personas</strong>. Las tasas dM/dt ≈ 0 indican que el flujo de entrada (contagio) y de salida (mediación) se equilibran.`
          : crece
          ? `<strong>No, el conflicto escala sin estabilizarse</strong>. Los manifestantes crecen de ${M0} a ${ultimo.M.toFixed(0)}, representando el ${pctM_fin}% de la población al final. El sistema no alcanza equilibrio en el horizonte simulado; se requieren acciones externas urgentes.`
          : seExtingue
          ? `<strong>Sí, el conflicto se extingue</strong>. Los manifestantes caen de ${M0} a ${ultimo.M.toFixed(0)} (${pctM_fin}%). La mediación o el agotamiento del "combustible" social (neutros) llevan al sistema a un estado de baja tensión.`
          : `<strong>El sistema está en transición</strong>. No se observa un equilibrio claro en los ${datos[datos.length-1].t.toFixed(0)} días simulados. Se recomienda ampliar el horizonte temporal.`,
        cls: seEstabiliza ? 'alert-success' : crece ? 'alert-danger' : seExtingue ? 'alert-success' : 'alert-warning'
      },
      {
        q: '¿El número de manifestantes aumenta o disminuye?',
        a: `Inicia en <strong>${M0}</strong> (${pctM_ini}% de la población) y termina en <strong>${ultimo.M.toFixed(0)}</strong> (${pctM_fin}%). ${
          crece
          ? `El pico se alcanza en <strong>t = ${tPico} días</strong> con <strong>${maxM.toFixed(0)} manifestantes</strong>. La tasa de contagio a·N·M = ${(params.a * N0 * M0).toFixed(2)} supera la capacidad de disuasión del diálogo c·M·D = ${(params.c * M0 * D0).toFixed(2)}.`
          : seExtingue
          ? `El diálogo y la mediación logran reducir la movilización. El pico fue de ${maxM.toFixed(0)} manifestantes en t = ${tPico} días.`
          : `El pico máximo fue ${maxM.toFixed(0)} manifestantes en t = ${tPico} días.`
        }`,
        cls: crece ? 'alert-danger' : seExtingue ? 'alert-success' : 'alert-warning'
      },
      {
        q: '¿Qué pasa si mejora la tasa de diálogo (c)?',
        a: `Actualmente c = ${params.c}. ${
          params.c < 0.003
          ? `La efectividad del diálogo es <strong>baja</strong>: la tasa de disuasión c·M·D = ${(params.c * M0 * D0).toFixed(3)} es insuficiente para contener la expansión. Aumentar c a valores >0.005 podría cambiar la dinámica de escalada a estabilización, reduciendo drásticamente el pico de manifestantes.`
          : `La efectividad del diálogo es <strong>moderada/alta</strong> (c·M·D = ${(params.c * M0 * D0).toFixed(3)}). Un incremento adicional aceleraría la desescalada, pero los rendimientos son decrecientes si los mediadores (D) también disminuyen por desgaste (r = ${params.r}).`
        }`,
        cls: params.c < 0.003 ? 'alert-warning' : 'alert-info'
      },
      {
        q: '¿Qué pasa si no existen mediadores (D=0)?',
        a: sinMediadores
          ? `<strong>Este es exactamente el escenario simulado</strong>. Sin mediadores (D₀ = 0, k = 0), no hay fuerza que contrarreste el contagio social. La ecuación M'(t) = a·N·M > 0 (siempre que N > 0) implica crecimiento exponencial de manifestantes hasta agotar los neutros disponibles. Este escenario es el más crítico.`
          : `Sin mediadores, las ecuaciones se reducen a: N' = -a·N·M y M' = a·N·M, un modelo de contagio puro análogo a una epidemia SIR sin recuperación. El conflicto crecería hasta que N ≈ 0, es decir, hasta polarizar completamente a la sociedad. Con los parámetros actuales (a = ${params.a}), se estima un tiempo de saturación de ~${(1/(params.a * Math.sqrt(N0*M0))).toFixed(1)} días.`,
        cls: sinMediadores ? 'alert-danger' : 'alert-warning'
      },
      {
        q: '¿Qué parámetros hacen que el conflicto se masifique?',
        a: `El conflicto se masifica cuando: <br>
          • <strong>a (contagio) es alto</strong>: actualmente a = ${params.a}. A mayor valor, más rápido se reclutan neutros. <br>
          • <strong>c (efectividad diálogo) es bajo</strong>: actualmente c = ${params.c}. Si c ≈ 0, los mediadores son ineficientes. <br>
          • <strong>D₀ (mediadores iniciales) es bajo</strong>: actualmente D₀ = ${D0}. Sin mediadores desde el inicio, el conflicto escala libremente. <br>
          • <strong>b (retorno a neutrales) es bajo</strong>: actualmente b = ${params.b}. Si la mediación no convierte manifestantes en neutros, el conflicto no se apaga. <br>
          El <em>número reproductivo básico</em> del modelo es aproximadamente <strong>R₀ ≈ a·N₀/c·D₀ = ${(D0 > 0 && params.c > 0 ? (params.a * N0 / (params.c * D0)).toFixed(2) : '∞')}</strong>. Si R₀ > 1, el conflicto se masifica inevitablemente.`,
        cls: (params.a * N0 / (params.c * (D0 || 1))) > 1 ? 'alert-danger' : 'alert-success'
      }
    ];

    contenedor.innerHTML = preguntas.map(p => `
      <div class="interp-item ${p.cls}">
        <div class="interp-q">❓ ${p.q}</div>
        <div class="interp-a">${p.a}</div>
      </div>
    `).join('');
  }

  /* ══════════════════════════════════════════════════════ */
  /*  LECTURA DE INPUTS                                     */
  /* ══════════════════════════════════════════════════════ */

  function leerParams() {
    const parse = (el, def) => {
      const v = parseFloat(el.value);
      return isNaN(v) ? def : v;
    };
    return {
      N0:   parse(inN0, 800),
      M0:   parse(inM0, 100),
      D0:   parse(inD0, 50),
      a:    parse(inA, 0.001),
      b:    parse(inB, 0.05),
      c:    parse(inC, 0.002),
      k:    parse(inK, 0.1),
      r:    parse(inR, 0.05),
      tmax: parse(inTmax, 50),
      h:    parse(inH, 0.5)
    };
  }

  function cargarPreset(key) {
    const p = ESCENARIOS[key];
    if (!p) return;
    inN0.value = p.N0; inM0.value = p.M0; inD0.value = p.D0;
    inA.value = p.a; inB.value = p.b; inC.value = p.c;
    inK.value = p.k; inR.value = p.r;
    inTmax.value = p.tmax; inH.value = p.h;
  }

  /* ══════════════════════════════════════════════════════ */
  /*  VALIDACIÓN                                            */
  /* ══════════════════════════════════════════════════════ */

  function validar(p) {
    const errores = [];
    if (p.N0 < 0) errores.push('N(0) debe ser ≥ 0');
    if (p.M0 < 0) errores.push('M(0) debe ser ≥ 0');
    if (p.D0 < 0) errores.push('D(0) debe ser ≥ 0');
    if (p.N0 + p.M0 + p.D0 === 0) errores.push('La población total no puede ser 0');
    if (p.h <= 0) errores.push('El paso h debe ser > 0');
    if (p.tmax <= 0) errores.push('t_max debe ser > 0');
    if (p.h > p.tmax) errores.push('El paso h no puede ser mayor que t_max');
    if (p.a < 0 || p.b < 0 || p.c < 0 || p.k < 0 || p.r < 0)
      errores.push('Todas las tasas deben ser ≥ 0');
    return errores;
  }

  /* ══════════════════════════════════════════════════════ */
  /*  EJECUCIÓN PRINCIPAL                                   */
  /* ══════════════════════════════════════════════════════ */

  function ejecutarSimulacion() {
    const p = leerParams();
    const errores = validar(p);

    if (errores.length > 0) {
      alert('Errores en los parámetros:\n' + errores.join('\n'));
      return;
    }

    const params = { a: p.a, b: p.b, c: p.c, k: p.k, r: p.r };
    const datos  = rk4(p.N0, p.M0, p.D0, params, p.tmax, p.h);

    // Mostrar resultados
    resultsDiv.classList.remove('hidden');

    renderKPIs(datos, params, p.N0, p.M0, p.D0);
    renderTabla(datos);
    renderChartMain(datos);
    renderChartPhase(datos);
    renderChartRates(datos);
    renderInterpretacion(datos, params, p.N0, p.M0, p.D0);

    // Scroll suave
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ══════════════════════════════════════════════════════ */
  /*  EVENTOS                                               */
  /* ══════════════════════════════════════════════════════ */

  selEscen.addEventListener('change', () => {
    if (selEscen.value !== 'custom') {
      cargarPreset(selEscen.value);
    }
  });

  btnRun.addEventListener('click', () => {
    btnRun.classList.add('loading');
    btnRun.innerHTML = '⏳ Calculando RK4...';
    setTimeout(() => {
      try {
        ejecutarSimulacion();
      } catch (err) {
        console.error('Error en Escenario G:', err);
        alert('Error al simular. Verifica los parámetros.');
      } finally {
        btnRun.classList.remove('loading');
        btnRun.innerHTML = '<span class="btn-icon">▶</span> Ejecutar Simulación RK4';
      }
    }, 50);
  });

  // Cambiar a "custom" al editar cualquier input manualmente
  [inN0, inM0, inD0, inA, inB, inC, inK, inR, inTmax, inH].forEach(el => {
    el.addEventListener('input', () => { selEscen.value = 'custom'; });
  });

})();