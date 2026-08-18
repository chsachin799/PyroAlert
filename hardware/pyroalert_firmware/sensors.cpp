#include "sensors.h"
#include "config.h"
#include "actuators.h" // For LED blinking during warmup
#include <DHT.h>

DHT dht(DHT_PIN, DHT_TYPE);
SensorData latestData;
bool sensorsWarmedUp = false;

// Simple approximation to map ADC reading to a rough PPM value
// For production, exact calibration curves log(PPM) vs log(Rs/Ro) are needed.
int calculatePPM(int adcValue, float ro) {
    if (adcValue == 0) return 0;
    // Calculate Voltage
    float vRl = ((float)adcValue / ADC_MAX) * VCC;
    // Calculate Rs
    float rs = (VCC - vRl) / vRl; // using RL = 1kOhm (normalized)
    float ratio = rs / ro;
    
    // Simplistic inverse mapping for demonstration
    // Lower ratio = higher concentration of gas
    float ppm = 1000.0 / ratio;
    return (int)ppm;
}

void initSensors() {
    dht.begin();
    pinMode(FLAME_PIN, INPUT_PULLUP);
    pinMode(MQ2_PIN, INPUT);
    pinMode(MQ135_PIN, INPUT);
    
    Serial.println("Sensors initialized. Starting 30-second warmup...");
    
    // 30-second MQ sensor warmup
    for (int i = 0; i < 30; i++) {
        setStatusLED(true);
        delay(500);
        setStatusLED(false);
        delay(500);
        Serial.print(".");
    }
    Serial.println("\nWarmup complete.");
    sensorsWarmedUp = true;
    setStatusLED(true);
}

void readAllSensors() {
    if (!sensorsWarmedUp) return;

    // Read DHT
    float h = dht.readHumidity();
    float t = dht.readTemperature();
    
    // Error handling for DHT
    if (isnan(h) || isnan(t)) {
        Serial.println("Failed to read from DHT sensor!");
        // Keep previous values if available
    } else {
        latestData.humidity = h;
        latestData.temperature = t;
    }

    // Read Analog MQ sensors
    int mq2Raw = analogRead(MQ2_PIN);
    int mq135Raw = analogRead(MQ135_PIN);
    
    latestData.smoke_ppm = calculatePPM(mq2Raw, MQ2_RO);
    latestData.air_quality_ppm = calculatePPM(mq135Raw, MQ135_RO);

    // Read Flame Sensor (Active LOW)
    // Basic debouncing
    bool flameRead = (digitalRead(FLAME_PIN) == LOW);
    delay(10);
    if (flameRead == (digitalRead(FLAME_PIN) == LOW)) {
        latestData.flame_detected = flameRead;
    }

    latestData.timestamp = millis();
}

SensorData getLatestReadings() {
    return latestData;
}

String sensorDataToJSON(SensorData data) {
    StaticJsonDocument<256> doc;
    doc["temp"] = data.temperature;
    doc["humidity"] = data.humidity;
    doc["smoke"] = data.smoke_ppm;
    doc["air_quality"] = data.air_quality_ppm;
    doc["flame"] = data.flame_detected;
    doc["device_id"] = DEVICE_ID;
    
    String jsonString;
    serializeJson(doc, jsonString);
    return jsonString;
}
