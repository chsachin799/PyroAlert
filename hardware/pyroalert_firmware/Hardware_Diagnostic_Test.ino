/*
  ==================================================================================
  PyroAlert - Hardware Diagnostic Test Sketch
  ==================================================================================
  Use this simple test code to verify if your LEDs, Buzzer, Relay, and Servo
  are physically working and wired correctly to the ESP32 GPIO pins.
  ==================================================================================
*/

#include <Arduino.h>
#include <ESP32Servo.h>

#define GREEN_LED_PIN   2   // GPIO 2
#define RED_LED_PIN     15  // GPIO 15
#define BUZZER_PIN      12  // GPIO 12
#define SERVO_PIN       18  // GPIO 18
#define RELAY_PIN       26  // GPIO 26

Servo testServo;

void setup() {
    Serial.begin(115200);
    delay(1000);

    Serial.println(F("\n=================================================="));
    Serial.println(F("    ESP32 HARDWARE DIAGNOSTIC TEST STARTING       "));
    Serial.println(F("=================================================="));

    pinMode(GREEN_LED_PIN, OUTPUT);
    pinMode(RED_LED_PIN, OUTPUT);
    pinMode(BUZZER_PIN, OUTPUT);
    pinMode(RELAY_PIN, OUTPUT);

    // Initial safe outputs
    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(GREEN_LED_PIN, LOW);
    digitalWrite(RED_LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);

    testServo.attach(SERVO_PIN);
    testServo.write(0);

    Serial.println(F("[DIAGNOSTIC] Setup complete. Starting 2-second toggle loop..."));
}

void loop() {
    // ------------------------------------------------------------------------------
    // STATE A: Green LED ON, Red LED OFF, Buzzer OFF, Relay OFF, Servo 0 deg
    // ------------------------------------------------------------------------------
    Serial.println(F("\n---> STATE A: Green LED ON | Red LED OFF | Buzzer OFF | Relay OFF | Servo 0 deg"));
    digitalWrite(GREEN_LED_PIN, HIGH);
    digitalWrite(RED_LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(RELAY_PIN, LOW);
    testServo.write(0);
    delay(2500);

    // ------------------------------------------------------------------------------
    // STATE B: Green LED OFF, Red LED ON, Buzzer BEEP, Relay ON, Servo 90 deg
    // ------------------------------------------------------------------------------
    Serial.println(F("---> STATE B: Green LED OFF | Red LED ON | Buzzer BEEP | Relay ON | Servo 90 deg"));
    digitalWrite(GREEN_LED_PIN, LOW);
    digitalWrite(RED_LED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(RELAY_PIN, HIGH);
    testServo.write(90);
    delay(2500);
}
