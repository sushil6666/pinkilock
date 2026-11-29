/**
 * Desi vibe (D133): tribe, vibe stickers and this or that, the picks and what a card shows. The
 * rules are in src/domain/desi.ts; the server checks them again.
 */
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Chip, Tag } from '@/components/ui/Chip';
import { Entry } from '@/components/ui/Entry';
import { Fold } from '@/components/ui/Fold';
import { T } from '@/components/ui/T';
import {
  PICKS, QUIZ, STICKERS, STICKERS_MAX, STICKER_GROUPS, TRIBES, quizResult, samePicks, sharedHello, sharedStickers, stickerOf, tribeOf,
  type CardDesi, type MyDesi, type PickAnswer,
} from '@/domain/desi';
import { festivalBuddies, festivalOn, festiveIdeas } from '@/domain/festivals';
import { useState } from 'react';
import { focusRing } from '@/lib/web';
import { t } from '@/i18n';
import { useStore } from '@/state/store';
import { color, radius, space } from '@/theme/tokens';

type Edit = { value: MyDesi; onChange: (d: MyDesi) => void };

export function TribePicks({ value, onChange }: Edit) {
  return (
    <View style={styles.wrap}>
      <Chip label={t('desi.none')} selected={value.tribe === null} onPress={() => onChange({ ...value, tribe: null })} />
      {TRIBES.map((tr) => <Chip key={tr.id} label={`${tr.emoji} ${tr.label}`} selected={value.tribe === tr.id} onPress={() => onChange({ ...value, tribe: tr.id })} />)}
    </View>
  );
}

