import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { Colors } from '../constants/theme';

interface RiskGaugeProps {
  score: number;          // 0–100
  level: string;          // 'SAFE' | 'MODERATE' | 'HIGH' | 'CRITICAL'
  size?: number;
}

// Semicircle gauge from 180° to 0° (left to right arc)
const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
};

const arcPath = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
};

const getLevelColor = (level: string) => {
  switch (level?.toUpperCase()) {
    case 'SAFE': return Colors.safe;
    case 'MODERATE': return Colors.moderate;
    case 'HIGH': return Colors.high;
    case 'CRITICAL': return Colors.critical;
    default: return Colors.textMuted;
  }
};

// Needle angle: score 0 → -90° (left), score 100 → +90° (right)
const scoreToNeedleAngle = (score: number) => -90 + (score / 100) * 180;

export default function RiskGauge({ score = 0, level = 'SAFE', size = 220 }: RiskGaugeProps) {
  const animScore = useRef(new Animated.Value(0)).current;
  const animNeedle = useRef(new Animated.Value(-90)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const cx = size / 2;
  const cy = size * 0.62;
  const outerR = size * 0.41;
  const innerR = size * 0.30;
  const needleLen = size * 0.33;
  const color = getLevelColor(level);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(animScore, {
        toValue: score,
        duration: 800,
        useNativeDriver: false,
      }),
      Animated.timing(animNeedle, {
        toValue: scoreToNeedleAngle(score),
        duration: 800,
        useNativeDriver: false,
      }),
    ]).start();

    if (level === 'CRITICAL' || level === 'HIGH') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      Animated.timing(pulseAnim, { toValue: 1, duration: 300, useNativeDriver: true }).stop();
      pulseAnim.setValue(1);
    }
  }, [score, level]);

  // Arc segments: SAFE 180–117, MODERATE 117–63, HIGH 63–27, CRITICAL 27–0
  // (mapped from 0° to 180° across gauge)
  const segments = [
    { start: 180, end: 117, color: Colors.safe },
    { start: 117, end: 63, color: Colors.moderate },
    { start: 63, end: 27, color: Colors.high },
    { start: 27, end: 0, color: Colors.critical },
  ];

  // Fill arc (actual score)
  const filledEnd = 180 - (score / 100) * 180;

  return (
    <Animated.View style={[styles.container, { transform: [{ scale: pulseAnim }] }]}>
      <Svg width={size} height={size * 0.72}>
        <Defs>
          <LinearGradient id="needleGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color} stopOpacity="0.3" />
            <Stop offset="1" stopColor={color} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Background arc track */}
        <Path
          d={arcPath(cx, cy, outerR, 0, 180)}
          stroke="#1E2A40"
          strokeWidth={size * 0.065}
          fill="none"
          strokeLinecap="round"
        />

        {/* Colored segment arcs */}
        {segments.map((seg, i) => (
          <Path
            key={i}
            d={arcPath(cx, cy, outerR, seg.end, seg.start)}
            stroke={seg.color}
            strokeWidth={size * 0.055}
            fill="none"
            opacity={0.25}
          />
        ))}

        {/* Active fill arc */}
        <Path
          d={arcPath(cx, cy, outerR, filledEnd, 180)}
          stroke={color}
          strokeWidth={size * 0.055}
          fill="none"
          strokeLinecap="round"
        />

        {/* Needle */}
        <Animated.View
          style={{
            position: 'absolute',
            left: cx - 1,
            top: cy - needleLen,
            width: 2,
            height: needleLen,
            transformOrigin: `1px ${needleLen}px`,
            transform: [{ rotate: animNeedle.interpolate({
              inputRange: [-90, 90],
              outputRange: ['-90deg', '90deg'],
            }) }],
          }}
        />

        {/* SVG Needle line */}
        <SvgText x={cx} y={cy - 2} textAnchor="middle" fill={color} fontSize={size * 0.07} fontWeight="bold">
          |
        </SvgText>

        {/* Center hub */}
        <Circle cx={cx} cy={cy} r={size * 0.045} fill={color} />
        <Circle cx={cx} cy={cy} r={size * 0.025} fill={Colors.background} />

        {/* Score labels */}
        <SvgText x={size * 0.08} y={cy + size * 0.1} fill={Colors.safe} fontSize={size * 0.058} fontWeight="600">0</SvgText>
        <SvgText x={size * 0.89} y={cy + size * 0.1} fill={Colors.critical} fontSize={size * 0.058} fontWeight="600">100</SvgText>
      </Svg>

      {/* Center score text */}
      <View style={[styles.scoreContainer, { marginTop: -size * 0.12 }]}>
        <Text style={[styles.scoreNumber, { color, fontSize: size * 0.22 }]}>
          {Math.round(score)}
        </Text>
        <View style={[styles.levelBadge, { backgroundColor: color + '22', borderColor: color }]}>
          <Text style={[styles.levelText, { color }]}>{level}</Text>
        </View>
        <Text style={styles.riskLabel}>FIRE RISK LEVEL</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  scoreContainer: {
    alignItems: 'center',
  },
  scoreNumber: {
    fontWeight: '800',
    letterSpacing: -2,
  },
  levelBadge: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    marginTop: 6,
  },
  levelText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  riskLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginTop: 4,
    fontWeight: '600',
  },
});
