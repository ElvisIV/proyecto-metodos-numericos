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
        // x1 = Envíos Norte, x2 = Envíos Centro, x3 = Envíos Sur
        let A = [
            [4, 1, 1],
            [1, 5, 2],
            [1, 2, 4]
        ];

        let analisisBloqueo = "";
        const escenarioActual = selectBloqueo.value;

        // Modificar matriz o demandas según el tipo de conflicto/bloqueo elegido
        if (escenarioActual === "norte") {
            A[0][0] = 1.5; // Pérdida de capacidad estructural en el nodo Norte
            b[0] = b[0] * 1.3; // El descontento local eleva artificialmente la presión de demanda
            analisisBloqueo = "⚠️ <strong>Alerta Logística:</strong> El bloqueo en el Eje Norte rompió la diagonal dominancia de la red. Los métodos iterativos sufren para converger y la zona Norte experimenta un déficit severo debido a la baja capacidad de respuesta de la Planta 1.";
        } else if (escenarioActual === "sur") {
            A[2][2] = 2.0; // Restricciones en caminos del sur duplican el esfuerzo y resistencia de transporte
            A[2][0] = 3.0; // Fuerte dependencia cruzada
            analisisBloqueo = "🚨 <strong>Crisis del Sur:</strong> El bloqueo de caminos obliga a desviar los camiones cisternas/alimentos por rutas precarias. La Zona Sur presenta la mayor vulnerabilidad operativa del modelo actual.";
        } else if (escenarioActual === "critico") {
            A[0][0] = 2.0; A[1][1] = 3.0; A[2][2] = 2.0; // Caos generalizado
            b = b.map(val => val * 1.6); // Pánico de compra eleva la demanda general un 60%
            analisisBloqueo = "💀 <strong>Escenario de Colapso General:</strong> Las compras nerviosas dispararon la demanda un 60%. El sistema logístico se encuentra saturado de forma crítica, requiriendo un racionamiento estratégico inmediato.";
        } else {
            analisisBloqueo = "🟢 <strong>Operación Normal:</strong> La infraestructura vial responde de manera óptima. El sistema es estable y la convergencia matemática se logra rápidamente.";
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
        renderizarResultadosA(x, iteraciones, errorFinal, metodo, analisisBloqueo);
    }

    // --- ALGORITMOS MATEMÁTICOS DIRECTOS E ITERATIVOS ---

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

    // --- RENDERIZADO VISUAL ---

    function renderizarResultadosA(x, iter, error, metodo, analise) {
        resultsWrapper.classList.remove("hidden");

        // Formatear números
        const flujos = x.map(v => isNaN(v) || !isFinite(v) ? "Saturación" : v.toFixed(2));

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
          <tr class="${metodo === 'sor' ? 'table-highlight' : ''}"><td>SOR ($\omega$)</td><td>${metodo === 'sor' ? iter : '—'}</td><td>${metodo === 'sor' ? error.toExponential(4) : '—'}</td><td>Optimizado por aceleración</td></tr>
        `;

        // Inyectar conclusiones
        interpretationDiv.innerHTML = `
          <p>${analise}</p>
          <p style="margin-top:0.8rem;">📊 <strong>Conclusión Numérica:</strong> El modelado computacional demuestra que ante escenarios de protesta vial, los métodos iterativos (como Jacobi) divergen si no se cuida la dominancia diagonal, mientras que la <strong>Descomposición LU</strong> mantiene la solidez operativa del análisis matemático.</p>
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
                scales: { y: { beginAtZero: true } }
            }
        });
    }
});