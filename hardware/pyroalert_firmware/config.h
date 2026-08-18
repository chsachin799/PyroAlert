#ifndef CONFIG_H
#define CONFIG_H

// WiFi & Access Point Configuration (WiFiManager will handle connection)
#define AP_SSID "PyroAlert-Setup"
#define AP_PASSWORD "12345678"

// Default MQTT Fallback Configuration (Can be changed dynamically via captive portal)
#define DEFAULT_MQTT_BROKER_IP "10.10.43.110"
#define DEFAULT_MQTT_BROKER_PORT 1883
#define MQTT_CLIENT_ID "ESP32_PyroAlert"
#define MQTT_TOPIC_SENSORS "pyroalert/sensors"
#define MQTT_TOPIC_COMMANDS "pyroalert/commands"
#define MQTT_TOPIC_STATUS "pyroalert/status"
#define DEVICE_ID "node_01"

// Publish Interval (milliseconds)
#define PUBLISH_INTERVAL_MS 2000

// Sensor Pins
#define DHT_PIN 4
#define DHT_TYPE DHT11
#define MQ2_PIN 34
#define MQ135_PIN 35
#define FLAME_PIN 13

// Actuator Pins
#define RELAY_SPRINKLER_PIN 26
#define RELAY_VENTILATION_PIN 27
#define RELAY_POWER_CUT_PIN 25
#define BUZZER_PIN 12
#define STATUS_LED_PIN 2
#define GREEN_LED_PIN 2
#define RED_LED_PIN 15
#define SERVO_PIN 18
#define LCD_SDA_PIN 21
#define LCD_SCL_PIN 22

// Risk Thresholds (PyroAlert Logic)
#define RISK_MODERATE 31
#define RISK_HIGH 61
#define RISK_CRITICAL 81

// MQ Sensor Calibration/Conversion (Approximations for demo)
#define MQ2_RO 10.0 // kOhms in clean air
#define MQ135_RO 10.0 // kOhms in clean air
#define ADC_MAX 4095.0
#define VCC 3.3

// Local Emergency Thresholds
#define SMOKE_EMERGENCY_THRESHOLD 400
#define AIR_QUALITY_EMERGENCY_THRESHOLD 300

#endif // CONFIG_H
