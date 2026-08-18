#ifndef SENSORS_H
#define SENSORS_H

#include <Arduino.h>
#include <ArduinoJson.h>

struct SensorData {
    float temperature;
    float humidity;
    int smoke_ppm;
    int air_quality_ppm;
    bool flame_detected;
    unsigned long timestamp;
};

void initSensors();
void readAllSensors();
SensorData getLatestReadings();
String sensorDataToJSON(SensorData data);

#endif // SENSORS_H
