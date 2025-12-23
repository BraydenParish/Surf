function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function normalize(normal) {
  const mag = Math.sqrt(normal.x * normal.x + normal.y * normal.y + normal.z * normal.z);
  if (mag === 0) return { x: 0, y: 1, z: 0 };
  return { x: normal.x / mag, y: normal.y / mag, z: normal.z / mag };
}

export function applySurfFriction(velocity, normal, friction, delta) {
  const n = normalize(normal);
  const dot = velocity.x * n.x + velocity.y * n.y + velocity.z * n.z;
  const projected = {
    x: velocity.x - dot * n.x,
    y: velocity.y - dot * n.y,
    z: velocity.z - dot * n.z,
  };
  const decay = Math.max(1 - friction * delta, 0);
  return { x: projected.x * decay, y: projected.y * decay, z: projected.z * decay };
}

export function updateJetpackFuel(fuel, delta, boosting, consumptionRate, rechargeRate, maxFuel) {
  const change = boosting ? -consumptionRate * delta : rechargeRate * delta;
  return clamp(fuel + change, 0, maxFuel);
}

export function applyCoinPickup(fuel, coinValue, maxFuel) {
  return clamp(fuel + coinValue, 0, maxFuel);
}
