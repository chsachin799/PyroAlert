# 🔌 PyroAlert — Comprehensive 14-Component Hardware Wiring & Pinout Guide

This guide provides the **exact Pin Connections, Pin Configuration Table, ASCII Circuit Schematic, and Breadboard Wiring Instructions** for all 14 hardware components in the **PyroAlert** Fire & Emergency Intelligence System.

---

## 📦 Component Checklist (14 Items)
1. **ESP32 DevKit V1 (30-Pin Microcontroller)**
2. **MQ-2 Smoke Sensor**
3. **5V Single Channel Relay Module**
4. **5V Mini Submersible Water Pump**
5. **SG90 Micro Servo Motor**
6. **16x2 LCD Display with I2C Module (PCF8574)**
7. **DHT11 Temperature & Humidity Sensor**
8. **MQ135 Air Quality Sensor**
9. **Breadboard (830 Pin Points)**
10. **Green & Red LED Bulbs**
11. **Resistors (220Ω for LEDs, 10kΩ pull-up if raw DHT pin)**
12. **Active Buzzer**
13. **IR Flame / Proximity Sensor**
14. **Connecting Jumper Wires (M-M, M-F)**

---

## 📌 Complete Component Pinout Table

| # | Component | Component Pin | ESP32 Pin / Rail | Signal Type | Wire Color / Notes |
|:---|:---|:---|:---|:---|:---|
| **1** | **DHT11** | VCC | **3.3V Rail** | Power | Red (3.3V) |
| | | DATA / OUT | **GPIO 4** | Digital Input | Yellow (Data) |
| | | GND | **GND Rail** | Ground | Black (GND) |
| **2** | **Active Buzzer** | (+) Anode | **GPIO 13** | Digital Output | Red (HIGH = Sound) |
| | | (-) Cathode | **GND Rail** | Ground | Black (GND) |
| **3** | **IR Flame Sensor** | VCC | **3.3V Rail** | Power | Red (3.3V Power) |
| | | DO (Digital Out) | **GPIO 14** | Digital Input | Blue (LOW = Flame Detected) |
| | | GND | **GND Rail** | Ground | Black (GND) |
| **4** | **Green LED (Safe)** | Anode (+) | **GPIO 16** | Digital Output | Connect via 220Ω Resistor |
| | | Cathode (-) | **GND Rail** | Ground | Black (GND) |
| **5** | **Red LED (Alert)** | Anode (+) | **GPIO 17** | Digital Output | Connect via 220Ω Resistor |
| | | Cathode (-) | **GND Rail** | Ground | Black (GND) |
| **6** | **SG90 Micro Servo** | PWM Signal | **GPIO 18** | PWM Output | Yellow / Orange |
| | | VCC | **5V (VIN) Rail** | Power | Red (+5V) |
| | | GND | **GND Rail** | Ground | Brown / Black |
| **7** | **LCD 16x2 (I2C)** | SDA | **GPIO 21** | I2C Data | Serial Data (I2C) |
| | | SCL | **GPIO 22** | I2C Clock | Serial Clock (I2C) |
| | | VCC | **5V (VIN) Rail** | Power | Red (+5V) |
| | | GND | **GND Rail** | Ground | Black (GND) |
| **8** | **5V 1-Ch Relay** | IN (Control Pin) | **GPIO 26** | Digital Output | Green (Active LOW) |
| | | VCC | **5V (VIN) Rail** | Power | Red (+5V Coil Power) |
| | | GND | **GND Rail** | Ground | Black (GND) |
| **9** | **5V Water Pump** | Positive (+) | Relay **NO** | Power Output | Switched via Relay |
| | | Negative (-) | **GND Rail** | Ground | Black (GND) |
| | | Power Supply (+) | Relay **COM** | External +5V Power | 5V External Power Source |
| **10** | **MQ-2 Smoke** | VCC | **5V (VIN) Rail** | Power | Requires 5V Heater |
| | | AO (Analog Out) | **GPIO 34** | Analog Input | ADC1_CH6 (0 - 4095) |
| | | GND | **GND Rail** | Ground | Black (GND) |
| **11** | **MQ135 Air Quality**| VCC | **5V (VIN) Rail** | Power | Requires 5V Heater |
| | | AO (Analog Out) | **GPIO 35** | Analog Input | ADC1_CH7 (0 - 4095) |
| | | GND | **GND Rail** | Ground | Black (GND) |

---

## 🎨 Complete Circuit Diagram (ASCII Schematic Layout)

