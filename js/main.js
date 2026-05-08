/**
 * main.js - Motor de la simulacion de logistica.
 * Utiliza Matter.js para gestionar la fisica y el renderizado.
 */

// 1. Desestructuracion de modulos de Matter.js
const { Engine, Render, Runner, World, Bodies, Events } = Matter;

// 2. Configuracion del motor y el mundo
const engine = Engine.create();
const world = engine.world;

// Vista cenital sin gravedad para que los objetos se desplacen libremente.
world.gravity.y = 0;
world.gravity.x = 0;

// 3. Configuracion del render
const render = Render.create({
    element: document.body,
    engine: engine,
    options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: '#95a5a6'
    }
});

Render.run(render);
const runner = Runner.create();
Runner.run(runner, engine);

// 4. Creacion del entorno
const wallLeft = Bodies.rectangle(
    10,
    window.innerHeight / 2,
    20,
    window.innerHeight,
    { isStatic: true, render: { fillStyle: '#7f8c8d' } }
);

const wallTop = Bodies.rectangle(
    window.innerWidth / 2,
    10,
    window.innerWidth,
    20,
    { isStatic: true, render: { fillStyle: '#7f8c8d' } }
);

const wallBottom = Bodies.rectangle(
    window.innerWidth / 2,
    window.innerHeight - 10,
    window.innerWidth,
    20,
    { isStatic: true, render: { fillStyle: '#7f8c8d' } }
);

const wallRight = Bodies.rectangle(
    window.innerWidth - 10,
    window.innerHeight / 2,
    20,
    window.innerHeight,
    { isStatic: true, render: { fillStyle: '#7f8c8d' } }
);

World.add(world, [wallLeft, wallTop, wallBottom, wallRight]);

// 5. Instanciar muelle y elementos de interfaz
const warehouse = new Warehouse(world, window.innerWidth - 130, window.innerHeight / 2);

const setupPanel = document.getElementById('setup-panel');
const setupForm = document.getElementById('setup-form');
const resultsPanel = document.getElementById('results-panel');
const resultsContent = document.getElementById('results-content');
const restartButton = document.getElementById('restart-button');
const statusText = document.getElementById('state-text');
const statPackets = document.getElementById('stat-packets');
const statTrucks = document.getElementById('stat-trucks');
const statHours = document.getElementById('stat-hours');
const statPending = document.getElementById('stat-pending');

let activeTruck = null;
let truckIndex = 0;
let totalPackets = 0;
let totalTrucks = 0;
let totalHours = 0;
let simulationRunning = false;

const simulationData = {
    plannedTrucks: 0,
    packagesPerTruck: 0,
    unloadHours: 0
};

setupForm.addEventListener('submit', (event) => {
    event.preventDefault();

    simulationData.plannedTrucks = Number(document.getElementById('input-trucks').value);
    simulationData.packagesPerTruck = Number(document.getElementById('input-packets').value);
    simulationData.unloadHours = Number(document.getElementById('input-hours').value);

    resetSimulation();
    simulationRunning = true;
    setupPanel.classList.add('hidden');
    resultsPanel.classList.add('hidden');
    statPending.innerText = simulationData.plannedTrucks;
    spawnTruck();
});

restartButton.addEventListener('click', () => {
    setupPanel.classList.remove('hidden');
    resultsPanel.classList.add('hidden');
    statusText.innerText = 'Ingrese los datos iniciales...';
    statusText.style.color = '#e67e22';
});

function resetSimulation() {
    if (activeTruck) {
        World.remove(world, activeTruck.body);
        activeTruck = null;
    }

    world.bodies
        .filter(body => body.label === 'cargo')
        .forEach(body => World.remove(world, body));

    truckIndex = 0;
    totalPackets = 0;
    totalTrucks = 0;
    totalHours = 0;
    statPackets.innerText = '0';
    statTrucks.innerText = '0';
    statHours.innerText = '0';
    statPending.innerText = '0';
    hideDownloadProgress();
}

