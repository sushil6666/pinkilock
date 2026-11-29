/**
 * Desi vibe (D133): find your people the Gen Z way, by tribe, vibe stickers and this or that.
 * Each part is one line until opened; the "culture, not caste" note always shows.
 */
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DesiFolds, DesiLine } from '@/components/Desi';
import { Button } from '@/components/ui/Button';
import { Columns } from '@/components/ui/Columns';
import { ErrorText } from '@/components/ui/ErrorText';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/T';
import { cardOfDesi, desiOk, emptyDesi, type MyDesi } from '@/domain/desi';
import { haptic } from '@/lib/haptics';
import { shown } from '@/lib/report';
import { useStore } from '@/state/store';
import { color, radius, space } from '@/theme/tokens';
import { t } from '@/i18n';

const ROUTE = '/vibe';

export default function VibePage() {
  const saved = useStore((s) => s.myDesi);
  const saveDesi = useStore((s) => s.saveDesi);
  const [value, setValue] = useState<MyDesi>(saved ?? emptyDesi());
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const change = (d: MyDesi) => {
    setValue(d);
    setDone(false);
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await saveDesi(value);
      haptic.success();
      setDone(true);
    } catch (e) {
      setError(shown(e, ROUTE));
    } finally {
      setBusy(false);
    }
  };

  const left = (
    <>
      <View style={{ gap: space.sm }}>
        <T v="label" c={color.pink}>{t('desi.eyebrow')}</T>
        <T v="display">{t('desi.title')}</T>
      </View>
      <DesiFolds value={value} onChange={change} />
    </>
  );

  const right = (
    <View style={{ gap: space.md }}>
      {/* How it looks on my card. */}
      <View style={styles.preview}>
        <DesiLine person={{ desi: cardOfDesi(value) }} />
      </View>
      <View style={styles.row}>
        <Feather name="shield" size={14} color={color.textDim} style={{ marginTop: 2 }} />
        <T v="caption" c={color.textDim} style={{ flex: 1 }}>{t('desi.never')}</T>
      </View>
      <ErrorText text={error} />
      {done ? <T v="caption" c={color.gold}>{t('desi.saved')}</T> : null}
      <Button icon="check" label={t('desi.save')} busy={busy} disabled={!desiOk(value)} onPress={save} />
    </View>
  );

  return (
    <Screen back="back" title={t('desi.eyebrow')}>
      <Columns gap={space.xl} left={left} right={right} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  preview: { borderWidth: 1, borderColor: color.line, borderRadius: radius.card, backgroundColor: color.surface, padding: space.md, minHeight: 48, justifyContent: 'center' },
});
