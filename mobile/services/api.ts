// PyroAlert API Service
// Connects to FastAPI backend via REST + WebSocket

const API_BASE = 'http://192.168.1.100:8000'; // Change to your laptop's IP
const WS_BASE = 'ws://192.168.1.100:8000';

export interface SensorReading {
  id?: number;
  device_id: string;
  timestamp: string;
  temp: number;
  humidity: number;
  smoke_ppm: number;
  air_quality_ppm: number;
  flame: boolean;
  risk_score: number;
  risk_level: 'SAFE' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  xai_explanation?: string;
  feature_contributions?: Record<string, number>;
}

export interface AlertRecord {
  id: number;
  device_id: string;
  timestamp: string;
  alert_type: string;
  risk_score: number;
  risk_level: string;
  message: string;
  acknowledged: boolean;
}

export interface RelayStatus {
  sprinkler: boolean;
  ventilation: boolean;
  power_cut: boolean;
  device_id: string;
}

// ─── REST API calls ───────────────────────────────────────────────────────────

export async function fetchLatestReading(deviceId = 'node_01'): Promise<SensorReading | null> {
  try {
    const res = await fetch(`${API_BASE}/api/sensors/latest?device_id=${deviceId}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function fetchHistory(
  deviceId = 'node_01',
  limit = 60
): Promise<SensorReading[]> {
  try {
    const res = await fetch(
      `${API_BASE}/api/sensors/history?device_id=${deviceId}&limit=${limit}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function fetchAlerts(
  deviceId = 'node_01',
  limit = 50
): Promise<AlertRecord[]> {
  try {
    const res = await fetch(
      `${API_BASE}/api/alerts?device_id=${deviceId}&limit=${limit}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    return res.json();
  } catch {
    return [];
  }
}

export async function acknowledgeAlert(alertId: number): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/alerts/${alertId}/acknowledge`, {
      method: 'PUT',
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendRelayCommand(
  relay: 'sprinkler' | 'ventilation' | 'power_cut' | 'all',
  state: boolean
): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/controls/relay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ relay, state }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchRelayStatus(): Promise<RelayStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/api/controls/status`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// ─── WebSocket real-time feed ─────────────────────────────────────────────────

export function createSensorWebSocket(
  onMessage: (data: SensorReading) => void,
  onConnect?: () => void,
  onDisconnect?: () => void
): WebSocket {
  const ws = new WebSocket(`${WS_BASE}/ws`);

  ws.onopen = () => {
    console.log('[PyroAlert WS] Connected');
    onConnect?.();
  };

  ws.onmessage = (event) => {
    try {
      const data: SensorReading = JSON.parse(event.data);
      onMessage(data);
    } catch (e) {
      console.warn('[PyroAlert WS] Parse error:', e);
    }
  };

  ws.onclose = () => {
    console.log('[PyroAlert WS] Disconnected');
    onDisconnect?.();
  };

  ws.onerror = (e) => {
    console.error('[PyroAlert WS] Error:', e);
  };

  return ws;
}

// ─── Demo / fallback data when backend is offline ────────────────────────────

export function getDemoReading(): SensorReading {
  const smoke = Math.floor(Math.random() * 80 + 20);
  const aq = Math.floor(Math.random() * 70 + 30);
  const temp = Math.floor(Math.random() * 10 + 24);
  const humidity = Math.floor(Math.random() * 20 + 50);
  return {
    device_id: 'node_01',
    timestamp: new Date().toISOString(),
    temp,
    humidity,
    smoke_ppm: smoke,
    air_quality_ppm: aq,
    flame: false,
    risk_score: Math.floor(Math.random() * 25),
    risk_level: 'SAFE',
    xai_explanation: 'Optimal environmental conditions. Main influence: Temperature (35.0%).',
  };
}
