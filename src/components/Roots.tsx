/**
 * Roots (D132): the picks (religion, community, languages, home state, hometown), the line a card
 * shows, and the door from Me. The rules are in src/domain/roots.ts; the server checks them again.
 */
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, TextInput, View } from 'react-native';
import { Chip, Tag } from '@/components/ui/Chip';
import { Entry } from '@/components/ui/Entry';
import { Fold } from '@/components/ui/Fold';
import { inputStyle } from '@/components/ui/input';
import { T } from '@/components/ui/T';
import { HOME_STATES, RELIGIONS, ROOTS_PREFS, SPOKEN, SPOKEN_MAX, communitiesOf, rootsLine, sharedLanguages, type CardRoots, type MyRoots, type RootsPrefs } from '@/domain/roots';
import { customAreaOk } from '@/domain/profile';
import { languageInfo } from '@/i18n/languages';
import { language, t } from '@/i18n';
import { useStore } from '@/state/store';
import { color, space } from '@/theme/tokens';

/** A language's name: in English on the English app, in its own script otherwise. */
export const languageName = (tag: string): string => {
  const l = languageInfo(tag);
  return l ? (language() === 'en' ? l.english : l.native) : tag;
};

const toggle = (list: string[], v: string, max: number) => (list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);

/** Religion, then that religion's communities. */
export function ReligionPicks({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  return (
    <View style={styles.wrap}>
      {RELIGIONS.map((r) => (
        <Chip key={r} label={r} selected={value.religion === r}
          onPress={() => onChange({ ...value, religion: r, community: communitiesOf(r).includes(value.community ?? '') ? value.community : null })} />
      ))}
    </View>
  );
}

export function CommunityPicks({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  return (
    <View style={styles.wrap}>
      <Chip label={t('roots.unsaid')} selected={value.community === null} onPress={() => onChange({ ...value, community: null })} />
      {communitiesOf(value.religion).map((c) => (
        <Chip key={c} label={c} selected={value.community === c} onPress={() => onChange({ ...value, community: c })} />
      ))}
    </View>
  );
}

export function LanguagePicks({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  // The language the app is in comes first.
  const order = [...SPOKEN].sort((a, b) => Number(b === language()) - Number(a === language()));
  return (
    <View style={styles.wrap}>
      {order.map((tag) => (
        <Chip key={tag} label={languageName(tag)} selected={value.languages.includes(tag)} onPress={() => onChange({ ...value, languages: toggle(value.languages, tag, SPOKEN_MAX) })} />
      ))}
    </View>
  );
}

export function StatePicks({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  return (
    <View style={styles.wrap}>
      {HOME_STATES.map((s) => (
        <Chip key={s} label={s} selected={value.homeState === s} onPress={() => onChange({ ...value, homeState: value.homeState === s ? null : s })} />
      ))}
    </View>
  );
}

export function HometownInput({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  const town = value.hometown ?? '';
  return (
    <View style={{ gap: space.xs }}>
      <TextInput value={town} onChangeText={(v) => onChange({ ...value, hometown: v ? v : null })} placeholder={t('roots.hometownPlaceholder')} placeholderTextColor={color.textMute}
        maxLength={30} autoCapitalize="words" autoCorrect={false} style={inputStyle} accessibilityLabel={t('roots.hometown')} />
      {town.trim().length >= 3 && !customAreaOk(town) ? <T v="caption" c={color.flare}>{t('errors.PL253')}</T> : null}
    </View>
  );
}

const PREF_ROWS: [keyof RootsPrefs, 'roots.prefReligion' | 'roots.prefCommunity' | 'roots.prefLanguage'][] = [
  ['religion', 'roots.prefReligion'], ['community', 'roots.prefCommunity'], ['language', 'roots.prefLanguage'],
];

export function PrefPicks({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  return (
    <View style={{ gap: space.md }}>
      {PREF_ROWS.map(([k, label]) => (
        <View key={k} style={{ gap: space.xs }}>
          <T v="label" c={color.textDim}>{t(label)}</T>
          <View style={styles.wrap}>
            {ROOTS_PREFS.map((p) => (
              <Chip key={p} label={t(`roots.prefs.${p}`)} selected={value.prefs[k] === p} onPress={() => onChange({ ...value, prefs: { ...value.prefs, [k]: p } })} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/** On a card: "Hindu · Brahmin · Odisha", and a gold chip for a language we share. */
export function RootsLine({ person }: { person: { roots?: CardRoots | null } }) {
  const me = useStore((s) => s.me);
  if (!person.roots) return null;
  const shared = sharedLanguages(me?.roots, person.roots);
  return (
    <View style={styles.line}>
      <Feather name="globe" size={14} color={color.textDim} />
      <T v="caption" c={color.textDim} numberOfLines={1} style={{ flexShrink: 1 }}>{rootsLine(person.roots)}</T>
      {shared.length ? <Tag label={t('roots.bothSpeak', { language: languageName(shared[0]) })} tone={color.gold} /> : null}
    </View>
  );
}

/** Behind "More about": the languages and the hometown. */
export function RootsMore({ person }: { person: { roots?: CardRoots | null } }) {
  const r = person.roots;
  if (!r || (!r.languages.length && !r.hometown)) return null;
  return (
    <View style={{ gap: space.xs }}>
      {r.languages.length ? <T v="caption" c={color.textDim}>{t('roots.speaks', { languages: r.languages.map(languageName).join(', ') })}</T> : null}
      {r.hometown ? <T v="caption" c={color.textDim}>{t('roots.from', { place: r.hometown })}</T> : null}
    </View>
  );
}

/** The door from Me. */
export function RootsEntry() {
  const mine = useStore((s) => s.myRoots);
  return (
    <Entry tone={mine ? 'plain' : 'pink'} icon={<Feather name="globe" size={20} color={mine ? color.textDim : color.gold} />} title={t('roots.meTitle')}
      value={mine ? mine.religion : t('roots.add')} spoken={t('roots.meOpen')} onPress={() => router.push('/roots')} />
  );
}

/** The fold rows of the roots page, each one line until opened. */
export function RootsFolds({ value, onChange }: { value: MyRoots; onChange: (r: MyRoots) => void }) {
  const on = (['religion', 'community', 'language'] as const).filter((k) => value.prefs[k] !== 'any').length;
  return (
    <View>
      <Fold icon="sun" title={t('roots.religion')} value={value.religion || t('roots.notSet')} accent={!value.religion} open={!value.religion}>
        <T v="caption" c={color.textDim}>{t('roots.religionNote')}</T>
        <ReligionPicks value={value} onChange={onChange} />
      </Fold>
      {value.religion ? (
        <Fold icon="users" title={t('roots.community')} value={value.community ?? t('roots.unsaid')}>
          <T v="caption" c={color.textDim}>{t('roots.communityNote')}</T>
          <CommunityPicks value={value} onChange={onChange} />
        </Fold>
      ) : null}
      <Fold icon="message-circle" title={t('roots.languages')} value={value.languages.map(languageName).join(', ') || t('roots.notSet')}>
        <T v="caption" c={color.textDim}>{t('roots.languagesNote')}</T>
        <LanguagePicks value={value} onChange={onChange} />
      </Fold>
      <Fold icon="map" title={t('roots.homeState')} value={value.homeState ?? t('roots.notSet')}>
        <StatePicks value={value} onChange={onChange} />
      </Fold>
      <Fold icon="home" title={t('roots.hometown')} value={value.hometown ?? t('roots.notSet')}>
        <HometownInput value={value} onChange={onChange} />
      </Fold>
      <Fold icon="compass" title={t('roots.discoverTitle')} value={on ? t('roots.prefsValue', { count: on }) : t('roots.prefs.any')}>
        <PrefPicks value={value} onChange={onChange} />
      </Fold>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
});
