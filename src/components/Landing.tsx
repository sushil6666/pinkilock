/**
 * The website's front page: what a visitor in a wide browser window sees at pinkilock.com before
 * they have a profile. It is the first onboarding step drawn up to `wideMax`, so "Start" goes
 * straight into sign-up, and sign-up itself and the app stay in the column.
 *
 * Every claim on it is something the app really does (see `src/domain`): contacts locked until a
 * kept promise, both people checking in, the kept and flaked counts beside the score, block and
 * report, doubles with a friend (D070), Cosmic match for matches who turn it on (D129), adults only.
 * Do not add one it does not do.
 */
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { KOOTA_MAX, scoreBand, type Koota } from '@/domain/cosmic';
import { IDEAS } from '@/domain/ideas';
import { VENUES, type Venue } from '@/domain/venues';
import { webOnly } from '@/lib/web';
import { color, font, gutter, radius, space, wideMax } from '@/theme/tokens';
import { Logo, LogoMark } from './Logo';
import { QrCode } from './QrCode';
import { LanguagePicker } from './LanguagePicker';
import { Loop } from './Loop';
import { NightSky } from './NightSky';
import { Notes, Scribble } from './Welcome';
import { Button } from './ui/Button';
import { T } from './ui/T';
import { t } from '../i18n';

const RULES = [
  ['landing.rule1', 'landing.rule1Body'],
  ['landing.rule2', 'landing.rule2Body'],
  ['landing.rule3', 'landing.rule3Body'],
  ['landing.rule4', 'landing.rule4Body'],
] as const;

const FAQ = [
  ['landing.q1', 'landing.a1'],
  ['landing.q2', 'landing.a2'],
  ['landing.q3', 'landing.a3'],
  ['landing.q4', 'landing.a4'],
] as const;

/** One place in each of the first twelve cities, so the list shows how far Pinkilock reaches. */
const CITIES = [...new Set(VENUES.map((v) => v.city))];
const PLACES: Venue[] = CITIES.slice(0, 12).map((c) => VENUES.find((v) => v.city === c)!);

function Section({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section} {...webOnly({ role: 'region' as const, 'aria-label': eyebrow })}>
      <View style={{ gap: space.sm }}>
        <T v="label" c={color.pink}>{eyebrow}</T>
        <T v="display" accessibilityRole="header">{title}</T>
      </View>
      {children}
    </View>
  );
}

/** Splits a list into rows of `n`, so a grid keeps equal columns without percentage maths. */
function rows<X>(list: readonly X[], n: number): X[][] {
  const out: X[][] = [];
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n));
  return out;
}

/** The made-up couple on the cosmic example card: a total out of 36, three of the eight parts, and two numbers. */
const COSMIC_SAMPLE = { score: 26, parts: [['maitri', 4], ['bhakoot', 7], ['nadi', 6]] as [Koota, number][], numbers: [3, 6] };

/** Font size per pixel of window width at which the italic wordmark fills the width. */
const GIANT_PER_WIDTH = 0.24;

