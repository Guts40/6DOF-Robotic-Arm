# ROBO-ARM OS — 6-DOF Robotic Arm Digital Twin & Control Suite

6-DOF Robotic Arm control platform powered by **ESP32 + PCA9685** (115200 baud serial), **FastAPI + WebSockets**, and a **React + Vite + Tailwind CSS + Three.js** frontend.

## Running Locally

```bash
pip install -r requirements.txt
npm --prefix frontend install && npm --prefix frontend run build
python -m uvicorn backend:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` in your browser.

## Pulse & Circuits Lab (ECE176 Syllabus Integration)

The **Pulse & Circuits Lab** sidebar group connects the 6-DOF robotic arm hardware to ECE176 Pulse & Digital Circuits topics:

| Lab Page | ECE176 Unit | Interactive Features |
| :--- | :--- | :--- |
| **PWM Electronics** | Unit IV / Lab | Live J1–J6 pulse width (µs), 50 Hz duty cycle, 12-bit PCA9685 counts, live canvas scope, hardware block diagram |
| **RC Filter Lab** | Units I & II | $\tau = RC$, low-pass/high-pass (integrator/differentiator) waveforms, RL/RLC damping indicator |
| **Clipper & Clamper** | Unit III | Shunt/series clippers, double-ended clippers, clampers, and comparator with configurable $V_{ref}$ & $V_d$ |
| **555 Timer Lab** | Unit IV | Astable ($f$, duty, $V_c$), Monostable ($T = 1.1RC$), and **555 to Servo** angle mapping |
| **Logic Gates Lab** | Units V & VI | Interactive AND/OR/NOT/NAND/NOR/XOR/XNOR truth tables, NAND universal synthesis, live Safety Interlock gate diagram |
| **Switching & Families** | Unit VI | MOSFET switch regions (cutoff/active/saturation), TTL/CMOS/ECL table, 3.3 V ESP32 vs 5 V level check |
| **Measurements Gallery** | Hardware Lab | Upload & tag oscilloscope / logic-analyzer captures (`SIMULATION` vs `MEASURED ON HARDWARE`) |
| **Syllabus Map** | Units I–VI | Summary mapping table with direct links to each Lab page |
