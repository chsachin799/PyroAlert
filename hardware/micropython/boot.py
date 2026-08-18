# boot.py - Executed on ESP32 MicroPython startup
import network
import time
import config

def connect_wifi():
    wlan = network.WLAN(network.STA_IF)
    wlan.active(True)
    if not wlan.isconnected():
        print("Connecting to WiFi network:", config.WIFI_SSID)
        wlan.connect(config.WIFI_SSID, config.WIFI_PASSWORD)
        retries = 0
        while not wlan.isconnected() and retries < 20:
            print(".", end="")
            time.sleep(0.5)
            retries += 1
        print("")
    
    if wlan.isconnected():
        print("WiFi Connected Successfully!")
        print("IP Address:", wlan.ifconfig()[0])
    else:
        print("WiFi Connection Failed! Will retry in main.py loop.")

connect_wifi()
