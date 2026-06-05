/**
 * escenario-B.js
 * Escenario B: Vaciado crítico de reservas en plantas de carburantes
 * Métodos: Euler, Heun, RK4
 * Respuestas explícitas a las preguntas del desafío
 */

document.addEventListener("DOMContentLoaded", () => {
    // Elementos de la interfaz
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

    btnRun.addEventListener("click", () => {
        ejecutarSimulacionB();
    });

    function ejecutarSimulacionB() {
        // Capturar condiciones iniciales
        const R0 = parseFloat(inputR0.value) || 50000;
        let entrada = parseFloat(inputEntrada.value) || 8000;
        let consumo = parseFloat(inputConsumo.value) || 12000;
        const tmax = parseFloat(inputTmax.value) || 15;
        const h = parseFloat(inputH.value) || 0.5;

        // Modificar según el tipo de crisis social
        const escenario = selectCrisis.value;
        let reporteCrisis = "";
        
        if (escenario === "panico") {
            consumo = consumo * 1.5;
            reporteCrisis = "🚨 <strong>Efecto Pánico Colectivo:</strong> Las compras nerviosas incrementaron la demanda diaria de la población en un 50%.";
        } else if (escenario === "bloqueo") {
            entrada = 0;
            reporteCrisis = "🚫 <strong>Bloqueo de Carreteras:</strong> El flujo de suministro entrante cayó a 0 L/día debido al cerco logístico.";
        } else if (escenario === "critico") {
            entrada = 0;
            consumo = consumo * 2.0;
            reporteCrisis = "💀 <strong>Colapso de Seguridad Energética:</strong> Bloqueo total de vías de ingreso combinado con consumo duplicado por desespero social.";
        } else {
            reporteCrisis = "🟢 <strong>Régimen de Operación Normal:</strong> Los niveles de importación y demanda se mantienen estables.";
        }

        // Definición de la EDO: dR/dt = Entrada - Consumo
        const f = (t, r) => entrada - consumo;

        // Calcular con los 3 métodos
        const datosEuler = calcularEuler(f, R0, tmax, h);
        const datosHeun = calcularHeun(f, R0, tmax, h);
        const datosRK4 = calcularRK4(f, R0, tmax, h);

        // Umbral crítico (15% del inicial)
        const umbralCritico = R0 * 0.15;
        let diaColapso = -1;
        
        for (let punto of datosRK4) {
            if (punto.r <= umbralCritico) {
                diaColapso = punto.t;
                break;
            }
        }

        renderizarResultadosB(datosEuler, datosHeun, datosRK4, umbralCritico, diaColapso, R0, reporteCrisis, entrada, consumo, escenario);
    }

    // ==================== MÉTODOS NUMÉRICOS ====================
    
    function calcularEuler(f, R0, tmax, h) {
        let puntos = [{ t: 0, r: R0 }];
        let t = 0;
        let r = R0;
        while (t < tmax) {
            r = r + h * f(t, r);
            t = parseFloat((t + h).toFixed(4));
            puntos.push({ t: t, r: Math.max(0, r) });
            if (r <= 0) break;
        }
        return puntos;
    }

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

    // ==================== RENDERIZADO ====================

    function renderizarResultadosB(euler, heun, rk4, umbral, diaColapso, R0, reporteCrisis, entrada, consumo, escenario) {
        resultsWrapper.classList.remove("hidden");

        const ultRK4 = rk4[rk4.length - 1].r;
        const estadoPlanta = ultRK4 <= umbral ? "⚠️ ALERTA CRÍTICA" : "🟢 OPERATIVO";
        const mensajeAutonomia = diaColapso !== -1 ? `Día ${diaColapso.toFixed(1)}` : "Estable (>15 días)";

        // KPIs
        kpiBar.innerHTML = `
            <div class="kpi-card"><h5>⏰ Autonomía Estratégica</h5><h3>${mensajeAutonomia}</h3></div>
            <div class="kpi-card"><h5>⛽ Reserva Final (RK4)</h5><h3>${ultRK4.toFixed(0)} L</h3></div>
            <div class="kpi-card"><h5>⚠️ Estado de Alerta</h5><h3>${estadoPlanta}</h3></div>
        `;

        // Tabla de datos (RK4)
        tableBody.innerHTML = rk4.map(p => `
            <tr class="${p.r <= umbral ? 'table-highlight' : ''}">
                <td>Día ${p.t.toFixed(1)}</td>
                <td><strong>${p.r.toFixed(0)}</strong> Litros</td>
                <td>${p.r <= umbral ? '❌ Reserva Crítica' : '✅ Nivel Seguro'}</td>
            </tr>
        `).join('');

        // Calcular diferencias entre métodos para la comparación
        let errorEulerRK4 = 0;
        let errorHeunRK4 = 0;
        for (let i = 0; i < rk4.length && i < euler.length; i++) {
            errorEulerRK4 = Math.max(errorEulerRK4, Math.abs(euler[i].r - rk4[i].r) / (rk4[i].r + 1));
            errorHeunRK4 = Math.max(errorHeunRK4, Math.abs(heun[i].r - rk4[i].r) / (rk4[i].r + 1));
        }
        
        let estabilidadMsg = "";
        if (errorEulerRK4 > 0.05) {
            estabilidadMsg = "🔬 <strong>RK4 es el más preciso</strong> (error O(h⁴)). Euler (O(h)) acumula error rápidamente. Heun (O(h²)) tiene precisión intermedia.";
        } else {
            estabilidadMsg = "✅ Todos los métodos son estables para este paso h, pero RK4 sigue siendo el más confiable para escenarios críticos.";
        }

        // Explicación de diferencias entre métodos
        let diferenciasMetodos = `
            <strong>📐 Euler (1er orden):</strong> Error local O(h²), error global O(h). Es el más simple pero acumula error rápidamente.<br>
            <strong>📈 Heun (2do orden):</strong> Error local O(h³), error global O(h²). Mejora la precisión promediando dos pendientes.<br>
            <strong>🎯 RK4 (4to orden):</strong> Error local O(h⁵), error global O(h⁴). Es el más preciso porque promedia 4 pendientes en cada paso.
        `;

        // ==================== ANÁLISIS CRÍTICO CON RESPUESTAS EXPLÍCITAS ====================
        interpretationDiv.innerHTML = `
            <div class="interp-item alert-info">
                <div class="interp-q">📌 ESCENARIO SELECCIONADO: ${selectCrisis.options[selectCrisis.selectedIndex]?.text || 'Normal'}</div>
                <div class="interp-a">${reporteCrisis}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">⏰ ¿EN CUÁNTOS DÍAS LA RESERVA LLEGA A NIVEL CRÍTICO?</div>
                <div class="interp-a">La reserva alcanza el nivel crítico (${umbral.toFixed(0)} L, 15% del inicial de ${R0.toFixed(0)} L) en el <strong>${diaColapso !== -1 ? 'día ' + diaColapso.toFixed(1) : 'no se alcanza en el período simulado'}</strong>.</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">📈 ¿QUÉ PASA SI AUMENTA EL CONSUMO DIARIO?</div>
                <div class="interp-a">${escenario === 'panico' || escenario === 'critico' ? '⚠️ El consumo aumentó un 50-100% por pánico, reduciendo drásticamente la autonomía de la planta. El día de colapso se adelanta significativamente.' : 'En el escenario actual, el consumo se mantiene estable en ${consumo} L/día.'}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">🚫 ¿QUÉ PASA SI SE REDUCE EL ABASTECIMIENTO?</div>
                <div class="interp-a">${escenario === 'bloqueo' || escenario === 'critico' ? '⚠️ El abastecimiento se redujo a 0 L/día, acelerando el vaciado de reservas. Sin entrada, la planta se agota más rápido.' : 'El abastecimiento se mantiene constante en ${entrada} L/día.'}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">⚡ ¿QUÉ MÉTODO DA UNA APROXIMACIÓN MÁS ESTABLE?</div>
                <div class="interp-a">${estabilidadMsg}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">🔬 ¿CUÁL ES LA DIFERENCIA ENTRE EULER, HEUN Y RK4?</div>
                <div class="interp-a">${diferenciasMetodos}</div>
            </div>
            
            <div class="interp-item alert-success">
                <div class="interp-q">✅ CONCLUSIÓN PARA LA TOMA DE DECISIONES</div>
                <div class="interp-a">Para simular reservas en crisis, <strong>se recomienda usar RK4</strong> por su alta precisión. El día crítico es <strong>${diaColapso !== -1 ? diaColapso.toFixed(1) : 'no alcanzado'}</strong>. Las autoridades deben tomar medidas antes de este umbral para evitar el desabastecimiento total.</div>
            </div>
        `;

        // Gráfico
        const ctxB = document.getElementById("b-chart-main").getContext("2d");
        if (chartInstanceB) chartInstanceB.destroy();

        const labels = rk4.map(p => `${p.t}`);
        chartInstanceB = new Chart(ctxB, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: 'RK4 (Preciso)', data: rk4.map(p => p.r), borderColor: '#ef4444', borderWidth: 3, pointRadius: 2, tension: 0.1 },
                    { label: 'Heun (2do Orden)', data: heun.map(p => p.r), borderColor: '#f5a623', borderWidth: 2, borderDash: [5, 5], pointRadius: 0, tension: 0.1 },
                    { label: 'Euler (1er Orden)', data: euler.map(p => p.r), borderColor: '#3b82f6', borderWidth: 2, borderDash: [2, 2], pointRadius: 0, tension: 0.1 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: 'Volumen de Reservas (Litros)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
                    x: { title: { display: true, text: 'Tiempo (días)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                },
                plugins: { legend: { labels: { color: '#fff' } } }
            }
        });
    }
});