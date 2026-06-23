// Physics Engine for Pool Soccer

class Vector2 {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
    }

    add(v) {
        return new Vector2(this.x + v.x, this.y + v.y);
    }

    subtract(v) {
        return new Vector2(this.x - v.x, this.y - v.y);
    }

    multiply(scalar) {
        return new Vector2(this.x * scalar, this.y * scalar);
    }

    magnitude() {
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }

    normalize() {
        const mag = this.magnitude();
        if (mag === 0) return new Vector2(0, 0);
        return new Vector2(this.x / mag, this.y / mag);
    }

    distance(v) {
        return this.subtract(v).magnitude();
    }

    dotProduct(v) {
        return this.x * v.x + this.y * v.y;
    }
}

class PhysicsObject {
    constructor(x, y, radius = 20) {
        this.pos = new Vector2(x, y);
        this.vel = new Vector2(0, 0);
        this.radius = radius;
        this.friction = 0.95; // Pool-like friction
        this.mass = 1;
    }

    update(deltaTime = 1) {
        // Apply friction
        this.vel = this.vel.multiply(this.friction);

        // Stop if velocity is very small
        if (this.vel.magnitude() < 0.1) {
            this.vel = new Vector2(0, 0);
        }

        // Update position
        this.pos = this.pos.add(this.vel.multiply(deltaTime));
    }

    applyForce(force) {
        this.vel = this.vel.add(force.multiply(1 / this.mass));
    }

    collideBounds(width, height) {
        const bounceElasticity = 0.85;

        // Left and right walls
        if (this.pos.x - this.radius < 0) {
            this.pos.x = this.radius;
            this.vel.x = Math.abs(this.vel.x) * bounceElasticity;
        } else if (this.pos.x + this.radius > width) {
            this.pos.x = width - this.radius;
            this.vel.x = -Math.abs(this.vel.x) * bounceElasticity;
        }

        // Top and bottom walls
        if (this.pos.y - this.radius < 0) {
            this.pos.y = this.radius;
            this.vel.y = Math.abs(this.vel.y) * bounceElasticity;
        } else if (this.pos.y + this.radius > height) {
            this.pos.y = height - this.radius;
            this.vel.y = -Math.abs(this.vel.y) * bounceElasticity;
        }
    }

    collideWithObject(other) {
        const distance = this.pos.distance(other.pos);
        const minDistance = this.radius + other.radius;

        if (distance < minDistance) {
            // Collision detected
            const direction = other.pos.subtract(this.pos).normalize();
            const overlap = minDistance - distance;

            // Separate objects
            const separationX = direction.x * overlap / 2;
            const separationY = direction.y * overlap / 2;

            this.pos.x -= separationX;
            this.pos.y -= separationY;
            other.pos.x += separationX;
            other.pos.y += separationY;

            // Exchange velocities (elastic collision)
            const relativeVel = other.vel.subtract(this.vel);
            const velAlongCollision = relativeVel.dotProduct(direction);

            if (velAlongCollision < 0) return; // Objects moving apart

            const restitution = 0.9;
            const impulse = -(1 + restitution) * velAlongCollision / (1 / this.mass + 1 / other.mass);

            const impulseVec = direction.multiply(impulse);
            this.vel = this.vel.subtract(impulseVec.multiply(1 / this.mass));
            other.vel = other.vel.add(impulseVec.multiply(1 / other.mass));

            return true;
        }
        return false;
    }
}

// Check if object is in net (goal)
function isInNet(obj, netX, netY, netWidth, netHeight) {
    return obj.pos.x > netX &&
           obj.pos.x < netX + netWidth &&
           obj.pos.y > netY &&
           obj.pos.y < netY + netHeight;
}
