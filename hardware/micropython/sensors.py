import dht
import time
from machine import Pin, ADC
import config

class SensorManager:
    def __init__(self):
        # DHT11 Setup
        self.dht_sensor = dht.DHT11(Pin(config.PIN_DHT))
        
        # MQ2 Setup (ADC)
        self.adc_mq2 = ADC(Pin(config.PIN_MQ2))
        self.adc_mq2.atten(ADC.ATTN_11DB) # Full 0-3.3V range (0-4095)
        
        # MQ135 Setup (ADC)
        self.adc_mq135 = ADC(Pin(config.PIN_MQ135))
        self.adc_mq135.atten(ADC.ATTN_11DB)
        
        # IR Flame Sensor Setup (Digital Pin)
        self.flame_pin = Pin(config.PIN_FLAME, Pin.IN)

    def read_all(self):
        # Read DHT11
        temp = 0.0
        humidity = 0.0
        try:
            self.dht_sensor.measure()
            temp = float(self.dht_sensor.temperature())
            humidity = float(self.dht_sensor.humidity())
        except Exception as e:
            print("DHT Read Error:", e)

        # Read MQ2 (Smoke)
        raw_mq2 = self.adc_mq2.read()
        # Scale 0-4095 to approximate PPM (0-500 ppm range)
        smoke_ppm = int((raw_mq2 / 4095.0) * 500)

        # Read MQ135 (Air Quality)
        raw_mq135 = self.adc_mq135.read()
        # Scale 0-4095 to approximate PPM (0-500 ppm range)
        air_quality_ppm = int((raw_mq135 / 4095.0) * 500)

        # Read IR Flame Sensor (Active LOW)
        flame_detected = (self.flame_pin.value() == 0)

        return {
            "temp": temp,
            "humidity": humidity,
            "smoke": smoke_ppm,
            "air_quality": air_quality_ppm,
            "flame": flame_detected,
            "device_id": config.DEVICE_ID
        }
