import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons, T, colors, tap, themedStyles } from '@/components/ui';
import type { AnswerFeedback } from '@/lib/evaluator';
import { useLang, useT } from '@/lib/i18n';
import { checkPoints, commonMixUps, type CheckTarget } from '@/lib/selfCheck';
import { useStore } from '@/lib/store';

/** An answer next to the example one, with a checklist of key points the user can correct. */
export function AnswerReview({ answer, target }: { answer: AnswerFeedback; target: CheckTarget }) {
  const t = useT();
  const lang = useLang();
  const { checkPoint } = useStore();
  const points = checkPoints(answer);
  const mixUps = commonMixUps(answer);
  const said = points.filter((p) => p.said).length;

  return (
    <View style={{ gap: 10 }}>
      <View style={styles.box}>
        <T w="black" size={11} color={colors.muted} style={styles.label}>
          {t('SENİN CEVABIN', 'YOUR ANSWER')}
        </T>
        <T w="semibold" size={13} style={{ lineHeight: 19 }}>
          {answer.answer}
        </T>
      </View>
      <View style={[styles.box, { backgroundColor: colors.tintGreen }]}>
        <T w="black" size={11} color={colors.success} style={styles.label}>
          {t('ÖRNEK GÜÇLÜ CEVAP', 'EXAMPLE STRONG ANSWER')}
        </T>
        <T w="semibold" size={13} style={{ lineHeight: 19 }}>
          {answer.ideal}
        </T>
      </View>

      {answer.ai?.wrongClaim && (
        <View style={[styles.box, { backgroundColor: colors.tintOrange }]}>
          <T w="black" size={11} color={colors.onOrange} style={styles.label}>
            {t('YAPAY ZEKÂ: OLASI YANLIŞ', 'AI: POSSIBLE MISTAKE')}
          </T>
          <T w="semibold" size={13} style={{ lineHeight: 19 }}>
            {/* The AI writes its reason in Turkish. */}
            {lang === 'tr' && answer.ai.reason ? answer.ai.reason : t('Cevabında yanlış olabilecek bir ifade var.', 'Your answer has a claim that may be wrong.')}
          </T>
        </View>
      )}

      {points.length > 0 && (
        <View style={styles.box}>
          <View style={styles.head}>
            <T w="black" size={11} color={colors.muted} style={styles.headLabel}>
              {t('CEVABINI KONTROL ET', 'CHECK YOUR ANSWER')}
            </T>
            <T w="black" size={12} color={colors.primary}>
              {said}/{points.length}
            </T>
          </View>
          <T w="semibold" size={12} color={colors.muted} style={styles.hint}>
            {t(
              'Değerlendirme bazı noktaları kaçırabilir ya da yanlış sayabilir. Örnekle karşılaştır, yanlış işaretlere dokunup düzelt.',
              'The grading can miss points or count them by mistake. Compare with the example and tap any mark that is wrong.',
            )}
          </T>
          {points.map((p) => (
            <Pressable
              key={p.label}
              onPress={() => {
                tap();
                checkPoint(target, p.label, !p.said);
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: p.said }}
              aria-checked={p.said}
              accessibilityLabel={p.label}
              style={({ pressed }) => [styles.row, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Ionicons name={p.said ? 'checkbox' : 'square-outline'} size={24} color={p.said ? colors.success : colors.faint} />
              <View style={{ flex: 1 }}>
                <T w="bold" size={14} style={{ lineHeight: 19 }}>
                  {p.label}
                </T>
                <T w="semibold" size={11} color={p.said === p.found ? colors.muted : colors.primary}>
                  {p.said !== p.found
                    ? t('Sen düzelttin', 'You corrected this')
                    : answer.ai
                      ? p.found
                        ? t('Yapay zekâ cevabında buldu', 'The AI found this in your answer')
                        : t('Yapay zekâ cevabında bulamadı', "The AI didn't find this in your answer")
                      : p.found
                        ? t('Uygulama cevabında buldu', 'The app found this in your answer')
                        : t('Uygulama cevabında bulamadı', "The app didn't find this in your answer")}
                </T>
              </View>
            </Pressable>
          ))}
          <T w="semibold" size={11} color={colors.muted} style={{ marginTop: 6, lineHeight: 16 }}>
            {t('Düzeltmelerin puanını ve XP’ni değiştirmez.', "Your corrections don't change your score or XP.")}
          </T>
        </View>
      )}

      {mixUps.length > 0 && (
        <View style={[styles.box, { backgroundColor: colors.tintOrange }]}>
          <T w="black" size={11} color={colors.onOrange} style={styles.label}>
            {t('SIK YAPILAN YANLIŞLAR: DOĞRUSU', 'COMMON MISTAKES: WHAT’S RIGHT')}
          </T>
          {mixUps.map((m) => (
            <View key={m} style={styles.mixUp}>
              <Ionicons name="alert-circle" size={16} color={colors.warn} style={{ marginTop: 2 }} />
              <T w="semibold" size={13} style={{ flex: 1, lineHeight: 19 }}>
                {m}
              </T>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    box: { backgroundColor: colors.bg, borderRadius: 14, padding: 12 },
    label: { letterSpacing: 0.8, marginBottom: 4 },
    head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headLabel: { letterSpacing: 0.8 },
    hint: { lineHeight: 17, marginTop: 4, marginBottom: 4 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 6 },
    mixUp: { flexDirection: 'row', gap: 8, marginTop: 4 },
  }),
);
