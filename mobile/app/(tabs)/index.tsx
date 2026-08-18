import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  StatusBar,
  Animated,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Shadow, getRiskColor } from '../../constants/theme';
import RiskGauge from '../../components/RiskGauge';
import SensorCard from '../../components/SensorCard';
import {
  fetchLatestReading,
  createSensorWebSocket,
  SensorReading,
  getDemoReading,
  checkHealth,
} from '../../services/api';

export default function DashboardScreen() {
  const [reading, setReading] = useState<SensorReading>(getDemoReading());
  const [isConnected, setIsConnected] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const wsRef = useRef<WebSocket | null>(null);
  const headerBlink = useRef(new Animated.Value(1)).current;

  // Blink connection dot
  useEffect(() => {
    if (!isOnline) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(headerBlink, { toValue: 0.3, duration: 700, useNativeDriver: true }),
          Animated.timing(headerBlink, { toValue: 1, duration: 700, useNativeDriver: true }),
        ])
      ).start();
    } else {
      headerBlink.stopAnimation();
      headerBlink.setValue(1);
    }
  }, [isOnline]);

  const connectWebSocket = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = createSensorWebSocket(
      (data) => {
        setReading(data);
        setLastUpdate(new Date());
      },
      () => setIsConnected(true),
      () => {
        setIsConnected(false);
        // Auto-reconnect after 3s
        setTimeout(connectWebSocket, 3000);
      }
    );
  }, []);

  const checkBackend = useCallback(async () => {
    const ok = await checkHealth();
    setIsOnline(ok);
    if (!ok) {
      // Use demo data while offline
      setReading(getDemoReading());
    }
  }, []);

  useEffect(() => {
    checkBackend();
    connectWebSocket();
    const interval = setInterval(checkBackend, 10000);
    return () => {
      clearInterval(interval);
      wsRef.current?.close();
    };
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const latest = await fetchLatestReading();
    if (latest) {
      setReading(latest);
      setLastUpdate(new Date());
    }
    await checkBackend();
    setRefreshing(false);
  }, []);

  const riskColor = getRiskColor(reading.risk_level);
  const isCritical = reading.risk_level === 'CRITICAL';
  const isHigh = reading.risk_level === 'HIGH';

  const sensorCards = [
    {
      label: 'Temperature',
      value: reading.temp,
      unit: '°C',
      icon: '🌡️',
      accentColor: Colors.tempColor,
      warning: reading.temp > 40,
      critical: reading.temp > 55,
      subtext: reading.temp > 55 ? 'CRITICAL' : reading.temp > 40 ? 'ELEVATED' : undefined,
    },
    {
      label: 'Humidity',
      value: reading.humidity,
      unit: '%',
      icon: '💧',
      accentColor: Colors.humidityColor,
      warning: reading.humidity < 30,
      critical: reading.humidity < 20,
      subtext: reading.humidity < 20 ? 'VERY DRY' : reading.humidity < 30 ? 'LOW' : undefined,
    },
    {
      label: 'Smoke Level',
      value: reading.smoke_ppm,
      unit: 'ppm',
      icon: '💨',
      accentColor: Colors.smokeColor,
      warning: reading.smoke_ppm > 100,
      critical: reading.smoke_ppm > 300,
      subtext:
        reading.smoke_ppm > 300 ? 'DANGER' : reading.smoke_ppm > 100 ? 'ELEVATED' : undefined,
    },
    {
      label: 'Air Quality',
      value: reading.air_quality_ppm,
      unit: 'ppm',
      icon: '🌬️',
      accentColor: Colors.airQualityColor,
      warning: reading.air_quality_ppm > 150,
      critical: reading.air_quality_ppm > 300,
      subtext:
        reading.air_quality_ppm > 300 ? 'POOR' : reading.air_quality_ppm > 150 ? 'FAIR' : undefined,
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🔥 PyroAlert</Text>
          <Text style={styles.headerSubtitle}>Fire Safety System</Text>
        </View>
        <View style={styles.headerRight}>
          <Animated.View
            style={[
              styles.connectionDot,
              { backgroundColor: isOnline ? Colors.safe : Colors.error, opacity: headerBlink },
            ]}
          />
          <Text style={styles.connectionText}>{isOnline ? 'Online' : 'Offline'}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.fireOrange}
            colors={[Colors.fireOrange]}
          />
        }
      >
        {/* Risk Banner — CRITICAL state */}
        {isCritical && (
          <View style={styles.criticalBanner}>
            <Text style={styles.criticalBannerText}>🚨 CRITICAL FIRE RISK DETECTED 🚨</Text>
            <Text style={styles.criticalBannerSub}>Prevention systems activated</Text>
          </View>
        )}

        {/* Gauge card */}
        <View style={[styles.gaugeCard, isCritical && styles.gaugeCardCritical]}>
          <RiskGauge
            score={reading.risk_score}
            level={reading.risk_level}
            size={230}
          />

          {/* Flame status row */}
          <View style={[
            styles.flameRow,
            { borderColor: reading.flame ? Colors.critical + '66' : Colors.divider },
          ]}>
            <Text style={styles.flameIcon}>{reading.flame ? '🔥' : '✅'}</Text>
            <View>
              <Text style={styles.flameLabel}>Flame Sensor</Text>
              <Text style={[
                styles.flameStatus,
                { color: reading.flame ? Colors.critical : Colors.safe },
              ]}>
                {reading.flame ? 'FLAME DETECTED' : 'No Flame Detected'}
              </Text>
            </View>
          </View>

          {/* Explainable AI (XAI) Insight Card */}
          {reading.xai_explanation && (
            <View style={styles.xaiCard}>
              <View style={styles.xaiHeader}>
                <Text style={styles.xaiIcon}>🧠</Text>
                <Text style={styles.xaiTitle}>Explainable AI (XAI) Insight</Text>
              </View>
              <Text style={styles.xaiText}>{reading.xai_explanation}</Text>
            </View>
          )}

          {/* Last update */}
          <Text style={styles.lastUpdate}>
            Last update: {lastUpdate.toLocaleTimeString()}
          </Text>
        </View>

        {/* Sensor Cards */}
        <Text style={styles.sectionTitle}>LIVE SENSOR READINGS</Text>
        <View style={styles.cardsGrid}>
          {sensorCards.map((card, i) => (
            <SensorCard key={i} {...card} />
          ))}
        </View>

        {/* Device Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Device Status</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Device ID</Text>
            <Text style={styles.infoValue}>{reading.device_id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Risk Score</Text>
            <Text style={[styles.infoValue, { color: riskColor }]}>
              {reading.risk_score.toFixed(1)} / 100
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Connection</Text>
            <Text style={[styles.infoValue, { color: isConnected ? Colors.safe : Colors.warning }]}>
              {isConnected ? 'WebSocket Live' : 'Polling'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
    letterSpacing: 0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connectionText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  criticalBanner: {
    backgroundColor: Colors.critical + '22',
    borderBottomWidth: 2,
    borderBottomColor: Colors.critical,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  criticalBannerText: {
    color: Colors.critical,
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  criticalBannerSub: {
    color: Colors.critical + 'AA',
    fontSize: 12,
    marginTop: 2,
  },
  gaugeCard: {
    margin: 16,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    paddingTop: 24,
    paddingBottom: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadow.card,
  },
  gaugeCardCritical: {
    borderColor: Colors.critical + '66',
  },
  flameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.md,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
  },
  flameIcon: {
    fontSize: 24,
  },
  flameLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  flameStatus: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 1,
    letterSpacing: 0.5,
  },
  xaiCard: {
    width: '100%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.md,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: Colors.fireOrange + '44',
  },
  xaiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  xaiIcon: {
    fontSize: 16,
  },
  xaiTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.fireOrange,
    letterSpacing: 0.5,
  },
  xaiText: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 17,
  },
  lastUpdate: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
    paddingHorizontal: 20,
    marginBottom: 4,
    marginTop: 4,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  infoCard: {
    marginHorizontal: 16,
    marginTop: 8,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  infoLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 13,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
});
