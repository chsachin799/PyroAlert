/*
  ==================================================================================
  PyroAlert - ESP32 Automatic Fire Detection & Water Sprinkler System
  ==================================================================================
  Description:
    Compile-ready Arduino IDE sketch for ESP32 fire detection and automated 
    water sprinkler response. Uses DHT11, Flame/IR sensor, and MQ135 smoke sensor.
    Outputs to I2C 16x2 LCD, 5V Relay (Water Pump), SG90 Servo (Spray Nozzle),
    Buzzer, and Status LEDs (Green/Red).
    
  Fail-Safe Architecture:
    - Relay/Pump strictly initialized to OFF immediately on boot.
    - Non-blocking millis() timing.
    - Sensor failure isolation (DHT11 NaN does not halt Flame/MQ135 detection).
    - Confirmation debouncing to prevent false alarms from temporary noise.
  ==================================================================================
*/

#include <Arduino.h>
#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <ESP32Servo.h>

// ==================================================================================
// 1. ESP32 PIN CONFIGURATION (DO NOT MODIFY GPIO PINS)
// ==================================================================================
#define DHT_PIN         4   // DHT11 Temperature & Humidity Data Pin
#define DHT_TYPE        DHT11

#define FLAME_PIN       13  // Flame / IR Sensor Digital Output Pin

#define MQ135_PIN       35  // MQ135 Smoke/Gas Analog Output Pin (via Voltage Divider)

#define LCD_SDA_PIN     21  // I2C LCD SDA Pin
#define LCD_SCL_PIN     22  // I2C LCD SCL Pin
#define LCD_I2C_ADDR    0x27 // Default I2C Address for 16x2 LCD (or 0x3F)

#define RELAY_PIN       26  // 5V Relay Module Input Pin (Controls 5V Water Pump)

#define SERVO_PIN       18  // SG90 Servo PWM Signal Pin (Rotates Spray Nozzle)

#define GREEN_LED_PIN   2   // Safe / Normal State LED Anode
#define RED_LED_PIN     15  // Fire Alert State LED Anode

#define BUZZER_PIN      12  // Active Buzzer Positive Terminal Pin

// ==================================================================================
// 2. CONFIGURABLE THRESHOLDS & LOGIC CONSTANTS
// ==================================================================================
// Sensor Thresholds
const int MQ135_FIRE_THRESHOLD = 1800; // Raw ADC threshold (0 - 4095) for Smoke/Gas detection
const int FLAME_ACTIVE_STATE   = LOW;  // LOW: Flame Detected, HIGH: No Flame (Change to HIGH if your sensor outputs HIGH on flame)

// Relay Active State Logic (Active HIGH vs Active LOW relay modules)
const int RELAY_ON_STATE  = HIGH; // Output level to turn Relay/Pump ON (Change to LOW if active-LOW relay)
const int RELAY_OFF_STATE = LOW;  // Output level to turn Relay/Pump OFF (Change to HIGH if active-LOW relay)

// Servo Angles
const int SERVO_HOME_ANGLE = 0;   // Rest / Safe nozzle position (degrees)
const int SERVO_FIRE_ANGLE = 90;  // Fire spray targeting position (degrees)
const int SERVO_SPEED_DELAY = 15; // Smooth movement delay per degree step (ms)

// Debounce & Confirmation Timers
const unsigned long FIRE_CONFIRM_TIME = 1000; // Fire condition must be continuously active for 1s to trigger alert
const unsigned long FIRE_CLEAR_TIME   = 3000; // Normal condition must be continuously active for 3s to clear alert

// Non-blocking Timing Intervals
const unsigned long SENSOR_READ_INTERVAL = 500;  // Read sensors every 500ms
const unsigned long LCD_UPDATE_INTERVAL  = 500;  // Refresh LCD every 500ms
const unsigned long SERIAL_LOG_INTERVAL  = 1000; // Log to Serial Monitor every 1000ms