export function Landing({ onStart }: { onStart: () => void }) {
  const { width } = useWindowDimensions();
  const ideaCols = width >= 1100 ? 4 : 3;
  // Below this the hero's right column is too narrow for the big headline on three lines.
  const roomy = width >= 1200;
  const ideas = IDEAS.slice(0, ideaCols * 2);
  // The closing wordmark's letter size: "pinkilock" then spans the window from edge to edge.
  const giant = Math.round(width * GIANT_PER_WIDTH);
  // The code opens this same site on a phone; a store link replaces it once the app is listed.
  const siteLink = typeof window !== 'undefined' && window.location ? `${window.location.origin}/` : '';
  const signIn = () => router.push({ pathname: '/account/sign-in', params: { mode: 'sign_in' } });

  return (
    <View style={{ gap: space.x5 * 2 }}>
      <View style={styles.nav} {...webOnly({ role: 'navigation' as const })}>
        {/* The logo sits in the middle, as on every app screen: a side on each hand, equal width. */}
        <View style={styles.navSide}><LanguagePicker /></View>
        <Logo size={22} />
        <View style={[styles.navSide, styles.navRight]}>
          <Button kind="quiet" icon="log-in" label={t('landing.signIn')} onPress={signIn} />
          <Button kind="ghost" label={t('landing.start')} icon="arrow-right" onPress={onStart} />
        </View>
      </View>

      {/* The night sky runs the full width of the window, the skyline edge to edge; the hero's
          two columns sit in the middle of it. */}
      <NightSky moon={styles.moon} wide>
        <View style={[styles.inner, styles.hero]}>
          <View style={styles.heroArt}>
            <Loop name="pinkyLock" />
            <Scribble wide />
          </View>
          <View style={styles.heroWords}>
            <T v="mega" style={roomy ? styles.headline : styles.headlineTight} accessibilityRole="header">{t('welcome.headline')}</T>
            <T v="heading" c={color.textDim}>{t('welcome.sub')}</T>
            <View style={styles.ctaRow}>
              <Button label={t('landing.start')} icon="arrow-right" onPress={onStart} style={{ minWidth: 200 }} />
              <Button kind="quiet" icon="log-in" label={t('welcome.haveAccount')} onPress={signIn} />
            </View>
          </View>
        </View>
      </NightSky>

      <View style={[styles.inner, { gap: space.x5 * 2 }]}>

        <Section eyebrow={t('landing.howEyebrow')} title={t('landing.howTitle')}>
          <View style={styles.cols}>
            <View style={{ flex: 1 }}><Notes /></View>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <T c={color.textDim} style={{ maxWidth: 420 }}>{t('landing.howBody')}</T>
            </View>
          </View>
        </Section>

        <Section eyebrow={t('landing.rulesEyebrow')} title={t('landing.rulesTitle')}>
          <View style={styles.cols}>
            <View style={{ flex: 1.4, gap: space.lg }}>
              {rows(RULES, 2).map((row, r) => (
                <View key={r} style={styles.gridRow}>
                  {row.map(([head, body]) => (
                    <View key={head} style={styles.card}>
                      <T v="heading">{t(head)}</T>
                      <T c={color.textDim}>{t(body)}</T>
                    </View>
                  ))}
                </View>
              ))}
            </View>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <Loop name="padlock" />
            </View>
          </View>
        </Section>

        {/* Doubles (D070, D084): four short lines, centred, then what a duo is in plain words. */}
        <View style={styles.doubles} {...webOnly({ role: 'region' as const, 'aria-label': t('landing.doublesEyebrow') })}>
          <T v="label" c={color.pink} center>{t('landing.doublesEyebrow')}</T>
          <View accessibilityRole="header">
            {(['doublesYou', 'doublesThem', 'doublesPlan'] as const).map((k) => (
              <T key={k} v="mega" center style={roomy ? styles.headline : styles.headlineTight}>{t(`landing.${k}`)}</T>
            ))}
            <T v="mega" center c={color.gold} style={roomy ? styles.headline : styles.headlineTight}>
              {t('landing.doublesLine')}{' '}
              <T v="mega" c={color.gold} style={[roomy ? styles.headline : styles.headlineTight, styles.accent]}>{t('landing.doublesLineAccent')}</T>
            </T>
          </View>
          <T v="hand" c={color.pink} center>{t('landing.doublesNote')}</T>
          <T v="heading" c={color.textDim} center style={{ maxWidth: 640 }}>{t('landing.doublesBody')}</T>
        </View>

        <Section eyebrow={t('landing.ideasEyebrow')} title={t('landing.ideasTitle')}>
          <View style={{ gap: space.lg }}>
            {rows(ideas, ideaCols).map((row, r) => (
              <View key={r} style={styles.gridRow}>
                {row.map((idea) => (
                  <View key={idea.id} style={styles.card}>
                    <T style={styles.emoji} {...webOnly({ 'aria-hidden': true })}>{idea.emoji}</T>
                    <T v="bodyBold">{idea.title}</T>
                    <T v="caption" c={color.textMute}>{t('ticket.minutes', { minutes: idea.minutes })}</T>
                    <T v="caption" c={color.textDim}>{idea.blurb}</T>
                  </View>
                ))}
              </View>
            ))}
            <T v="hand" c={color.pink}>{t('landing.pickThree')}</T>
            {IDEAS.length > ideas.length && <T v="caption" c={color.textMute}>{t('landing.more', { count: IDEAS.length - ideas.length })}</T>}
          </View>
        </Section>

        <Section eyebrow={t('landing.placesEyebrow')} title={t('landing.placesTitle')}>
          <View style={{ gap: space.lg }}>
            <T c={color.textDim} style={{ maxWidth: 560 }}>{t('landing.placesBody')}</T>
            {rows(PLACES, 4).map((row, r) => (
              <View key={r} style={styles.gridRow}>
                {row.map((v) => (
                  <View key={v.id} style={styles.place}>
                    <T v="label" c={color.pink}>{t(`venueKinds.${v.kind}`)}</T>
                    <T v="bodyBold">{v.name}</T>
                    <T v="caption" c={color.textMute}>{t('profile.areaCity', { area: v.area, city: v.city })}</T>
                  </View>
                ))}
                {Array.from({ length: 4 - row.length }, (_, i) => <View key={`gap${i}`} style={{ flex: 1 }} />)}
              </View>
            ))}
            <T v="caption" c={color.textMute}>{t('landing.citiesNow', { cities: CITIES.join(', '), cityCount: CITIES.length, count: VENUES.length })}</T>
          </View>
        </Section>

        {/* Cosmic match (D129), shown off: the Moon-sign score out of 36 and the numerology number, on
            a made-up example card. For fun and tradition; it never changes who you see. */}
        <View style={styles.cosmic} {...webOnly({ role: 'region' as const, 'aria-label': t('cosmic.eyebrow') })}>
          <View style={styles.cosmicWords}>
            <View style={styles.cosmicEyebrow}>
              <Feather name="moon" size={16} color={color.gold} />
              <T v="label" c={color.gold}>{t('cosmic.eyebrow')}</T>
            </View>
            <T v="mega" style={[roomy ? styles.headline : styles.headlineTight, styles.accent]} accessibilityRole="header">{t('cosmic.title')}</T>
            <T v="heading" c={color.textDim}>{t('landing.cosmicBody')}</T>
            {(['cosmicPrivate', 'cosmicNever', 'cosmicDiscover'] as const).map((k) => (
              <View key={k} style={styles.cosmicPoint}>
                <Feather name={k === 'cosmicPrivate' ? 'lock' : k === 'cosmicNever' ? 'shield' : 'compass'} size={18} color={color.gold} />
                <T c={color.text} style={{ flex: 1 }}>{t(`landing.${k}`)}</T>
              </View>
            ))}
          </View>
          <View style={styles.cosmicCard}>
            <View style={styles.cosmicCardTop}>
              <T v="label" c={color.textMute}>{t('landing.cosmicExample')}</T>
              <View style={styles.cosmicPill}><T v="label" c={color.gold}>{t('cosmic.fun')}</T></View>
            </View>
            <T v="title">{t('landing.cosmicYouAnd')}</T>
            <View style={styles.cosmicScore}>
              <T v="mega" c={color.gold}>{COSMIC_SAMPLE.score}</T>
              <T v="heading" c={color.textDim}>{t('landing.cosmicOutOf')}</T>
            </View>
            <T v="bodyBold" c={color.pink}>{t(`cosmic.bands.${scoreBand(COSMIC_SAMPLE.score)}`)}</T>
            {COSMIC_SAMPLE.parts.map(([k, got]) => (
              <View key={k} style={{ gap: space.xs }}>
                <View style={styles.cosmicPartRow}>
                  <T v="caption" c={color.text} style={{ flex: 1 }}>{t(`cosmic.kootas.${k}`)}</T>
                  <T v="caption" c={color.textDim}>{t('landing.cosmicPart', { got, max: KOOTA_MAX[k] })}</T>
                </View>
                <View style={styles.cosmicBar}><View style={[styles.cosmicFill, { width: `${(got / KOOTA_MAX[k]) * 100}%` }]} /></View>
              </View>
            ))}
            <T v="caption" c={color.textDim}>{t('cosmic.numbersLine', { mine: COSMIC_SAMPLE.numbers[0], theirs: COSMIC_SAMPLE.numbers[1] })}</T>
          </View>
        </View>

        <Section eyebrow={t('landing.faqEyebrow')} title={t('landing.faqTitle')}>
          <View style={{ gap: space.x4 }}>
            {rows(FAQ, 2).map((row, r) => (
              <View key={r} style={styles.gridRow}>
                {row.map(([q, a]) => (
                  <View key={q} style={{ flex: 1, gap: space.sm }}>
                    <T v="heading">{t(q)}</T>
                    <T c={color.textDim}>{t(a)}</T>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </Section>

        {/* The close: the ask and a code to open the site on a phone on the left, the big mark on the right. */}
        <View style={styles.final}>
          <View style={styles.finalWords}>
            <T v="mega" style={styles.headline} accessibilityRole="header">{t('landing.finalTitle')}</T>
            <T v="heading" c={color.textDim}>{t('landing.finalBody')}</T>
            <Button label={t('landing.start')} icon="arrow-right" onPress={onStart} style={{ minWidth: 260, alignSelf: 'flex-start' }} />
            {siteLink ? (
              <View style={styles.scan}>
                <QrCode value={siteLink} size={148} label={t('landing.qrSpoken')} />
                <T v="bodyBold" c={color.text} style={{ flex: 1, maxWidth: 260 }}>{t('landing.scan')}</T>
              </View>
            ) : null}
          </View>
          <View style={styles.finalMark} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <LogoMark height={roomy ? 300 : 220} />
          </View>
        </View>

        <View style={styles.footer} {...webOnly({ role: 'contentinfo' as const })}>
          <View style={styles.footerLinks}>
            <Button kind="quiet" label={t('landing.terms')} onPress={() => router.push('/legal/terms')} />
            <Button kind="quiet" label={t('landing.privacy')} onPress={() => router.push('/legal/privacy')} />
            <Button kind="quiet" label={t('landing.safety')} onPress={() => router.push('/safety')} />
          </View>
        </View>
      </View>

      {/* The page ends on the name, edge to edge: the logo's italic wordmark in moonlight gold, so
          big the bottom edge of the window cuts it off. A picture of the name, so screen readers skip it. */}
      <View style={[styles.giant, { height: Math.round(giant * 0.86), marginHorizontal: -gutter, marginTop: -space.x5, marginBottom: -space.lg }]}
        importantForAccessibility="no-hide-descendants" accessibilityElementsHidden {...webOnly({ 'aria-hidden': true })}>
        <T selectable={false} maxFontSizeMultiplier={1}
          style={{ fontFamily: font.displayItalic, fontSize: giant, lineHeight: Math.round(giant * 1.25), marginTop: -Math.round(giant * 0.16), letterSpacing: -giant * 0.045, color: color.gold, textAlign: 'center' }}>
          pinkilock
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: space.md },
  navSide: { flex: 1 },
  navRight: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: space.md },
  // The text columns stop at `wideMax` so lines stay readable; the sky and the skyline do not.
  inner: { width: '100%', maxWidth: wideMax, alignSelf: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.x5, marginTop: -space.x4 },
  moon: { right: undefined, left: '40%', top: 0 },
  heroArt: { flex: 1.1 },
  heroWords: { flex: 1, gap: space.xl },
  headline: { fontSize: 64, lineHeight: 64 },
  headlineTight: { fontSize: 48, lineHeight: 50 },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.lg, marginTop: space.md },
  section: { gap: space.x4 },
  cols: { flexDirection: 'row', gap: space.x5, alignItems: 'stretch' },
  gridRow: { flexDirection: 'row', gap: space.lg },
  card: { flex: 1, gap: space.sm, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, borderRadius: radius.card, padding: space.xl },
  doubles: { gap: space.lg, alignItems: 'center', paddingVertical: space.x4, paddingHorizontal: space.xl, backgroundColor: color.surface, borderWidth: 1, borderColor: color.line, borderRadius: radius.card },
  accent: { fontFamily: font.displayItalic },
  place: { flex: 1, gap: space.xs, borderLeftWidth: 3, borderLeftColor: color.pink, paddingLeft: space.md, paddingVertical: space.sm },
  emoji: { fontSize: 28, lineHeight: 34 },
  cosmic: { flexDirection: 'row', alignItems: 'center', gap: space.x5, padding: space.x4, backgroundColor: color.surface, borderWidth: 1, borderColor: color.goldDeep, borderRadius: radius.card },
  cosmicWords: { flex: 1.2, gap: space.lg },
  cosmicEyebrow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cosmicPoint: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  cosmicCard: { flex: 1, maxWidth: 400, gap: space.md, padding: space.xl, backgroundColor: color.surfaceHi, borderWidth: 1, borderColor: color.line, borderRadius: radius.card },
  cosmicCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  cosmicPill: { borderWidth: 1, borderColor: color.gold, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
  cosmicScore: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  cosmicPartRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  cosmicBar: { height: 6, borderRadius: radius.pill, backgroundColor: color.line, overflow: 'hidden' },
  cosmicFill: { height: 6, borderRadius: radius.pill, backgroundColor: color.gold },
  final: { flexDirection: 'row', alignItems: 'center', gap: space.x5, paddingVertical: space.x4, borderTopWidth: 1, borderTopColor: color.line },
  finalWords: { flex: 1, gap: space.xl, alignItems: 'flex-start' },
  finalMark: { flex: 0.8, alignItems: 'center', justifyContent: 'center' },
  scan: { flexDirection: 'row', alignItems: 'center', gap: space.xl, marginTop: space.lg },
  footer: { alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line, paddingTop: space.md },
  footerLinks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: space.md },
  giant: { overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-start' },
});
