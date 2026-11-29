/**
 * Roots (D132): my religion (needed for Discover), community, languages, home state and hometown,
 * and what Discover does with them. Each is one line until opened; the consent and the privacy
 * note always show.
 */
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RootsFolds } from '@/components/Roots';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Columns } from '@/components/ui/Columns';
import { ErrorText } from '@/components/ui/ErrorText';
import { Screen } from '@/components/ui/Screen';
import { T } from '@/components/ui/T';
import { emptyRoots, rootsOk, type MyRoots } from '@/domain/roots';
import { haptic } from '@/lib/haptics';
import { shown } from '@/lib/report';
import { useStore } from '@/state/store';
import { color, space } from '@/theme/tokens';
import { t } from '@/i18n';

const ROUTE = '/roots';

export default function RootsPage() {
  const saved = useStore((s) => s.myRoots);
  const saveRoots = useStore((s) => s.saveRoots);
  const [value, setValue] = useState<MyRoots>(saved ?? emptyRoots());
  // Saved roots were agreed to when they were saved; new ones need the tick.
  const [agreed, setAgreed] = useState(!!saved);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const change = (r: MyRoots) => {
    setValue(r);
    setDone(false);
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await saveRoots(value, agreed);
      haptic.success();
      setDone(true);
      if (!saved) router.back();
    } catch (e) {
      setError(shown(e, ROUTE));
    } finally {
      setBusy(false);
    }
  };

  const left = (
    <>
      <View style={{ gap: space.sm }}>
        <T v="label" c={color.pink}>{t('roots.eyebrow')}</T>
        <T v="display">{t('roots.title')}</T>
      </View>
      <RootsFolds value={value} onChange={change} />
    </>
  );

  const right = (
    <View style={{ gap: space.md }}>
      <Chip label={t('roots.agree')} sub={t('roots.agreeBody')} selected={agreed} onPress={() => setAgreed(!agreed)} />
      <View style={styles.row}>
        <Feather name="lock" size={14} color={color.textDim} style={{ marginTop: 2 }} />
        <T v="caption" c={color.textDim} style={{ flex: 1 }}>{t('roots.private')}</T>
      </View>
      <ErrorText text={error} />
      {done ? <T v="caption" c={color.gold}>{t('roots.saved')}</T> : null}
      <Button icon="check" label={t('roots.save')} busy={busy} disabled={!rootsOk(value, agreed)} onPress={save} />
    </View>
  );

  return (
    <Screen back="back" title={t('roots.eyebrow')}>
      <Columns gap={space.xl} left={left} right={right} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
});