// ==================================================================================
// 3. GLOBAL OBJECTS & STATE VARIABLES
// ==================================================================================
DHT dht(DHT_PIN, DHT_TYPE);
LiquidCrystal_I2C lcd(LCD_I2C_ADDR, 16, 2);
Servo sprayServo;

// Sensor Values
float temperature = 0.0;
float humidity = 0.0;
bool dhtReadSuccess = false;

int flameRawState = HIGH;
bool isFlameDetected = false;

int mq135RawADC = 0;
bool isGasDetected = false;

// Alarm & Actuator States
bool isFireRaw = false;
bool isFireConfirmed = false;
bool currentRelayState = false;
int currentServoAngle = SERVO_HOME_ANGLE;

// Timing Keepers
unsigned long lastSensorReadTime = 0;
unsigned long lastLCDUpdateTime  = 0;
unsigned long lastSerialLogTime  = 0;
unsigned long fireStartTime      = 0;
unsigned long normalStartTime    = 0;

// ==================================================================================
// 4. FUNCTION DECLARATIONS
// ==================================================================================
void turnPumpOn();
void turnPumpOff();
void moveServoSmoothly(int targetAngle);
void readSensors();
void detectFire();
void handleNormalState();
void handleFireState();
void updateLCD();
void updateSerial();

// ==================================================================================
// 5. SETUP (FAIL-SAFE STARTUP & SELF-TEST)
// ==================================================================================
void setup() {
    // ------------------------------------------------------------------------------
    // STEP 1: FAIL-SAFE RELAY INITIALIZATION (MUST BE FIRST)
    // ------------------------------------------------------------------------------
    pinMode(RELAY_PIN, OUTPUT);
    turnPumpOff(); // Immediately enforce OFF state before any sensor or peripheral init!

    // ------------------------------------------------------------------------------
    // STEP 2: INITIALIZE OUTPUT PINS (LEDS & BUZZER)
    // ------------------------------------------------------------------------------
    pinMode(GREEN_LED_PIN, OUTPUT);
    pinMode(RED_LED_PIN, OUTPUT);
    pinMode(BUZZER_PIN, OUTPUT);

    // Initial safe outputs
    digitalWrite(GREEN_LED_PIN, HIGH); // Green LED ON (System Starting)
    digitalWrite(RED_LED_PIN, LOW);   // Red LED OFF
    digitalWrite(BUZZER_PIN, LOW);    // Buzzer OFF

    // ------------------------------------------------------------------------------
    // STEP 3: INITIALIZE SERIAL MONITOR
    // ------------------------------------------------------------------------------
    Serial.begin(115200);
    delay(100);
    Serial.println(F("\n=================================================="));
    Serial.println(F("   PYROALERT ESP32 FIRE DETECTION SYSTEM BOOT     "));
    Serial.println(F("=================================================="));

    // ------------------------------------------------------------------------------
    // STEP 4: INITIALIZE SENSORS
    // ------------------------------------------------------------------------------
    pinMode(FLAME_PIN, INPUT);
    pinMode(MQ135_PIN, INPUT); // GPIO 35 is ADC input only
    dht.begin();
    Serial.println(F("[INIT] Sensors initialized (DHT11, Flame, MQ135)."));

    // ------------------------------------------------------------------------------
    // STEP 5: INITIALIZE SERVO MOTOR
    // ------------------------------------------------------------------------------
    sprayServo.attach(SERVO_PIN);
    sprayServo.write(SERVO_HOME_ANGLE);
    currentServoAngle = SERVO_HOME_ANGLE;
    Serial.println(F("[INIT] Servo attached to GPIO 18 and set to HOME (0 deg)."));

    // ------------------------------------------------------------------------------
    // STEP 6: INITIALIZE I2C LCD
    // ------------------------------------------------------------------------------
    Wire.begin(LCD_SDA_PIN, LCD_SCL_PIN);
    lcd.init();
    lcd.backlight();
    lcd.clear();

    lcd.setCursor(0, 0);
    lcd.print("SYSTEM STARTING ");
    lcd.setCursor(0, 1);
    lcd.print("SELF TEST...    ");
    Serial.println(F("[INIT] LCD initialized at 0x27 on SDA:21 SCL:22."));

    // Startup beep test (brief 100ms chirp for audible self-test)
    digitalWrite(BUZZER_PIN, HIGH);
    delay(100);
    digitalWrite(BUZZER_PIN, LOW);

    // Self-test pause
    delay(1500);

    // Initial sensor read to verify system readiness
    readSensors();
    detectFire();

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("SYSTEM READY    ");
    delay(1000);
    lcd.clear();

    Serial.println(F("[INIT] Self-test complete. System entered MONITORING mode."));
    Serial.println(F("==================================================\n"));
}

