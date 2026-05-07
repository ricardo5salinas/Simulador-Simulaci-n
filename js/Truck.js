class Truck {
    constructor(world, x, y, targetX = null, unloadX = null, unloadY = null, options = {}) {
        this.world = world;
        this.targetX = targetX !== null ? targetX : x + 580;
        this.unloadX = unloadX;
        this.unloadY = unloadY;
        this.packageCount = options.packageCount || 5;
        this.unloadHours = options.unloadHours || 4;
        this.state = 'DRIVING'; // DRIVING, DOCKED, WAITING, UNLOADING, EXITING, FINISHED
        this.hasArrived = false;
        this.finishedReported = false;

        // Cuerpo físico del camión en vista cenital
        this.body = Matter.Bodies.rectangle(x, y, 120, 50, {
            frictionAir: 0.08,
            label: 'truck',
            render: { fillStyle: '#2980b9' }
        });

        Matter.World.add(world, this.body);
    }

    update() {
        if (this.state === 'DRIVING') {
            const distance = this.targetX - this.body.position.x;
            if (distance > 10) {
                Matter.Body.setVelocity(this.body, { x: 2.2, y: 0 });
            } else {
                Matter.Body.setVelocity(this.body, { x: 0, y: 0 });
            }
        }
    }

    arriveAtDock() {
        if (this.state === 'DRIVING' && !this.hasArrived) {
            this.state = 'DOCKED';
            this.hasArrived = true;
            Matter.Body.setVelocity(this.body, { x: 0, y: 0 });
            Matter.Body.setAngularVelocity(this.body, 0);
            document.dispatchEvent(new CustomEvent('truckArrived'));
        }
    }

    unload() {
        if (this.state === 'DOCKED') {
            this.state = 'WAITING';
            let remaining = this.unloadHours;
            document.dispatchEvent(new CustomEvent('truckUnloadProgress', {
                detail: { remaining, total: this.unloadHours }
            }));

            const countdown = setInterval(() => {
                remaining -= 1;
                if (remaining > 0) {
                    document.dispatchEvent(new CustomEvent('truckUnloadProgress', {
                        detail: { remaining, total: this.unloadHours }
                    }));
                } else {
                    clearInterval(countdown);
                    this.state = 'UNLOADING';
                    let count = 0;
                    const unloadInterval = setInterval(() => {
                        if (count < this.packageCount) {
                            const baseX = this.unloadX !== null ? this.unloadX : this.body.position.x - 70;
                            const baseY = this.unloadY !== null ? this.unloadY : this.body.position.y + 60;
                            new Cargo(this.world, baseX + (count % 5) * 35, baseY + Math.floor(count / 5) * 35);
                            count += 1;
                        } else {
                            clearInterval(unloadInterval);
                            this.state = 'FINISHED';
                            Matter.World.remove(this.world, this.body);
                            document.dispatchEvent(new CustomEvent('truckFinished'));
                        }
                    }, 500);
                }
            }, 1000);
        }
    }
}
