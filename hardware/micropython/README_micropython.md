# 🐍 PyroAlert — MicroPython for ESP32

Complete Python-based firmware for running PyroAlert directly on ESP32 using **MicroPython**.

---

## 📁 Files Included

* `config.py` — WiFi settings, Laptop IP, GPIO Pins, Thresholds.
* `sensors.py` — Python class for reading DHT11, MQ2 (Analog), MQ135 (Analog), and IR Flame Sensor.
* `actuators.py` — Python class for controlling Relays, Buzzer, and Status LED.
* `umqttsimple.py` — Lightweight MicroPython MQTT Client library.
* `boot.py` — Auto-connects ESP32 to WiFi upon powering up.
* `main.py` — Main event loop: reads sensors every 2s, sends JSON to MQTT, listens for backend relay commands.

---

## 🚀 How to Setup and Run (Using Thonny IDE)

### Step 1: Download & Install Thonny IDE
1. Download **Thonny IDE** (Free Python IDE for ESP32/Raspberry Pi): [https://thonny.org](https://thonny.org)
2. Connect your **ESP32** to your laptop using a USB data cable.

---

### Step 2: Flash MicroPython Firmware to ESP32
1. Open **Thonny IDE**.
2. Click on **Tools → Options → Interpreter**.
3. Select **MicroPython (ESP32)** in the dropdown.
4. Select the **Port** (e.g. `COM3` / `COM4` on Windows).
5. Click **Install or update MicroPython**.
6. Select your Port and click **Install**. Wait ~30 seconds until complete!

---

### Step 3: Configure Settings in `config.py`
Open `hardware/micropython/config.py` and set your details:
```python
WIFI_SSID = "CITAR-NW-BH"           # Your WiFi Name
WIFI_PASSWORD = "YOUR_PASSWORD"     # Your WiFi Password
MQTT_BROKER = "10.10.43.110"        # Your Laptop IP
```

---

### Step 4: Upload Python Files to ESP32
In Thonny IDE:
1. Go to **View → Files** to enable the file browser.
2. In the top window (Local Files), navigate to `d:\vth sem project\PyroAlert\hardware\micropython\`.
3. Select all 6 files:
   - `config.py`
   - `sensors.py`
   - `actuators.py`
   - `umqttsimple.py`
   - `boot.py`
   - `main.py`
4. Right-click on them and select **Upload to /**.

---

### Step 5: Run!
Press the **Reset / EN Button** on your ESP32 board, or press **Run** in Thonny IDE.

In the Thonny Shell output, you will see:
```text
Connecting to WiFi network: CITAR-NW-BH
WiFi Connected Successfully!
IP Address: 10.10.43.125
=== PyroAlert MicroPython Firmware Running ===
Warming up MQ Sensors (30s)...
Connected to MQTT Broker: 10.10.43.110
Publishing Sensor Data: {"temp": 28.0, "humidity": 65.0, "smoke": 145, "air_quality": 92, "flame": false, "device_id": "node_01"}
```

🎉 **ESP32 is now completely running Python!**