function spawnTruck() {
    if (!simulationRunning || totalTrucks >= simulationData.plannedTrucks) {
        finishSimulation();
        return;
    }

    truckIndex += 1;
    const targetX = warehouse.body.position.x - 80;
    const unloadX = warehouse.body.position.x + 60;
    const unloadY = warehouse.body.position.y + 60;

    activeTruck = new Truck(world, 140, window.innerHeight / 2, targetX, unloadX, unloadY, {
        packageCount: simulationData.packagesPerTruck,
        unloadHours: simulationData.unloadHours
    });

    statusText.innerText = `Camion ${truckIndex} en ruta hacia el almacen...`;
    statusText.style.color = '#e67e22';
    statPending.innerText = simulationData.plannedTrucks - totalTrucks;
}

document.addEventListener('truckArrived', () => {
    if (!simulationRunning) {
        return;
    }

    statusText.innerText = `Camion ${truckIndex} llego al muelle. Espera y descarga: ${simulationData.unloadHours} horas.`;
    statusText.style.color = '#2980b9';
    showDownloadProgress(simulationData.unloadHours);

    if (activeTruck) {
        activeTruck.unload();
    }
});

document.addEventListener('truckUnloadProgress', (event) => {
    const { remaining, total } = event.detail;
    const progress = ((total - remaining) / total) * 100;
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    progressFill.style.width = `${progress}%`;
    progressText.innerText = `${remaining}h`;
});

document.addEventListener('truckFinished', () => {
    if (!simulationRunning) {
        return;
    }

    totalPackets += simulationData.packagesPerTruck;
    totalTrucks += 1;
    totalHours += simulationData.unloadHours;
    statPackets.innerText = totalPackets;
    statTrucks.innerText = totalTrucks;
    statHours.innerText = totalHours;
    statPending.innerText = simulationData.plannedTrucks - totalTrucks;

    statusText.innerText = `Camion ${truckIndex} termino de descargar y sale del sistema.`;
    statusText.style.color = '#2ecc71';
    hideDownloadProgress();
    activeTruck = null;

    if (totalTrucks >= simulationData.plannedTrucks) {
        setTimeout(finishSimulation, 700);
    } else {
        setTimeout(spawnTruck, 1000);
    }
});

Events.on(engine, 'collisionStart', (event) => {
    event.pairs.forEach(pair => {
        const labels = [pair.bodyA.label, pair.bodyB.label];
        if (labels.includes('truck') && labels.includes('warehouse')) {
            if (activeTruck) {
                activeTruck.arriveAtDock();
            }
        }
    });
});

function finishSimulation() {
    simulationRunning = false;
    statusText.innerText = 'Simulacion finalizada.';
    statusText.style.color = '#1f7a5b';
    hideDownloadProgress();
    renderResults();
    resultsPanel.classList.remove('hidden');
}

function renderResults() {
    const averageServiceTime = totalTrucks > 0 ? (totalHours / totalTrucks).toFixed(1) : '0.0';
    const saturation = analyzeObservedSaturation();

    resultsContent.innerHTML = `
        <div class="result-section">
            <h2>Datos ingresados</h2>
            <div class="result-grid">
                <div class="result-item"><strong>Camiones simulados</strong><span>${simulationData.plannedTrucks}</span></div>
                <div class="result-item"><strong>Paquetes por camion</strong><span>${simulationData.packagesPerTruck}</span></div>
                <div class="result-item"><strong>Horas de descarga por camion</strong><span>${simulationData.unloadHours}</span></div>
            </div>
        </div>
        <div class="result-section">
            <h2>Resultados operativos</h2>
            <div class="result-grid">
                <div class="result-item"><strong>Total de paquetes descargados</strong><span>${totalPackets}</span></div>
                <div class="result-item"><strong>Total de horas dedicadas</strong><span>${totalHours}</span></div>
                <div class="result-item"><strong>Promedio por camion</strong><span>${averageServiceTime} horas</span></div>
                <div class="result-item"><strong>Productividad del muelle</strong><span>${saturation.packagesPerHour} paquetes por hora</span></div>
                <div class="result-item"><strong>Indice de saturacion</strong><span>${saturation.index}% (${saturation.level})</span></div>
                <div class="result-item"><strong>Saturacion observada</strong><span>${saturation.diagnosis}</span></div>
                <div class="result-item"><strong>Impacto operativo</strong><span>${saturation.impact}</span></div>
                <div class="result-item"><strong>Recomendacion</strong><span>${saturation.recommendation}</span></div>
            </div>
        </div>
        <div class="result-section">
            <h2>Matriz de caracterizacion</h2>
            <div class="result-grid">
                <div class="result-item"><strong>Entidades</strong><span>Camiones, productos refrigerados, muelle de descarga y almacen.</span></div>
                <div class="result-item"><strong>Atributos</strong><span>Cantidad de paquetes por camion y tiempo de descarga/espera por camion.</span></div>
                <div class="result-item"><strong>Actividades</strong><span>Llegada al centro de acopio, espera en muelle, descarga de paquetes y salida del camion.</span></div>
                <div class="result-item"><strong>Variables de estado</strong><span>Camiones pendientes, muelle ocupado, horas acumuladas, paquetes descargados y tiempo promedio por camion.</span></div>
            </div>
        </div>
    `;
}

