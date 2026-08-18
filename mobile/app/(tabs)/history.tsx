import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius } from '../../constants/theme';
import AlertBadge from '../../components/AlertBadge';
import TrendChart from '../../components/TrendChart';
import { fetchAlerts, fetchHistory, AlertRecord, SensorReading } from '../../services/api';

type Tab = 'alerts' | 'temp' | 'smoke' | 'airq';

const TAB_OPTIONS: { key: Tab; label: string; color: string }[] = [
  { key: 'alerts', label: '🚨 Alerts', color: Colors.fireOrange },
  { key: 'temp',   label: '🌡️ Temp',   color: Colors.tempColor },
  { key: 'smoke',  label: '💨 Smoke',  color: Colors.smokeColor },
  { key: 'airq',   label: '🌬️ Air',    color: Colors.airQualityColor },
];

export default function HistoryScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('alerts');
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [history, setHistory] = useState<SensorReading[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [unread, setUnread] = useState(0);

  const loadData = useCallback(async () => {
    const [a, h] = await Promise.all([fetchAlerts(), fetchHistory('node_01', 60)]);
    setAlerts(a);
    setHistory(h);
    setUnread(a.filter((x) => !x.acknowledged).length);
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 15000);
    return () => clearInterval(interval);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleAcknowledge = (id: number) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
    );
    setUnread((n) => Math.max(0, n - 1));
  };

  const trendData = (key: 'temp' | 'humidity' | 'smoke_ppm' | 'air_quality_ppm') =>
    history.map((r) => ({ timestamp: r.timestamp, value: r[key] as number }));

  const currentTab = TAB_OPTIONS.find((t) => t.key === activeTab)!;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>History & Alerts</Text>
        {unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{unread}</Text>
          </View>
        )}
      </View>

      {/* Tab bar */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {TAB_OPTIONS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tabBtn,
                activeTab === tab.key && { borderBottomColor: tab.color, borderBottomWidth: 2.5 },
              ]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab.key && { color: tab.color, fontWeight: '700' },
                ]}
              >
                {tab.label}
              </Text>
              {tab.key === 'alerts' && unread > 0 && (
                <View style={[styles.tabBadge, { backgroundColor: Colors.critical }]}>
                  <Text style={styles.tabBadgeText}>{unread}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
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
        {/* Alert list */}
        {activeTab === 'alerts' && (
          <View>
            {alerts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>✅</Text>
                <Text style={styles.emptyTitle}>All Clear</Text>
                <Text style={styles.emptySubtitle}>No alerts recorded yet.</Text>
              </View>
            ) : (
              <>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryText}>
                    {alerts.length} alert{alerts.length !== 1 ? 's' : ''} total
                    {unread > 0 ? ` · ${unread} unread` : ''}
                  </Text>
                </View>
                {alerts.map((alert) => (
                  <AlertBadge
                    key={alert.id}
                    alert={alert}
                    onAcknowledge={handleAcknowledge}
                  />
                ))}
              </>
            )}
          </View>
        )}

        {/* Trend charts */}
        {activeTab === 'temp' && (
          <View>
            <View style={styles.chartCard}>
              <TrendChart
                data={trendData('temp')}
                color={Colors.tempColor}
                label="Temperature (last 60 readings)"
                unit="°C"
                height={200}
              />
            </View>
            <View style={styles.chartCard}>
              <TrendChart
                data={trendData('humidity')}
                color={Colors.humidityColor}
                label="Humidity"
                unit="%"
                height={180}
              />
            </View>
          </View>
        )}

        {activeTab === 'smoke' && (
          <View style={styles.chartCard}>
            <TrendChart
              data={trendData('smoke_ppm')}
              color={Colors.smokeColor}
              label="Smoke Concentration"
              unit=" ppm"
              height={220}
            />
          </View>
        )}

        {activeTab === 'airq' && (
          <View style={styles.chartCard}>
            <TrendChart
              data={trendData('air_quality_ppm')}
              color={Colors.airQualityColor}
              label="Air Quality Index"
              unit=" ppm"
              height={220}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: Colors.critical,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  tabBar: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    backgroundColor: Colors.surface,
  },
  tabScroll: { paddingHorizontal: 8 },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    marginHorizontal: 2,
    gap: 6,
  },
  tabText: {
    fontSize: 13,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  tabBadge: {
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: 32 },
  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  summaryRow: { marginBottom: 12 },
  summaryText: { fontSize: 12, color: Colors.textMuted, fontWeight: '500' },
});
