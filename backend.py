"""
ROBO-ARM OS — FastAPI Backend Wrapper
Exposes all existing 6-DOF robotics, kinematics, PID, gesture, voice,
motion recording, and ESP32 serial logic via REST + WebSocket (/ws/telemetry),
and serves the built React frontend as a single deployable service.
"""

import asyncio
import base64
import json
import math
import os
import threading
import time
from typing import Dict, List, Optional

import numpy as np
import serial
import serial.tools.list_ports
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SEQUENCES_DIR = os.path.join(BASE_DIR, "sequences")
MEASUREMENTS_FILE = os.path.join(BASE_DIR, "measurements.json")
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")
GLTF_PATH = os.path.join(BASE_DIR, "Robotic_Arm_Embedded.gltf")
os.makedirs(SEQUENCES_DIR, exist_ok=True)

DEFAULT_JOINTS = {
    "waist": 90,
    "shoulder": 80,
    "elbow": 90,
    "wrist_pitch": 90,
    "wrist_roll": 90,
    "gripper": 45,
}

JOINT_LIMITS = {
    "waist": (0, 180),
    "shoulder": (0, 80),
    "elbow": (0, 180),
    "wrist_pitch": (50, 180),
    "wrist_roll": (0, 180),
    "gripper": (0, 90),
}


# ─── Core Robotics Logic (Preserved from robotic_App.py) ──────────────────────

def open_serial_port(port: str, baud: int) -> serial.Serial:
    ser = serial.Serial()
    ser.port = port
    ser.baudrate = baud
    ser.timeout = 1
    ser.dtr = False
    ser.rts = False
    ser.open()
    return ser


def build_serial_cmd(joints: Dict[str, int]) -> str:
    grip_deg = min(90, max(0, int(joints["gripper"])))
    return (
        f"SET,{int(joints['waist'])},{int(joints['shoulder'])},{int(joints['elbow'])},"
        f"{int(joints['wrist_pitch'])},{int(joints['wrist_roll'])},{grip_deg}\n"
    )


def dh_transform(theta: float, d: float, a: float, alpha: float) -> np.ndarray:
    ct, st_ = math.cos(theta), math.sin(theta)
    ca, sa = math.cos(alpha), math.sin(alpha)
    return np.array([
        [ct, -st_ * ca, st_ * sa, a * ct],
        [st_, ct * ca, -ct * sa, a * st_],
        [0.0, sa, ca, d],
        [0.0, 0.0, 0.0, 1.0],
    ])


def compute_6dof_fk(joints: Dict[str, int]) -> np.ndarray:
    q = [
        math.radians(joints["waist"] - 90),
        math.radians(joints["shoulder"] - 90),
        math.radians(joints["elbow"] - 90),
        math.radians(joints["wrist_pitch"] - 90),
        math.radians(joints["wrist_roll"] - 90),
        math.radians(joints["gripper"] - 45),
    ]
    dh_params = [
        (q[0], 0.15, 0.00, -math.pi / 2),
        (q[1], 0.00, 0.30, 0.0),
        (q[2], 0.00, 0.25, 0.0),
        (q[3], 0.00, 0.00, -math.pi / 2),
        (q[4], 0.10, 0.00, math.pi / 2),
        (q[5], 0.05, 0.00, 0.0),
    ]
    T = np.eye(4)
    for theta, d, a, alpha in dh_params:
        T = T @ dh_transform(theta, d, a, alpha)
    return T


def compute_skeleton_points(joints: Dict[str, int]) -> List[List[float]]:
    L1, L2, L3, L4 = 120.0, 110.0, 90.0, 60.0
    w = math.radians(joints["waist"])
    s = math.radians(joints["shoulder"] - 90)
    e = math.radians(joints["elbow"] - 90)
    wp = math.radians(joints["wrist_pitch"] - 90)

    p0 = np.array([0.0, 0.0, 0.0])
    p1 = np.array([0.0, 0.0, 60.0])
    p2 = p1 + np.array([L1 * math.cos(s) * math.cos(w), L1 * math.cos(s) * math.sin(w), L1 * math.sin(s)])
    p3 = p2 + np.array([L2 * math.cos(s + e) * math.cos(w), L2 * math.cos(s + e) * math.sin(w), L2 * math.sin(s + e)])
    p4 = p3 + np.array([L3 * math.cos(s + e + wp) * math.cos(w), L3 * math.cos(s + e + wp) * math.sin(w), L3 * math.sin(s + e + wp)])
    p5 = p4 + np.array([L4 * math.cos(s + e + wp) * math.cos(w), L4 * math.cos(s + e + wp) * math.sin(w), L4 * math.sin(s + e + wp)])
    return [p.round(2).tolist() for p in (p0, p1, p2, p3, p4, p5)]


