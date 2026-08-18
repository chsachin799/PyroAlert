import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, BorderRadius, Spacing, Shadow } from '../../constants/theme';
import { sendRelayCommand, fetchRelayStatus, RelayStatus } from '../../services/api';

interface RelayRow {
  key: 'sprinkler' | 'ventilation' | 'power_cut';
  label: string;
  icon: string;
  description: string;
  dangerColor: string;
}

const RELAYS: RelayRow[] = [
  {
    key: 'sprinkler',
    label: 'Water Sprinkler',
    icon: '💧',
    description: 'Activates water suppression unit to extinguish fire.',
    dangerColor: Colors.info,
  },
  {
    key: 'ventilation',
    label: 'Ventilation System',
    icon: '🌀',
    description: 'Activates exhaust fans to clear smoke and combustible gases.',
    dangerColor: Colors.moderate,
  },
  {
    key: 'power_cut',
    label: 'Electrical Power Cut',
    icon: '⚡',
    description: 'Isolates electrical power to prevent spark-induced ignition.',
    dangerColor: Colors.critical,
  },
];

export default function ControlsScreen() {
  const [status, setStatus] = useState<RelayStatus>({
    sprinkler: false,
    ventilation: false,
    power_cut: false,
    device_id: 'node_01',
  });
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [lastSync, setLastSync] = useState<Date>(new Date());

  const loadStatus = useCallback(async () => {
    const s = await fetchRelayStatus();
    if (s) {
      setStatus(s);
      setLastSync(new Date());
    }
  }, []);

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleToggle = async (relay: RelayRow, newState: boolean) => {
    const confirmMsg = newState
      ? `Are you sure you want to activate ${relay.label}?`
      : `Deactivate ${relay.label}?`;

    Alert.alert(
      newState ? `⚠️ Activate ${relay.label}` : `Deactivate ${relay.label}`,
      confirmMsg,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: newState ? 'Activate' : 'Deactivate',
          style: newState ? 'destructive' : 'default',
          onPress: async () => {
            setLoading((prev) => ({ ...prev, [relay.key]: true }));
            const ok = await sendRelayCommand(relay.key, newState);
            if (ok) {
              setStatus((prev) => ({ ...prev, [relay.key]: newState }));
            } else {
              Alert.alert('Error', 'Could not reach the device. Check your connection.');
            }
            setLoading((prev) => ({ ...prev, [relay.key]: false }));
          },
        },
      ]
    );
  };

  const handleAllOff = () => {
    Alert.alert(
      '🔄 Reset All Systems',
      'Deactivate all relays and return to monitoring mode?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset All',
          onPress: async () => {
            setLoading({ sprinkler: true, ventilation: true, power_cut: true });
            const ok = await sendRelayCommand('all', false);
            if (ok) {
              setStatus((prev) => ({
                ...prev,
                sprinkler: false,
                ventilation: false,
                power_cut: false,
              }));
            }
            setLoading({});
          },
        },
      ]
    );
  };

  const handleAllOn = () => {
    Alert.alert(
      '🚨 Emergency Activation',
      'Activate ALL prevention systems? This will trigger sprinkler, ventilation, and power cut.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ACTIVATE ALL',
          style: 'destructive',
          onPress: async () => {
            setLoading({ sprinkler: true, ventilation: true, power_cut: true });
            const ok = await sendRelayCommand('all', true);
            if (ok) {
              setStatus((prev) => ({
                ...prev,
                sprinkler: true,
                ventilation: true,
                power_cut: true,
              }));
            }
            setLoading({});
          },
        },
      ]
    );
  };

  const anyActive = status.sprinkler || status.ventilation || status.power_cut;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Manual Controls</Text>
          <Text style={styles.headerSub}>
            Synced: {lastSync.toLocaleTimeString()}
          </Text>
        </View>
        {anyActive && (
          <View style={styles.activeBadge}>
            <View style={styles.activeDot} />
            <Text style={styles.activeText}>Active</Text>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Warning note */}
        <View style={styles.warningNote}>
          <Text style={styles.warningIcon}>⚠️</Text>
          <Text style={styles.warningText}>
            Manual controls override automatic ML-based activation. Use only during testing or
            emergencies.
          </Text>
        </View>

        {/* Relay controls */}
        <Text style={styles.sectionTitle}>PREVENTION UNITS</Text>
        {RELAYS.map((relay) => {
          const isOn = status[relay.key];
          const isLoading = !!loading[relay.key];

          return (
            <View
              key={relay.key}
              style={[
                styles.relayCard,
                isOn && { borderColor: relay.dangerColor + '55', backgroundColor: relay.dangerColor + '08' },
              ]}
            >
              <View style={styles.relayLeft}>
                <View
                  style={[
                    styles.relayIcon,
                    { backgroundColor: isOn ? relay.dangerColor + '25' : Colors.surfaceElevated },
                  ]}
                >
                  <Text style={styles.relayIconText}>{relay.icon}</Text>
                </View>
                <View style={styles.relayInfo}>
                  <Text style={[styles.relayLabel, isOn && { color: relay.dangerColor }]}>
                    {relay.label}
                  </Text>
                  <Text style={styles.relayDesc}>{relay.description}</Text>
                  <View
                    style={[
                      styles.relayStatus,
                      { backgroundColor: isOn ? relay.dangerColor + '22' : Colors.surfaceElevated },
                    ]}
                  >
                    <Text style={[styles.relayStatusText, { color: isOn ? relay.dangerColor : Colors.textMuted }]}>
                      {isOn ? '● ACTIVE' : '○ STANDBY'}
                    </Text>
                  </View>
                </View>
              </View>

              {isLoading ? (
                <ActivityIndicator color={relay.dangerColor} size="small" />
              ) : (
                <Switch
                  value={isOn}
                  onValueChange={(v) => handleToggle(relay, v)}
                  trackColor={{ false: Colors.divider, true: relay.dangerColor + '77' }}
                  thumbColor={isOn ? relay.dangerColor : Colors.textMuted}
                  ios_backgroundColor={Colors.divider}
                />
              )}
            </View>
          );
        })}

        {/* Bulk actions */}
        <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
        <View style={styles.bulkRow}>
          <TouchableOpacity
            style={[styles.bulkBtn, styles.bulkBtnDanger]}
            onPress={handleAllOn}
            activeOpacity={0.8}
          >
            <Text style={styles.bulkBtnDangerText}>🚨 Emergency: Activate All</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.bulkBtn, styles.bulkBtnSafe]}
            onPress={handleAllOff}
            activeOpacity={0.8}
          >
            <Text style={styles.bulkBtnSafeText}>✅ Reset All to Standby</Text>
          </TouchableOpacity>
        </View>

        {/* System diagram */}
        <View style={styles.diagramCard}>
          <Text style={styles.diagramTitle}>Prevention Flow (Fig. 5)</Text>
          <View style={styles.diagramRow}>
            {[
              { icon: '⚡', label: 'Power\nIsolation', active: status.power_cut },
              { icon: '🌀', label: 'Ventilation\nON', active: status.ventilation },
              { icon: '💧', label: 'Sprinkler\nON', active: status.sprinkler },
            ].map((item, i) => (
              <View key={i} style={styles.diagramItem}>
                <View
                  style={[
                    styles.diagramBox,
                    item.active
                      ? { backgroundColor: Colors.safe + '22', borderColor: Colors.safe }
                      : {},
                  ]}
                >
                  <Text style={styles.diagramIcon}>{item.icon}</Text>
                </View>
                <Text style={[styles.diagramLabel, item.active && { color: Colors.safe }]}>
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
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
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  headerSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.critical + '22',
    borderWidth: 1,
    borderColor: Colors.critical + '55',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.critical,
  },
  activeText: { fontSize: 12, color: Colors.critical, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: 40 },
  warningNote: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: Colors.warning + '15',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.warning + '44',
    padding: 14,
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  warningIcon: { fontSize: 18 },
  warningText: { flex: 1, fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: 12,
    marginTop: 4,
  },
  relayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadow.card,
  },
  relayLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    flex: 1,
    marginRight: 12,
  },
  relayIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  relayIconText: { fontSize: 22 },
  relayInfo: { flex: 1 },
  relayLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 3,
  },
  relayDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 8,
  },
  relayStatus: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  relayStatusText: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  bulkRow: { gap: 12, marginBottom: 24 },
  bulkBtn: {
    borderRadius: BorderRadius.lg,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
  },
  bulkBtnDanger: {
    backgroundColor: Colors.critical + '15',
    borderColor: Colors.critical,
  },
  bulkBtnDangerText: {
    color: Colors.critical,
    fontWeight: '700',
    fontSize: 15,
  },
  bulkBtnSafe: {
    backgroundColor: Colors.safe + '15',
    borderColor: Colors.safe,
  },
  bulkBtnSafeText: {
    color: Colors.safe,
    fontWeight: '700',
    fontSize: 15,
  },
  diagramCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  diagramTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 1,
    marginBottom: 14,
    textTransform: 'uppercase',
  },
  diagramRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  diagramItem: { alignItems: 'center', gap: 8 },
  diagramBox: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagramIcon: { fontSize: 26 },
  diagramLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    fontWeight: '600',
    lineHeight: 15,
  },
});
