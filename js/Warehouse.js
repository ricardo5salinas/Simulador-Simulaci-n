class Warehouse {
    constructor(world, x, y) {
        this.body = Matter.Bodies.rectangle(x, y, 140, 160, {
            isStatic: true,
            label: 'warehouse',
            render: { fillStyle: '#2c3e50' }
        });

        this.sensor = Matter.Bodies.rectangle(x - 90, y, 30, 100, {
            isStatic: true,
            isSensor: true,
            label: 'dockSensor',
            render: { fillStyle: 'rgba(46, 204, 113, 0.35)' }
        });

        Matter.World.add(world, [this.body, this.sensor]);
    }
}