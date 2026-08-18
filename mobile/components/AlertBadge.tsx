import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, BorderRadius } from '../constants/theme';
import { AlertRecord, acknowledgeAlert } from '../services/api';

interface AlertBadgeProps {
  alert: AlertRecord;
  onAcknowledge?: (id: number) => void;
}

const LEVEL_CONFIG = {
  SAFE:     { color: Colors.safe,     icon: '✅', bg: Colors.safe + '15' },
  MODERATE: { color: Colors.moderate, icon: '⚠️', bg: Colors.moderate + '15' },
  HIGH:     { color: Colors.high,     icon: '🔥', bg: Colors.high + '15' },
  CRITICAL: { color: Colors.critical, icon: '🚨', bg: Colors.critical + '15' },
};

function formatTime(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export default function AlertBadge({ alert, onAcknowledge }: AlertBadgeProps) {
  const config = LEVEL_CONFIG[alert.risk_level as keyof typeof LEVEL_CONFIG] ?? LEVEL_CONFIG.MODERATE;

  const handleAck = async () => {
    const ok = await acknowledgeAlert(alert.id);
    if (ok) onAcknowledge?.(alert.id);
  };

  return (
    <View style={[styles.container, { backgroundColor: config.bg, borderLeftColor: config.color }]}>
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{config.icon}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.levelBadge, { backgroundColor: config.color + '30', borderColor: config.color }]}>
            <Text style={[styles.levelText, { color: config.color }]}>{alert.risk_level}</Text>
          </View>
          <View style={styles.timeContainer}>
            <Text style={styles.date}>{formatDate(alert.timestamp)}</Text>
            <Text style={styles.time}>{formatTime(alert.timestamp)}</Text>
          </View>
        </View>

        <Text style={styles.message} numberOfLines={2}>{alert.message}</Text>

        <View style={styles.bottomRow}>
          <Text style={styles.riskScore}>Risk Score: <Text style={{ color: config.color, fontWeight: '700' }}>{Math.round(alert.risk_score)}</Text></Text>
          {!alert.acknowledged ? (
            <TouchableOpacity onPress={handleAck} style={[styles.ackBtn, { borderColor: config.color }]}>
              <Text style={[styles.ackText, { color: config.color }]}>Dismiss</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.ackdBadge}>
              <Text style={styles.ackdText}>✓ Acknowledged</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    marginBottom: 10,
    overflow: 'hidden',
    paddingRight: 12,
  },
  iconContainer: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  icon: {
    fontSize: 22,
  },
  content: {
    flex: 1,
    paddingVertical: 12,
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  levelBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  timeContainer: {
    alignItems: 'flex-end',
  },
  date: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  time: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  message: {
    fontSize: 13,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  riskScore: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  ackBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  ackText: {
    fontSize: 11,
    fontWeight: '600',
  },
  ackdBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  ackdText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
});
