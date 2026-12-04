"""
pca9685.py — Pure MicroPython I2C Driver for PCA9685 16-Channel 12-Bit PWM
For ESP32 (MicroPython):
  SDA -> GPIO 21 (default)
  SCL -> GPIO 22 (default)
  VCC -> 3.3V (ESP32)
  GND -> GND
  V+  -> External 5V-6V Servo Power Supply
"""

import time
import math

_MODE1 = 0x00
_PRESCALE = 0xFE
_LED0_ON_L = 0x06


class PCA9685:
    def __init__(self, i2c, address=0x40):
        self.i2c = i2c
        self.address = address
        self.reset()

    def _write(self, reg, val):
        self.i2c.writeto_mem(self.address, reg, bytes([val]))

    def _read(self, reg):
        return self.i2c.readfrom_mem(self.address, reg, 1)[0]

    def reset(self):
        self._write(_MODE1, 0x00)
        time.sleep_ms(5)

    def set_pwm_freq(self, freq_hz=50):
        """Set PWM frequency (50 Hz standard for hobby servos)."""
        prescale_val = 25000000.0 / (4096.0 * freq_hz) - 1.0
        prescale = int(math.floor(prescale_val + 0.5))

        old_mode = self._read(_MODE1)
        new_mode = (old_mode & 0x7F) | 0x10  # sleep bit
        self._write(_MODE1, new_mode)
        self._write(_PRESCALE, prescale)
        self._write(_MODE1, old_mode)
        time.sleep_ms(5)
        self._write(_MODE1, old_mode | 0xA0)  # auto-increment + restart

    def set_pwm(self, channel, on_tick, off_tick):
        """Set 12-bit ON and OFF tick counts (0..4095) for a channel (0..15)."""
        reg = _LED0_ON_L + 4 * channel
        data = bytes([
            on_tick & 0xFF,
            (on_tick >> 8) & 0x0F,
            off_tick & 0xFF,
            (off_tick >> 8) & 0x0F,
        ])
        self.i2c.writeto_mem(self.address, reg, data)

    def set_servo_angle(self, channel, angle, min_us=500, max_us=2500, max_range=180):
        """Convert angle (deg) -> pulse width (us) -> 12-bit PCA9685 count."""
        angle = max(0, min(max_range, angle))
        pulse_us = min_us + (angle / float(max_range)) * (max_us - min_us)
        tick_us = 20000.0 / 4096.0  # 4.8828 us per tick at 50 Hz
        count = int(round(pulse_us / tick_us))
        count = max(0, min(4095, count))
        self.set_pwm(channel, 0, count)
        return pulse_us, count
