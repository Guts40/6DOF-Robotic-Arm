# gesture_server.py — Hand Gesture Recognition for 6-DOF ESP32 Robotic Arm
# =========================================================================
# Can be used standalone OR imported by robotic_App.py.
#
# Standalone usage:
#   python gesture_server.py                    # Laptop webcam, simulation
#   python gesture_server.py COM6               # Laptop webcam + ESP32 on COM6
#   python gesture_server.py COM6 0 2           # Webcam index 0, 2° step angle

import os
import sys
import time
import urllib.request
import cv2
import mediapipe as mp
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision
import serial

# ── Config ─────────────────────────────────────────────────────────────────────
BAUD_RATE = 115200
DEFAULT_STEP_DEG = 2
DEFAULT_GRIP_STEP = 5
SEND_DELAY = 0.6  # seconds between commands
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "hand_landmarker.task")
MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/"
    "hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"
)

HAND_CONNECTIONS = (
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17),
)

# Gesture metadata: gesture -> (joint_key, sign_or_action, description)
GESTURE_MAP = {
    "FIST":        ("gripper",    +1, "Close gripper"),
    "OPEN":        ("gripper",    -1, "Open gripper"),
    "INDEX_UP":    ("shoulder",   +1, "Shoulder up"),
    "INDEX_DOWN":  ("shoulder",   -1, "Shoulder down"),
    "PEACE":       ("elbow",      +1, "Elbow extend"),
    "THREE":       ("elbow",      -1, "Elbow retract"),
    "HANG_LOOSE":  ("wrist_roll", +1, "Wrist roll right"),
    "CALL_ME":     ("wrist_roll", -1, "Wrist roll left"),
    "POINT_RIGHT": ("waist",      +1, "Waist right"),
    "POINT_LEFT":  ("waist",      -1, "Waist left"),
    "THUMBS_UP":   ("home",        0, "Home position"),
}


def ensure_hand_model(model_path=MODEL_PATH):
    """Download MediaPipe hand_landmarker.task if missing."""
    if not os.path.exists(model_path):
        urllib.request.urlretrieve(MODEL_URL, model_path)
    return model_path


def get_hand_landmarker(model_path=MODEL_PATH):
    """Create a MediaPipe Tasks HandLandmarker instance."""
    ensure_hand_model(model_path)
    options = vision.HandLandmarkerOptions(
        base_options=mp_python.BaseOptions(model_asset_path=model_path),
        num_hands=1,
        min_hand_detection_confidence=0.65,
        min_hand_presence_confidence=0.6,
        min_tracking_confidence=0.6,
    )
    return vision.HandLandmarker.create_from_options(options)


def open_webcam(cam_source=0):
    """Open webcam with Windows backend fallbacks and verify a frame can be read."""
    try:
        idx = int(cam_source)
        backends = [cv2.CAP_DSHOW, cv2.CAP_MSMF, cv2.CAP_ANY]
    except (TypeError, ValueError):
        idx = cam_source
        backends = [cv2.CAP_ANY]

    for backend in backends:
        cap = cv2.VideoCapture(idx, backend)
        if cap.isOpened():
            ret, _ = cap.read()
            if ret:
                return cap
        cap.release()
    return None


def draw_hand_landmarks(frame, landmarks):
    """Draw 21 hand landmarks and connections onto an OpenCV BGR frame."""
    h, w = frame.shape[:2]
    pts = [(int(lm.x * w), int(lm.y * h)) for lm in landmarks]
    for a, b in HAND_CONNECTIONS:
        cv2.line(frame, pts[a], pts[b], (0, 212, 255), 2)
    for x, y in pts:
        cv2.circle(frame, (x, y), 4, (0, 255, 136), -1)


def count_fingers(lm):
    """Return [thumb, index, middle, ring, pinky] — 1=up, 0=down."""
    fingers = []
    # Thumb: compare horizontal distance from pinky MCP (17) so both hands work
    thumb_open = abs(lm[4].x - lm[17].x) > abs(lm[3].x - lm[17].x) * 1.15
    fingers.append(1 if thumb_open else 0)
    # Index, middle, ring, pinky: tip y < pip y
    for tip in (8, 12, 16, 20):
        fingers.append(1 if lm[tip].y < lm[tip - 2].y else 0)
    return fingers


def classify_gesture(fingers, lm):
    """Classify a 21-point hand landmark list into a gesture name."""
    total = sum(fingers)
    _, ix, mi, ri, pi = fingers

    # Pointing down: index tip clearly below index PIP while middle/ring/pinky stay curled
    if mi == 0 and ri == 0 and pi == 0 and lm[8].y > lm[6].y + 0.06 and lm[8].y > lm[12].y + 0.04:
        return "INDEX_DOWN"

    if total == 0:
        return "FIST"
    if total == 5:
        return "OPEN"
    if fingers == [0, 1, 1, 0, 0]:
        return "PEACE"
    if fingers == [0, 1, 1, 1, 0]:
        return "THREE"
    if fingers == [1, 0, 0, 0, 1]:
        return "HANG_LOOSE"
    if fingers == [1, 0, 0, 0, 0]:
        return "THUMBS_UP"
    if fingers == [0, 0, 0, 0, 1]:
        return "CALL_ME"

    if ix == 1 and mi == 0 and ri == 0 and pi == 0:
        if lm[8].x > lm[0].x + 0.12:
            return "POINT_RIGHT"
        if lm[8].x < lm[0].x - 0.12:
            return "POINT_LEFT"
        return "INDEX_UP"

    return f"GESTURE_{total}"


