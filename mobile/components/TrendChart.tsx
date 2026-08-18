import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Polyline, Circle, Line, Text as SvgText, Defs, LinearGradient, Stop, Path } from 'react-native-svg';
import { Colors } from '../constants/theme';

interface DataPoint {
  timestamp: string;
  value: number;
}

interface TrendChartProps {
  data: DataPoint[];
  color?: string;
  label?: string;
  unit?: string;
  height?: number;
}

const W = Dimensions.get('window').width - 48;
const PADDING = { top: 20, right: 16, bottom: 32, left: 44 };

export default function TrendChart({
  data,
  color = Colors.fireOrange,
  label = 'Trend',
  unit = '',
  height = 180,
}: TrendChartProps) {
  if (!data || data.length < 2) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>Collecting data…</Text>
      </View>
    );
  }

  const chartW = W - PADDING.left - PADDING.right;
  const chartH = height - PADDING.top - PADDING.bottom;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const xStep = chartW / (data.length - 1);

  const toX = (i: number) => PADDING.left + i * xStep;
  const toY = (v: number) =>
    PADDING.top + chartH - ((v - minVal) / range) * chartH;

  const points = data.map((d, i) => `${toX(i)},${toY(d.value)}`).join(' ');

  // Area path (filled under line)
  const areaPath =
    `M ${toX(0)} ${PADDING.top + chartH} ` +
    data.map((d, i) => `L ${toX(i)} ${toY(d.value)}`).join(' ') +
    ` L ${toX(data.length - 1)} ${PADDING.top + chartH} Z`;

  // Y-axis labels (3 ticks)
  const yTicks = [minVal, minVal + range / 2, maxVal].map((v) => Math.round(v));

  // X-axis labels (first, middle, last)
  const xLabels = [0, Math.floor(data.length / 2), data.length - 1].map((i) => {
    try {
      const d = new Date(data[i].timestamp);
      return { x: toX(i), label: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
    } catch {
      return { x: toX(i), label: '' };
    }
  });

  const lastPoint = data[data.length - 1];
  const lastX = toX(data.length - 1);
  const lastY = toY(lastPoint.value);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>
      <Svg width={W} height={height}>
        <Defs>
          <LinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.35" />
            <Stop offset="1" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {/* Grid lines */}
        {yTicks.map((tick, i) => {
          const y = toY(tick);
          return (
            <React.Fragment key={i}>
              <Line
                x1={PADDING.left}
                y1={y}
                x2={W - PADDING.right}
                y2={y}
                stroke={Colors.divider}
                strokeWidth={1}
                strokeDasharray="4,4"
              />
              <SvgText
                x={PADDING.left - 6}
                y={y + 4}
                fill={Colors.textMuted}
                fontSize={10}
                textAnchor="end"
              >
                {tick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Area fill */}
        <Path d={areaPath} fill="url(#areaGrad)" />

        {/* Line */}
        <Polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* X-axis labels */}
        {xLabels.map(({ x, label: lbl }, i) => (
          <SvgText
            key={i}
            x={x}
            y={height - 6}
            fill={Colors.textMuted}
            fontSize={10}
            textAnchor="middle"
          >
            {lbl}
          </SvgText>
        ))}

        {/* Latest value dot */}
        <Circle cx={lastX} cy={lastY} r={5} fill={color} />
        <Circle cx={lastX} cy={lastY} r={9} fill={color} fillOpacity={0.25} />

        {/* Latest value label */}
        <SvgText
          x={lastX - 4}
          y={lastY - 14}
          fill={color}
          fontSize={11}
          fontWeight="bold"
          textAnchor="end"
        >
          {lastPoint.value.toFixed(1)}{unit}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
});
