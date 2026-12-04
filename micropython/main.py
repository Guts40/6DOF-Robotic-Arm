"""
main.py — 6-DOF Robotic Arm MicroPython Firmware for ESP32 + PCA9685
Compatible with ROBO-ARM OS (115200 baud USB Serial) AND standalone Thonny REPL.

Serial Commands (115200 baud):
  SET,a0,a1,a2,a3,a4,a5\n   -> Set all 6 servo angles (degrees)
  RESET\n                   -> Move smoothly to home position
  STATUS\n                  -> Print current angles & PCA9685 PWM counts
  DEMO\n                    -> Run a safe pick-and-place demo sequence
"""

import sys
import time
import uselect
from machine import I2C, Pin
from pca9685 import PCA9685

# ─── Hardware & Safety Configuration ──────────────────────────────────────────
I2C_SDA_PIN = 21
I2C_SCL_PIN = 22
PCA9685_ADDR = 0x40

SERVO_CHANNELS = (0, 1, 2, 3, 4, 5)
JOINT_NAMES = ("Waist", "Shoulder", "Elbow", "Wrist Pitch", "Wrist Roll", "Gripper")

# Safety limits matching ROBO-ARM OS:
#   Shoulder (J2): 0-80 deg
#   Wrist Pitch (J4): 50-180 deg
#   Gripper (J6): 0-90 deg
MIN_ANGLE = (0, 0, 0, 50, 0, 0)
MAX_ANGLE = (180, 80, 180, 180, 180, 90)
HOME_ANGLES = [90, 80, 90, 90, 90, 45]

# Pulse range (500-2500 us standard)
MIN_US = 500
MAX_US = 2500

current_angles = list(HOME_ANGLES)


def clamp_angles(angles):
    out = []
    for i in range(6):
        val = int(round(angles[i]))
        if val < MIN_ANGLE[i]:
            val = MIN_ANGLE[i]
        elif val > MAX_ANGLE[i]:
            val = MAX_ANGLE[i]
        out.append(val)
    return out


def move_to_angles(pwm, target_angles, smooth_steps=1, delay_ms=15):
    global current_angles
    target = clamp_angles(target_angles)

    if smooth_steps <= 1:
        for i in range(6):
            current_angles[i] = target[i]
            pwm.set_servo_angle(SERVO_CHANNELS[i], target[i], MIN_US, MAX_US, 180)
        return

    start = list(current_angles)
    for step in range(1, smooth_steps + 1):
        frac = step / float(smooth_steps)
        for i in range(6):
            ang = int(round(start[i] + (target[i] - start[i]) * frac))
            current_angles[i] = ang
            pwm.set_servo_angle(SERVO_CHANNELS[i], ang, MIN_US, MAX_US, 180)
        time.sleep_ms(delay_ms)


def print_status(pwm):
    print("STATUS:", current_angles)
    for i in range(6):
        pulse_us = MIN_US + (current_angles[i] / 180.0) * (MAX_US - MIN_US)
        count = int(round(pulse_us / (20000.0 / 4096.0)))
        print("  J{} ({}): {} deg | {:.1f} us | count={}".format(
            i + 1, JOINT_NAMES[i], current_angles[i], pulse_us, count
        ))


def run_demo(pwm):
    print("Running safe 6-DOF demo...")
    waypoints = [
        HOME_ANGLES,
        [120, 50, 125, 90, 90, 15],
        [120, 45, 130, 90, 90, 75],
        [60, 65, 110, 90, 90, 75],
        [60, 50, 125, 90, 90, 15],
        HOME_ANGLES,
    ]
    for wp in waypoints:
        move_to_angles(pwm, wp, smooth_steps=20, delay_ms=20)
        time.sleep_ms(250)
    print("OK DEMO")


def handle_command(pwm, line):
    cmd = line.strip().upper()
    if not cmd:
        return

    if cmd.startswith("SET,"):
        parts = cmd[4:].split(",")
        if len(parts) >= 6:
            try:
                angles = [int(float(parts[i])) for i in range(6)]
                move_to_angles(pwm, angles, smooth_steps=1)
                print("OK SET")
            except ValueError:
                print("ERR PARSE")
        else:
            print("ERR ARGS")
    elif cmd == "RESET":
        move_to_angles(pwm, HOME_ANGLES, smooth_steps=15, delay_ms=15)
        print("OK RESET")
    elif cmd == "STATUS":
        print_status(pwm)
    elif cmd == "DEMO":
        run_demo(pwm)
    else:
        print("ERR UNKNOWN:", cmd)


def main():
    i2c = I2C(0, scl=Pin(I2C_SCL_PIN), sda=Pin(I2C_SDA_PIN), freq=400000)
    devices = i2c.scan()
    if PCA9685_ADDR not in devices:
        print("WARN: PCA9685 not found on I2C! Found:", [hex(d) for d in devices])
    pwm = PCA9685(i2c, address=PCA9685_ADDR)
    pwm.set_pwm_freq(50)

    # Move to home position on boot
    move_to_angles(pwm, HOME_ANGLES, smooth_steps=1)
    print("ESP32 MicroPython 6DOF Arm Ready")
    print("Commands: SET,a0,a1,a2,a3,a4,a5 | RESET | STATUS | DEMO")

    poll = uselect.poll()
    poll.register(sys.stdin, uselect.POLLIN)

    buf = ""
    while True:
        if poll.poll(20):
            ch = sys.stdin.read(1)
            if ch in ("\n", "\r"):
                if buf:
                    handle_command(pwm, buf)
                    buf = ""
            else:
                buf += ch


if __name__ == "__main__":
    main()