// ==================================================================================
// 6. MAIN LOOP
// ==================================================================================
void loop() {
    unsigned long currentMillis = millis();

    // Task 1: Periodic Sensor Reading and Fire Detection
    if (currentMillis - lastSensorReadTime >= SENSOR_READ_INTERVAL) {
        lastSensorReadTime = currentMillis;
        readSensors();
        detectFire();

        // State Machine Execution
        if (isFireConfirmed) {
            handleFireState();
        } else {
            handleNormalState();
        }
    }

    // Task 2: Periodic LCD Refresh
    if (currentMillis - lastLCDUpdateTime >= LCD_UPDATE_INTERVAL) {
        lastLCDUpdateTime = currentMillis;
        updateLCD();
    }

    // Task 3: Periodic Serial Monitor Logging
    if (currentMillis - lastSerialLogTime >= SERIAL_LOG_INTERVAL) {
        lastSerialLogTime = currentMillis;
        updateSerial();
    }
}

// ==================================================================================
// 7. ACTUATOR CONTROL FUNCTIONS
// ==================================================================================
void turnPumpOn() {
    digitalWrite(RELAY_PIN, RELAY_ON_STATE);
    currentRelayState = true;
}

void turnPumpOff() {
    digitalWrite(RELAY_PIN, RELAY_OFF_STATE);
    currentRelayState = false;
}

void moveServoSmoothly(int targetAngle) {
    if (currentServoAngle == targetAngle) return;

    if (currentServoAngle < targetAngle) {
        for (int pos = currentServoAngle; pos <= targetAngle; pos++) {
            sprayServo.write(pos);
            delay(SERVO_SPEED_DELAY);
        }
    } else {
        for (int pos = currentServoAngle; pos >= targetAngle; pos--) {
            sprayServo.write(pos);
            delay(SERVO_SPEED_DELAY);
        }
    }
    currentServoAngle = targetAngle;
}

