/**
 * escenario-A.js
 * Escenario A: Optimización del abastecimiento y red de transporte
 * Métodos: LU, Jacobi, Gauss-Seidel, SOR
 * Respuestas explícitas a las preguntas del desafío
 */

document.addEventListener("DOMContentLoaded", () => {
    // Elementos de la interfaz
    const btnRun = document.getElementById("a-btn-run");
    const selectMetodo = document.getElementById("a-metodo-select");
    const selectBloqueo = document.getElementById("a-bloqueo-select");
    const inputNorte = document.getElementById("a-demanda-norte");
    const inputCentro = document.getElementById("a-demanda-centro");
    const inputSur = document.getElementById("a-demanda-sur");
    const sorConfig = document.getElementById("a-sor-config");
    const omegaSlider = document.getElementById("a-omega-slider");
    const omegaVal = document.getElementById("a-omega-val");
    
    const resultsWrapper = document.getElementById("a-results");
    const kpiBar = document.getElementById("a-kpi-bar");
    const tableBody = document.getElementById("a-table-body");
    const tableMeta = document.getElementById("a-table-meta");
    const interpretationDiv = document.getElementById("a-interpretation");

    let chartInstance = null;
    let escenarioActual = "normal";

    // Mostrar u ocultar slider de SOR según el método seleccionado
    selectMetodo.addEventListener("change", () => {
        if (selectMetodo.value === "sor") {
            sorConfig.classList.remove("hidden");
        } else {
            sorConfig.classList.add("hidden");
        }
    });

    omegaSlider.addEventListener("input", () => {
        omegaVal.textContent = omegaSlider.value;
    });

    btnRun.addEventListener("click", () => {
        ejecutarSimulacionA();
    });

    function ejecutarSimulacionA() {
        // 1. Capturar demandas (Vector b)
        const b_norte = parseFloat(inputNorte.value) || 120;
        const b_centro = parseFloat(inputCentro.value) || 180;
        const b_sur = parseFloat(inputSur.value) || 100;
        let b = [b_norte, b_centro, b_sur];

        // 2. Definir Matriz base A (Flujos logísticos acoplados diagonalmente dominantes)
        let A = [
            [4, 1, 1],
            [1, 5, 2],
            [1, 2, 4]
        ];

        let analisisBloqueo = "";
        let zonaMasAfectada = "";
        let estabilidadMsg = "";
        let sensibilidadMsg = "";
        let demandaMsg = "";
        escenarioActual = selectBloqueo.value;

        // Modificar matriz o demandas según el tipo de conflicto/bloqueo elegido
        if (escenarioActual === "norte") {
            A[0][0] = 1.5;
            b[0] = b[0] * 1.3;
            analisisBloqueo = "⚠️ <strong>Alerta Logística:</strong> El bloqueo en el Eje Norte rompió la diagonal dominancia de la red. Los métodos iterativos sufren para converger y la zona Norte experimenta un déficit severo debido a la baja capacidad de respuesta de la Planta 1.";
            zonaMasAfectada = "Norte";
            estabilidadMsg = "⚠️ El sistema es <strong>inestable</strong> ante el bloqueo. La matriz perdió dominancia diagonal, lo que afecta la convergencia de métodos iterativos.";
            sensibilidadMsg = "El sistema es <strong>muy sensible</strong>. Un pequeño bloqueo en el Norte genera cambios significativos en toda la red.";
            demandaMsg = "⚠️ Al aumentar la demanda en el Norte (+30%), se genera un <strong>déficit significativo</strong> en esa zona.";
        } else if (escenarioActual === "sur") {
            A[2][2] = 2.0;
            A[2][0] = 3.0;
            analisisBloqueo = "🚨 <strong>Crisis del Sur:</strong> El bloqueo de caminos obliga a desviar los camiones cisternas/alimentos por rutas precarias. La Zona Sur presenta la mayor vulnerabilidad operativa del modelo actual.";
            zonaMasAfectada = "Sur";
            estabilidadMsg = "⚠️ El sistema es <strong>moderadamente inestable</strong>. La Zona Sur se vuelve vulnerable operativamente.";
            sensibilidadMsg = "El sistema muestra sensibilidad alta en el nodo Sur debido a la dependencia cruzada.";
            demandaMsg = "⚠️ La demanda en el Sur afecta desproporcionadamente a toda la red logística.";
        } else if (escenarioActual === "critico") {
            A[0][0] = 2.0;
            A[1][1] = 3.0;
            A[2][2] = 2.0;
            b = b.map(val => val * 1.6);
            analisisBloqueo = "💀 <strong>Escenario de Colapso General:</strong> Las compras nerviosas dispararon la demanda un 60%. El sistema logístico se encuentra saturado de forma crítica, requiriendo un racionamiento estratégico inmediato.";
            zonaMasAfectada = "Todas las zonas (colapso general)";
            estabilidadMsg = "💀 El sistema está en <strong>colapso general</strong>. No se garantiza estabilidad operativa.";
            sensibilidadMsg = "El sistema es <strong>extremadamente sensible</strong>. La demanda aumentó un 60%, causando saturación total.";
            demandaMsg = "⚠️ Cuando la demanda aumenta un 60% (escenario crítico), la solución cambia <strong>drásticamente</strong>, causando saturación en todas las zonas.";
        } else {
            analisisBloqueo = "🟢 <strong>Operación Normal:</strong> La infraestructura vial responde de manera óptima. El sistema es estable y la convergencia matemática se logra rápidamente.";
            zonaMasAfectada = "Ninguna (distribución balanceada)";
            estabilidadMsg = "✅ El sistema es <strong>estable</strong>. La matriz es diagonalmente dominante, garantizando convergencia.";
            sensibilidadMsg = "El sistema es <strong>poco sensible</strong>. Pequeños cambios no alteran significativamente la distribución.";
            demandaMsg = "✅ Con demanda normal, la solución se mantiene <strong>estable y balanceada</strong>.";
        }

        // 3. Resolver por el método seleccionado
        const metodo = selectMetodo.value;
        const omega = parseFloat(omegaSlider.value);
        let x = [0, 0, 0];
        let iteraciones = 0;
        let errorFinal = 0;

        if (metodo === "lu") {
            x = resolverLU(A, b);
            iteraciones = "N/A (Método Directo)";
            errorFinal = calcularErrorLineal(A, x, b);
        } else if (metodo === "jacobi") {
            const res = resolverJacobi(A, b);
            x = res.x; iteraciones = res.iter; errorFinal = res.error;
        } else if (metodo === "gauss-seidel") {
            const res = resolverGaussSeidel(A, b);
            x = res.x; iteraciones = res.iter; errorFinal = res.error;
        } else if (metodo === "sor") {
            const res = resolverSOR(A, b, omega);
            x = res.x; iteraciones = res.iter; errorFinal = res.error;
        }

        // Renderizar la información en la página web
        renderizarResultadosA(x, iteraciones, errorFinal, metodo, analisisBloqueo, zonaMasAfectada, estabilidadMsg, sensibilidadMsg, demandaMsg);
    }

    // ==================== ALGORITMOS MATEMÁTICOS ====================

    function resolverLU(A, b) {
        let n = A.length;
        let L = Array(n).fill(0).map(() => Array(n).fill(0));
        let U = Array(n).fill(0).map(() => Array(n).fill(0));

        for (let i = 0; i < n; i++) {
            L[i][i] = 1;
            for (let j = i; j < n; j++) {
                let sum = 0;
                for (let k = 0; k < i; k++) sum += L[i][k] * U[k][j];
                U[i][j] = A[i][j] - sum;
            }
            for (let j = i + 1; j < n; j++) {
                let sum = 0;
                for (let k = 0; k < i; k++) sum += L[j][k] * U[k][i];
                L[j][i] = (A[j][i] - sum) / U[i][i];
            }
        }
        // Sustitución hacia adelante Ly = b
        let y = Array(n).fill(0);
        for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let k = 0; k < i; k++) sum += L[i][k] * y[k];
            y[i] = b[i] - sum;
        }
        // Sustitución hacia atrás Ux = y
        let x = Array(n).fill(0);
        for (let i = n - 1; i >= 0; i--) {
            let sum = 0;
            for (let k = i + 1; k < n; k++) sum += U[i][k] * x[k];
            x[i] = (y[i] - sum) / U[i][i];
        }
        return x;
    }

    function resolverJacobi(A, b, tol = 1e-5, maxIter = 200) {
        let n = A.length;
        let x = [0, 0, 0];
        let x_new = [0, 0, 0];
        let iter = 0;
        let error = 1.0;

        while (error > tol && iter < maxIter) {
            for (let i = 0; i < n; i++) {
                let s = 0;
                for (let j = 0; j < n; j++) {
                    if (i !== j) s += A[i][j] * x[j];
                }
                x_new[i] = (b[i] - s) / A[i][i];
            }
            error = Math.sqrt(x_new.reduce((acc, val, idx) => acc + Math.pow(val - x[idx], 2), 0));
            x = [...x_new];
            iter++;
        }
        return { x, iter, error };
    }

    function resolverGaussSeidel(A, b, tol = 1e-5, maxIter = 200) {
        let n = A.length;
        let x = [0, 0, 0];
        let iter = 0;
        let error = 1.0;

        while (error > tol && iter < maxIter) {
            let x_old = [...x];
            for (let i = 0; i < n; i++) {
                let s = 0;
                for (let j = 0; j < n; j++) {
                    if (i !== j) s += A[i][j] * x[j];
                }
                x[i] = (b[i] - s) / A[i][i];
            }
            error = Math.sqrt(x.reduce((acc, val, idx) => acc + Math.pow(val - x_old[idx], 2), 0));
            iter++;
        }
        return { x, iter, error };
    }

    function resolverSOR(A, b, omega, tol = 1e-5, maxIter = 200) {
        let n = A.length;
        let x = [0, 0, 0];
        let iter = 0;
        let error = 1.0;

        while (error > tol && iter < maxIter) {
            let x_old = [...x];
            for (let i = 0; i < n; i++) {
                let s = 0;
                for (let j = 0; j < n; j++) {
                    if (i !== j) s += A[i][j] * x[j];
                }
                let x_gs = (b[i] - s) / A[i][i];
                x[i] = (1 - omega) * x_old[i] + omega * x_gs;
            }
            error = Math.sqrt(x.reduce((acc, val, idx) => acc + Math.pow(val - x_old[idx], 2), 0));
            iter++;
        }
        return { x, iter, error };
    }

    function calcularErrorLineal(A, x, b) {
        let maxResiduo = 0;
        for (let i = 0; i < A.length; i++) {
            let calc = 0;
            for (let j = 0; j < A[i].length; j++) calc += A[i][j] * x[j];
            maxResiduo = Math.max(maxResiduo, Math.abs(calc - b[i]));
        }
        return maxResiduo;
    }

    // ==================== RENDERIZADO VISUAL ====================

    function renderizarResultadosA(x, iter, error, metodo, analise, zonaMasAfectada, estabilidadMsg, sensibilidadMsg, demandaMsg) {
        resultsWrapper.classList.remove("hidden");

        // Formatear números
        const flujos = x.map(v => isNaN(v) || !isFinite(v) ? "Saturación" : v.toFixed(2));
        
        // Determinar zona con menor flujo para el análisis
        let menorFlujo = Infinity;
        let indiceMenor = -1;
        for (let i = 0; i < x.length; i++) {
            if (typeof x[i] === 'number' && x[i] < menorFlujo) {
                menorFlujo = x[i];
                indiceMenor = i;
            }
        }
        const zonas = ['Norte', 'Centro', 'Sur'];
        const zonaMin = indiceMenor !== -1 ? zonas[indiceMenor] : 'Ninguna';

        // KPIs rápidos
        kpiBar.innerHTML = `
          <div class="kpi-card"><h5>Método Activo</h5><h3>${metodo.toUpperCase()}</h3></div>
          <div class="kpi-card"><h5>Total Unidades Movilizadas</h5><h3>${flujos.includes("Saturación") ? "Crítico" : (x[0]+x[1]+x[2]).toFixed(1)}</h3></div>
          <div class="kpi-card"><h5>Costo de Operación Estimado</h5><h3>${flujos.includes("Saturación") ? "Indefinido" : ((x[0]*12)+(x[1]*15)+(x[2]*10)).toFixed(0)} Bs</h3></div>
        `;

        // Tabla de distribución de rutas
        tableBody.innerHTML = `
          <tr><td>🚚 Planta 1 ➔ Zona Norte</td><td><strong>${flujos[0]}</strong> u.</td><td>${x[0] < 40 ? '🔴 Déficit' : '🟢 Abastecido'}</td></tr>
          <tr><td>🚚 Planta 2 ➔ Zona Centro</td><td><strong>${flujos[1]}</strong> u.</td><td>${x[1] < 40 ? '🔴 Déficit' : '🟢 Abastecido'}</td></tr>
          <tr><td>🚚 Planta 3 ➔ Zona Sur</td><td><strong>${flujos[2]}</strong> u.</td><td>${x[2] < 40 ? '🔴 Déficit' : '🟢 Abastecido'}</td></tr>
        `;

        // Tabla comparativa de convergencia
        tableMeta.innerHTML = `
          <tr class="${metodo === 'lu' ? 'table-highlight' : ''}"><td>Descomposición LU</td><td>N/A (Directo)</td><td>~0.00000</td><td>Estable (Exacto)</td></tr>
          <tr class="${metodo === 'jacobi' ? 'table-highlight' : ''}"><td>Jacobi</td><td>${metodo === 'jacobi' ? iter : '—'}</td><td>${metodo === 'jacobi' ? error.toExponential(4) : '—'}</td><td>Sensible a bloqueos</td></tr>
          <tr class="${metodo === 'gauss-seidel' ? 'table-highlight' : ''}"><td>Gauss-Seidel</td><td>${metodo === 'gauss-seidel' ? iter : '—'}</td><td>${metodo === 'gauss-seidel' ? error.toExponential(4) : '—'}</td><td>Convergencia estable</td></tr>
          <tr class="${metodo === 'sor' ? 'table-highlight' : ''}"><td>SOR (ω)</td><td>${metodo === 'sor' ? iter : '—'}</td><td>${metodo === 'sor' ? error.toExponential(4) : '—'}</td><td>Optimizado por aceleración</td></tr>
        `;

        // ==================== ANÁLISIS CRÍTICO CON RESPUESTAS EXPLÍCITAS ====================
        interpretationDiv.innerHTML = `
            <div class="interp-item alert-info">
                <div class="interp-q">📌 ESCENARIO SELECCIONADO: ${selectBloqueo.options[selectBloqueo.selectedIndex]?.text || 'Normal'}</div>
                <div class="interp-a">${analise}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">🚚 ¿CUÁNTO DEBE ENVIARSE A CADA ZONA?</div>
                <div class="interp-a">
                    • <strong>Zona Norte:</strong> ${flujos[0]} unidades<br>
                    • <strong>Zona Centro:</strong> ${flujos[1]} unidades<br>
                    • <strong>Zona Sur:</strong> ${flujos[2]} unidades
                </div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">🚧 ¿QUÉ PASA SI UNA RUTA SE BLOQUEA?</div>
                <div class="interp-a">${analise}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">📍 ¿QUÉ ZONA QUEDA MÁS AFECTADA?</div>
                <div class="interp-a">La zona más afectada es la <strong>Zona ${zonaMasAfectada || zonaMin}</strong>. ${zonaMin !== 'Ninguna' ? `La asignación en esta zona es de solo ${menorFlujo < 40 ? 'déficit crítico' : 'abastecimiento mínimo'}.` : ''}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">⚖️ ¿EL SISTEMA ES ESTABLE O SENSIBLE A PEQUEÑOS CAMBIOS?</div>
                <div class="interp-a">${estabilidadMsg}<br><br>${sensibilidadMsg}</div>
            </div>
            
            <div class="interp-item">
                <div class="interp-q">📈 ¿LA SOLUCIÓN CAMBIA MUCHO SI LA DEMANDA AUMENTA?</div>
                <div class="interp-a">${demandaMsg}</div>
            </div>
            
            <div class="interp-item alert-success">
                <div class="interp-q">✅ CONCLUSIÓN PARA LA TOMA DE DECISIONES</div>
                <div class="interp-a">El método <strong>${metodo.toUpperCase()}</strong> permitió resolver el sistema. En escenarios de crisis, se recomienda usar <strong>LU</strong> (método directo) por su robustez, o <strong>SOR</strong> con ω óptimo para acelerar convergencia. La zona más afectada es <strong>${zonaMasAfectada || zonaMin}</strong>, donde se deben priorizar los recursos.</div>
            </div>
        `;

        // Actualizar Gráfico
        const ctx = document.getElementById("a-chart-main").getContext("2d");
        if (chartInstance) chartInstance.destroy();

        chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Zona Norte', 'Zona Centro', 'Zona Sur'],
                datasets: [{
                    label: 'Asignación de Recursos (Unidades)',
                    data: flujos.includes("Saturación") ? [0, 0, 0] : [x[0], x[1], x[2]],
                    backgroundColor: ['rgba(168, 85, 247, 0.6)', 'rgba(96, 165, 250, 0.6)', 'rgba(52, 211, 153, 0.6)'],
                    borderColor: ['#a855f7', '#60a5fa', '#34d399'],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { beginAtZero: true, title: { display: true, text: 'Unidades enviadas' } } },
                plugins: { legend: { position: 'top' } }
            }
        });
    }
});