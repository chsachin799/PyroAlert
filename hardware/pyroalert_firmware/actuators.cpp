#include "actuators.h"
#include "config.h"
#include <ArduinoJson.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <ESP32Servo.h>

bool sprinklerState = false;
bool ventilationState = false;
bool powerCutState = false;
bool ledState = false;
bool greenLedState = false;
bool redLedState = false;

LiquidCrystal_I2C lcd(0x27, 16, 2); // Standard I2C address 0x27 for 16x2 LCD
Servo sg90Servo;

void initLCD() {
    Wire.begin(LCD_SDA_PIN, LCD_SCL_PIN);
    lcd.init();
    lcd.backlight();
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("PyroAlert v1.0");
    lcd.setCursor(0, 1);
    lcd.print("Initializing...");
    delay(1000);
}

void updateLCD(float temp, float hum, int smoke, int air, bool flame) {
    lcd.clear();
    if (flame || smoke > SMOKE_EMERGENCY_THRESHOLD || air > AIR_QUALITY_EMERGENCY_THRESHOLD) {
        lcd.setCursor(0, 0);
        lcd.print("!! ALARM DETECT !!");
        lcd.setCursor(0, 1);
        if (flame) {
            lcd.print("FLAME DETECTED!");
        } else {
            lcd.setCursor(0, 1);
            lcd.print("Smoke:");
            lcd.print(smoke);
            lcd.print(" Air:");
            lcd.print(air);
        }
    } else {
        lcd.setCursor(0, 0);
        lcd.print("T:");
        lcd.print((int)temp);
        lcd.print("C H:");
        lcd.print((int)hum);
        lcd.print("% SAFE");
        
        lcd.setCursor(0, 1);
        lcd.print("Smk:");
        lcd.print(smoke);
        lcd.print(" Air:");
        lcd.print(air);
    }
}

void initActuators() {
    // Relays are active LOW, so we set them HIGH (off) initially
    pinMode(RELAY_SPRINKLER_PIN, OUTPUT);
    digitalWrite(RELAY_SPRINKLER_PIN, HIGH);
    
    pinMode(RELAY_VENTILATION_PIN, OUTPUT);
    digitalWrite(RELAY_VENTILATION_PIN, HIGH);
    
    pinMode(RELAY_POWER_CUT_PIN, OUTPUT);
    digitalWrite(RELAY_POWER_CUT_PIN, HIGH);
    
    pinMode(BUZZER_PIN, OUTPUT);
    digitalWrite(BUZZER_PIN, LOW); // Active HIGH buzzer
    
    pinMode(STATUS_LED_PIN, OUTPUT);
    digitalWrite(STATUS_LED_PIN, LOW);
    
    pinMode(GREEN_LED_PIN, OUTPUT);
    digitalWrite(GREEN_LED_PIN, HIGH); // Green ON by default (SAFE)
    greenLedState = true;

    pinMode(RED_LED_PIN, OUTPUT);
    digitalWrite(RED_LED_PIN, LOW); // Red OFF by default
    redLedState = false;

    // Attach SG90 Servo
    sg90Servo.attach(SERVO_PIN);
    sg90Servo.write(0); // 0 degrees (Door/Vent Closed)

    initLCD();
}

void setGreenLED(bool state) {
    greenLedState = state;
    digitalWrite(GREEN_LED_PIN, state ? HIGH : LOW);
}

void setRedLED(bool state) {
    redLedState = state;
    digitalWrite(RED_LED_PIN, state ? HIGH : LOW);
}

void setServoAngle(int angle) {
    if (angle >= 0 && angle <= 180) {
        sg90Servo.write(angle);
        Serial.printf("Servo set to %d degrees\n", angle);
    }
}

void activateSprinkler(bool state) {
    sprinklerState = state;
    digitalWrite(RELAY_SPRINKLER_PIN, state ? LOW : HIGH);
    Serial.printf("Sprinkler set to %s\n", state ? "ON" : "OFF");
}

void activateVentilation(bool state) {
    ventilationState = state;
    digitalWrite(RELAY_VENTILATION_PIN, state ? LOW : HIGH);
    Serial.printf("Ventilation set to %s\n", state ? "ON" : "OFF");
}

void activatePowerCut(bool state) {
    powerCutState = state;
    digitalWrite(RELAY_POWER_CUT_PIN, state ? LOW : HIGH);
    Serial.printf("Power Cut set to %s\n", state ? "ON" : "OFF");
}

void activateAllRelays(bool state) {
    activateSprinkler(state);
    activateVentilation(state);
    activatePowerCut(state);
}

// Blocks execution slightly, okay for short patterns
void soundBuzzer(int beeps, int duration_ms) {
    if (beeps == -1) {
        // Continuous for critical emergency
        digitalWrite(BUZZER_PIN, HIGH);
    } else if (beeps == 0) {
        digitalWrite(BUZZER_PIN, LOW);
    } else {
        for (int i = 0; i < beeps; i++) {
            digitalWrite(BUZZER_PIN, HIGH);
            delay(duration_ms);
            digitalWrite(BUZZER_PIN, LOW);
            if (i < beeps - 1) delay(duration_ms);
        }
    }
}

void setStatusLED(bool state) {
    ledState = state;
    digitalWrite(STATUS_LED_PIN, state ? HIGH : LOW);
}

String getActuatorStatus() {
    StaticJsonDocument<128> doc;
    doc["device_id"] = DEVICE_ID;
    doc["sprinkler"] = sprinklerState;
    doc["ventilation"] = ventilationState;
    doc["power_cut"] = powerCutState;
    
    String jsonString;
    serializeJson(doc, jsonString);
    return jsonString;
}