// ==================================================================================
// 8. SYSTEM STATE HANDLERS
// ==================================================================================
void handleNormalState() {
    turnPumpOff();
    digitalWrite(GREEN_LED_PIN, HIGH);
    digitalWrite(RED_LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    moveServoSmoothly(SERVO_HOME_ANGLE);
}

void handleFireState() {
    turnPumpOn();
    digitalWrite(GREEN_LED_PIN, LOW);
    digitalWrite(RED_LED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    moveServoSmoothly(SERVO_FIRE_ANGLE);
}

// ==================================================================================
// 9. SENSOR READING & FIRE DETECTION LOGIC
// ==================================================================================
void readSensors() {
    // Read DHT11
    float t = dht.readTemperature();
    float h = dht.readHumidity();

    if (isnan(t) || isnan(h)) {
        dhtReadSuccess = false;
    } else {
        dhtReadSuccess = true;
        temperature = t;
        humidity = h;
    }

    // Read Flame Sensor
    flameRawState = digitalRead(FLAME_PIN);
    isFlameDetected = (flameRawState == FLAME_ACTIVE_STATE);

    // Read MQ135 Smoke/Gas Sensor
    mq135RawADC = analogRead(MQ135_PIN);
    isGasDetected = (mq135RawADC >= MQ135_FIRE_THRESHOLD);
}

void detectFire() {
    // Instantaneous fire signal from either sensor
    isFireRaw = (isFlameDetected || isGasDetected);

    unsigned long now = millis();

    if (isFireRaw) {
        // Reset normal clear timer
        normalStartTime = 0;

        if (fireStartTime == 0) {
            fireStartTime = now; // Mark time when fire condition first appeared
        } else if (now - fireStartTime >= FIRE_CONFIRM_TIME) {
            isFireConfirmed = true; // Confirmed fire after continuous duration
        }
    } else {
        // Reset fire confirm timer
        fireStartTime = 0;

        if (isFireConfirmed) {
            if (normalStartTime == 0) {
                normalStartTime = now; // Mark time when fire condition cleared
            } else if (now - normalStartTime >= FIRE_CLEAR_TIME) {
                isFireConfirmed = false; // Safely return to normal state after clear duration
                normalStartTime = 0;
            }
        }
    }
}

// ==================================================================================
// 10. LCD DISPLAY MANAGER
// ==================================================================================
void updateLCD() {
    lcd.clear();

    if (isFireConfirmed) {
        // Fire Alert Display
        lcd.setCursor(0, 0);
        lcd.print("!!! FIRE ALERT !!!");

        lcd.setCursor(0, 1);
        lcd.print("PUMP: ON ");
        lcd.print("G:");
        lcd.print(mq135RawADC);
    } else {
        // Normal Operating Display
        lcd.setCursor(0, 0);
        lcd.print("SYSTEM NORMAL   ");

        lcd.setCursor(0, 1);
        if (dhtReadSuccess) {
            lcd.print("T:");
            lcd.print((int)temperature);
            lcd.print("C H:");
            lcd.print((int)humidity);
            lcd.print("% G:");
            lcd.print(mq135RawADC);
        } else {
            // Non-fatal DHT error message
            lcd.print("DHT Err! G:");
            lcd.print(mq135RawADC);
        }
    }
}

// ==================================================================================
// 11. SERIAL MONITOR DEBUGGING
// ==================================================================================
void updateSerial() {
    Serial.println(F("--------------------------------------------------"));

    // Temperature & Humidity
    if (dhtReadSuccess) {
        Serial.print(F("Temperature: "));
        Serial.print(temperature, 1);
        Serial.println(F(" C"));
        Serial.print(F("Humidity:    "));
        Serial.print(humidity, 1);
        Serial.println(F(" %"));
    } else {
        Serial.println(F("DHT11 State: ERROR (Reading Failed - Check Wiring!)"));
    }

    // Flame Sensor State
    Serial.print(F("Flame Sensor: "));
    if (isFlameDetected) {
        Serial.print(F("DETECTED (Raw GPIO 13 = "));
        Serial.print(flameRawState);
        Serial.println(F(")"));
    } else {
        Serial.print(F("CLEAR (Raw GPIO 13 = "));
        Serial.print(flameRawState);
        Serial.println(F(")"));
    }

    // MQ135 Raw ADC
    Serial.print(F("MQ135 ADC:   "));
    Serial.print(mq135RawADC);
    Serial.print(F(" / 4095 (Threshold: "));
    Serial.print(MQ135_FIRE_THRESHOLD);
    Serial.println(F(")"));

    // Fire Alert Status
    Serial.print(F("Fire Status:  "));
    if (isFireConfirmed) {
        Serial.println(F("YES (CONFIRMED ALARM!)"));
    } else if (isFireRaw) {
        Serial.println(F("PENDING (Debouncing...)"));
    } else {
        Serial.println(F("NO (Safe)"));
    }

    // Actuator Status
    Serial.print(F("Relay Status: "));
    Serial.println(currentRelayState ? F("ON") : F("OFF"));

    Serial.print(F("Pump Status:  "));
    Serial.println(currentRelayState ? F("ON") : F("OFF"));

    Serial.print(F("Servo Angle:  "));
    Serial.print(currentServoAngle);
    Serial.println(F(" deg"));

    Serial.println(F("--------------------------------------------------\n"));
}