def compute_kinematics_summary(joints: Dict[str, int], omegas_deg: Optional[List[float]] = None) -> dict:
    T = compute_6dof_fk(joints)
    pos = T[:3, 3]
    keys = ["waist", "shoulder", "elbow", "wrist_pitch", "wrist_roll", "gripper"]
    eps_deg = 0.1
    eps_rad = math.radians(eps_deg)
    J = np.zeros((3, 6))
    for i, k in enumerate(keys):
        j_pert = dict(joints)
        j_pert[k] = j_pert[k] + eps_deg
        pos_pert = compute_6dof_fk(j_pert)[:3, 3]
        J[:, i] = (pos_pert - pos) / eps_rad

    manipulability = math.sqrt(max(0.0, float(np.linalg.det(J @ J.T))))
    if omegas_deg is None:
        omegas_deg = [10.0, 0.0, 0.0, 0.0, 0.0, 0.0]
    omegas = np.radians(omegas_deg)
    vel = J @ omegas
    v_speed = float(np.linalg.norm(vel)) * 1000.0
    skel = compute_skeleton_points(joints)
    ee_skel = skel[-1]

    # Rotation Euler angles (rad) from T[:3, :3]
    R = T[:3, :3]
    rx = math.atan2(R[2, 1], R[2, 2])
    ry = math.atan2(-R[2, 0], math.sqrt(R[2, 1] ** 2 + R[2, 2] ** 2))
    rz = math.atan2(R[1, 0], R[0, 0])

    dh_table = [
        {"joint": 0, "name": "Waist", "d": 0.15, "a": 0.00, "alpha": "-π/2", "angle": joints["waist"], "theta": round(math.radians(joints["waist"] - 90), 3)},
        {"joint": 1, "name": "Shoulder", "d": 0.00, "a": 0.30, "alpha": "0", "angle": joints["shoulder"], "theta": round(math.radians(joints["shoulder"] - 90), 3)},
        {"joint": 2, "name": "Elbow", "d": 0.00, "a": 0.25, "alpha": "0", "angle": joints["elbow"], "theta": round(math.radians(joints["elbow"] - 90), 3)},
        {"joint": 3, "name": "Wrist Pitch", "d": 0.00, "a": 0.00, "alpha": "-π/2", "angle": joints["wrist_pitch"], "theta": round(math.radians(joints["wrist_pitch"] - 90), 3)},
        {"joint": 4, "name": "Wrist Roll", "d": 0.10, "a": 0.00, "alpha": "π/2", "angle": joints["wrist_roll"], "theta": round(math.radians(joints["wrist_roll"] - 90), 3)},
        {"joint": 5, "name": "Gripper", "d": 0.05, "a": 0.00, "alpha": "0", "angle": joints["gripper"], "theta": round(math.radians(joints["gripper"] - 45), 3)},
    ]

    return {
        "pose_mm": {
            "x": round(float(pos[0]) * 1000.0, 2),
            "y": round(float(pos[1]) * 1000.0, 2),
            "z": round(float(pos[2]) * 1000.0, 2),
            "rx": round(rx, 3),
            "ry": round(ry, 3),
            "rz": round(rz, 3),
            "reach": round(float(np.linalg.norm(pos)) * 1000.0, 2),
        },
        "skeleton_ee_mm": {"x": ee_skel[0], "y": ee_skel[1], "z": ee_skel[2]},
        "skeleton_points": skel,
        "linear_velocity_mms": round(v_speed, 2),
        "manipulability": round(manipulability, 5),
        "near_singularity": manipulability < 1e-4,
        "dh_table": dh_table,
    }


