# PyroAlert - MicroPython Configuration

# WiFi Credentials
WIFI_SSID = "CITAR-NW-BH"
WIFI_PASSWORD = "YOUR_WIFI_PASSWORD"

# MQTT Broker Details (Your Laptop IP)
MQTT_BROKER = "10.10.43.110"
MQTT_PORT = 1883
CLIENT_ID = "ESP32_MicroPython_PyroAlert"
DEVICE_ID = "node_01"

# MQTT Topics
TOPIC_SENSORS = b"pyroalert/sensors"
TOPIC_COMMANDS = b"pyroalert/commands"
TOPIC_STATUS = b"pyroalert/status"

# Pin Configurations (ESP32 GPIO Pins)
PIN_DHT = 4               # DHT11 Data Pin
PIN_MQ2 = 34              # MQ2 Smoke Sensor (Analog ADC1_CH6)
PIN_MQ135 = 35            # MQ135 Air Quality Sensor (Analog ADC1_CH7)
PIN_FLAME = 14            # IR Flame Sensor (Digital, LOW = Flame)

PIN_RELAY_SPRINKLER = 26  # Relay 1 (Active LOW)
PIN_RELAY_VENTILATION = 27# Relay 2 (Active LOW)
PIN_RELAY_POWER_CUT = 25  # Relay 3 (Active LOW)
PIN_BUZZER = 13           # Active Buzzer
PIN_LED = 2               # Built-in / Status LED
PIN_LED_GREEN = 16        # Green Status LED (SAFE)
PIN_LED_RED = 17          # Red Alarm LED (ALERT)
PIN_SERVO = 18            # SG90 Servo PWM Pin
PIN_SDA = 21              # I2C SDA (LCD 16x2)
PIN_SCL = 22              # I2C SCL (LCD 16x2)

# Intervals & Thresholds
PUBLISH_INTERVAL = 2      # seconds
SMOKE_EMERGENCY_THRESHOLD = 400
AIR_QUALITY_EMERGENCY_THRESHOLD = 300
