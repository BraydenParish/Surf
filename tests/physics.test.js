import { applySurfFriction, updateJetpackFuel, applyCoinPickup } from '../src/physics.js';

function normalize(v) {
  const mag = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  return { x: v.x / mag, y: v.y / mag, z: v.z / mag };
}

test('applySurfFriction projects velocity onto ramp plane and keeps slide direction', () => {
  const velocity = { x: 0, y: -10, z: 10 };
  const normal = normalize({ x: 0, y: 1, z: 1 });
  const result = applySurfFriction(velocity, normal, 0.2, 0.016);
  const dot = result.x * normal.x + result.y * normal.y + result.z * normal.z;
  assert(Math.abs(dot) < 1e-6);
  assert(result.z > 0, 'should continue moving forward along ramp');
});

test('applyCoinPickup increases fuel but respects the maximum', () => {
  const maxFuel = 100;
  const afterFirst = applyCoinPickup(80, 15, maxFuel);
  assert.equal(afterFirst, 95);
  const capped = applyCoinPickup(98, 20, maxFuel);
  assert.equal(capped, 100);
});

property('jetpack fuel stays within bounds through alternating use and recharge', () => {
  let fuel = 40;
  const maxFuel = 100;
  for (let i = 0; i < 20; i += 1) {
    fuel = updateJetpackFuel(fuel, 0.2, true, 30, 10, maxFuel);
    fuel = updateJetpackFuel(fuel, 0.2, false, 30, 10, maxFuel);
    assert(fuel >= 0 - 1e-8, 'fuel should not go negative');
    assert(fuel <= maxFuel + 1e-8, 'fuel should not exceed maximum');
  }
});
