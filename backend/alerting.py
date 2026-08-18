import time
from database import insert_alert

class AlertManager:
    def __init__(self):
        # Maps device_id + level to the timestamp of the last alert
        self.last_alerts = {}
        self.min_interval_seconds = 60

    def format_alert_message(self, risk_level, sensor_data):
        temp = sensor_data.get('temp', 'N/A')
        smoke = sensor_data.get('smoke_ppm', 'N/A')
        flame = "DETECTED" if sensor_data.get('flame') else "None"
        
        return f"{risk_level} FIRE RISK: Temp {temp}°C, Smoke {smoke}ppm, Flame {flame}"

    def send_alert(self, device_id, risk_level, risk_score, sensor_data):
        current_time = time.time()
        alert_key = f"{device_id}_{risk_level}"
        
        last_time = self.last_alerts.get(alert_key, 0)
        
        if current_time - last_time < self.min_interval_seconds:
            # Prevent spamming alerts
            return False
            
        self.last_alerts[alert_key] = current_time
        message = self.format_alert_message(risk_level, sensor_data)
        
        # Log to DB
        insert_alert({
            'device_id': device_id,
            'alert_type': f"{risk_level}_ALERT",
            'risk_score': risk_score,
            'risk_level': risk_level,
            'message': message
        })
        
        # Print formatted alert
        print(f"\n{'='*50}")
        print(f"🚨 ALERT [{device_id}]: {message}")
        print(f"Risk Score: {risk_score:.2f}")
        print(f"{'='*50}\n")
        
        # STUB: Integrate FCM (Firebase Cloud Messaging) or Email API here
        # e.g., requests.post('https://fcm.googleapis.com/fcm/send', json=payload)
        
        return True