def simulate_pid_response(current_val: float, target_val: float, kp: float, ki: float, kd: float, dt: float = 0.05, duration: float = 2.5, max_step: float = 12.0):
    steps = int(duration / dt)
    pos = float(current_val)
    vel = 0.0
    integral = 0.0
    prev_err = float(target_val - pos)

    t_hist, pos_hist, err_hist, u_hist = [0.0], [pos], [prev_err], [0.0]
    p_hist, i_hist, d_hist = [kp * prev_err], [0.0], [0.0]
    for i in range(1, steps + 1):
        err = float(target_val - pos)
        integral = float(np.clip(integral + err * dt, -100.0, 100.0))
        deriv = (err - prev_err) / dt
        p_term = kp * err
        i_term = ki * integral
        d_term = kd * deriv
        u = p_term + i_term + d_term
        accel = u * 8.0 - 4.5 * vel
        vel = float(np.clip(vel + accel * dt, -max_step / dt, max_step / dt))
        pos = pos + vel * dt
        prev_err = err
        t_hist.append(round(i * dt, 3))
        pos_hist.append(round(pos, 3))
        err_hist.append(round(err, 3))
        u_hist.append(round(u, 3))
        p_hist.append(round(p_term, 3))
        i_hist.append(round(i_term, 3))
        d_hist.append(round(d_term, 3))

    delta = target_val - current_val
    if abs(delta) > 1e-3:
        overshoot_vals = (np.array(pos_hist) - target_val) * np.sign(delta)
        overshoot_pct = max(0.0, float(np.max(overshoot_vals)) / abs(delta) * 100.0)
    else:
        overshoot_pct = 0.0
    steady_err = abs(float(err_hist[-1]))

    return {
        "t": t_hist,
        "pos": pos_hist,
        "err": err_hist,
        "u": u_hist,
        "p": p_hist,
        "i": i_hist,
        "d": d_hist,
        "overshoot_pct": round(overshoot_pct, 2),
        "steady_error": round(steady_err, 3),
    }


# ─── Shared Runtime State ─────────────────────────────────────────────────────

class RobotState:
    def __init__(self):
        self.lock = threading.Lock()
        self.joints: Dict[str, int] = dict(DEFAULT_JOINTS)
        self.control_mode: str = "Manual"
        self.esp32_connected: bool = False
        self.esp32_port: str = "Simulation"
        self.baud_rate: int = 115200
        self.serial_conn: Optional[serial.Serial] = None
        self.latency_ms: float = 0.0
        self.last_cmd: str = build_serial_cmd(self.joints).strip()
        self.last_serial_resp: str = ""

        self.cam_connected: bool = False
        self.webcam_index: int = 0
        self.gesture_running: bool = False
        self.gesture_step_deg: int = 2
        self.gesture_grip_step: int = 5
        self.gesture_cooldown: float = 0.6
        self.gesture_last_name: str = "None"
        self.gesture_last_action: str = "Idle"

        self.pid_gains = {"kp": 1.20, "ki": 0.15, "kd": 0.25}
        self.recording: bool = False
        self.record_start_time: float = 0.0
        self.recorded_frames: List[dict] = []

        self.clients: List[WebSocket] = []
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self.gesture_thread: Optional[threading.Thread] = None

    def send_to_hardware_locked(self):
        cmd = build_serial_cmd(self.joints)
        self.last_cmd = cmd.strip()
        if self.esp32_connected and self.serial_conn is not None:
            t0 = time.perf_counter()
            try:
                if not self.serial_conn.is_open:
                    self.serial_conn = open_serial_port(self.esp32_port, self.baud_rate)
                    time.sleep(0.2)
                self.serial_conn.write(cmd.encode())
                self.serial_conn.flush()
                self.latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            except Exception as e:
                self.last_serial_resp = f"Serial Error: {e}"
                self.esp32_connected = False

    def snapshot(self) -> dict:
        with self.lock:
            kin = compute_kinematics_summary(self.joints)
            return {
                "joints": dict(self.joints),
                "control_mode": self.control_mode,
                "esp32_connected": self.esp32_connected,
                "esp32_port": self.esp32_port,
                "baud_rate": self.baud_rate,
                "latency_ms": self.latency_ms,
                "last_cmd": self.last_cmd,
                "last_serial_resp": self.last_serial_resp,
                "cam_connected": self.cam_connected,
                "webcam_index": self.webcam_index,
                "gesture_running": self.gesture_running,
                "gesture_last_name": self.gesture_last_name,
                "gesture_last_action": self.gesture_last_action,
                "pid_gains": dict(self.pid_gains),
                "recording": self.recording,
                "recorded_frames": list(self.recorded_frames),
                "kinematics": kin,
            }


state = RobotState()


