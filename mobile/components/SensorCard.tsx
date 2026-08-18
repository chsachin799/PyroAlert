import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Colors, BorderRadius, Shadow } from '../constants/theme';

export interface SensorCardProps {
  label: string;
  value: string | number;
  unit: string;
  icon: string;           // emoji icon
  accentColor: string;
  subtext?: string;
  warning?: boolean;
  critical?: boolean;
}

export default function SensorCard({
  label,
  value,
  unit,
  icon,
  accentColor,
  subtext,
  warning = false,
  critical = false,
}: SensorCardProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (critical) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.04, duration: 500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        ])
      ).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 700, useNativeDriver: false }),
          Animated.timing(glowAnim, { toValue: 0, duration: 700, useNativeDriver: false }),
        ])
      ).start();
    } else {
      pulseAnim.stopAnimation();
      glowAnim.stopAnimation();
      Animated.timing(pulseAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
      Animated.timing(glowAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    }
  }, [critical]);

  const borderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      warning ? Colors.warning + '55' : accentColor + '33',
      critical ? Colors.critical + 'AA' : accentColor + '55',
    ],
  });

  const statusColor = critical ? Colors.critical : warning ? Colors.warning : accentColor;

  return (
    <Animated.View
      style={[
        styles.card,
        { transform: [{ scale: pulseAnim }] },
        Shadow.card,
      ]}
    >
      <Animated.View
        style={[
          styles.cardInner,
          { borderColor },
        ]}
      >
        {/* Header row */}
        <View style={styles.header}>
          <View style={[styles.iconContainer, { backgroundColor: statusColor + '20' }]}>
            <Text style={styles.icon}>{icon}</Text>
          </View>
          {(warning || critical) && (
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          )}
        </View>

        {/* Value */}
        <View style={styles.valueRow}>
          <Text style={[styles.value, { color: statusColor }]} numberOfLines={1}>
            {typeof value === 'number' ? value.toFixed(value % 1 === 0 ? 0 : 1) : value}
          </Text>
          <Text style={[styles.unit, { color: statusColor + 'AA' }]}>{unit}</Text>
        </View>

        {/* Label */}
        <Text style={styles.label}>{label}</Text>

        {/* Subtext */}
        {subtext && (
          <Text style={[styles.subtext, { color: statusColor }]}>{subtext}</Text>
        )}

        {/* Bottom accent bar */}
        <View style={[styles.accentBar, { backgroundColor: statusColor }]} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '44%',
    margin: 6,
    borderRadius: BorderRadius.lg,
  },
  cardInner: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 4,
  },
  value: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  unit: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  label: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  subtext: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 4,
  },
  accentBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    borderBottomLeftRadius: BorderRadius.lg,
    borderBottomRightRadius: BorderRadius.lg,
    opacity: 0.7,
  },
});
