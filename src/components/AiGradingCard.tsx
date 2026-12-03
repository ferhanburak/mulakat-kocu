import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button, Card, Ionicons, T, colors, themedStyles } from '@/components/ui';
import { requestAiGrades } from '@/lib/aiGrading';
import type { Report } from '@/lib/evaluator';
import { useT } from '@/lib/i18n';
import { useStore } from '@/lib/store';

/** Only fresh reports are graded on their own; older ones need a tap (saves the shared quota). */
const AUTO_MINUTES = 30;

/**
 * AI grading on the report: asks once for consent, then grades fresh reports by itself.
 * Signed-in users only (the Edge Function needs the account). See aiGrading.ts.
 */
export function AiGradingCard({ report }: { report: Report }) {
  const t = useT();
  const { session, aiGrading, setAiGrading, applyAiResult } = useStore();
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const run = async () => {
    if (started.current) return;
    started.current = true;
    setBusy(true);
    const res = await requestAiGrades(report);
    applyAiResult(report.id, res);
    setBusy(false);
    started.current = false;
  };

  // Decided when the card appears, not on every render.
  const [fresh] = useState(() => Date.now() - new Date(report.createdAt).getTime() < AUTO_MINUTES * 60_000);
  const auto = session?.mode === 'user' && aiGrading === true && report.aiStatus === undefined && fresh;
  useEffect(() => {
    if (auto) void run();
  }, [auto]); // eslint-disable-line react-hooks/exhaustive-deps

  if (session?.mode !== 'user' || aiGrading === false) return null;

  if (aiGrading === undefined)
    return (
      <Card style={{ marginBottom: 14 }}>
        <Head icon="sparkles" title={t('Yapay zekâyla değerlendirilsin mi?', 'Grade it with AI?')} />
        <T w="semibold" size={13} style={styles.text}>
          {t(
            'Yapay zekâ cevaplarını anlamına göre okur; farklı söylediğin doğru noktaları ve yanlış bilgileri daha iyi yakalar. Puanın birkaç saniye içinde güncellenir, XP değişmez.',
            'AI reads your answers for their meaning, so it better catches right points said differently and wrong claims. Your score updates in a few seconds; XP stays the same.',
          )}
        </T>
        <T w="semibold" size={12} color={colors.muted} style={styles.text}>
          {t(
            'Cevapların bunun için yapay zekâ servisine (Cloudflare, gerekirse Google) gönderilir. Cevaplarına isim, telefon gibi kişisel bilgi yazma. Bu ayarı Profil’den değiştirebilirsin.',
            'For this, your answers are sent to an AI service (Cloudflare, or Google if needed). Don’t put personal details such as your name or phone number in them. You can change this in Profile.',
          )}
        </T>
        <View style={styles.buttons}>
          <Button title={t('HAYIR', 'NO')} variant="outline" onPress={() => setAiGrading(false)} style={{ flex: 1 }} />
          <Button
            title={t('DEĞERLENDİR', 'GRADE IT')}
            icon="sparkles"
            onPress={() => {
              setAiGrading(true);
              void run();
            }}
            style={{ flex: 1.4 }}
          />
        </View>
      </Card>
    );

  if (busy)
    return (
      <Card style={[styles.row, { marginBottom: 14 }]}>
        <ActivityIndicator color={colors.primary} />
        <T w="bold" size={14} style={{ flex: 1 }}>
          {t('Yapay zekâ cevaplarını değerlendiriyor…', 'AI is grading your answers…')}
        </T>
      </Card>
    );

  if (report.aiStatus === 'done')
    return (
      <Card style={{ marginBottom: 14 }}>
        <Head icon="sparkles" title={t('Yapay zekâ değerlendirdi', 'Graded with AI')} />
        <T w="semibold" size={13} color={colors.muted} style={styles.text}>
          {t(
            'İçerik puanı ve işaretli noktalar yapay zekânın okumasına göre. Yapay zekâ da yanılabilir; soruların altından kontrol edebilirsin.',
            'The content score and the marked points follow the AI’s reading. AI can be wrong too; you can check under each question.',
          )}
        </T>
      </Card>
    );

  return (
    <Card style={{ marginBottom: 14 }}>
      <Head icon="cloud-offline" title={t('Puanlar uygulamanın kurallarıyla', 'Scored with the app’s rules')} />
      <T w="semibold" size={13} color={colors.muted} style={styles.text}>
        {report.aiStatus === 'limit'
          ? t('Bugünkü yapay zekâ değerlendirme hakkın doldu. Yarın yine kullanabilirsin.', 'You’ve used today’s AI grading. You can use it again tomorrow.')
          : report.aiStatus === 'unavailable'
            ? t('Yapay zekâ şu an değerlendiremedi (bağlantı ya da günlük kapasite).', 'AI couldn’t grade this right now (connection or daily capacity).')
            : t('Bu rapor yapay zekâyla değerlendirilmedi.', 'This report wasn’t graded with AI.')}
      </T>
      {report.aiStatus !== 'limit' && (
        <Button title={t('YAPAY ZEKÂYLA DEĞERLENDİR', 'GRADE WITH AI')} icon="sparkles" variant="outline" onPress={() => void run()} style={{ marginTop: 10 }} />
      )}
    </Card>
  );
}

function Head({ icon, title }: { icon: 'sparkles' | 'cloud-offline'; title: string }) {
  return (
    <View style={styles.row}>
      <View style={styles.icon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <T w="black" size={16} style={{ flex: 1 }}>
        {title}
      </T>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary + '1A' },
    text: { lineHeight: 19, marginTop: 8 },
    buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  }),
);
