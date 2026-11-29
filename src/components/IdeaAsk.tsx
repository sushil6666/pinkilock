/**
 * An idea someone is up for, on their card (Discover and their profile). The one-line description
 * is always shown; tapping the row asks them to it; the arrow on the right opens what it actually
 * is (what you do, where, the cost and why it works), as IdeaChip does when you pick ideas.
 */
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { MicroDateIdea } from '../domain/types';
import { t } from '../i18n';
import { aria } from '../lib/web';
import { color, radius, space } from '../theme/tokens';
import { IdeaDetails, ideaParts } from './IdeaChip';
import { Tag } from './ui/Chip';
import { T } from './ui/T';

interface Props {
  idea: MicroDateIdea;
  /** Spoken name of the row ("Ask Tara to Hot takes, 10 min"). */
  label: string;
  /** We are both up for it. */
  shared?: boolean;
  /** Asking is not possible right now (an invite is already live). */
  disabled?: boolean;
  onAsk: () => void;
}

export function IdeaAsk({ idea, label, shared, disabled, onAsk }: Props) {
  const [open, setOpen] = useState(false);
  const hasMore = ideaParts(idea).length > 0;
  return (
    <View style={[styles.box, open && { borderColor: color.pink }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}. ${idea.blurb}`}
          disabled={disabled}
          onPress={onAsk}
          style={({ pressed }) => [styles.main, pressed && { backgroundColor: color.surfaceHi }]}
        >
          <T style={styles.emoji} maxFontSizeMultiplier={1}>{idea.emoji}</T>
          <View style={styles.words}>
            <View style={styles.titleLine}>
              <T v="bodyBold" style={{ flexShrink: 1 }}>{idea.title}</T>
              {shared ? <Tag label={t('profile.youToo')} tone={color.gold} /> : null}
            </View>
            <T v="caption" c={color.textDim}>{t('onboarding.ideaSub', { minutes: idea.minutes, blurb: idea.blurb })}</T>
          </View>
        </Pressable>
        {hasMore ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(open ? 'ideaInfo.less' : 'ideaInfo.more', { title: idea.title })}
            accessibilityState={{ expanded: open }}
            {...aria({ expanded: open })}
            hitSlop={8}
            onPress={() => setOpen((o) => !o)}
            style={styles.arrow}
          >
            <Feather name={open ? 'chevron-up' : 'chevron-down'} size={20} color={color.text} />
          </Pressable>
        ) : null}
      </View>
      {open ? <IdeaDetails idea={idea} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderColor: color.line, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'stretch' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.md, paddingVertical: space.sm, minHeight: 56 },
  emoji: { fontSize: 22, lineHeight: 28 },
  words: { flex: 1, gap: 2 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  arrow: { width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
});
