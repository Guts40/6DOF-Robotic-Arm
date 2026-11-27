export const PCA9685_PERIOD_US = 20000;
export const PCA9685_RESOLUTION = 4096;
export const PCA9685_TICK_US = PCA9685_PERIOD_US / PCA9685_RESOLUTION;

export function calcPwmMetrics(angle, maxRange = 180, minUs = 500, maxUs = 2500) {
  const clamped = Math.max(0, Math.min(maxRange, Number(angle) || 0));
  const pulseUs = minUs + (clamped / maxRange) * (maxUs - minUs);
  const dutyPct = (pulseUs / PCA9685_PERIOD_US) * 100;
  const count = Math.round(pulseUs / PCA9685_TICK_US);
  return {
    angle: clamped,
    pulseUs,
    periodUs: PCA9685_PERIOD_US,
    dutyPct,
    tickUs: PCA9685_TICK_US,
    count,
  };
}

export function calcRcTau(rOhm, cFarad) {
  return rOhm * cFarad;
}

export function calcRcCutoffHz(rOhm, cFarad) {
  return 1 / (2 * Math.PI * Math.max(1e-12, rOhm * cFarad));
}

export function generateInputSignal(waveform, t, period, amp = 5) {
  const phase = (t % period) / period;
  switch (waveform) {
    case 'sine':
      return amp * Math.sin((2 * Math.PI * t) / period);
    case 'step':
      return t >= period * 0.15 ? amp : 0;
    case 'pulse':
      return phase >= 0.15 && phase <= 0.35 ? amp : 0;
    case 'square':
      return phase < 0.5 ? amp : -amp;
    case 'ramp':
      return amp * (2 * phase - 1);
    case 'exponential':
      return amp * (1 - Math.exp(-t / (period * 0.4)));
    default:
      return 0;
  }
}

export function simulateRcResponse(mode, waveform, rOhm, cFarad, freqHz, amp = 5, n = 220) {
  const tau = Math.max(1e-9, calcRcTau(rOhm, cFarad));
  const period = 1 / Math.max(1, freqHz);
  const duration = period * 2.5;
  const dt = duration / n;
  const tArr = [];
  const vInArr = [];
  const vOutArr = [];

  let vCap = 0;
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const vin = generateInputSignal(waveform, t, period, amp);
    vCap = vCap + (dt / tau) * (vin - vCap);
    const vout = mode === 'lowpass' ? vCap : vin - vCap;
    tArr.push(t);
    vInArr.push(vin);
    vOutArr.push(vout);
  }
  return { tau, period, duration, t: tArr, vIn: vInArr, vOut: vOutArr };
}

export function simulateRlcStep(rOhm, lHenry, cFarad, n = 160) {
  const L = Math.max(1e-6, lHenry);
  const C = Math.max(1e-9, cFarad);
  const omegaN = 1 / Math.sqrt(L * C);
  const zeta = (rOhm / 2) * Math.sqrt(C / L);
  let damping = 'underdamped';
  if (Math.abs(zeta - 1) < 0.05) damping = 'critically damped';
  else if (zeta >= 1.05) damping = 'overdamped';

  const overshootPct =
    zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) * 100 : 0;
  const settlingTimeS = 4 / Math.max(1e-6, zeta * omegaN);

  const duration = Math.min(0.05, Math.max(0.002, (8 / omegaN) * Math.max(1, zeta)));
  const dt = duration / n;
  const tArr = [];
  const yArr = [];
  let y = 0;
  let dy = 0;
  for (let i = 0; i <= n; i++) {
    tArr.push(i * dt);
    yArr.push(y);
    const ddy = omegaN * omegaN * (1 - y) - 2 * zeta * omegaN * dy;
    dy += ddy * dt;
    y += dy * dt;
  }
  return { zeta, omegaN, damping, overshootPct, settlingTimeS, duration, t: tArr, y: yArr };
}

