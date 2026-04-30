/**
 * main.js - Motor de la Simulación de Logística
 * Utiliza Matter.js para gestionar la física y el renderizado.
 */

// 1. Desestructuración de módulos de Matter.js
const { Engine, Render, Runner, World, Bodies, Events, Body } = Matter;

// 2. Configuración del Motor y el Mundo
const engine = Engine.create();
const world = engine.world;

// Vista cenital (top-down) sin gravedad para que los objetos se desplacen libremente
world.gravity.y = 0;
world.gravity.x = 0;

// 3. Configuración del Render (Lienzo)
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

// 4. Creación del Entorno (Límites)
const ground = Bodies.rectangle(
    window.innerWidth / 2, 
    window.innerHeight - 10, 
    window.innerWidth, 
    20, 
    { isStatic: true, render: { fillStyle: '#7f8c8d' } }
);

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

// 5. Instanciar Muelle y Camión
const warehouse = new Warehouse(world, window.innerWidth - 130, window.innerHeight / 2);
let activeTruck = null;
let truckIndex = 0;

const statusText = document.getElementById('state-text');
const statPackets = document.getElementById('stat-packets');
const statTrucks = document.getElementById('stat-trucks');
const statHours = document.getElementById('stat-hours');
let totalPackets = 0;
let totalTrucks = 0;
let totalHours = 0;

function spawnTruck() {
    truckIndex += 1;
    const targetX = warehouse.body.position.x - 80;
    const unloadX = warehouse.body.position.x + 60;
    const unloadY = warehouse.body.position.y + 60;
    activeTruck = new Truck(world, 140, window.innerHeight / 2, targetX, unloadX, unloadY);
    statusText.innerText = `Camión ${truckIndex} en ruta hacia el almacén...`;
    statusText.style.color = "#e67e22";
}

spawnTruck();

document.addEventListener('truckArrived', () => {
    statusText.innerText = `Camión ${truckIndex} colisionó con el almacén. Esperando 4 segundos...`;
    statusText.style.color = "#2980b9";
    showDownloadProgress(4);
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
    progressText.innerText = `${remaining}s`;
});

document.addEventListener('truckFinished', () => {
    totalPackets += 5;
    totalTrucks += 1;
    totalHours += 4;
    statPackets.innerText = totalPackets;
    statTrucks.innerText = totalTrucks;
    statHours.innerText = totalHours;

    statusText.innerText = `Camión ${truckIndex} terminó de descargar y desaparece.`;
    statusText.style.color = "#2ecc71";
    hideDownloadProgress();
    activeTruck = null;
    setTimeout(() => {
        spawnTruck();
    }, 1000);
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

function showDownloadProgress(seconds) {
    const progressPanel = document.getElementById('download-progress');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    progressPanel.classList.remove('hidden');
    progressFill.style.width = '0%';
    progressText.innerText = `${seconds}s`;
}

function hideDownloadProgress() {
    const progressPanel = document.getElementById('download-progress');
    progressPanel.classList.add('hidden');
}

// 7. Bucle de Actualización (Update Loop)
Events.on(engine, 'beforeUpdate', () => {
    if (activeTruck) {
        activeTruck.update();
    }
});

// 8. Manejo de Redimensionamiento de Ventana
window.addEventListener('resize', () => {
    render.canvas.width = window.innerWidth;
    render.canvas.height = window.innerHeight;
});

console.log("Simulación de logística iniciada correctamente.");