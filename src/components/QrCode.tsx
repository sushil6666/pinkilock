/**
 * A QR code for a link, drawn as one SVG path: navy squares on a moonlight-cream card (dark on light,
 * as every phone camera expects; no black, D065). Encoded here with `toqr`, so nothing is sent
 * anywhere to draw it. One image to a screen reader, named by `label`.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { toQR } from 'toqr';
import { webOnly } from '../lib/web';
import { color, radius } from '../theme/tokens';

/** The blank border a scanner needs around the code, in modules. */
const QUIET = 3;

export function QrCode({ value, size = 160, label }: { value: string; size?: number; label: string }) {
  const { n, d } = useMemo(() => {
    const cells = toQR(value);
    const side = Math.round(Math.sqrt(cells.length));
    let path = '';
    for (let y = 0; y < side; y++) {
      for (let x = 0; x < side; x++) {
        if (cells[y * side + x]) path += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
      }
    }
    return { n: side + QUIET * 2, d: path };
  }, [value]);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      {...webOnly({ role: 'img' as const, 'aria-label': label })}
      style={{ width: size, height: size, borderRadius: radius.card, overflow: 'hidden' }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${n} ${n}`}>
        <Rect x={0} y={0} width={n} height={n} fill={color.text} />
        <Path d={d} fill={color.bg} />
      </Svg>
    </View>
  );
}
