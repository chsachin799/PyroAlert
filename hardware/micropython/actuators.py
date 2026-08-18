import time
import json
from machine import Pin, PWM
import config

class ActuatorManager:
    def __init__(self):
        # Relays are active LOW (1 = OFF, 0 = ON)
        self.relay_sprinkler = Pin(config.PIN_RELAY_SPRINKLER, Pin.OUT, value=1)
        self.relay_ventilation = Pin(config.PIN_RELAY_VENTILATION, Pin.OUT, value=1)
        self.relay_power_cut = Pin(config.PIN_RELAY_POWER_CUT, Pin.OUT, value=1)
        
        self.buzzer = Pin(config.PIN_BUZZER, Pin.OUT, value=0)
        self.led = Pin(config.PIN_LED, Pin.OUT, value=0)
        self.led_green = Pin(config.PIN_LED_GREEN, Pin.OUT, value=1) # Green ON by default
        self.led_red = Pin(config.PIN_LED_RED, Pin.OUT, value=0)     # Red OFF by default
        
        # SG90 Servo motor Setup (PWM at 50Hz)
        self.servo = PWM(Pin(config.PIN_SERVO), freq=50)
        self.set_servo_angle(0) # Closed position
        
        self.sprinkler_state = False
        self.ventilation_state = False
        self.power_cut_state = False

    def set_green_led(self, state):
        self.led_green.value(1 if state else 0)

    def set_red_led(self, state):
        self.led_red.value(1 if state else 0)

    def set_servo_angle(self, angle):
        # Angle 0-180 mapped to duty cycle (approx 20 to 120 duty for MicroPython PWM @ 50Hz / 1024 max)
        duty = int(20 + (angle / 180.0) * 100)
        self.servo.duty(duty)
        print(f"Servo angle set to: {angle}°")

    def set_sprinkler(self, state):
        self.sprinkler_state = state
        self.relay_sprinkler.value(0 if state else 1)
        print("Sprinkler:", "ON" if state else "OFF")

    def set_ventilation(self, state):
        self.ventilation_state = state
        self.relay_ventilation.value(0 if state else 1)
        print("Ventilation:", "ON" if state else "OFF")

    def set_power_cut(self, state):
        self.power_cut_state = state
        self.relay_power_cut.value(0 if state else 1)
        print("Power Cut:", "ON" if state else "OFF")

    def set_all_relays(self, state):
        self.set_sprinkler(state)
        self.set_ventilation(state)
        self.set_power_cut(state)

    def trigger_buzzer(self, state):
        self.buzzer.value(1 if state else 0)

    def toggle_led(self):
        self.led.value(not self.led.value())

    def get_status_json(self):
        return json.dumps({
            "device_id": config.DEVICE_ID,
            "sprinkler": self.sprinkler_state,
            "ventilation": self.ventilation_state,
            "power_cut": self.power_cut_state
        })

