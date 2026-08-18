#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <esp_task_wdt.h>
#include <ArduinoJson.h>

#include "config.h"
#include "sensors.h"
#include "actuators.h"

#include <WiFiManager.h> // Library: WiFiManager by tzapu

// WDT Timeout
#define WDT_TIMEOUT 30

WiFiClient espClient;
PubSubClient client(espClient);

unsigned long lastPublishTime = 0;
char mqtt_broker_ip[40] = DEFAULT_MQTT_BROKER_IP;

void setupWiFiManager() {
    WiFiManager wm;
    
    // Custom parameter for MQTT Broker IP
    WiFiManagerParameter custom_mqtt_ip("broker", "MQTT Broker IP (Laptop IP)", mqtt_broker_ip, 40);
    wm.addParameter(&custom_mqtt_ip);

    // Timeout after 3 minutes if no new WiFi configured
    wm.setConfigPortalTimeout(180);

    Serial.println("Starting WiFiManager...");
    if (!wm.autoConnect(AP_SSID, AP_PASSWORD)) {
        Serial.println("Failed to connect or hit timeout. Booting anyway...");
    } else {
        Serial.println("Connected to WiFi successfully!");
        Serial.print("IP address: ");
        Serial.println(WiFi.localIP());
    }

    // Save custom MQTT broker IP if entered
    if (strlen(custom_mqtt_ip.getValue()) > 0) {
        strcpy(mqtt_broker_ip, custom_mqtt_ip.getValue());
    }
    Serial.print("Active MQTT Broker IP: ");
    Serial.println(mqtt_broker_ip);
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
    Serial.print("Message arrived on topic: ");
    Serial.println(topic);

    String message;
    for (unsigned int i = 0; i < length; i++) {
        message += (char)payload[i];
    }
    Serial.print("Payload: ");
    Serial.println(message);

    StaticJsonDocument<200> doc;
    DeserializationError error = deserializeJson(doc, message);

    if (error) {
        Serial.print("deserializeJson() failed: ");
        Serial.println(error.c_str());
        return;
    }

    if (doc.containsKey("relay") && doc.containsKey("state")) {
        const char* relay = doc["relay"];
        bool state = doc["state"];

        if (strcmp(relay, "sprinkler") == 0) {
            activateSprinkler(state);
        } else if (strcmp(relay, "ventilation") == 0) {
            activateVentilation(state);
        } else if (strcmp(relay, "power_cut") == 0) {
            activatePowerCut(state);
        } else if (strcmp(relay, "all") == 0) {
            activateAllRelays(state);
        }

        String statusJson = getActuatorStatus();
        client.publish(MQTT_TOPIC_STATUS, statusJson.c_str());
    }
}

void reconnectMQTT() {
    int attempts = 0;
    while (!client.connected() && attempts < 5) {
        Serial.print("Attempting MQTT connection to ");
        Serial.print(mqtt_broker_ip);
        Serial.print("...");
        if (client.connect(MQTT_CLIENT_ID)) {
            Serial.println("connected");
            client.subscribe(MQTT_TOPIC_COMMANDS);
        } else {
            Serial.print("failed, rc=");
            Serial.print(client.state());
            Serial.println(" try again in 2 seconds");
            delay(2000);
            attempts++;
        }
    }
}

void setup() {
    Serial.begin(115200);
    delay(100);

    Serial.println("=== PyroAlert Firmware Booting ===");

    initActuators();
    initSensors(); // 30s warmup

    setupWiFiManager();
    client.setServer(mqtt_broker_ip, DEFAULT_MQTT_BROKER_PORT);
    client.setCallback(mqttCallback);

    esp_task_wdt_init(WDT_TIMEOUT, true);
    esp_task_wdt_add(NULL);
}

void checkLocalEmergencies() {
    SensorData data = getLatestReadings();
    
    // Update LCD screen with live readings
    updateLCD(data.temperature, data.humidity, data.smoke_ppm, data.air_quality_ppm, data.flame_detected);

    // Local override logic if extreme thresholds are met or flame is seen directly
    if (data.flame_detected || 
        data.smoke_ppm > SMOKE_EMERGENCY_THRESHOLD || 
        data.air_quality_ppm > AIR_QUALITY_EMERGENCY_THRESHOLD) {
        
        Serial.println("CRITICAL LOCAL EMERGENCY DETECTED!");
        activateAllRelays(true);
        soundBuzzer(-1, 0); // continuous alarm
        setRedLED(true);
        setGreenLED(false);
        setServoAngle(90); // Open emergency exhaust/door to 90 degrees
    } else {
        // Normal conditions, buzzer off, green LED on, red LED off, servo 0 degrees
        soundBuzzer(0, 0); 
        setRedLED(false);
        setGreenLED(true);
        setServoAngle(0);
    }
}

void loop() {
    // Reset watchdog timer
    esp_task_wdt_reset();

    // Check WiFi connection
    if (WiFi.status() != WL_CONNECTED) {
        setupWiFiManager();
    }

    // Check MQTT connection
    if (!client.connected()) {
        reconnectMQTT();
    }
    
    // Process MQTT incoming messages
    client.loop();

    unsigned long currentMillis = millis();
    if (currentMillis - lastPublishTime >= PUBLISH_INTERVAL_MS) {
        lastPublishTime = currentMillis;

        // Read sensors
        readAllSensors();
        
        // Evaluate local triggers immediately
        checkLocalEmergencies();

        // Publish to MQTT
        SensorData currentData = getLatestReadings();
        String payload = sensorDataToJSON(currentData);
        
        if (client.connected()) {
            client.publish(MQTT_TOPIC_SENSORS, payload.c_str());
            Serial.print("Published: ");
            Serial.println(payload);
        }
        
        // Toggle Status LED to show activity
        setStatusLED(!ledState);
    }
}