async def broadcast_state(extra: Optional[dict] = None):
    payload = {"type": "telemetry", "data": state.snapshot()}
    if extra:
        payload.update(extra)
    dead = []
    for ws in list(state.clients):
        try:
            await ws.send_json(payload)
        except Exception:
            dead.append(ws)
    for ws in dead:
        if ws in state.clients:
            state.clients.remove(ws)


def schedule_broadcast(extra: Optional[dict] = None):
    if state.loop and state.loop.is_running():
        asyncio.run_coroutine_threadsafe(broadcast_state(extra), state.loop)


# ─── FastAPI App ──────────────────────────────────────────────────────────────

app = FastAPI(title="ROBO-ARM OS API", version="2.4")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    state.loop = asyncio.get_running_loop()


# ─── Models ───────────────────────────────────────────────────────────────────

class JointsUpdate(BaseModel):
    waist: Optional[int] = None
    shoulder: Optional[int] = None
    elbow: Optional[int] = None
    wrist_pitch: Optional[int] = None
    wrist_roll: Optional[int] = None
    gripper: Optional[int] = None
    mode: Optional[str] = "Manual"


class VoiceRequest(BaseModel):
    cmd: str


class PidSimRequest(BaseModel):
    joint: str
    target: float
    kp: float
    ki: float
    kd: float
    dt: float = 0.05


class VelocityRequest(BaseModel):
    omegas_deg: List[float]


class Esp32ConnectRequest(BaseModel):
    port: str
    baud: int = 115200


class WebcamRequest(BaseModel):
    index: int = 0


class GestureStartRequest(BaseModel):
    index: int = 0
    step_deg: int = 2
    grip_step: int = 5
    cooldown: float = 0.6


class SaveSequenceRequest(BaseModel):
    name: str


class MeasurementItem(BaseModel):
    caption: str
    date: str
    unit: str
    badge: str = "MEASURED ON HARDWARE"
    image_data: str


# ─── API Endpoints ────────────────────────────────────────────────────────────

@app.get("/api/state")
def get_state():
    return state.snapshot()


@app.post("/api/joints")
async def update_joints(req: JointsUpdate):
    with state.lock:
        for k, (mn, mx) in JOINT_LIMITS.items():
            val = getattr(req, k)
            if val is not None:
                state.joints[k] = max(mn, min(mx, int(val)))
        state.control_mode = req.mode or "Manual"
        if state.recording:
            frame = dict(state.joints)
            frame["t"] = round(time.time() - state.record_start_time, 3)
            state.recorded_frames.append(frame)
        state.send_to_hardware_locked()
    await broadcast_state()
    return state.snapshot()


@app.post("/api/preset/{preset_name}")
async def apply_preset(preset_name: str):
    presets = {
        "home": {"waist": 90, "shoulder": 80, "elbow": 90, "wrist_pitch": 90, "wrist_roll": 90, "gripper": 45},
        "pickup": {"waist": 90, "shoulder": 45, "elbow": 135, "wrist_pitch": 90, "wrist_roll": 90, "gripper": 75},
        "place": {"waist": 45, "shoulder": 60, "elbow": 120, "wrist_pitch": 90, "wrist_roll": 90, "gripper": 10},
        "stow": {"waist": 90, "shoulder": 80, "elbow": 90, "wrist_pitch": 90, "wrist_roll": 90, "gripper": 90},
        "estop": {"waist": 90, "shoulder": 80, "elbow": 90, "wrist_pitch": 90, "wrist_roll": 90, "gripper": 0},
    }
    key = preset_name.lower()
    if key not in presets:
        raise HTTPException(status_code=404, detail="Unknown preset")
    with state.lock:
        state.joints.update(presets[key])
        state.control_mode = "E-STOP" if key == "estop" else "Manual"
        state.send_to_hardware_locked()
    await broadcast_state()
    return state.snapshot()


