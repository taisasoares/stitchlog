import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';

const PIECES = 70;
const DURATION_MS = 3000;
const COLORS = ['#26ccff', '#a25afd', '#ff5e7e', '#88ff5a', '#fcff42', '#ffa62d', '#ff36ff'];

interface Piece {
  x: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
}

function makePieces(width: number): Piece[] {
  return Array.from({ length: PIECES }, () => ({
    x: Math.random() * width,
    size: 6 + Math.random() * 8,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    delay: Math.random() * 600,
    duration: 1800 + Math.random() * (DURATION_MS - 1800 - 600),
    drift: (Math.random() - 0.5) * 120,
    spin: 1 + Math.random() * 3,
  }));
}

export function ConfettiRain({ onDone }: { onDone: () => void }) {
  const { width, height } = Dimensions.get('window');
  const [pieces] = useState(() => makePieces(width));
  const [progress] = useState(() => pieces.map(() => new Animated.Value(0)));
  const [reduced, setReduced] = useState<boolean | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
  }, []);

  useEffect(() => {
    if (reduced === null) return;
    if (reduced) {
      doneRef.current();
      return;
    }
    const animation = Animated.parallel(
      progress.map((value, index) =>
        Animated.timing(value, {
          toValue: 1,
          delay: pieces[index].delay,
          duration: pieces[index].duration,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    );
    animation.start(({ finished }) => finished && doneRef.current());
    return () => animation.stop();
  }, [reduced, progress, pieces]);

  if (!reduced && reduced !== null) {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {pieces.map((piece, index) => (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              left: piece.x,
              top: -20,
              width: piece.size,
              height: piece.size * 0.6,
              backgroundColor: piece.color,
              opacity: progress[index].interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: progress[index].interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) },
                { translateX: progress[index].interpolate({ inputRange: [0, 1], outputRange: [0, piece.drift] }) },
                { rotate: progress[index].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${360 * piece.spin}deg`] }) },
              ],
            }}
          />
        ))}
      </View>
    );
  }
  return null;
}
