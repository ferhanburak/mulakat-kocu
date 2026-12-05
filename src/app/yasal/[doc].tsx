import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card, Ionicons, T, colors, goBack, themedStyles } from '@/components/ui';
import { LEGAL, type LegalDoc } from '@/data/legal';
import { useLang } from '@/lib/i18n';
import { parseMarkdown, type Span } from '@/lib/markdown';

const DOCS: Record<string, LegalDoc> = { 'kullanim-sartlari': 'terms', gizlilik: 'privacy' };

/** Spans inside a parent text: bold ones stand out in the text colour. */
function Inline({ parts }: { parts: Span[] }) {
  return parts.map((s, i) => (
    <T key={i} w={s.bold ? 'extrabold' : 'semibold'} size={14} color={s.bold ? colors.text : colors.muted} style={s.italic ? { fontStyle: 'italic' } : undefined}>
      {s.text}
    </T>
  ));
}

/** Terms of Use or Privacy Policy, in the app's language. Reachable without an account. */
export default function LegalScreen() {
  const insets = useSafeAreaInsets();
  const lang = useLang();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const key = DOCS[doc] ?? 'terms';
  const blocks = useMemo(() => parseMarkdown(LEGAL[key][lang]), [key, lang]);
  const title = blocks[0]?.kind === 'title' ? blocks[0].spans.map((s) => s.text).join('') : '';
  const body = blocks[0]?.kind === 'title' ? blocks.slice(1) : blocks;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => goBack('/hosgeldin')} hitSlop={12} accessibilityRole="button" accessibilityLabel={lang === 'en' ? 'Back' : 'Geri'}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <T w="black" size={18} style={{ flex: 1 }} numberOfLines={2}>
          {title}
        </T>
      </View>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 32 }]}>
        {body.map((b, i) => {
          switch (b.kind) {
            case 'heading':
              return (
                <T key={i} w="black" size={16} style={styles.heading}>
                  {b.spans.map((s) => s.text).join('')}
                </T>
              );
            case 'quote':
              return (
                <Card key={i} style={styles.block}>
                  <T size={14} color={colors.muted} style={styles.text}>
                    <Inline parts={b.spans} />
                  </T>
                </Card>
              );
            case 'list':
              return (
                <View key={i} style={styles.block}>
                  {b.items.map((item, k) => (
                    <View key={k} style={styles.item}>
                      <T w="extrabold" size={14} color={colors.primary} style={styles.text}>
                        {b.ordered ? `${k + 1}.` : '•'}
                      </T>
                      <T size={14} color={colors.muted} style={[styles.text, { flex: 1 }]}>
                        <Inline parts={item} />
                      </T>
                    </View>
                  ))}
                </View>
              );
            case 'table':
              // Narrow screens: each row as a card, with the column names as labels.
              return (
                <View key={i} style={styles.block}>
                  {b.rows.map((row, k) => (
                    <Card key={k} style={styles.row}>
                      {row.map((cell, c) => (
                        <View key={c} style={c > 0 ? { marginTop: 6 } : undefined}>
                          <T w="extrabold" size={12} color={colors.faint}>
                            {(b.header[c] ?? []).map((s) => s.text).join('')}
                          </T>
                          <T size={14} color={colors.muted} style={styles.text}>
                            <Inline parts={cell} />
                          </T>
                        </View>
                      ))}
                    </Card>
                  ))}
                </View>
              );
            default:
              return (
                <T key={i} size={14} color={colors.muted} style={[styles.text, styles.block]}>
                  <Inline parts={b.spans} />
                </T>
              );
          }
        })}
      </ScrollView>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
    body: { paddingHorizontal: 20, paddingTop: 16 },
    heading: { marginTop: 18, marginBottom: 8 },
    block: { marginBottom: 12 },
    text: { lineHeight: 21 },
    item: { flexDirection: 'row', gap: 8, marginBottom: 6 },
    row: { marginBottom: 8, padding: 12 },
  }),
);