```text
                               +-----------------------------------+
                               |     ESP32 DevKit V1 (30-Pin)      |
                               |                                   |
         3.3V Power Rail <-----| [3.3V]                     [VIN]  |-----> +5V Power Rail (from USB / 5V Adapter)
         Common GND Rail <-----| [GND]                      [GND]  |-----> Common GND Rail
                               |                                   |
              DHT11 DATA <-----| GPIO 4                   GPIO 34  |-----> MQ-2 Smoke Sensor (AO)
          Active Buzzer (+) <--| GPIO 13                  GPIO 35  |-----> MQ135 Air Quality Sensor (AO)
         IR Flame Sensor DO <--| GPIO 14                           |
    Green LED (+ 220Ω) <-------| GPIO 16                  GPIO 21  |-----> LCD 16x2 I2C (SDA Pin)
      Red LED (+ 220Ω) <-------| GPIO 17                  GPIO 22  |-----> LCD 16x2 I2C (SCL Pin)
     SG90 Servo PWM Signal <---| GPIO 18                  GPIO 26  |-----> 5V Relay Signal (IN Pin)
                               +-----------------------------------+
                                                              |
                                                              v
                                                   +---------------------+
                                                   | 5V Relay Module     |
                                                   | COM <--- +5V Power  |
                                                   | NO  ---> Water Pump+|
                                                   +---------------------+
                                                              |
                                                              v
                                                   [ 5V Submersible Pump ]
```

---

## 🍞 Step-by-Step Breadboard Wiring Instructions

### Step 1: Power Rails Setup on Breadboard
1. Connect ESP32 **VIN Pin** to the top **Red (+) Rail** (5V Rail).
2. Connect ESP32 **3.3V Pin** to the bottom **Red (+) Rail** (3.3V Rail).
3. Connect ESP32 **GND Pin** to the **Blue/Black (-) Rail** (Common GND Rail).

### Step 2: Wire Sensor Inputs
* **DHT11 Sensor**:
  * VCC → 3.3V Rail
  * DATA → **GPIO 4**
  * GND → GND Rail
* **MQ-2 Smoke Sensor**:
  * VCC → 5V Rail
  * AO → **GPIO 34**
  * GND → GND Rail
* **MQ135 Air Quality Sensor**:
  * VCC → 5V Rail
  * AO → **GPIO 35**
  * GND → GND Rail
* **IR Flame Sensor**:
  * VCC → 3.3V Rail
  * DO → **GPIO 14**
  * GND → GND Rail

### Step 3: Wire I2C LCD Display (16x2 with I2C module)
* VCC → 5V Rail
* GND → GND Rail
* SDA → **GPIO 21**
* SCL → **GPIO 22**

### Step 4: Wire Status & Alarm LEDs
* **Green LED (Safe Status)**:
  * Anode (+) (Long Leg) → **220Ω Resistor** → **GPIO 16**
  * Cathode (-) (Short Leg) → GND Rail
* **Red LED (Emergency Alarm)**:
  * Anode (+) (Long Leg) → **220Ω Resistor** → **GPIO 17**
  * Cathode (-) (Short Leg) → GND Rail

### Step 5: Wire SG90 Servo & Active Buzzer
* **SG90 Servo Motor**:
  * Red Wire (VCC) → 5V Rail
  * Brown/Black Wire (GND) → GND Rail
  * Orange/Yellow Wire (Signal) → **GPIO 18**
* **Active Buzzer**:
  * Positive (+) Pin → **GPIO 13**
  * Negative (-) Pin → GND Rail

### Step 6: Wire 5V Relay & Mini Water Pump
* **Relay Module Inputs**:
  * VCC → 5V Rail
  * GND → GND Rail
  * IN → **GPIO 26**
* **Relay Output & Pump Connection**:
  * Connect +5V External Power to Relay **COM (Common)** terminal.
  * Connect Water Pump Red (+) Wire to Relay **NO (Normally Open)** terminal.
  * Connect Water Pump Black (-) Wire directly to the GND Rail.

---

## ⚡ Important Hardware Safety Notes
1. **Current Protection**: Always use 220Ω resistors with LEDs to prevent burning out ESP32 GPIO pins.
2. **Sensor Pre-Heating**: MQ-2 and MQ135 sensors need ~20-30 seconds of pre-heating to give accurate PPM readings.
3. **Power Isolation for Pump**: Water pumps draw high startup current. Using external 5V power for the pump through the relay prevents ESP32 resets (brownouts).
