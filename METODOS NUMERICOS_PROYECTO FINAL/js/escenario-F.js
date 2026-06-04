/**
 * escenario-F.js
 * Escenario F: Rumores de Desabastecimiento — Sistemas Mal Condicionados
 * Algoritmos: Regla de Cramer 3x3 + Número de Condición κ(A) = ‖A‖∞ · ‖A⁻¹‖∞
 */

'use strict';

(function EscenarioF() {

  /* ── Referencias DOM ──────────────────────────────────── */
  const selRumorTipo   = document.getElementById('f-rumor-tipo');
  const sliderPerturb  = document.getElementById('f-perturbacion');
  const lblPerturb     = document.getElementById('f-perturbacion-val');
  const selPreset      = document.getElementById('f-preset');
  const btnRun         = document.getElementById('f-btn-run');
  const resultsDiv     = document.getElementById('f-results');

  /* ── Chart instances ──────────────────────────────────── */
  let chartBar  = null;
  let chartLine = null;

  /* ══════════════════════════════════════════════════════ */
  /*  PRESETS DE MATRICES                                   */
  /* ══════════════════════════════════════════════════════ */
  const PRESETS = {
    bien: {
      label: 'Bien condicionada',
      A: [
        [4,  1,  0],
        [1,  3,  1],
        [0,  1,  5]
      ],
      b: [100, 150, 200]
    },
    mal: {
      label: 'Mal condicionada',
      /* Filas casi linealmente dependientes → κ grande */
      A: [
        [1.000, 0.999, 0.998],
        [0.999, 0.998, 0.997],
        [0.998, 0.997, 0.996]
      ],
      b: [100, 150, 200]
    },
    critica: {
      label: 'Crítica (casi singular)',
      A: [
        [1.0000, 1.0001, 1.0002],
        [1.0001, 1.0002, 1.0003],
        [1.0002, 1.0003, 1.0004]
      ],
      b: [300, 450, 600]
    }
  };

  /* ══════════════════════════════════════════════════════ */
  /*  ÁLGEBRA LINEAL 3×3                                    */
  /* ══════════════════════════════════════════════════════ */

  /** Determinante 3×3 por cofactores */
  function det3(M) {
    return (
      M[0][0] * (M[1][1]*M[2][2] - M[1][2]*M[2][1]) -
      M[0][1] * (M[1][0]*M[2][2] - M[1][2]*M[2][0]) +
      M[0][2] * (M[1][0]*M[2][1] - M[1][1]*M[2][0])
    );
  }

  /** Regla de Cramer — resuelve Ax = b, devuelve {x, dets} */
  function cramer3(A, b) {
    const detA = det3(A);
    const dets = [detA];

    const solutions = [];
    for (let i = 0; i < 3; i++) {
      // Construir Aᵢ: reemplazar columna i con b
      const Ai = A.map((row, r) =>
        row.map((val, c) => c === i ? b[r] : val)
      );
      const detAi = det3(Ai);
      dets.push(detAi);
      solutions.push(detA !== 0 ? detAi / detA : Infinity);
    }
    return { x: solutions, dets };
  }

  /** Norma infinito de una matriz n×n (máx suma absoluta de fila) */
  function normInf(M) {
    return Math.max(...M.map(row =>
      row.reduce((sum, v) => sum + Math.abs(v), 0)
    ));
  }

  /** Inversa de una matriz 3×3 usando fórmula de adjuntos */
  function inv3(M) {
    const d = det3(M);
    if (Math.abs(d) < 1e-15) return null; // singular

    const cofactor = (r, c) => {
      // Submatriz 2x2 eliminando fila r y columna c
      const sub = M
        .filter((_, i) => i !== r)
        .map(row => row.filter((_, j) => j !== c));
      const sign = ((r + c) % 2 === 0) ? 1 : -1;
      return sign * (sub[0][0] * sub[1][1] - sub[0][1] * sub[1][0]);
    };

    // Transpuesta de la matriz de cofactores (adjunta)
    const adj = [];
    for (let i = 0; i < 3; i++) {
      adj[i] = [];
      for (let j = 0; j < 3; j++) {
        adj[i][j] = cofactor(j, i) / d;  // transpuesta
      }
    }
    return adj;
  }

  /** Número de condición κ(A) = ‖A‖∞ · ‖A⁻¹‖∞ */
  function conditionNumber(A) {
    const Ainv = inv3(A);
    if (!Ainv) return Infinity;
    return normInf(A) * normInf(Ainv);
  }

  /** Perturba la matriz A por un factor δ dependiendo del tipo de rumor */
  function perturbarMatriz(A, b, pct, tipoIdx) {
    const delta = pct / 100;
    // Perturbamos diferentes entradas según el tipo de rumor
    const Ap = A.map(row => [...row]);
    const bp = [...b];

    // Tipos: 0=bajo(diagonal), 1=medio(fila0), 2=alto(todas), 3=pánico(b), 4=stock(col), 5=demanda(b+A)
    switch (tipoIdx) {
      case 0: // Rumor bajo — pequeña perturbación diagonal
        for (let i = 0; i < 3; i++) Ap[i][i] *= (1 + delta * 0.3);
        break;
      case 1: // Rumor medio — primera fila de A
        Ap[0] = Ap[0].map(v => v * (1 + delta));
        break;
      case 2: // Rumor alto — toda la matriz
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++)
            Ap[i][j] *= (1 + delta * (i === j ? 1.2 : 0.8));
        break;
      case 3: // Pánico de compra — vector b se amplifica
        for (let i = 0; i < 3; i++) bp[i] *= (1 + delta * 1.5);
        break;
      case 4: // Reducción de stock — columna 2 de A disminuye
        for (let i = 0; i < 3; i++) Ap[i][2] *= (1 - delta);
        break;
      case 5: // Aumento artificial de demanda — b y A última fila
        for (let i = 0; i < 3; i++) bp[i] *= (1 + delta);
        Ap[2] = Ap[2].map(v => v * (1 + delta * 0.5));
        break;
    }
    return { Ap, bp };
  }

  /* ══════════════════════════════════════════════════════ */
  /*  RENDERIZADO DE MATRICES EN DOM                        */
  /* ══════════════════════════════════════════════════════ */

  function renderMatrix(containerId, A, isVector = false) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '';
    if (isVector) {
      A.forEach(v => {
        const row = document.createElement('div');
        row.className = 'matrix-row';
        const cell = document.createElement('span');
        cell.className = 'matrix-cell';
        cell.textContent = Number(v).toFixed(4);
        row.appendChild(cell);
        el.appendChild(row);
      });
    } else {
      A.forEach(row => {
        const rowEl = document.createElement('div');
        rowEl.className = 'matrix-row';
        row.forEach(v => {
          const cell = document.createElement('span');
          cell.className = 'matrix-cell';
          cell.textContent = Number(v).toFixed(4);
          rowEl.appendChild(cell);
        });
        el.appendChild(rowEl);
      });
    }
  }

  /* ══════════════════════════════════════════════════════ */
  /*  RENDERIZADO DE TABLA DE RESULTADOS                    */
  /* ══════════════════════════════════════════════════════ */

  function renderTablaResultados(xOrig, xPert) {
    const tbody = document.getElementById('f-table-body');
    tbody.innerHTML = '';
    const labels = ['Zona A (x₁)', 'Zona B (x₂)', 'Zona C (x₃)'];

    xOrig.forEach((v, i) => {
      const vp = xPert[i];
      const deltaAbs = Math.abs(vp - v);
      const deltaRel = Math.abs(v) > 1e-10
        ? (deltaAbs / Math.abs(v)) * 100
        : (Math.abs(vp) > 1e-10 ? Infinity : 0);

      let cls = '';
      if (deltaRel > 100)     cls = 'cell-danger';
      else if (deltaRel > 20) cls = 'cell-warning';
      else                    cls = 'cell-success';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${labels[i]}</td>
        <td>${isFinite(v)  ? v.toFixed(4)  : '∞'}</td>
        <td>${isFinite(vp) ? vp.toFixed(4) : '∞'}</td>
        <td class="${cls}">${isFinite(deltaAbs) ? deltaAbs.toFixed(4) : '∞'}</td>
        <td class="${cls}">${isFinite(deltaRel) ? deltaRel.toFixed(2) + '%' : '∞'}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderTablaDets(detA, dets, kappa) {
    const tbody = document.getElementById('f-table-dets-body');
    tbody.innerHTML = '';
    const kappaStr = isFinite(kappa)
      ? kappa.toLocaleString('es', { maximumFractionDigits: 2 })
      : '∞';
    const condLabel = kappa < 10 ? 'Bien condicionado' :
                      kappa < 1000 ? 'Moderadamente mal' : 'MAL CONDICIONADO';
    const condCls   = kappa < 10 ? 'cell-success' :
                      kappa < 1000 ? 'cell-warning' : 'cell-danger';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${detA.toExponential(3)}</td>
      <td>${dets[1].toExponential(3)}</td>
      <td>${dets[2].toExponential(3)}</td>
      <td>${dets[3].toExponential(3)}</td>
      <td class="${condCls}">${kappaStr}</td>
      <td class="${condCls}">${condLabel}</td>
    `;
    tbody.appendChild(tr);
  }

  /* ══════════════════════════════════════════════════════ */
  /*  KPI BAR                                               */
  /* ══════════════════════════════════════════════════════ */

  function renderKPIs(kappa, deltaRels, pct) {
    const bar = document.getElementById('f-kpi-bar');
    const maxDelta = Math.max(...deltaRels.filter(isFinite));
    const zonaVulnerable = ['Zona A', 'Zona B', 'Zona C'][
      deltaRels.indexOf(Math.max(...deltaRels))
    ];

    const kappaClass = kappa > 1000 ? 'danger' : kappa > 100 ? 'warning' : 'success';
    const deltaClass = maxDelta > 100 ? 'danger' : maxDelta > 20 ? 'warning' : 'success';

    bar.innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">κ(A) — Número de Condición</span>
        <span class="kpi-value ${kappaClass}">${
          isFinite(kappa) ? kappa.toExponential(2) : '∞'
        }</span>
        <span class="kpi-sub">${kappa > 1000 ? 'Sistema mal condicionado' : kappa > 100 ? 'Moderadamente inestable' : 'Sistema estable'}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Perturbación aplicada</span>
        <span class="kpi-value warning">${pct}%</span>
        <span class="kpi-sub">Sobre la matriz original</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Error relativo máximo</span>
        <span class="kpi-value ${deltaClass}">${isFinite(maxDelta) ? maxDelta.toFixed(1) + '%' : '∞'}</span>
        <span class="kpi-sub">En la solución perturbada</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Zona más vulnerable</span>
        <span class="kpi-value ${deltaClass}">${zonaVulnerable}</span>
        <span class="kpi-sub">Mayor cambio en asignación</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Amplificación del error</span>
        <span class="kpi-value ${kappaClass}">${
          isFinite(maxDelta) && pct > 0
            ? (maxDelta / pct).toFixed(1) + '×'
            : '∞'
        }</span>
        <span class="kpi-sub">Error salida / error entrada</span>
      </div>
    `;
  }

  /* ══════════════════════════════════════════════════════ */
  /*  GRÁFICOS                                              */
  /* ══════════════════════════════════════════════════════ */

  const CHART_DEFAULTS = {
    color: '#8b90a8',
    font: { family: "'IBM Plex Mono', monospace", size: 11 }
  };

  function renderChartBar(xOrig, xPert) {
    const ctx = document.getElementById('f-chart').getContext('2d');
    if (chartBar) chartBar.destroy();

    const labels = ['Zona A (x₁)', 'Zona B (x₂)', 'Zona C (x₃)'];
    const origClean = xOrig.map(v => isFinite(v) ? +v.toFixed(4) : 0);
    const pertClean = xPert.map(v => isFinite(v) ? +v.toFixed(4) : 0);

    chartBar = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Solución original (x)',
            data: origClean,
            backgroundColor: 'rgba(240,165,0,0.7)',
            borderColor: '#f0a500',
            borderWidth: 1.5,
            borderRadius: 4
          },
          {
            label: 'Solución perturbada (x*)',
            data: pertClean,
            backgroundColor: 'rgba(224,82,82,0.7)',
            borderColor: '#e05252',
            borderWidth: 1.5,
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#8b90a8', font: CHART_DEFAULTS.font } },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.dataset.label}: ${ctx.raw}`
            }
          }
        },
        scales: {
          x: { ticks: { color: '#8b90a8', font: CHART_DEFAULTS.font }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#8b90a8', font: CHART_DEFAULTS.font }, grid: { color: 'rgba(255,255,255,0.05)' } }
        }
      }
    });
  }

  /** Gráfico de error relativo vs porcentaje de perturbación */
  function renderChartErrorVsPct(A, b, tipoIdx) {
    const ctx = document.getElementById('f-chart2').getContext('2d');
    if (chartLine) chartLine.destroy();

    const pcts = [];
    const errZonaA = [], errZonaB = [], errZonaC = [];

    for (let p = 0; p <= 20; p += 0.5) {
      const { Ap, bp } = perturbarMatriz(A, b, p, tipoIdx);
      const { x: xO } = cramer3(A, b);
      const { x: xP } = cramer3(Ap, bp);
      pcts.push(p);
      errZonaA.push(Math.abs(xO[0]) > 1e-10
        ? +((Math.abs(xP[0]-xO[0])/Math.abs(xO[0]))*100).toFixed(3) : 0);
      errZonaB.push(Math.abs(xO[1]) > 1e-10
        ? +((Math.abs(xP[1]-xO[1])/Math.abs(xO[1]))*100).toFixed(3) : 0);
      errZonaC.push(Math.abs(xO[2]) > 1e-10
        ? +((Math.abs(xP[2]-xO[2])/Math.abs(xO[2]))*100).toFixed(3) : 0);
    }

    chartLine = new Chart(ctx, {
      type: 'line',
      data: {
        labels: pcts,
        datasets: [
          { label: 'Zona A', data: errZonaA, borderColor: '#f0a500', backgroundColor: 'rgba(240,165,0,0.1)', tension: 0.3, pointRadius: 0, borderWidth: 2 },
          { label: 'Zona B', data: errZonaB, borderColor: '#3ecfcf', backgroundColor: 'rgba(62,207,207,0.1)', tension: 0.3, pointRadius: 0, borderWidth: 2 },
          { label: 'Zona C', data: errZonaC, borderColor: '#e05252', backgroundColor: 'rgba(224,82,82,0.1)', tension: 0.3, pointRadius: 0, borderWidth: 2 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#8b90a8', font: CHART_DEFAULTS.font } },
          tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.raw.toFixed(2)}%` } }
        },
        scales: {
          x: {
            title: { display: true, text: 'Perturbación (%)', color: '#8b90a8' },
            ticks: { color: '#8b90a8', font: CHART_DEFAULTS.font, maxTicksLimit: 10 },
            grid: { color: 'rgba(255,255,255,0.05)' }
          },
          y: {
            title: { display: true, text: 'Error relativo (%)', color: '#8b90a8' },
            ticks: { color: '#8b90a8', font: CHART_DEFAULTS.font },
            grid: { color: 'rgba(255,255,255,0.05)' }
          }
        }
      }
    });
  }

  /* ══════════════════════════════════════════════════════ */
  /*  INTERPRETACIÓN CRÍTICA                                */
  /* ══════════════════════════════════════════════════════ */

  function renderInterpretacion(kappa, deltaRels, pct, xOrig, xPert) {
    const contenedor = document.getElementById('f-interpretation');
    const maxDelta = Math.max(...deltaRels.filter(isFinite));
    const zonaVulIdx = deltaRels.indexOf(Math.max(...deltaRels));
    const zonas = ['A', 'B', 'C'];

    const isMal = kappa > 1000;
    const isModerate = kappa >= 100 && kappa <= 1000;
    const isBien = kappa < 100;

    const amplif = pct > 0 && isFinite(maxDelta) ? (maxDelta / pct).toFixed(1) : '∞';

    const preguntas = [
      {
        q: '¿Qué pasa si la demanda aumenta solo un 5%?',
        a: isMal
          ? `Con κ(A) ≈ ${kappa.toExponential(1)}, un rumor del 5% en la demanda genera un error relativo de hasta <strong>${maxDelta.toFixed(1)}%</strong> en las asignaciones. El sistema amplifica el error <strong>${amplif}×</strong>, convirtiendo un pequeño rumor en una crisis logística real.`
          : `Con κ(A) ≈ ${kappa.toExponential(1)}, un cambio del 5% genera un error relativo de solo <strong>${maxDelta.toFixed(1)}%</strong>. El sistema responde de forma proporcional: el rumor no se amplifica peligrosamente.`,
        cls: isMal ? 'alert-danger' : 'alert-success'
      },
      {
        q: '¿La solución cambia poco o demasiado?',
        a: maxDelta > 100
          ? `La solución cambia <strong>drásticamente</strong>: la asignación a la Zona ${zonas[zonaVulIdx]} varía de ${xOrig[zonaVulIdx]?.toFixed(2)} a ${xPert[zonaVulIdx]?.toFixed(2)} unidades (Δ = ${deltaRels[zonaVulIdx].toFixed(1)}%). Este es el síntoma clásico de un sistema mal condicionado.`
          : maxDelta > 20
          ? `La solución cambia <strong>moderadamente</strong>: hay perturbaciones notables pero el sistema no colapsa. La Zona ${zonas[zonaVulIdx]} es la más afectada con un Δ = ${deltaRels[zonaVulIdx].toFixed(1)}%.`
          : `La solución cambia <strong>poco</strong>: el sistema es estable. El cambio máximo es ${maxDelta.toFixed(1)}% en la Zona ${zonas[zonaVulIdx]}, una variación manejable.`,
        cls: maxDelta > 100 ? 'alert-danger' : maxDelta > 20 ? 'alert-warning' : 'alert-success'
      },
      {
        q: '¿El sistema es estable o mal condicionado?',
        a: isMal
          ? `<strong>MAL CONDICIONADO</strong> (κ ≈ ${kappa.toExponential(2)}). Las filas de la matriz logística son casi linealmente dependientes, por lo que det(A) ≈ 0. Matemáticamente, la red de distribución opera al borde de la singularidad: cualquier rumor, por pequeño que sea, puede generar asignaciones caóticas.`
          : isModerate
          ? `<strong>Moderadamente inestable</strong> (κ ≈ ${kappa.toExponential(2)}). El sistema no es caótico pero tampoco robusto. Perturbaciones superiores al 10% pueden generar decisiones logísticas equivocadas.`
          : `<strong>Bien condicionado</strong> (κ ≈ ${kappa.toExponential(2)}). La red logística es matemáticamente robusta: los rumores generan errores proporcionales a su magnitud, sin amplificación peligrosa.`,
        cls: isMal ? 'alert-danger' : isModerate ? 'alert-warning' : 'alert-success'
      },
      {
        q: '¿Cómo afecta el rumor al abastecimiento?',
        a: isMal
          ? `El rumor actúa como una <strong>perturbación resonante</strong>: al estar la matriz mal condicionada, la red logística no puede distinguir entre demanda real y demanda inflada por pánico. El sistema intenta reasignar recursos masivamente, pero como las ecuaciones son casi dependientes, las soluciones saltan a valores irreales, generando tanto desabastecimiento artificial como sobrestock en zonas equivocadas.`
          : `El rumor genera una reasignación proporcionada de recursos. Con κ(A) bajo, la red logística tiene suficiente "margen algebraico" para absorber la perturbación sin colapsar.`,
        cls: isMal ? 'alert-danger' : 'alert-info'
      },
      {
        q: '¿Qué zona o mercado se vuelve más vulnerable?',
        a: `La <strong>Zona ${zonas[zonaVulIdx]}</strong> es la más vulnerable con un error relativo de <strong>${deltaRels[zonaVulIdx].toFixed(1)}%</strong>. ${
          zonaVulIdx === 0
            ? 'Zona A actúa como pivote de la red; su desabastecimiento se propaga en cascada.'
            : zonaVulIdx === 1
            ? 'Zona B es el nodo central de distribución; su inestabilidad afecta a las demás zonas.'
            : 'Zona C, siendo el punto final de la cadena, acumula los errores de las etapas anteriores.'
        } Se recomienda priorizar la verificación de datos en esta zona durante una crisis.`,
        cls: 'alert-warning'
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
  /*  EJECUCIÓN PRINCIPAL                                   */
  /* ══════════════════════════════════════════════════════ */

  function ejecutarSimulacion() {
    const presetKey = selPreset.value;
    const { A, b } = PRESETS[presetKey];
    const pct = parseInt(sliderPerturb.value, 10);
    const tipoIdx = selRumorTipo.selectedIndex;

    // Perturbar
    const { Ap, bp } = perturbarMatriz(A, b, pct, tipoIdx);

    // Cramer original
    const { x: xOrig, dets } = cramer3(A, b);

    // Cramer perturbado
    const { x: xPert } = cramer3(Ap, bp);

    // Número de condición
    const kappa = conditionNumber(A);

    // Errores relativos
    const deltaRels = xOrig.map((v, i) =>
      Math.abs(v) > 1e-10
        ? (Math.abs(xPert[i] - v) / Math.abs(v)) * 100
        : (Math.abs(xPert[i]) > 1e-10 ? Infinity : 0)
    );

    // Renderizar matrices
    renderMatrix('f-matrix-A', A);
    renderMatrix('f-vector-b', b, true);
    renderMatrix('f-matrix-Ap', Ap);

    // Mostrar resultados
    resultsDiv.classList.remove('hidden');

    // Poblar UI
    renderKPIs(kappa, deltaRels, pct);
    renderTablaResultados(xOrig, xPert);
    renderTablaDets(dets[0], dets, kappa);
    renderChartBar(xOrig, xPert);
    renderChartErrorVsPct(A, b, tipoIdx);
    renderInterpretacion(kappa, deltaRels, pct, xOrig, xPert);

    // Scroll suave a resultados
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ══════════════════════════════════════════════════════ */
  /*  EVENTOS                                               */
  /* ══════════════════════════════════════════════════════ */

  sliderPerturb.addEventListener('input', () => {
    lblPerturb.textContent = sliderPerturb.value;
    // Sincronizar slider con selector de tipo si hay preset
    const tipo = selRumorTipo.value;
    if (parseFloat(tipo) > 0) {
      sliderPerturb.value = Math.round(parseFloat(tipo) * 100);
      lblPerturb.textContent = sliderPerturb.value;
    }
  });

  selRumorTipo.addEventListener('change', () => {
    const val = parseFloat(selRumorTipo.value);
    const pctSugerido = Math.round(val * 100);
    sliderPerturb.value = pctSugerido;
    lblPerturb.textContent = pctSugerido;
  });

  // Cambio de preset → mostrar matrices inmediatamente
  selPreset.addEventListener('change', () => {
    const { A, b } = PRESETS[selPreset.value];
    renderMatrix('f-matrix-A', A);
    renderMatrix('f-vector-b', b, true);
  });

  btnRun.addEventListener('click', () => {
    btnRun.classList.add('loading');
    btnRun.textContent = '⏳ Calculando...';
    // Defer para permitir repaint del botón
    setTimeout(() => {
      try {
        ejecutarSimulacion();
      } catch (err) {
        console.error('Error en Escenario F:', err);
        alert('Error al calcular. Verifica los datos.');
      } finally {
        btnRun.classList.remove('loading');
        btnRun.innerHTML = '<span class="btn-icon">▶</span> Ejecutar Simulación';
      }
    }, 50);
  });

  /* ── Inicializar matrices al cargar ──────────────────── */
  (function init() {
    const { A, b } = PRESETS['mal'];
    renderMatrix('f-matrix-A', A);
    renderMatrix('f-vector-b', b, true);
    // Inicializar matriz perturbada con 5%
    const { Ap } = perturbarMatriz(A, b, 5, 1);
    renderMatrix('f-matrix-Ap', Ap);
  })();

})();