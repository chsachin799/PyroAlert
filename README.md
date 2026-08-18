# 🔥 PyroAlert — IoT Fire Prediction & Prevention System

> **Patent-backed** IoT fire safety system combining ESP32 multi-sensor nodes, a Python ML backend, and a React Native mobile app.

---

## System Architecture

```
ESP32 Sensor Node
  ├── DHT11        → Temperature + Humidity
  ├── MQ2 Smoke    → Smoke ppm (analog GPIO 34)
  ├── MQ135 AQ     → Air Quality ppm (analog GPIO 35)
  ├── IR Flame     → Flame detection (digital GPIO 14)
  ├── Relay x3     → Sprinkler / Ventilation / Power Cut
  └── Buzzer       → Local alarm (GPIO 13)
       │ WiFi → MQTT
       ▼
Python Backend (FastAPI + Random Forest ML)
  ├── MQTT Bridge  → Receives sensor data
  ├── ML Engine    → Computes fire risk score 0–100
  ├── Alerting     → Sends push notifications
  └── REST API     → Serves mobile app
       │ REST + WebSocket
       ▼
Mobile App (React Native Expo)
  ├── Dashboard    → Live gauge + sensor cards
  ├── History      → Alerts + trend charts
  └── Controls     → Manual relay override
```

---

## Quick Start

### 1. Hardware Setup
```
cd hardware/
# Open pyroalert_firmware/pyroalert_firmware.ino in Arduino IDE
# Edit config.h: set WIFI_SSID, WIFI_PASSWORD, MQTT_BROKER_IP
# Select Board: ESP32 Dev Module
# Flash to ESP32
```
See [`hardware/README_hardware.md`](hardware/README_hardware.md) for full wiring guide.

### 2. Backend
```bash
cd backend/
pip install -r requirements.txt
python generate_dataset.py        # Creates fire_dataset.csv
python train_model.py             # Trains + saves Random Forest model
# Install Mosquitto MQTT broker: https://mosquitto.org/download/
# Start Mosquitto: mosquitto -v
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API docs: http://localhost:8000/docs

### 3. Mobile App
```bash
cd mobile/
# Edit services/api.ts: change API_BASE to your laptop's IP
npm start                         # Start Expo dev server
# Scan QR code with Expo Go app (Android/iOS)
```

---

## Project Structure

```
PyroAlert/
├── hardware/
│   ├── pyroalert_firmware/
│   │   ├── config.h                ← WiFi, MQTT, pin config
│   │   ├── sensors.h / .cpp        ← DHT11, MQ2, MQ135, IR
│   │   ├── actuators.h / .cpp      ← Relays, buzzer, LED
│   │   └── pyroalert_firmware.ino  ← Main Arduino sketch
│   └── README_hardware.md          ← Wiring + setup guide
│
├── backend/
│   ├── data/fire_dataset.csv       ← Synthetic training data (auto-generated)
│   ├── models/fire_model.pkl       ← Trained RF model (auto-saved)
│   ├── generate_dataset.py         ← Creates training dataset
│   ├── train_model.py              ← Trains Random Forest
│   ├── ml_engine.py                ← Risk inference engine
│   ├── mqtt_bridge.py              ← ESP32 ↔ backend bridge
│   ├── database.py                 ← SQLite: readings + alerts
│   ├── alerting.py                 ← Push notification manager
│   ├── main.py                     ← FastAPI app + WebSocket
│   └── requirements.txt
│
└── mobile/
    ├── app/
    │   ├── (tabs)/
    │   │   ├── index.tsx           ← Dashboard screen
    │   │   ├── history.tsx         ← Alerts + charts
    │   │   └── controls.tsx        ← Relay manual control
    │   └── _layout.tsx
    ├── components/
    │   ├── RiskGauge.tsx           ← Animated semicircle gauge
    │   ├── SensorCard.tsx          ← Sensor reading card
    │   ├── AlertBadge.tsx          ← Alert row with severity
    │   └── TrendChart.tsx          ← 24h SVG line chart
    ├── constants/theme.ts          ← Dark navy + fire palette
    └── services/api.ts             ← REST + WebSocket client
```

---

## Risk Level Thresholds

| Score | Level | Color | Actions |
|---|---|---|---|
| 0–30 | 🟢 SAFE | Green | Monitor only |
| 31–60 | 🟡 MODERATE | Amber | Push notification |
| 61–80 | 🟠 HIGH | Orange | Notification + buzzer |
| 81–100 | 🔴 CRITICAL | Red | All relays + notification |

---

## Hardware Libraries (Arduino IDE)

Install via **Sketch → Include Library → Manage Libraries**:
- `DHT sensor library` by Adafruit (v1.4.6+)
- `PubSubClient` by Nick O'Leary (v2.8+)
- `ArduinoJson` by Benoit Blanchon (v6.x)

---

## Patent Reference

This system is based on the patent:
**"IoT-Based Intelligent Fire Prediction, Detection, and Prevention System Using Machine Learning and Multi-Sensor Networks"**

Implementing Claims 1–5:
- Claim 1: Multi-sensor IoT network + ML engine ✅
- Claim 2: DHT11 (temp+humidity), MQ2 (smoke), MQ135 (air), IR (flame) ✅
- Claim 3: RF model predicts fire risk score before ignition ✅
- Claim 4: Relay-based power isolation, ventilation, sprinkler ✅
- Claim 5: Full pipeline from sensing → cloud → ML → alert → prevention ✅