@app.post("/api/voice")
async def execute_voice(req: VoiceRequest):
    cmd = req.cmd.strip().upper()
    with state.lock:
        j = state.joints
        state.control_mode = "Voice"
        if cmd in ("HOME", "STOP"):
            state.joints = {k: 90 for k in j}
            state.joints["shoulder"] = 80
            state.joints["gripper"] = 45 if cmd == "HOME" else 0
        elif cmd.startswith("G"):
            j["gripper"] = min(90, max(0, int(cmd[1:])))
        elif cmd.startswith("S+"):
            j["shoulder"] = min(80, j["shoulder"] + int(cmd[2:]))
        elif cmd.startswith("S-"):
            j["shoulder"] = max(0, j["shoulder"] - int(cmd[2:]))
        elif cmd.startswith("E+"):
            j["elbow"] = min(180, j["elbow"] + int(cmd[2:]))
        elif cmd.startswith("E-"):
            j["elbow"] = max(0, j["elbow"] - int(cmd[2:]))
        elif cmd.startswith("W+"):
            j["waist"] = min(180, j["waist"] + int(cmd[2:]))
        elif cmd.startswith("W-"):
            j["waist"] = max(0, j["waist"] - int(cmd[2:]))
        elif cmd.startswith("P+"):
            j["wrist_pitch"] = min(180, j["wrist_pitch"] + int(cmd[2:]))
        elif cmd.startswith("P-"):
            j["wrist_pitch"] = max(50, j["wrist_pitch"] - int(cmd[2:]))
        state.send_to_hardware_locked()
    await broadcast_state()
    return state.snapshot()


@app.post("/api/pid/simulate")
def pid_simulate(req: PidSimRequest):
    if req.joint not in JOINT_LIMITS:
        raise HTTPException(status_code=400, detail="Invalid joint")
    with state.lock:
        cur = state.joints[req.joint]
        state.pid_gains = {"kp": req.kp, "ki": req.ki, "kd": req.kd}
    sim = simulate_pid_response(cur, req.target, req.kp, req.ki, req.kd, dt=req.dt)
    return {"current": cur, "target": req.target, **sim}


@app.post("/api/pid/execute")
async def pid_execute(req: PidSimRequest):
    if req.joint not in JOINT_LIMITS:
        raise HTTPException(status_code=400, detail="Invalid joint")
    mn, mx = JOINT_LIMITS[req.joint]
    with state.lock:
        cur = state.joints[req.joint]
        state.pid_gains = {"kp": req.kp, "ki": req.ki, "kd": req.kd}
    sim = simulate_pid_response(cur, req.target, req.kp, req.ki, req.kd, dt=req.dt)
    for ang in sim["pos"]:
        clamped = int(round(max(mn, min(mx, ang))))
        with state.lock:
            state.joints[req.joint] = clamped
            state.control_mode = "PID"
            state.send_to_hardware_locked()
        await broadcast_state()
        await asyncio.sleep(req.dt)
    with state.lock:
        state.joints[req.joint] = int(max(mn, min(mx, round(req.target))))
        state.send_to_hardware_locked()
    await broadcast_state()
    return {"status": "completed", "sim": sim, "state": state.snapshot()}


@app.post("/api/kinematics/velocity")
def kinematics_velocity(req: VelocityRequest):
    with state.lock:
        joints = dict(state.joints)
    omegas = list(req.omegas_deg[:5])
    while len(omegas) < 5:
        omegas.append(0.0)
    omegas.append(0.0)
    return compute_kinematics_summary(joints, omegas_deg=omegas)


@app.get("/api/connections/ports")
def list_ports():
    try:
        ports = [{"device": p.device, "description": p.description} for p in serial.tools.list_ports.comports()]
    except Exception:
        ports = []
    return {"ports": ports}


@app.post("/api/connections/esp32/connect")
async def connect_esp32(req: Esp32ConnectRequest):
    with state.lock:
        try:
            if state.serial_conn and state.serial_conn.is_open:
                state.serial_conn.close()
            ser = open_serial_port(req.port, req.baud)
            time.sleep(0.3)
            ser.reset_input_buffer()
            ser.write(build_serial_cmd(state.joints).encode())
            ser.flush()
            time.sleep(0.2)
            resp = ser.read_all().decode(errors="replace").strip()
            state.serial_conn = ser
            state.esp32_connected = True
            state.esp32_port = req.port
            state.baud_rate = req.baud
            state.last_serial_resp = resp or "Ready"
        except Exception as e:
            state.esp32_connected = False
            raise HTTPException(status_code=400, detail=f"Failed to open {req.port}: {e}")
    await broadcast_state()
    return state.snapshot()


@app.post("/api/connections/esp32/disconnect")
async def disconnect_esp32():
    with state.lock:
        if state.serial_conn and state.serial_conn.is_open:
            state.serial_conn.close()
        state.serial_conn = None
        state.esp32_connected = False
        state.esp32_port = "Simulation"
    await broadcast_state()
    return state.snapshot()


