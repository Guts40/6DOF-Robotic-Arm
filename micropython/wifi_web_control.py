"""
wifi_web_control.py — Standalone MicroPython Wi-Fi Web Server for ESP32
Hosts a dark-themed 6-DOF control UI directly on the ESP32 with zero PC backend!
Update WIFI_SSID and WIFI_PASS, then run on ESP32 (or import from main.py).
"""

import network
import socket
import time
from machine import I2C, Pin
from pca9685 import PCA9685

WIFI_SSID = "YOUR_WIFI_SSID"
WIFI_PASS = "YOUR_WIFI_PASSWORD"

MIN_ANGLE = (0, 0, 0, 50, 0, 0)
MAX_ANGLE = (180, 80, 180, 180, 180, 90)
HOME_ANGLES = [90, 80, 90, 90, 90, 45]
angles = list(HOME_ANGLES)

HTML_PAGE = """<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ESP32 MicroPython 6-DOF Arm</title>
<style>
body{background:#090B0E;color:#E2E8F0;font-family:monospace;padding:16px;max-width:520px;margin:auto}
.card{background:#11141A;border:1px solid #1F242D;border-radius:8px;padding:12px;margin:10px 0}
input{width:100%;accent-color:#34D399}
button{padding:10px 14px;border-radius:6px;border:1px solid #1F242D;background:#15221E;color:#34D399;font-weight:bold;cursor:pointer}
.estop{background:#DC2626;color:#fff;border:none}
</style></head><body>
<h3>ROBO-ARM OS (MicroPython Standalone)</h3>
<div id="sliders"></div>
<div style="display:flex;gap:10px;margin-top:12px">
  <button onclick="sendReset()">Home All</button>
  <button class="estop" onclick="sendEstop()">E-STOP</button>
</div>
<script>
const specs=[
  ['Waist',0,180,90],['Shoulder',0,80,80],['Elbow',0,180,90],
  ['Wrist Pitch',50,180,90],['Wrist Roll',0,180,90],['Gripper',0,90,45]
];
const box=document.getElementById('sliders');
specs.forEach(([n,mn,mx,v],i)=>{
  box.innerHTML+=`<div class="card"><div>${n}: <span id="v${i}">${v}</span>&deg;</div>
  <input id="s${i}" type="range" min="${mn}" max="${mx}" value="${v}" oninput="upd(${i},this.value)"></div>`;
});
function upd(i,val){
  document.getElementById('v'+i).innerText=val;
  const vals=specs.map((_,k)=>document.getElementById('s'+k).value).join(',');
  fetch('/set?a='+vals);
}
function sendReset(){ fetch('/reset').then(()=>location.reload()); }
function sendEstop(){ fetch('/estop').then(()=>location.reload()); }
</script></body></html>"""


def connect_wifi():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    if not wlan.isconnected():
        print("Connecting to WiFi...")
        wlan.connect(WIFI_SSID, WIFI_PASS)
        for _ in range(30):
            if wlan.isconnected():
                break
            time.sleep_ms(500)
    print("ESP32 IP:", wlan.ifconfig()[0])
    return wlan.ifconfig()[0]


def apply_angles(pwm, new_angles):
    for i in range(6):
        val = max(MIN_ANGLE[i], min(MAX_ANGLE[i], int(new_angles[i])))
        angles[i] = val
        pwm.set_servo_angle(i, val, 500, 2500, 180)


def start_server():
    i2c = I2C(0, scl=Pin(22), sda=Pin(21), freq=400000)
    pwm = PCA9685(i2c, address=0x40)
    pwm.set_pwm_freq(50)
    apply_angles(pwm, HOME_ANGLES)

    ip = connect_wifi()
    srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind(("0.0.0.0", 80))
    srv.listen(4)
    print("MicroPython Web UI running at http://" + ip)

    while True:
        conn, _ = srv.accept()
        req = conn.recv(1024).decode("utf-8", "ignore")
        first_line = req.split("\r\n")[0] if req else ""

        if "GET /set?a=" in first_line:
            q = first_line.split("GET /set?a=")[1].split(" ")[0]
            parts = q.split(",")
            if len(parts) == 6:
                apply_angles(pwm, parts)
            conn.send(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n\r\nOK")
        elif "GET /reset" in first_line:
            apply_angles(pwm, HOME_ANGLES)
            conn.send(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n\r\nRESET")
        elif "GET /estop" in first_line:
            apply_angles(pwm, [90, 80, 90, 90, 90, 0])
            conn.send(b"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n\r\nESTOP")
        else:
            conn.send(b"HTTP/1.1 200 OK\r\nContent-Type: text/html\r\n\r\n" + HTML_PAGE.encode())
        conn.close()


if __name__ == "__main__":
    start_server()