export function simulateClipperClamper(circuitType, amp, freqHz, vRef, vDiode = 0.7, n = 220) {
  const period = 1 / Math.max(1, freqHz);
  const duration = period * 2;
  const dt = duration / n;
  const tArr = [];
  const vInArr = [];
  const vOutArr = [];

  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    const vin = amp * Math.sin((2 * Math.PI * t) / period);
    let vout = vin;
    switch (circuitType) {
      case 'shunt_pos':
        vout = Math.min(vin, vRef + vDiode);
        break;
      case 'shunt_neg':
        vout = Math.max(vin, -vRef - vDiode);
        break;
      case 'series_pos':
        vout = vin > vRef + vDiode ? vin - (vRef + vDiode) : 0;
        break;
      case 'double_ended':
        vout = Math.max(-vRef - vDiode, Math.min(vRef + vDiode, vin));
        break;
      case 'pos_clamper':
        vout = vin + (amp - vDiode);
        break;
      case 'neg_clamper':
        vout = vin - (amp - vDiode);
        break;
      case 'biased_clamper':
        vout = vin + (amp - vDiode) + vRef;
        break;
      case 'comparator':
        vout = vin >= vRef ? 5 : 0;
        break;
      default:
        vout = vin;
    }
    tArr.push(t);
    vInArr.push(vin);
    vOutArr.push(vout);
  }
  return { t: tArr, vIn: vInArr, vOut: vOutArr, duration };
}

export function calc555Astable(r1Ohm, r2Ohm, cFarad, vcc = 5) {
  const denom = Math.max(1e-12, (r1Ohm + 2 * r2Ohm) * cFarad);
  const freqHz = 1.44 / denom;
  const dutyPct = ((r1Ohm + r2Ohm) / Math.max(1e-9, r1Ohm + 2 * r2Ohm)) * 100;
  const tHigh = 0.693 * (r1Ohm + r2Ohm) * cFarad;
  const tLow = 0.693 * r2Ohm * cFarad;
  const period = tHigh + tLow;
  const vLow = vcc / 3;
  const vHigh = (2 * vcc) / 3;
  return { freqHz, dutyPct, tHigh, tLow, period, vLow, vHigh };
}

export function calc555Monostable(rOhm, cFarad) {
  return 1.1 * rOhm * cFarad;
}

export function evalLogicGate(gate, a, b) {
  const A = Boolean(a);
  const B = Boolean(b);
  switch (gate) {
    case 'AND': return A && B;
    case 'OR': return A || B;
    case 'NOT': return !A;
    case 'NAND': return !(A && B);
    case 'NOR': return !(A || B);
    case 'XOR': return A !== B;
    case 'XNOR': return A === B;
    default: return false;
  }
}

export function evalSafetyInterlock(estop, connected, withinLimits) {
  return !Boolean(estop) && Boolean(connected) && Boolean(withinLimits);
}

export function evalMosfetSwitch(vIn, vTh = 1.8, vcc = 5.0, rLoad = 220) {
  let region = 'cutoff';
  let iLoadMa = 0;
  if (vIn < vTh) {
    region = 'cutoff';
    iLoadMa = 0;
  } else if (vIn < vTh + 1.5) {
    region = 'active';
    const frac = (vIn - vTh) / 1.5;
    iLoadMa = (vcc / rLoad) * 1000 * frac;
  } else {
    region = 'saturation';
    iLoadMa = (vcc / rLoad) * 1000;
  }
  const tOnNs = region === 'cutoff' ? 0 : Math.round(18 + Math.max(0, 5 - vIn) * 6);
  const tOffNs = region === 'cutoff' ? 14 : 26;
  return { region, iLoadMa, tOnNs, tOffNs };
}

export function calcDiffAmp(v1, v2, rcOhm = 10000, reOhm = 5000, gm = 0.02) {
  const vd = v1 - v2;
  const vcm = (v1 + v2) / 2;
  const ad = gm * rcOhm;
  const acm = rcOhm / (2 * Math.max(1, reOhm));
  const cmrrDb = 20 * Math.log10(Math.max(1e-6, ad / Math.max(1e-6, acm)));
  const vout = ad * vd + acm * vcm;
  return { vd, vcm, ad, acm, cmrrDb, vout };
}

export function calcCurrentMirror(iRefMa, ratio, vOut, vEarly = 50) {
  const iIdealMa = ratio * iRefMa;
  const iActualMa = iIdealMa * (1 + vOut / Math.max(1, vEarly));
  return { iIdealMa, iActualMa };
}

export function calcNoiseMargins(vil, vih, vol, voh) {
  return { nmL: vil - vol, nmH: voh - vih };
}