@app.post("/api/connections/esp32/reset")
async def reset_esp32():
    with state.lock:
        state.joints = dict(DEFAULT_JOINTS)
        state.control_mode = "Manual"
        if state.esp32_connected and state.serial_conn and state.serial_conn.is_open:
            state.serial_conn.write(b"RESET\n")
            state.serial_conn.flush()
            state.last_cmd = "RESET"
    await broadcast_state()
    return state.snapshot()


@app.post("/api/connections/webcam/test")
async def test_webcam(req: WebcamRequest):
    from gesture_server import open_webcam
    cap = open_webcam(req.index)
    with state.lock:
        state.webcam_index = req.index
        if cap is not None:
            cap.release()
            state.cam_connected = True
        else:
            state.cam_connected = False
            raise HTTPException(status_code=400, detail=f"Could not open webcam index {req.index}")
    await broadcast_state()
    return state.snapshot()


def _gesture_worker():
    import cv2
    import mediapipe as mp
    from gesture_server import (
        GESTURE_MAP,
        apply_gesture_cmd,
        classify_gesture,
        count_fingers,
        draw_hand_landmarks,
        get_hand_landmarker,
        open_webcam,
    )

    cap = open_webcam(state.webcam_index)
    if cap is None:
        with state.lock:
            state.cam_connected = False
            state.gesture_running = False
            state.gesture_last_action = f"Failed to open webcam index {state.webcam_index}"
        schedule_broadcast()
        return

    with state.lock:
        state.cam_connected = True

    landmarker = get_hand_landmarker()
    last_sent = 0.0
    try:
        while state.gesture_running:
            ret, frame = cap.read()
            if not ret:
                break
            frame = cv2.flip(frame, 1)
            frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
            result = landmarker.detect(mp_image)

            gesture = "None"
            if result.hand_landmarks:
                lm = result.hand_landmarks[0]
                draw_hand_landmarks(frame, lm)
                fingers = count_fingers(lm)
                gesture = classify_gesture(fingers, lm)

            now = time.time()
            with state.lock:
                state.gesture_last_name = gesture
                if gesture in GESTURE_MAP and (now - last_sent) >= state.gesture_cooldown:
                    updated, desc = apply_gesture_cmd(
                        state.joints,
                        gesture,
                        step_deg=state.gesture_step_deg,
                        grip_step=state.gesture_grip_step,
                    )
                    state.joints = updated
                    state.control_mode = "Gesture"
                    state.gesture_last_action = f"{gesture} → {desc}"
                    state.send_to_hardware_locked()
                    last_sent = now

            ok, buf = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
            b64_frame = base64.b64encode(buf.tobytes()).decode("ascii") if ok else None
            schedule_broadcast({"gesture_frame": b64_frame})
            time.sleep(0.05)
    finally:
        landmarker.close()
        cap.release()
        with state.lock:
            state.gesture_running = False
        schedule_broadcast()


@app.post("/api/gesture/start")
async def start_gesture(req: GestureStartRequest):
    with state.lock:
        state.webcam_index = req.index
        state.gesture_step_deg = req.step_deg
        state.gesture_grip_step = req.grip_step
        state.gesture_cooldown = req.cooldown
        if state.gesture_running:
            return state.snapshot()
        state.gesture_running = True
        state.gesture_thread = threading.Thread(target=_gesture_worker, daemon=True)
        state.gesture_thread.start()
    await broadcast_state()
    return state.snapshot()


@app.post("/api/gesture/stop")
async def stop_gesture():
    with state.lock:
        state.gesture_running = False
    await broadcast_state()
    return state.snapshot()


@app.post("/api/motion/start")
async def motion_start():
    with state.lock:
        state.recording = True
        state.record_start_time = time.time()
        init_frame = dict(state.joints)
        init_frame["t"] = 0.0
        state.recorded_frames = [init_frame]
    await broadcast_state()
    return state.snapshot()


@app.post("/api/motion/capture")
async def motion_capture():
    with state.lock:
        if not state.recording:
            raise HTTPException(status_code=400, detail="Not recording")
        frame = dict(state.joints)
        frame["t"] = round(time.time() - state.record_start_time, 3)
        state.recorded_frames.append(frame)
    await broadcast_state()
    return state.snapshot()


@app.post("/api/motion/stop")
async def motion_stop():
    with state.lock:
        state.recording = False
    await broadcast_state()
    return state.snapshot()


