import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcPwmMetrics,
  calcRcTau,
  calcRcCutoffHz,
  simulateRlcStep,
  calc555Astable,
  calc555Monostable,
  evalLogicGate,
  evalSafetyInterlock,
  evalMosfetSwitch,
  calcDiffAmp,
  calcCurrentMirror,
  calcNoiseMargins,
  PCA9685_TICK_US,
} from '../src/utils/labMath.js';

test('PWM pulse width and PCA9685 12-bit count', () => {
  const mid = calcPwmMetrics(90, 180, 500, 2500);
  assert.equal(mid.pulseUs, 1500);
  assert.equal(mid.periodUs, 20000);
  assert.ok(Math.abs(mid.dutyPct - 7.5) < 1e-6);
  assert.equal(mid.count, Math.round(1500 / PCA9685_TICK_US));

  const grip = calcPwmMetrics(45, 90, 500, 2500);
  assert.equal(grip.pulseUs, 1500);
});

test('RC time constant tau = R * C and cutoff frequency fc', () => {
  const tau = calcRcTau(10000, 100e-9);
  assert.ok(Math.abs(tau - 0.001) < 1e-9);
  const fc = calcRcCutoffHz(10000, 100e-9);
  assert.ok(Math.abs(fc - 159.1549) < 1e-2);
});

test('RLC zeta, omegaN, damping regime, and overshoot %', () => {
  const under = simulateRlcStep(50, 10e-3, 1e-6);
  assert.equal(under.damping, 'underdamped');
  assert.ok(Math.abs(under.omegaN - 10000) < 1e-3);
  assert.ok(Math.abs(under.zeta - 0.25) < 1e-6);
  assert.ok(under.overshootPct > 40 && under.overshootPct < 50);

  const over = simulateRlcStep(400, 10e-3, 1e-6);
  assert.equal(over.damping, 'overdamped');
  assert.equal(over.overshootPct, 0);
});

test('555 Timer astable frequency & duty and monostable width', () => {
  const ast = calc555Astable(10000, 100000, 1e-6);
  assert.ok(Math.abs(ast.freqHz - 1.44 / 0.21) < 1e-4);
  assert.ok(Math.abs(ast.dutyPct - (110 / 210) * 100) < 1e-4);

  const monoT = calc555Monostable(10000, 1e-6);
  assert.ok(Math.abs(monoT - 0.011) < 1e-9);
});

test('Logic gates, safety interlock, and noise margins', () => {
  assert.equal(evalLogicGate('NAND', 1, 1), false);
  assert.equal(evalLogicGate('XOR', 1, 0), true);
  assert.equal(evalSafetyInterlock(false, true, true), true);
  assert.equal(evalSafetyInterlock(true, true, true), false);

  const nm = calcNoiseMargins(0.8, 2.0, 0.4, 2.7);
  assert.ok(Math.abs(nm.nmL - 0.4) < 1e-6);
  assert.ok(Math.abs(nm.nmH - 0.7) < 1e-6);
});

test('Differential amplifier CMRR & current mirror ratio', () => {
  const da = calcDiffAmp(1.05, 0.95, 10000, 5000, 0.02);
  assert.equal(da.ad, 200);
  assert.equal(da.acm, 1);
  assert.ok(Math.abs(da.cmrrDb - 46.02) < 0.1);

  const cm = calcCurrentMirror(2.0, 2.5, 0, 50);
  assert.equal(cm.iIdealMa, 5.0);
});

test('MOSFET switch regions', () => {
  assert.equal(evalMosfetSwitch(0.5).region, 'cutoff');
  assert.equal(evalMosfetSwitch(2.2).region, 'active');
  assert.equal(evalMosfetSwitch(3.3).region, 'saturation');
});
