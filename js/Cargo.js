class Cargo {
    constructor(world, x, y) {
        const options = {
            friction: 0.5,
            restitution: 0.2, // Un poco de rebote
            label: 'cargo',
            render: { fillStyle: '#d35400' }
        };
        
        this.body = Matter.Bodies.rectangle(x, y, 30, 30, options);
        Matter.World.add(world, this.body);
    }
}
