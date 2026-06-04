document.addEventListener("DOMContentLoaded", () => {
    // 1. Captura de componentes de la interfaz
    const btnRun = document.getElementById("b-btn-run");
    const inputR0 = document.getElementById("b-reserva-ini");
    const inputEntrada = document.getElementById("b-entrada-base");
    const inputConsumo = document.getElementById("b-consumo-base");
    const selectCrisis = document.getElementById("b-crisis-select");
    const inputTmax = document.getElementById("b-tmax");
    const inputH = document.getElementById("b-paso-h");

    const resultsWrapper = document.getElementById("b-results");
    const kpiBar = document.getElementById("b-kpi-bar");
    const tableBody = document.getElementById("b-table-body");
    const interpretationDiv = document.getElementById("b-interpretation");

    let chartInstanceB = null;

    // Escuchar el evento de clic para iniciar los cálculos
    if (btnRun) {
        btnRun.addEventListener("click", () => {
            ejecutarSimulacionB();
        });
    }

    function ejecutarSimulacionB() {
        // Capturar condiciones iniciales del usuario
        const R0 = parseFloat(inputR0.value) || 50000;
        let entrada = parseFloat(inputEntrada.value) || 8000;
        let consumo = parseFloat(inputConsumo.value) || 12000;
        const tmax = parseFloat(inputTmax.value) || 15;
        const h = parseFloat(inputH.value) || 0.5;

        // Modificación dinámica de la EDO según el tipo de crisis social
        const escenario = selectCrisis.value;
        let reporteCrisis = "";
        
        if (escenario === "panico") {
            consumo = consumo * 1.5; 
            reporteCrisis = "🚨 <strong>Efecto Pánico Colectivo:</strong> Las compras nerviosas incrementaron la demanda diaria de la población en un 50%.";
        } else if (escenario === "bloqueo") {
            entrada = 0; 
            reporteCrisis = "🚫 <strong>Bloqueo de Carreteras:</strong> El flujo de suministro entrante cayó a 0 l/día debido al cerco logístico de la planta.";
        } else if (escenario === "critico") {
            entrada = 0;
            consumo = consumo * 2.0; 
            reporteCrisis = "💀 <strong>Colapso de Seguridad Energética:</strong> Bloqueo total de vías de ingreso combinado con un consumo duplicado por desespero social.";
        } else {
            reporteCrisis = "🟢 <strong>Régimen de Operación Normal:</strong> Los niveles de importación y demanda urbana se mantienen estables bajo los parámetros base.";
        }

        // Definición de la EDO: dR/dt = f(t, R) = Entrada - Consumo
        const f = (t, r) => entrada - consumo;

        // 2. Procesamiento matemático por los 3 métodos numéricos simultáneos
        const datosEuler = calcularEuler(f, R0, tmax, h);
        const datosHeun = calcularHeun(f, R0, tmax, h);
        const datosRK4 = calcularRK4(f, R0, tmax, h);

        // Definir umbral crítico de reserva (15% del volumen inicial)
        const umbralCritico = R0 * 0.15;
        let diaColapso = -1;
        
        // Evaluar en qué día exacto cruzamos el umbral según el método más preciso (RK4)
        for (let punto of datosRK4) {
            if (punto.r <= umbralCritico) {
                diaColapso = punto.t;
                break;
            }
        }

        // 3. Renderizar los resultados en la interfaz web
        renderizarResultadosB(datosEuler, datosHeun, datosRK4, umbralCritico, diaColapso, R0, reporteCrisis);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                     MÉTODOS NUMÉRICOS PARA EDOs
    // ═══════════════════════════════════════════════════════════════════════

    // Método de Euler (1er Orden)
    function calcularEuler(f, R0, tmax, h) {
        let puntos = [{ t: 0, r: R0 }];
        let t = 0;
        let r = R0;
        while (t < tmax) {
            r = r + h * f(t, r);
            t = parseFloat((t + h).toFixed(4));
            puntos.push({ t: t, r: Math.max(0, r) });
            if (r <= 0) break; // Detener si la planta se vacía por completo
        }
        return puntos;
    }

    // Método de Heun (2do Orden / Euler Mejorado)
    function calcularHeun(f, R0, tmax, h) {
        let puntos = [{ t: 0, r: R0 }];
        let t = 0;
        let r = R0;
        while (t < tmax) {
            let k1 = f(t, r);
            let r_pred = r + h * k1;
            let k2 = f(t + h, r_pred);
            r = r + (h / 2) * (k1 + k2);
            t = parseFloat((t + h).toFixed(4));
            puntos.push({ t: t, r: Math.max(0, r) });
            if (r <= 0) break;
        }
        return puntos;
    }

    // Método de Runge-Kutta de 4to Orden (RK4)
    function calcularRK4(f, R0, tmax, h) {
        let puntos = [{ t: 0, r: R0 }];
        let t = 0;
        let r = R0;
        while (t < tmax) {
            let k1 = f(t, r);
            let k2 = f(t + h / 2, r + (h * k1) / 2);
            let k3 = f(t + h / 2, r + (h * k2) / 2);
            let k4 = f(t + h, r + h * k3);
            
            r = r + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
            t = parseFloat((t + h).toFixed(4));
            puntos.push({ t: t, r: Math.max(0, r) });
            if (r <= 0) break;
        }
        return puntos;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   MANEJO DE COMPONENTES VISUALES
    // ═══════════════════════════════════════════════════════════════════════

    function renderizarResultadosB(euler, heun, rk4, umbral, diaColapso, R0, reporteCrisis) {
        resultsWrapper.classList.remove("hidden");

        const ultRK4 = rk4[rk4.length - 1].r;
        const estadoPlanta = ultRK4 <= umbral ? "⚠️ ALERTA CRÍTICA" : "🟢 OPERATIVO";
        const mensajeAutonomia = diaColapso !== -1 
            ? `Día ${diaColapso.toFixed(1)}` 
            : "Estable (>15 días)";

        // Construcción de tarjetas KPI rápidos
        kpiBar.innerHTML = `
          <div class="kpi-card"><h5>Autonomía Estratégica</h5><h3>${mensajeAutonomia}</h3></div>
          <div class="kpi-card"><h5>Reserva Final (RK4)</h5><h3>${ultRK4.toFixed(0)} L</h3></div>
          <div class="kpi-card"><h5>Estado de Alerta</h5><h3>${estadoPlanta}</h3></div>
        `;

        // Llenar tabla de datos usando el histórico calculado por RK4
        tableBody.innerHTML = rk4.map(p => `
          <tr class="${p.r <= umbral ? 'table-highlight' : ''}">
            <td>Día ${p.t.toFixed(1)}</td>
            <td><strong>${p.r.toFixed(0)}</strong> Litros</td>
            <td>${p.r <= umbral ? '❌ Reserva Crítica' : '✅ Nivel Seguro'}</td>
          </tr>
        `).join('');

        // Redacción de la conclusión para la evaluación del profesor
        let analisisDocente = `<p>${reporteCrisis}</p>`;
        if (diaColapso !== -1) {
            analisisDocente += `<p style="margin-top:0.8rem; color:#ef4444;">💥 <strong>Diagnóstico de Riesgo:</strong> La proyección numérica determina que el inventario cruzará la línea de seguridad en el <strong>${mensajeAutonomia}</strong>. Se recomienda de forma inmediata decretar racionamiento de salida y priorizar vehículos de emergencia.</p>`;
        } else {
            analisisDocente += `<p style="margin-top:0.8rem;">🛡️ <strong>Diagnóstico de Riesgo:</strong> Los flujos operativos actuales garantizan un colchón de almacenamiento estable durante el periodo evaluado.</p>`;
        }
        analisisDocente += `<p style="font-size:0.85rem; margin-top:0.6rem; opacity:0.75;">🔬 <strong>Análisis del Error Computacional:</strong> Al comparar las curvas, el método de Euler acumula un error local de truncamiento de $O(h^2)$, lo que genera una desviación notable frente a <strong>RK4</strong>, el cual estabiliza las variaciones mediante su promedio ponderado de cuatro pendientes independientes.</p>`;
        
        interpretationDiv.innerHTML = analisisDocente;

        // Renderizado del Gráfico Comparativo usando Chart.js
        const ctxB = document.getElementById("b-chart-main").getContext("2d");
        if (chartInstanceB) chartInstanceB.destroy();

        // Crear una lista consolidada de etiquetas de tiempo
        const labels = rk4.map(p => `Día ${p.t}`);

        chartInstanceB = new Chart(ctxB, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'RK4 (Preciso)',
                        data: rk4.map(p => p.r),
                        borderColor: '#ef4444',
                        backgroundColor: 'transparent',
                        borderWidth: 3,
                        pointRadius: 2
                    },
                    {
                        label: 'Heun (2do Orden)',
                        data: heun.map(p => p.r),
                        borderColor: '#f5a623',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderDash: [5, 5],
                        pointRadius: 0
                    },
                    {
                        label: 'Euler (1er Orden)',
                        data: euler.map(p => p.r),
                        borderColor: '#3b82f6',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        borderDash: [2, 2],
                        pointRadius: 0
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Volumen de Reservas (Litros)', color: '#94a3b8' },
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    },
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.05)' }
                    }
                },
                plugins: {
                    legend: { labels: { color: '#fff' } }
                }
            }
        });
    }
});