def apply_gesture_cmd(joints, gesture, step_deg=DEFAULT_STEP_DEG, grip_step=DEFAULT_GRIP_STEP):
    """Apply a mapped gesture to a joints dict with safe angle clamping."""
    if gesture not in GESTURE_MAP:
        return joints, None

    joint_key, direction, desc = GESTURE_MAP[gesture]
    updated = dict(joints)

    if joint_key == "home":
        updated = {
            "waist": 90, "shoulder": 90, "elbow": 90,
            "wrist_pitch": 90, "wrist_roll": 90, "gripper": 45,
        }
        return updated, desc

    if joint_key == "gripper":
        updated["gripper"] = max(0, min(90, int(updated["gripper"]) + direction * int(grip_step)))
        return updated, f"{desc} ({'+' if direction > 0 else '-'}{grip_step}°)"

    min_deg = 50 if joint_key == "wrist_pitch" else 0
    max_deg = 90 if joint_key == "shoulder" else 180
    updated[joint_key] = max(min_deg, min(max_deg, int(updated[joint_key]) + direction * int(step_deg)))
    return updated, f"{desc} ({'+' if direction > 0 else '-'}{step_deg}°)"


def build_serial_cmd(joints):
    grip_deg = min(90, max(0, int(joints["gripper"])))
    shldr_deg = min(90, max(0, int(joints["shoulder"])))
    wp_deg = min(180, max(50, int(joints["wrist_pitch"])))
    return (
        f"SET,{int(joints['waist'])},{shldr_deg},{int(joints['elbow'])},"
        f"{wp_deg},{int(joints['wrist_roll'])},{grip_deg}\n"
    )


def main():
    serial_port = sys.argv[1] if len(sys.argv) > 1 else None
    cam_source = sys.argv[2] if len(sys.argv) > 2 else 0
    step_deg = int(sys.argv[3]) if len(sys.argv) > 3 else DEFAULT_STEP_DEG

    joints = {
        "waist": 90, "shoulder": 90, "elbow": 90,
        "wrist_pitch": 90, "wrist_roll": 90, "gripper": 45,
    }

    ser = None
    if serial_port:
        try:
            ser = serial.Serial()
            ser.port = serial_port
            ser.baudrate = BAUD_RATE
            ser.timeout = 1
            ser.dtr = False
            ser.rts = False
            ser.open()
            print(f"Connected to ESP32 on {serial_port} @ {BAUD_RATE} baud")
        except Exception as e:
            print(f"Serial not available: {e} — simulation mode")

    cap = open_webcam(cam_source)
    if cap is None:
        print(f"Cannot open camera source: {cam_source}")
        sys.exit(1)

    print(f"Camera opened: {cam_source} | Step angle: {step_deg}°")
    print("Press Q to quit")

    landmarker = get_hand_landmarker()
    last_sent = 0.0

    try:
        while cap.isOpened():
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
            if gesture in GESTURE_MAP and (now - last_sent) > SEND_DELAY:
                joints, desc = apply_gesture_cmd(joints, gesture, step_deg=step_deg)
                serial_cmd = build_serial_cmd(joints)
                if ser and ser.is_open:
                    ser.write(serial_cmd.encode())
                    ser.flush()
                print(f"[{time.strftime('%H:%M:%S')}] {gesture:12s} -> {desc} | {serial_cmd.strip()}")
                last_sent = now

            h, w = frame.shape[:2]
            cv2.rectangle(frame, (0, 0), (w, 50), (10, 20, 40), -1)
            cv2.putText(frame, f"Gesture: {gesture} (Step: {step_deg} deg)", (10, 32),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.75, (0, 212, 255), 2)
            cv2.putText(frame, f"W:{joints['waist']} S:{joints['shoulder']} E:{joints['elbow']}",
                        (10, h - 40), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1)
            cv2.putText(frame, f"WP:{joints['wrist_pitch']} WR:{joints['wrist_roll']} G:{joints['gripper']}",
                        (10, h - 15), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1)

            cv2.imshow("Gesture Control — 6-DOF RoboArm (Press Q to quit)", frame)
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break
    finally:
        landmarker.close()
        cap.release()
        cv2.destroyAllWindows()
        if ser and ser.is_open:
            ser.close()
        print("Gesture server stopped.")


if __name__ == "__main__":
    main()
