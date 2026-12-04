# 6-DOF Robotic Arm — MicroPython Firmware (ESP32 + PCA9685)

This folder contains the **pure MicroPython** implementation for your ESP32 + PCA9685 robotic arm CA.

## Files
- `pca9685.py` — Pure MicroPython I2C driver for the PCA9685 (50 Hz, 12-bit PWM counts, `500–2500 µs`).
- `main.py` — USB Serial firmware (`115200` baud) compatible with **ROBO-ARM OS** (`SET,a0,a1,a2,a3,a4,a5`, `RESET`, `STATUS`, `DEMO`).
- `wifi_web_control.py` — Optional standalone Wi-Fi web server hosted directly on the ESP32.

## Safety Limits Enforced in Firmware
- **Waist (J1):** `0° – 180°` (Home: `90°`)
- **Shoulder (J2):** `0° – 80°` (Home: `80°`)
- **Elbow (J3):** `0° – 180°` (Home: `90°`)
- **Wrist Pitch (J4):** `50° – 180°` (Home: `90°`)
- **Wrist Roll (J5):** `0° – 180°` (Home: `90°`)
- **Gripper (J6):** `0° – 90°` (Home: `45°`)

## Wiring (ESP32 + PCA9685)
- `ESP32 3.3V` → `PCA9685 VCC`
- `ESP32 GND` → `PCA9685 GND`
- `ESP32 GPIO 21` → `PCA9685 SDA`
- `ESP32 GPIO 22` → `PCA9685 SCL`
- `External 5–6V` → `PCA9685 V+`
- Servos on PCA9685 channels `0–5`

## Upload with Thonny IDE
1. Flash MicroPython onto your ESP32 in **Thonny** (`Run → Configure interpreter → MicroPython (ESP32)`).
2. Save `pca9685.py` and `main.py` onto the **MicroPython device** root (`/`).
3. Press **EN/RST** on the ESP32. It moves to Home and prints `ESP32 MicroPython 6DOF Arm Ready`.
4. You can now either:
   - Control it from **ROBO-ARM OS** (`Connections → COM6 @ 115200`), **or**
   - Type `DEMO`, `STATUS`, `RESET`, or `SET,90,60,110,90,90,45` directly in the Thonny Shell!
