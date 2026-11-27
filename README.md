# ROBO-ARM OS — 6-DOF Robotic Arm Digital Twin & Control Suite

6-DOF Robotic Arm control platform powered by **ESP32 + PCA9685** (115200 baud serial), **FastAPI + WebSockets**, and a **React + Vite + Tailwind CSS + Three.js** frontend.

## Running Locally

```bash
pip install -r requirements.txt
npm --prefix frontend install && npm --prefix frontend run build
python -m uvicorn backend:app --host 0.0.0.0 --port 8000
```

Open `http://localhost:8000` in your browser.

## Pulse & Circuits Lab (ECE176: Pulse and Switching Circuits)

The **Pulse & Circuits Lab** sidebar group connects the 6-DOF robotic arm hardware to ECE176 Units I–VI:

| Lab Page | Unit | Badge | Key Equations |
| :--- | :--- | :--- | :--- |
| **PWM Electronics** | Unit IV / Lab | SIMULATION | `pulse_us = min + (angle/range)*(max-min)`, `tick = 20000/4096`, `count = round(pulse_us/tick)` |
| **RC Filter Lab** | Units I & II | SIMULATION | `tau = R*C`, `fc = 1/(2*pi*R*C)`, `zeta = (R/2)*sqrt(C/L)`, `OS% = exp(-pi*zeta/sqrt(1-zeta^2))*100` |
| **Clipper & Clamper** | Unit III | SIMULATION | `Vout = min(Vin, Vref+Vd)`, `Vout = Vin +/- (Vm-Vd) + Vbias` |
| **555 Timer Lab** | Unit IV | SIMULATION | `f = 1.44/((R1+2R2)C)`, `duty = (R1+R2)/(R1+2R2)`, `T = 1.1*R*C` |
| **Diff Amp & Mirror** | Unit IV | SIMULATION | `Ad = gm*RC`, `Acm = RC/(2*RE)`, `CMRR = 20*log10(Ad/Acm)`, `Iout = ratio*Iref*(1 + Vout/VA)` |
| **Logic Gates Lab** | Unit V | SIMULATION | `motion_allowed = NOT(E-STOP) AND connected AND within_limits`, DL/RTL/DTL realisations |
| **Switching & Families** | Unit VI | SIMULATION | `NML = VIL - VOL`, `NMH = VOH - VIH`, Diode/BJT/MOSFET switching |
| **Measurements Gallery** | Hardware Lab | MEASURED ON HARDWARE (for uploaded captures) | Oscilloscope & logic analyzer verification |
| **Syllabus Map** | Units I–VI | SIMULATION | CO1–CO6 mapping table with links |

## DSA Lab (CSE256: Data Structures & Algorithms)

The **DSA Lab (CSE256)** sidebar group implements core data structures and algorithms in plain JavaScript (`frontend/src/utils/dsaCore.js`) without external DSA libraries, tagged honestly as **`LIVE IN ROBOT CODE`** or **`DEMO / SIMULATION`**:

| DSA Lab Page | Badge | Where Used / Demonstrated |
| :--- | :--- | :--- |
| **Arrays & Complexity** | LIVE IN ROBOT CODE | Fixed 6-joint array + live 24-sample `RingBuffer` telemetry chart + Big-O growth |
| **Linked Lists** | DEMO / SIMULATION | Doubly linked list of Motion Recorder waypoints with insert, delete, reverse, and arm replay |
| **Stacks (Undo/Redo)** | LIVE IN ROBOT CODE | Real `ArrayStack` Undo/Redo for Manual Control joint moves + balanced-bracket checker |
| **Queues & Heaps** | LIVE IN ROBOT CODE | Live ESP32 serial FIFO queue + binary max-heap priority queue (`E-STOP` priority 100) + Deque |
| **Hash Tables** | LIVE IN ROBOT CODE | Separate-chaining hash table for `GESTURE_MAP` and `VOICE_COMMANDS` |
| **Trees & Kinematic Tree** | LIVE IN ROBOT CODE | BST (insert/search/delete/traversals) + live 6-DOF CAD kinematic tree |
| **Graphs & Path Plan** | DEMO / SIMULATION | Grid BFS, DFS, Dijkstra, and A* obstacle avoidance with arm waypoint replay |
| **Sorting & Searching** | LIVE IN ROBOT CODE | 6 sorting algorithms + sorting/binary-searching saved Motion Recorder sequences |
| **Recursion & DP** | DEMO / SIMULATION | Fibonacci plain vs memoised recursion tree + 0/1 Knapsack DP table |
| **DSA Syllabus Map** | DEMO / SIMULATION | CSE256 unit mapping table with links |

### Running Tests

```bash
node --test frontend/tests/labMath.test.mjs frontend/tests/dsaCore.test.mjs
```
