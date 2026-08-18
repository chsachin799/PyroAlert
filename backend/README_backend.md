# PyroAlert Backend

This is the backend for the PyroAlert IoT Fire Prediction System.

## Features
- MQTT Integration with ESP32 sensors
- Scikit-learn Random Forest model for fire risk prediction
- SQLite Database for sensor history and alerts
- FastAPI REST API and WebSockets for real-time mobile app updates

## Setup

1. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Generate dataset and train model**:
   ```bash
   python generate_dataset.py
   python train_model.py
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env` and update the values.
   ```bash
   cp .env.example .env
   ```
   *Make sure `MQTT_BROKER_HOST` points to your Mosquitto broker IP.*

4. **Run the server**:
   ```bash
   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

## MQTT Broker Setup

If you don't have Mosquitto installed:
- **Windows**: Download from [mosquitto.org](https://mosquitto.org/download/)
- **Linux**: `sudo apt install mosquitto mosquitto-clients`

Make sure the broker is running and accessible on your local network.

## API Documentation
Once the server is running, navigate to `http://localhost:8000/docs` to see the complete API documentation.

## Hardware Topics
- Subscribe to `pyroalert/commands` for relay triggers
- Publish to `pyroalert/sensors` with JSON payload:
  ```json
  {
    "device_id": "node_01",
    "temp": 30.5,
    "humidity": 45.0,
    "smoke_ppm": 120.0,
    "air_quality_ppm": 110.0,
    "flame": 0
  }
  ```
