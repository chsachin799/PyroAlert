# PyroAlert - Hardware & Firmware

This folder contains the complete ESP32 Arduino firmware for the PyroAlert IoT fire prediction system.

## Components List

| Component | Quantity | Notes |
|-----------|----------|-------|
| ESP32 Dev Module | 1 | Microcontroller with WiFi |
| DHT11 Sensor | 1 | Temperature & Humidity |
| MQ2 Sensor | 1 | Smoke / Combustible Gases |
| MQ135 Sensor | 1 | Air Quality (CO2, NH3, etc.) |
| IR Flame Sensor | 1 | Detects infrared light from flames |
| 5V Relay Module | 3 | Active LOW, for actuators |
| Active Buzzer | 1 | Alarm sound |
| LED | 1 | Status indicator |
| Resistors, Wires, Breadboard | - | As needed |

## Wiring Guide

| Component Pin | ESP32 Pin | Notes |
|---------------|-----------|-------|
| DHT11 Data | GPIO 4 | 1-wire digital, pull-up resistor may be needed |
| MQ2 A0 | GPIO 34 | Analog input (ADC1_CH6) |
| MQ135 A0 | GPIO 35 | Analog input (ADC1_CH7) |
| Flame D0 | GPIO 14 | Digital input, Active LOW |
| Relay 1 (Sprinkler) IN | GPIO 26 | Active LOW |
| Relay 2 (Ventilation) IN | GPIO 27 | Active LOW |
| Relay 3 (Power Cut) IN | GPIO 25 | Active LOW |
| Buzzer + | GPIO 13 | Active HIGH |
| LED Anode | GPIO 2 | Series resistor required |
| Sensor VCC | 3.3V/5V | Check sensor requirements (MQ heaters usually need 5V) |
| All GNDs | GND | Common ground |

## ASCII Circuit Diagram

```
         +-------------------+
         |                   |
 3.3V/5V-+- 3V3/VIN   GPIO4  +--- DHT11 Data
   GND --+- GND       GPIO34 +--- MQ2 A0
         |            GPIO35 +--- MQ135 A0
         |            GPIO14 +--- Flame Sensor D0
         |                   |
         |            GPIO26 +--- Relay 1 (Sprinkler) IN
         |            GPIO27 +--- Relay 2 (Ventilation) IN
         |            GPIO25 +--- Relay 3 (Power Cut) IN
         |            GPIO13 +--- Buzzer
         |            GPIO2  +--- Status LED
         |                   |
         +-------------------+
             ESP32 Dev Board
```

## 🛠️ Arduino IDE Setup

### Required Libraries
Install these via **Sketch → Include Library → Manage Libraries**:
1. `WiFiManager` by tzapu (v2.0.15+) — **Handles dynamic WiFi setup!**
2. `DHT sensor library` by Adafruit (v1.4.6+)
3. `PubSubClient` by Nick O'Leary (v2.8+)
4. `ArduinoJson` by Benoit Blanchon (v6.21.x+)

---

## 📶 Dynamic WiFi Connection Guide (WiFiManager)

Aapko code me WiFi SSID ya Password enter karke dobara flash karne ki zaroorat **nahi** hai!

1. ESP32 ko power de.
2. Agar ye pehle se saved WiFi se connect nahi hota hai, to ye ek Hotspot chalayega:
   - **Hotspot Name:** `PyroAlert-Setup`
   - **Password:** `12345678`
3. Apne mobile se `PyroAlert-Setup` WiFi connect karein.
4. Mobile browser me automatic Portal khulega (ya open karein `192.168.4.1`).
5. **Configure WiFi** par click karke apna current WiFi select karein, Password dalein aur apne Laptop ka IP Address dalein.
6. **Save** par click karein. ESP32 automatically connect ho jayega aur memory me save kar lega! or v7.x)

## Flashing Instructions

1. Open `pyroalert_firmware.ino` in Arduino IDE.
2. Edit `config.h` to match your local WiFi SSID, Password, and MQTT Broker IP.
3. Connect ESP32 via USB. Select the correct COM port.
4. Click **Upload**. (If upload fails, hold the `BOOT` button on the ESP32 when "Connecting..." appears).

## Serial Monitor Output

Set Serial Monitor baud rate to `115200`. 
Expected output on boot:
```
=== PyroAlert Firmware Booting ===
Sensors initialized. Starting 30-second warmup...
..............................
Warmup complete.

Connecting to WiFi: YOUR_WIFI_SSID
.....
WiFi connected
IP address: 192.168.1.101
Attempting MQTT connection...connected
Published: {"temp":25.3,"humidity":60.0,"smoke":120,"air_quality":85,"flame":false,"device_id":"node_01"}
```

## Troubleshooting

- **Watchdog Resets:** If the ESP32 reboots continuously, check if the DHT sensor is correctly wired. A hanging sensor read can trigger the WDT.
- **Relays inverted:** The firmware assumes relays are Active LOW (turn ON when signal is LOW). If yours are Active HIGH, invert the logic in `actuators.cpp`.
- **WiFi/MQTT Drops:** Ensure a stable 2.4GHz WiFi connection and that the MQTT broker IP is accessible.

## MQ Sensor Calibration Notes
The MQ2 and MQ135 PPM calculations in `sensors.cpp` use a simplistic ratio (`Rs/Ro`) for demonstration. For production deployment:
1. Calibrate `Ro` in clean air for 48 hours.
2. Implement specific power curves (`PPM = a * ratio^b`) for the target gases.
