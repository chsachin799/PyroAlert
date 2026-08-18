import paho.mqtt.client as mqtt
import json
import os
import time
import threading

class MQTTBridge:
    def __init__(self, api_callback):
        self.host = os.getenv("MQTT_BROKER_HOST", "localhost")
        self.port = int(os.getenv("MQTT_BROKER_PORT", 1883))
        self.api_callback = api_callback
        self.client = mqtt.Client()
        
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        self.client.on_disconnect = self.on_disconnect
        
        self.sensors_topic = "pyroalert/sensors"
        self.status_topic = "pyroalert/status"
        self.commands_topic = "pyroalert/commands"
        
        self.reconnect_delay = 1

    def on_connect(self, client, userdata, flags, rc):
        if rc == 0:
            print(f"Connected to MQTT Broker at {self.host}:{self.port}")
            self.client.subscribe(self.sensors_topic)
            self.client.subscribe(self.status_topic)
            self.reconnect_delay = 1
        else:
            print(f"Failed to connect, return code {rc}")

    def on_disconnect(self, client, userdata, rc):
        print(f"Disconnected from MQTT Broker with code {rc}")
        if rc != 0:
            print("Unexpected disconnection. Attempting reconnect...")
            self.reconnect()

    def reconnect(self):
        while True:
            try:
                self.client.reconnect()
                print("Reconnected to MQTT Broker.")
                break
            except Exception as e:
                print(f"Reconnect failed: {e}. Retrying in {self.reconnect_delay} seconds...")
                time.sleep(self.reconnect_delay)
                self.reconnect_delay = min(self.reconnect_delay * 2, 60)

    def on_message(self, client, userdata, msg):
        try:
            payload = msg.payload.decode('utf-8')
            data = json.loads(payload)
            
            if msg.topic == self.sensors_topic:
                # Basic validation
                required_keys = ['device_id', 'temp', 'humidity', 'smoke_ppm', 'air_quality_ppm', 'flame']
                if all(key in data for key in required_keys):
                    self.api_callback(data)
                else:
                    print(f"Missing fields in MQTT payload: {data}")
            elif msg.topic == self.status_topic:
                print(f"Device status update: {data}")
                
        except json.JSONDecodeError:
            print(f"Failed to decode MQTT message: {msg.payload}")
        except Exception as e:
            print(f"Error processing MQTT message: {e}")

    def publish_command(self, relay_name, state):
        payload = json.dumps({
            "relay": relay_name,
            "state": state
        })
        self.client.publish(self.commands_topic, payload)
        print(f"Published command to {self.commands_topic}: {payload}")

    def publish_all_clear(self):
        self.publish_command('all', False)

    def start(self):
        def _run():
            try:
                self.client.connect(self.host, self.port, 60)
                self.client.loop_forever()
            except Exception as e:
                print(f"Failed to connect to MQTT broker: {e}")
                
        thread = threading.Thread(target=_run, daemon=True)
        thread.start()
        print("MQTT Bridge started.")
