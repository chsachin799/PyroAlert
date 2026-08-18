import os
import json
import logging
from typing import List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from database import init_db, insert_reading, get_recent_readings, get_alerts, acknowledge_alert
from ml_engine import FireRiskEngine
from alerting import AlertManager
from mqtt_bridge import MQTTBridge

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(title="PyroAlert API", description="IoT Fire Prediction System")

# CORS middleware for mobile app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize modules
db_initialized = False
engine = None
alert_manager = None
mqtt_bridge = None

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.error(f"WebSocket broadcast error: {e}")
                self.disconnect(connection)

manager = ConnectionManager()

# Data models
class SensorData(BaseModel):
    device_id: str
    temp: float
    humidity: float
    smoke_ppm: float
    air_quality_ppm: float
    flame: int

class RelayCommand(BaseModel):
    relay: str
    state: bool

# API Callbacks for MQTT
def process_sensor_data(data: dict):
    # Run ML Inference
    prediction = engine.predict(
        data['temp'], 
        data['humidity'], 
        data['smoke_ppm'], 
        data['air_quality_ppm'], 
        bool(data['flame'])
    )
    
    data['risk_score'] = prediction['risk_score']
    data['risk_level'] = prediction['risk_level']
    data['xai_explanation'] = prediction.get('xai_explanation', '')
    data['feature_contributions'] = prediction.get('feature_contributions', {})
    
    # Store in database
    insert_reading(data)
    
    # Alerting logic
    if data['risk_level'] in ['MODERATE', 'HIGH', 'CRITICAL']:
        alert_manager.send_alert(data['device_id'], data['risk_level'], data['risk_score'], data)
    
    # Command triggers
    if data['risk_level'] in ['HIGH', 'CRITICAL']:
        # Trigger relays via MQTT
        if mqtt_bridge:
            mqtt_bridge.publish_command('alarm', True)
            if data['risk_level'] == 'CRITICAL':
                mqtt_bridge.publish_command('sprinkler', True)
    else:
        # Send all clear if safe
        if data['risk_level'] == 'SAFE' and mqtt_bridge:
            mqtt_bridge.publish_all_clear()

    # Push to WebSockets
    import asyncio
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(manager.broadcast(json.dumps(data)))
    except RuntimeError:
        pass # Not in an event loop (e.g., during testing or from background thread without loop)

@app.on_event("startup")
async def startup_event():
    global db_initialized, engine, alert_manager, mqtt_bridge
    
    # Initialize DB
    init_db()
    
    # Auto-train model if not found
    model_path = 'd:/vth sem project/PyroAlert/backend/models/fire_model.pkl'
    if not os.path.exists(model_path):
        logger.info("Model not found. Attempting to train...")
        try:
            import train_model
            train_model.train_model()
        except Exception as e:
            logger.error(f"Auto-train failed: {e}")
            
    # Initialize ML Engine
    engine = FireRiskEngine()
    
    # Initialize Alerting
    alert_manager = AlertManager()
    
    # Initialize and start MQTT
    mqtt_bridge = MQTTBridge(api_callback=process_sensor_data)
    mqtt_bridge.start()
    
    logger.info("PyroAlert backend started successfully.")

# WebSocket Endpoint
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# REST Endpoints
@app.post("/api/sensors")
async def receive_sensor_data(data: SensorData):
    data_dict = data.dict()
    process_sensor_data(data_dict)
    return {"status": "success", "processed_data": data_dict}

@app.get("/api/sensors/latest")
async def get_latest_reading(device_id: str = None):
    readings = get_recent_readings(limit=1, device_id=device_id)
    if readings:
        return readings[0]
    return {"status": "not_found", "message": "No readings available"}

@app.get("/api/sensors/history")
async def get_sensor_history(device_id: str = None, limit: int = 100):
    readings = get_recent_readings(limit=limit, device_id=device_id)
    return {"history": readings}

@app.get("/api/alerts")
async def list_alerts(device_id: str = None, limit: int = 50):
    alerts = get_alerts(limit=limit, device_id=device_id)
    return {"alerts": alerts}

@app.put("/api/alerts/{alert_id}/acknowledge")
async def ack_alert(alert_id: int):
    acknowledge_alert(alert_id)
    return {"status": "success", "message": f"Alert {alert_id} acknowledged"}

@app.post("/api/controls/relay")
async def control_relay(command: RelayCommand):
    if mqtt_bridge:
        mqtt_bridge.publish_command(command.relay, command.state)
        return {"status": "success", "command": command.dict()}
    return {"status": "error", "message": "MQTT Bridge not available"}

@app.get("/api/controls/status")
async def relay_status():
    # In a real app, you'd store relay state in DB or memory and return it
    return {"status": "unknown", "message": "Query device over MQTT to get actual status"}

@app.get("/api/health")
async def health_check():
    import datetime
    return {
        "status": "ok", 
        "timestamp": datetime.datetime.now().isoformat(),
        "mqtt_connected": mqtt_bridge.client.is_connected() if mqtt_bridge else False
    }

@app.get("/")
async def root():
    return {
        "system": "PyroAlert IoT Backend",
        "version": "1.0",
        "endpoints": {
            "health": "/api/health",
            "docs": "/docs"
        }
    }