export function StickerPicks({ value, onChange }: Edit) {
  const flip = (id: string) => onChange({
    ...value,
    stickers: value.stickers.includes(id) ? value.stickers.filter((s) => s !== id) : value.stickers.length < STICKERS_MAX ? [...value.stickers, id] : value.stickers,
  });
  return (
    <View style={{ gap: space.md }}>
      {STICKER_GROUPS.map((g) => (
        <View key={g} style={{ gap: space.xs }}>
          <T v="label" c={color.textDim}>{t(`desi.groups.${g}`)}</T>
          <View style={styles.wrap}>
            {STICKERS.filter((s) => s.group === g).map((s) => (
              <Chip key={s.id} label={`${s.emoji} ${s.label}`} selected={value.stickers.includes(s.id)} onPress={() => flip(s.id)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/** Six pairs, each two halves of one pill: tap a side; tap it again to skip. */
export function ThisOrThat({ value, onChange }: Edit) {
  const set = (i: number, side: 'a' | 'b') => {
    const picks = [...value.picks] as PickAnswer[];
    picks[i] = picks[i] === side ? null : side;
    onChange({ ...value, picks });
  };
  return (
    <View style={{ gap: space.sm }}>
      {PICKS.map((p, i) => (
        <View key={p} style={styles.pair}>
          <Half on={value.picks[i] === 'a'} label={t(`desi.picks.${p}.a`)} onPress={() => set(i, 'a')} />
          <T v="label" c={color.textDim} style={styles.or}>{t('desi.or')}</T>
          <Half on={value.picks[i] === 'b'} label={t(`desi.picks.${p}.b`)} onPress={() => set(i, 'b')} />
        </View>
      ))}
    </View>
  );
}

function Half({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [styles.half, on && styles.halfOn, focusRing, pressed && { opacity: 0.85 }]}>
      <T v="bodyBold" c={on ? color.onPink : color.text} style={{ textAlign: 'center' }}>{label}</T>
    </Pressable>
  );
}

/** On a card: the tribe pill, up to four stickers (shared ones first, in gold) and "3 same vibes". */
export function DesiLine({ person }: { person: { desi?: CardDesi | null } }) {
  const me = useStore((s) => s.me);
  const d = person.desi;
  if (!d || (!d.tribe && !d.stickers.length)) return null;
  const shared = sharedStickers(me?.desi, d);
  const order = [...shared, ...d.stickers.filter((s) => !shared.includes(s))].slice(0, 4);
  const tribe = tribeOf(d.tribe);
  const sameTribe = !!tribe && me?.desi?.tribe === tribe.id;
  return (
    <View style={styles.line}>
      {tribe ? <Tag label={`${tribe.emoji} ${tribe.label}`} tone={sameTribe ? color.gold : color.text} /> : null}
      {order.map((id) => (
        <View key={id} style={[styles.stickerBox, shared.includes(id) && styles.stickerShared]}>
          <T style={styles.sticker} maxFontSizeMultiplier={1} accessibilityLabel={stickerOf(id)?.label}>{stickerOf(id)?.emoji}</T>
        </View>
      ))}
      {shared.length ? <Tag label={t('desi.sameVibes', { count: shared.length })} tone={color.gold} /> : null}
    </View>
  );
}

/** Behind "More about": the sticker names and the this-or-that match. */
export function DesiMore({ person }: { person: { desi?: CardDesi | null } }) {
  const me = useStore((s) => s.me);
  const d = person.desi;
  if (!d) return null;
  const picks = samePicks(me?.desi, d);
  return (
    <View style={{ gap: space.xs }}>
      {d.stickers.length ? <T v="caption" c={color.textDim}>{d.stickers.map((id) => `${stickerOf(id)?.emoji} ${stickerOf(id)?.label}`).join('  ·  ')}</T> : null}
      {picks.both ? <T v="caption" c={color.gold}>{t('desi.samePicks', { same: picks.same.length, both: picks.both })}</T> : null}
      {picks.same.length ? (
        <T v="caption" c={color.textDim}>{t('desi.bothPicked', { list: picks.same.map((p) => t(`desi.picks.${p}.${d.picks[PICKS.indexOf(p)] as 'a' | 'b'}`)).join(', ') })}</T>
      ) : null}
    </View>
  );
}

/**
 * Under a card (D134): the hello of a shared tribe, and "festival buddies" while a festival we both
 * have as a sticker is on, which asks them to the festival's first plan idea.
 */
export function DesiMoments({ person }: { person: { id: string; name: string; desi?: CardDesi | null } }) {
  const me = useStore((s) => s.me);
  if (!me || me.id === person.id) return null;
  const tribe = sharedHello(me.desi, person.desi);
  const festival = festivalOn(Date.now());
  const buddies = festivalBuddies(festival, me.desi, person.desi) ? festival : null;
  const idea = buddies ? festiveIdeas(buddies, me.country, me.city)[0] : undefined;
  if (!tribe && !buddies) return null;
  const name = buddies ? t(`festivals.${buddies.id}.name`) : '';
  return (
    <View style={styles.moments}>
      {tribe ? (
        <View style={{ gap: 2 }}>
          <T v="label" c={color.gold}>{`👋  ${t('desi.helloTitle')}`}</T>
          <T v="body">{t('desi.hello', { tribe: `${tribe.emoji} ${tribe.label}`, hello: tribe.hello })}</T>
        </View>
      ) : null}
      {buddies ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('desi.buddiesSpoken', { name: person.name, festival: name })}
          disabled={!idea} onPress={() => idea && router.push({ pathname: '/invite/new', params: { to: person.id, idea: idea.id } })}
          style={({ pressed }) => [styles.buddies, focusRing, pressed && { opacity: 0.85 }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="label" c={color.gold}>{`${buddies.emoji}  ${t('desi.buddiesTitle', { festival: name })}`}</T>
            <T v="body">{t('desi.buddies', { festival: name, name: person.name })}</T>
            {idea ? <T v="caption" c={color.textDim}>{`${idea.emoji}  ${idea.title}`}</T> : null}
          </View>
          <Feather name="arrow-up-right" size={18} color={color.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Five quick questions that suggest stickers (D134). The answers fill the picks; Save keeps them. */
export function DesiQuiz({ value, onChange }: Edit) {
  const [answers, setAnswers] = useState<(string | null)[]>(QUIZ.map(() => null));
  const [used, setUsed] = useState(false);
  const result = quizResult(answers);
  const answered = answers.filter(Boolean).length;
  const pick = (i: number, id: string) => {
    setUsed(false);
    setAnswers((a) => a.map((x, k) => (k === i ? (x === id ? null : id) : x)));
  };
  return (
    <Fold icon="zap" title={t('desi.quiz.title')} value={t('desi.quiz.value', { count: answered })} open={!value.stickers.length}>
      <T v="caption" c={color.textDim}>{t('desi.quiz.start')}</T>
      {QUIZ.map((q, i) => (
        <View key={q.id} style={{ gap: space.xs }}>
          <T v="bodyBold">{`${i + 1}. ${t(`desi.quiz.q.${q.id}`)}`}</T>
          <View style={styles.wrap}>
            {q.options.map((id) => {
              const s = stickerOf(id);
              return <Chip key={id} label={`${s?.emoji} ${s?.label}`} selected={answers[i] === id} onPress={() => pick(i, id)} />;
            })}
          </View>
        </View>
      ))}
      {result.vibe && answered === QUIZ.length ? (
        <View style={styles.result}>
          <T v="heading" c={color.gold}>{t('desi.quiz.result', { vibe: t(`desi.quiz.vibes.${result.vibe}`) })}</T>
          <T style={styles.resultStickers} maxFontSizeMultiplier={1}>{result.stickers.map((id) => stickerOf(id)?.emoji).join(' ')}</T>
          {used ? <T v="caption" c={color.gold}>{t('desi.quiz.used')}</T> : null}
          <View style={styles.wrap}>
            <Chip label={t('desi.quiz.use')} selected onPress={() => { onChange({ ...value, stickers: result.stickers }); setUsed(true); }} />
            <Chip label={t('desi.quiz.again')} onPress={() => { setAnswers(QUIZ.map(() => null)); setUsed(false); }} />
          </View>
        </View>
      ) : null}
    </Fold>
  );
}

/** The door from Me. */
export function DesiEntry() {
  const mine = useStore((s) => s.myDesi);
  const tribe = tribeOf(mine?.tribe);
  const value = mine ? [tribe ? `${tribe.emoji} ${tribe.label}` : '', mine.stickers.map((s) => stickerOf(s)?.emoji).join('')].filter(Boolean).join(' ') : t('desi.add');
  return (
    <Entry icon={<Feather name="smile" size={20} color={color.gold} />} title={t('desi.meTitle')} value={value || t('desi.add')}
      spoken={t('desi.meOpen')} onPress={() => router.push('/vibe')} />
  );
}

/** The fold rows of the vibe page. */
export function DesiFolds({ value, onChange }: Edit) {
  const tribe = tribeOf(value.tribe);
  const answered = value.picks.filter(Boolean).length;
  return (
    <View>
      <DesiQuiz value={value} onChange={onChange} />
      <Fold icon="flag" title={t('desi.tribe')} value={tribe ? `${tribe.emoji} ${tribe.label}` : t('desi.none')}>
        <T v="caption" c={color.textDim}>{t('desi.tribeNote')}</T>
        <TribePicks value={value} onChange={onChange} />
      </Fold>
      <Fold icon="star" title={t('desi.stickers')} value={value.stickers.map((s) => stickerOf(s)?.emoji).join('') || t('desi.stickerCount', { count: 0 })} open={false}>
        <T v="caption" c={color.textDim}>{t('desi.stickersNote')}</T>
        <StickerPicks value={value} onChange={onChange} />
      </Fold>
      <Fold icon="shuffle" title={t('desi.thisOrThat')} value={t('desi.answered', { count: answered })}>
        <T v="caption" c={color.textDim}>{t('desi.thisOrThatNote')}</T>
        <ThisOrThat value={value} onChange={onChange} />
      </Fold>
      <Fold icon="compass" title={t('desi.discoverTitle')} value={t(value.prefTribe === 'first' ? 'desi.tribeFirst' : 'desi.tribeAny')}>
        <View style={styles.wrap}>
          <Chip label={t('desi.tribeAny')} selected={value.prefTribe === 'any'} onPress={() => onChange({ ...value, prefTribe: 'any' })} />
          <Chip label={t('desi.tribeFirst')} selected={value.prefTribe === 'first'} onPress={() => onChange({ ...value, prefTribe: 'first' })} />
        </View>
      </Fold>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  sticker: { fontSize: 18, lineHeight: 24 },
  stickerBox: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  stickerShared: { borderColor: color.gold, backgroundColor: color.goldWash },
  pair: { flexDirection: 'row', gap: space.xs, alignItems: 'center' },
  half: { flex: 1, minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: color.line, borderRadius: radius.card, backgroundColor: color.surface, paddingHorizontal: space.md, paddingVertical: space.sm },
  halfOn: { backgroundColor: color.pink, borderColor: color.pink },
  or: { width: 20, textAlign: 'center' },
  moments: { gap: space.md, borderWidth: 1, borderColor: color.gold, borderRadius: radius.card, backgroundColor: color.goldWash, padding: space.md },
  buddies: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  result: { gap: space.sm, borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.md },
  resultStickers: { fontSize: 28, lineHeight: 36 },
});
