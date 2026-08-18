import sqlite3
import os
from typing import List, Dict, Any
from datetime import datetime

DB_PATH = os.getenv("DB_PATH", "pyroalert.db")

def get_db_connection():
    # Ensure the directory exists if DB_PATH is a full path
    db_dir = os.path.dirname(DB_PATH)
    if db_dir and not os.path.exists(db_dir):
        os.makedirs(db_dir, exist_ok=True)
        
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS sensor_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        temp REAL,
        humidity REAL,
        smoke_ppm INTEGER,
        air_quality_ppm INTEGER,
        flame INTEGER,
        risk_score REAL,
        risk_level TEXT,
        xai_explanation TEXT
    )
    ''')
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        alert_type TEXT,
        risk_score REAL,
        risk_level TEXT,
        message TEXT,
        xai_explanation TEXT,
        acknowledged INTEGER DEFAULT 0
    )
    ''')
    conn.commit()
    conn.close()

def insert_reading(data: Dict[str, Any]):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO sensor_readings (
            device_id, temp, humidity, smoke_ppm, air_quality_ppm, flame, risk_score, risk_level, xai_explanation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        data.get('device_id'),
        data.get('temp'),
        data.get('humidity'),
        data.get('smoke_ppm'),
        data.get('air_quality_ppm'),
        data.get('flame'),
        data.get('risk_score'),
        data.get('risk_level'),
        data.get('xai_explanation')
    ))
    
    conn.commit()
    conn.close()

def get_recent_readings(limit: int = 100, device_id: str = None) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if device_id:
        cursor.execute('''
            SELECT * FROM sensor_readings 
            WHERE device_id = ? 
            ORDER BY timestamp DESC LIMIT ?
        ''', (device_id, limit))
    else:
        cursor.execute('''
            SELECT * FROM sensor_readings 
            ORDER BY timestamp DESC LIMIT ?
        ''', (limit,))
        
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def insert_alert(data: Dict[str, Any]):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO alerts (
            device_id, alert_type, risk_score, risk_level, message
        ) VALUES (?, ?, ?, ?, ?)
    ''', (
        data.get('device_id'),
        data.get('alert_type', 'FIRE_ALERT'),
        data.get('risk_score'),
        data.get('risk_level'),
        data.get('message')
    ))
    
    conn.commit()
    conn.close()

def get_alerts(limit: int = 50, device_id: str = None) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if device_id:
        cursor.execute('''
            SELECT * FROM alerts 
            WHERE device_id = ? 
            ORDER BY timestamp DESC LIMIT ?
        ''', (device_id, limit))
    else:
        cursor.execute('''
            SELECT * FROM alerts 
            ORDER BY timestamp DESC LIMIT ?
        ''', (limit,))
        
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def acknowledge_alert(alert_id: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        UPDATE alerts SET acknowledged = 1 WHERE id = ?
    ''', (alert_id,))
    
    conn.commit()
    conn.close()

def get_24h_trend(device_id: str = None) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    
    query = '''
        SELECT strftime('%Y-%m-%d %H:00:00', timestamp) as hour,
               AVG(temp) as avg_temp,
               AVG(smoke_ppm) as avg_smoke,
               MAX(risk_score) as max_risk
        FROM sensor_readings
        WHERE timestamp >= datetime('now', '-1 day')
    '''
    params = []
    
    if device_id:
        query += ' AND device_id = ?'
        params.append(device_id)
        
    query += ' GROUP BY hour ORDER BY hour ASC'
    
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    
    return [dict(row) for row in rows]