@app.post("/api/motion/save")
async def motion_save(req: SaveSequenceRequest):
    with state.lock:
        if not state.recorded_frames:
            raise HTTPException(status_code=400, detail="No frames to save")
        n = len(state.recorded_frames)
        dur = state.recorded_frames[-1]["t"]
        seq = {"name": req.name, "frames": state.recorded_frames, "count": n, "dur": dur}
        fname = f"{req.name.replace(' ', '_')}_{int(time.time())}.json"
        path = os.path.join(SEQUENCES_DIR, fname)
        with open(path, "w", encoding="utf-8") as fp:
            json.dump(seq, fp)
        state.recorded_frames = []
        state.recording = False
    await broadcast_state()
    return {"saved": fname, "state": state.snapshot()}


@app.get("/api/motion/list")
def motion_list():
    items = []
    for f in sorted(os.listdir(SEQUENCES_DIR)):
        if f.endswith(".json"):
            try:
                with open(os.path.join(SEQUENCES_DIR, f), encoding="utf-8") as fp:
                    data = json.load(fp)
                items.append({"filename": f, **data})
            except Exception:
                pass
    return {"sequences": items}


@app.post("/api/motion/play/{filename}")
async def motion_play(filename: str):
    safe_name = os.path.basename(filename)
    path = os.path.join(SEQUENCES_DIR, safe_name)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Sequence not found")
    with open(path, encoding="utf-8") as fp:
        seq = json.load(fp)
    frames = seq.get("frames", [])
    prev_t = 0.0
    for fr in frames:
        dt = max(0.05, float(fr.get("t", prev_t + 0.2)) - prev_t)
        prev_t = float(fr.get("t", prev_t))
        await asyncio.sleep(min(dt, 1.5))
        with state.lock:
            for k, (mn, mx) in JOINT_LIMITS.items():
                if k in fr:
                    state.joints[k] = max(mn, min(mx, int(fr[k])))
            state.control_mode = "Replay"
            state.send_to_hardware_locked()
        await broadcast_state()
    return state.snapshot()


@app.delete("/api/motion/{filename}")
def motion_delete(filename: str):
    safe_name = os.path.basename(filename)
    path = os.path.join(SEQUENCES_DIR, safe_name)
    if os.path.exists(path):
        os.remove(path)
    return motion_list()


@app.get("/api/measurements")
def list_measurements():
    if not os.path.exists(MEASUREMENTS_FILE):
        return {"items": []}
    try:
        with open(MEASUREMENTS_FILE, encoding="utf-8") as fp:
            return {"items": json.load(fp)}
    except Exception:
        return {"items": []}


@app.post("/api/measurements")
def add_measurement(item: MeasurementItem):
    items = list_measurements()["items"]
    entry = {
        "id": f"m_{int(time.time() * 1000)}",
        "caption": item.caption,
        "date": item.date,
        "unit": item.unit,
        "badge": "MEASURED ON HARDWARE" if "MEASURED" in item.badge.upper() else "SIMULATION",
        "image_data": item.image_data,
    }
    items.insert(0, entry)
    with open(MEASUREMENTS_FILE, "w", encoding="utf-8") as fp:
        json.dump(items, fp)
    return {"item": entry, "items": items}


@app.delete("/api/measurements/{item_id}")
def delete_measurement(item_id: str):
    items = [x for x in list_measurements()["items"] if x.get("id") != item_id]
    with open(MEASUREMENTS_FILE, "w", encoding="utf-8") as fp:
        json.dump(items, fp)
    return {"items": items}


@app.websocket("/ws/telemetry")
async def websocket_telemetry(ws: WebSocket):
    await ws.accept()
    state.clients.append(ws)
    try:
        await ws.send_json({"type": "telemetry", "data": state.snapshot()})
        while True:
            msg = await ws.receive_text()
            if msg == "ping":
                await ws.send_text("pong")
    except WebSocketDisconnect:
        pass
    finally:
        if ws in state.clients:
            state.clients.remove(ws)


# ─── Static 3D Model & React SPA Serving ──────────────────────────────────────

@app.get("/models/Robotic_Arm_Embedded.gltf")
def serve_gltf():
    if not os.path.exists(GLTF_PATH):
        raise HTTPException(status_code=404, detail="3D model not found")
    return FileResponse(GLTF_PATH, media_type="model/gltf+json")


if os.path.exists(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
