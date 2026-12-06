import { Ionicons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

const TRACK_HEIGHT = 56;
const KNOB = 48;
const PAD = 4;
const THRESHOLD = 0.9;
const TAP_SLOP = 6;

type Props = { label: string; onComplete: () => void; disabled?: boolean };

/** Drag the knob across the track to confirm. Screen readers use the "activate" action instead. */
export function SlideToConfirm({ label, onComplete, disabled = false }: Props) {
  const [trackWidth, setTrackWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const latest = useRef({ trackWidth, onComplete, disabled });
  latest.current = { trackWidth, onComplete, disabled };

  const snapBack = () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start();

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !latest.current.disabled,
      onMoveShouldSetPanResponder: () => !latest.current.disabled,
      onPanResponderMove: (_e, g) => {
        const max = latest.current.trackWidth - KNOB - PAD * 2;
        x.setValue(Math.max(0, Math.min(g.dx, max)));
      },
      onPanResponderRelease: (_e, g) => {
        const max = latest.current.trackWidth - KNOB - PAD * 2;
        const tapped = Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP;
        if (tapped || (max > 0 && g.dx >= max * THRESHOLD)) {
          snapBack();
          latest.current.onComplete();
        } else {
          snapBack();
        }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: snapBack,
    }),
  ).current;

  // onKeyDown exists on react-native-web but not in RN's types; it lets keyboard users complete without dragging.
  const keyProps = {
    onKeyDown: (e: { nativeEvent: { key: string } }) => {
      const key = e.nativeEvent.key;
      if (!disabled && (key === 'Enter' || key === ' ')) onComplete();
    },
  } as object;

  return (
    <View
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={[styles.track, disabled && styles.disabled]}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityHint="Double tap to confirm"
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate' && !disabled) onComplete();
      }}
    >
      <Text style={styles.label}>{label}</Text>
      <Animated.View
        style={[styles.knob, { transform: [{ translateX: x }] }]}
        {...pan.panHandlers}
        focusable={!disabled}
        {...keyProps}
      >
        <Ionicons name="arrow-forward" size={24} color="#fff" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: colors.greenSoft,
    justifyContent: 'center',
    paddingHorizontal: PAD,
  },
  disabled: { opacity: 0.5 },
  label: {
    position: 'absolute',
    left: KNOB + PAD * 2,
    right: 16,
    textAlign: 'center',
    color: colors.green,
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  knob: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
