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
