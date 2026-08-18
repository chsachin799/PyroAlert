import time
import json
import ubinascii
import machine
from umqttsimple import MQTTClient
import config
from sensors import SensorManager
from actuators import ActuatorManager

# Initialize Hardware Managers
sensors = SensorManager()
actuators = ActuatorManager()

client = None

def mqtt_callback(topic, msg):
    print("Received MQTT Message on Topic:", topic.decode())
    try:
        data = json.loads(msg.decode())
        print("Payload:", data)

        if "relay" in data and "state" in data:
            relay = data["relay"]
            state = data["state"]

            if relay == "sprinkler":
                actuators.set_sprinkler(state)
            elif relay == "ventilation":
                actuators.set_ventilation(state)
            elif relay == "power_cut":
                actuators.set_power_cut(state)
            elif relay == "all":
                actuators.set_all_relays(state)

            # Send Status Back
            if client:
                client.publish(config.TOPIC_STATUS, actuators.get_status_json())

    except Exception as e:
        print("Error parsing MQTT command:", e)

def connect_mqtt():
    global client
    try:
        client = MQTTClient(
            client_id=config.CLIENT_ID,
            server=config.MQTT_BROKER,
            port=config.MQTT_PORT
        )
        client.set_callback(mqtt_callback)
        client.connect()
        client.subscribe(config.TOPIC_COMMANDS)
        print("Connected to MQTT Broker:", config.MQTT_BROKER)
        return True
    except Exception as e:
        print("MQTT Connection Error:", e)
        return False

# Main Execution Loop
def main():
    print("=== PyroAlert MicroPython Firmware Running ===")
    
    # MQ Sensor Warmup Warning (30s)
    print("Warming up MQ Sensors (30s)...")
    for _ in range(15):
        actuators.toggle_led()
        time.sleep(1)

    connect_mqtt()

    last_publish = 0

    while True:
        try:
            # Handle incoming MQTT messages
            if client:
                client.check_msg()

            current_time = time.time()
            if current_time - last_publish >= config.PUBLISH_INTERVAL:
                last_publish = current_time

                # 1. Read All Sensors
                data = sensors.read_all()

                # 2. Local Safety Checks (Emergency Override)
                if data["flame"] or data["smoke"] > config.SMOKE_EMERGENCY_THRESHOLD or data["air_quality"] > config.AIR_QUALITY_EMERGENCY_THRESHOLD:
                    print("⚠️ EMERGENCY! High smoke/flame detected locally.")
                    actuators.set_all_relays(True)
                    actuators.trigger_buzzer(True)
                    actuators.set_red_led(True)
                    actuators.set_green_led(False)
                    actuators.set_servo_angle(90) # Open emergency vent/door
                else:
                    actuators.trigger_buzzer(False)
                    actuators.set_red_led(False)
                    actuators.set_green_led(True)
                    actuators.set_servo_angle(0)


                # 3. Convert Payload to JSON
                payload = json.dumps(data)
                print("Publishing Sensor Data:", payload)

                # 4. Send to Backend via MQTT
                if client:
                    client.publish(config.TOPIC_SENSORS, payload)
                    actuators.toggle_led()
                else:
                    print("MQTT Offline. Retrying connection...")
                    connect_mqtt()

        except Exception as e:
            print("Loop Error:", e)
            time.sleep(2)

if __name__ == "__main__":
    main()
