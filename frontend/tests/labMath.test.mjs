import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcPwmMetrics,
  calcRcTau,
  calc555Astable,
  calc555Monostable,
  evalLogicGate,
  evalSafetyInterlock,
  evalMosfetSwitch,
  PCA9685_TICK_US,
} from '../src/utils/labMath.js';

test('PWM pulse width and PCA9685 12-bit count', () => {
  const mid = calcPwmMetrics(90, 180, 500, 2500);
  assert.equal(mid.pulseUs, 1500);
  assert.equal(mid.periodUs, 20000);
  assert.ok(Math.abs(mid.dutyPct - 7.5) < 1e-6);
  assert.equal(mid.count, Math.round(1500 / PCA9685_TICK_US)); // 307

  const grip = calcPwmMetrics(45, 90, 500, 2500);
  assert.equal(grip.pulseUs, 1500);
});

test('RC time constant tau = R * C', () => {
  const tau = calcRcTau(10000, 100e-9);
  assert.ok(Math.abs(tau - 0.001) < 1e-9);
});

test('555 Timer astable frequency & duty and monostable width', () => {
  const ast = calc555Astable(10000, 100000, 1e-6);
  // f = 1.44 / ((10k + 200k) * 1uF) = 1.44 / 0.21 = 6.8571 Hz
  assert.ok(Math.abs(ast.freqHz - 1.44 / 0.21) < 1e-4);
  // duty = 110k / 210k = 52.381%
  assert.ok(Math.abs(ast.dutyPct - (110 / 210) * 100) < 1e-4);

  const monoT = calc555Monostable(10000, 1e-6);
  assert.ok(Math.abs(monoT - 0.011) < 1e-9);
});

test('Logic gates & hardware safety interlock', () => {
  assert.equal(evalLogicGate('NAND', 1, 1), false);
  assert.equal(evalLogicGate('XOR', 1, 0), true);
  assert.equal(evalSafetyInterlock(false, true, true), true);
  assert.equal(evalSafetyInterlock(true, true, true), false);
});

test('MOSFET switch regions', () => {
  assert.equal(evalMosfetSwitch(0.5).region, 'cutoff');
  assert.equal(evalMosfetSwitch(2.2).region, 'active');
  assert.equal(evalMosfetSwitch(3.3).region, 'saturation');
});