function analyzeObservedSaturation() {
    const targetServiceHours = 4;
    const totalTargetHours = simulationData.plannedTrucks * targetServiceHours;
    const saturationIndex = totalTargetHours > 0 ? (totalHours / totalTargetHours) * 100 : 0;
    const packagesPerHour = totalHours > 0 ? (totalPackets / totalHours).toFixed(2) : '0.00';
    const availableCapacity = Math.max(1, Math.floor(targetServiceHours / simulationData.unloadHours));
    const extraHours = Math.max(0, totalHours - totalTargetHours);

    if (saturationIndex < 75) {
        return {
            index: saturationIndex.toFixed(1),
            packagesPerHour,
            level: 'Baja',
            diagnosis: 'No se observa saturacion. El muelle trabaja con holgura frente al limite de 4 horas por camion.',
            impact: `Con este ritmo, el sistema puede atender aproximadamente ${availableCapacity} camion(es) dentro del tiempo objetivo sin formar cola critica.`,
            recommendation: 'Mantener la operacion actual y usar la holgura para absorber retrasos o llegadas imprevistas.'
        };
    }

    if (saturationIndex <= 100) {
        return {
            index: saturationIndex.toFixed(1),
            packagesPerHour,
            level: 'Controlada',
            diagnosis: 'La operacion esta cerca del punto de saturacion. El muelle cumple el limite, pero con poco margen.',
            impact: `Cada camion consume ${simulationData.unloadHours} de las ${targetServiceHours} horas objetivo; cualquier retraso puede generar acumulacion.`,
            recommendation: 'Vigilar tiempos muertos, preparar paquetes antes de la llegada y evitar pausas durante la descarga.'
        };
    }

    return {
        index: saturationIndex.toFixed(1),
        packagesPerHour,
        level: 'Alta',
        diagnosis: 'Si se observa saturacion. El tiempo de servicio supera la referencia de 4 horas por camion.',
        impact: `La simulacion acumula ${extraHours} hora(s) por encima del tiempo objetivo total, lo que indica riesgo de cola y baja rotacion del muelle.`,
        recommendation: 'Reducir el tiempo de descarga, asignar mas personal/equipo o habilitar otro punto de descarga para evitar congestion.'
    };
}

function showDownloadProgress(hours) {
    const progressPanel = document.getElementById('download-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    progressPanel.classList.remove('hidden');
    progressFill.style.width = '0%';
    progressText.innerText = `${hours}h`;
}

function hideDownloadProgress() {
    const progressPanel = document.getElementById('download-progress');
    progressPanel.classList.add('hidden');
}

// 7. Bucle de actualizacion
Events.on(engine, 'beforeUpdate', () => {
    if (activeTruck) {
        activeTruck.update();
    }
});

// 8. Manejo de redimensionamiento de ventana
window.addEventListener('resize', () => {
    render.canvas.width = window.innerWidth;
    render.canvas.height = window.innerHeight;
});

console.log('Simulacion de logistica lista para recibir datos iniciales.');
