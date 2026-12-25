// YDS çalışma modülleri. Soru bankası API'si hazır olana kadar içerik burada tutulur.
// Tüm sorular ve metinler özgün olarak yazılmıştır; ÖSYM sorusu değildir.
import { SAMPLE_QUESTIONS, type OptionLetter, type SampleQuestion } from './sample-questions';
import { CEVIRI_EN_TR, CEVIRI_TR_EN } from './questions/ceviri';
import { CLOZE } from './questions/cloze';
import { CUMLE } from './questions/cumle';
import { GRAMER } from './questions/gramer';
import { OKUMA } from './questions/okuma';
import { parseQuestions } from './questions/parse';

export const SET_SIZE = 10;

export interface StudyModule {
  /** URL'de kullanılır: /pratik/<slug> */
  slug: string;
  title: string;
  icon: string;
  description: string;
  /** İlk set tanışma seti, sonrakiler 10'ar soruluktur. */
  sets: SampleQuestion[][];
}

export function questionCount(m: StudyModule): number {
  return m.sets.reduce((n, set) => n + set.length, 0);
}

function chunk<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}

/** Her sette iki çeviri yönünden de 5'er soru olur. */
function translationSets(): SampleQuestion[][] {
  const half = SET_SIZE / 2;
  const enTr = chunk(parseQuestions('ceviri-en', CEVIRI_EN_TR, 'untyped', 'İngilizce → Türkçe'), half);
  const trEn = chunk(parseQuestions('ceviri-tr', CEVIRI_TR_EN, 'untyped', 'Türkçe → İngilizce'), half);
  return enTr.map((part, i) => [...part, ...trEn[i]]);
}

/** Kısa yazım: seçenekler A–E sırasıyla verilir. */
function q(
  id: string,
  typeLabel: string,
  body: string,
  [A, B, C, D, E]: [string, string, string, string, string],
  correct: OptionLetter,
  explanation: string,
  passage?: string,
): SampleQuestion {
  return { id, typeLabel, body, options: { A, B, C, D, E }, correct, explanation, ...(passage && { passage }) };
}

const SLEEP_PASSAGE =
  'Sleep is essential for both physical and mental health. (1)---- we sleep, the brain processes the information it has gathered during the day and strengthens important memories. People who are regularly deprived (2)---- sleep often find it difficult to concentrate and tend to make poor decisions. In recent years, the widespread use of smartphones at night (3)---- sleeping problems among teenagers. Experts therefore recommend that screens (4)---- at least one hour before bedtime. (5)----, keeping a regular sleep schedule, even at weekends, can improve sleep (6)---- considerably.';

const TREES_PASSAGE =
  'Trees in cities do far more than make streets look attractive. By providing shade and releasing water vapour, they can lower the temperature of their surroundings by several degrees on hot summer days. They also absorb rainwater, which reduces the pressure on drainage systems during heavy storms. Yet trees are not distributed equally: in many cities, wealthier districts have considerably more trees than poorer ones. As a result, residents of low-income neighbourhoods are often more exposed to extreme heat. Some city councils have begun to address this problem by giving priority to these areas in their planting programmes.';

const PLACEBO_PASSAGE =
  'The placebo effect occurs when patients feel better after receiving a treatment that contains no active ingredient, such as a sugar pill. For a long time, it was assumed that the effect depended entirely on deception; that is, patients had to believe they were taking a real drug. However, several recent studies have challenged this view. In these studies, some patients reported improvement even though they had been openly told that their pills were placebos. Researchers think that the ritual of taking medicine and the attention of caring staff may play a role. Still, they warn that placebos mainly influence symptoms such as pain and tiredness, and cannot cure diseases like cancer.';

export const STUDY_MODULES: StudyModule[] = [
  {
    slug: 'gramer',
    title: 'Gramer',
    icon: '🧩',
    description: 'Zamanlar, koşul cümleleri, devrik yapı, kısaltmalar ve ilgi cümlecikleri.',
    sets: [
      [
        q('g1', 'Koşul cümlesi', 'If the government ---- the warnings seriously, the economic crisis could have been avoided.',
          ['takes', 'had taken', 'would take', 'has taken', 'is taking'], 'B',
          'Ana cümledeki "could have been avoided" geçmişte gerçekleşmemiş bir durumu anlatır (3. tip koşul). If cümlesinde past perfect gerekir: "had taken".'),
        q('g2', 'Sıfat cümleciği kısaltması', 'The manuscript, ---- in the 12th century, is now on display at the national museum.',
          ['writing', 'to write', 'having written', 'written', 'wrote'], 'D',
          'Cümle "which was written" yapısının kısaltmasıdır. El yazması yazma eylemini yapmaz, yazılır; bu yüzden edilgen anlam veren V3 "written" kullanılır.'),
        q('g3', 'Devrik yapı', 'Not only ---- the cost of production, but it also improved the quality of the final product.',
          ['the new method reduced', 'the new method did reduce', 'has the new method reduce', 'reducing the new method', 'did the new method reduce'], 'E',
          '"Not only" cümle başına gelince devrik yapı gerekir: yardımcı fiil + özne + yalın fiil. Geçmiş zaman için "did the new method reduce" doğrudur.'),
        q('g4', 'Gerund / Infinitive', 'The patient denied ---- any medication before the operation.',
          ['to take', 'take', 'having taken', 'to have taken', 'been taken'], 'C',
          '"deny" fiilinden sonra gerund (-ing) gelir. Eylem inkârdan önce gerçekleştiği için "having taken" kullanılır.'),
        q('g5', 'Modal', 'The ancient city ---- by a massive earthquake, although there is no conclusive evidence for this.',
          ['may have been destroyed', 'should be destroyed', 'can destroy', 'had to destroy', 'will have destroyed'], 'A',
          '"no conclusive evidence" kesin olmayan bir tahmine işaret eder. Geçmişe yönelik olasılık ve edilgen anlam: "may have been destroyed".'),
        q('g6', 'İlgi cümleciği', 'The region ---- the expedition was carried out is known for its extremely harsh climate.',
          ['which', 'whose', 'whom', 'where', 'what'], 'D',
          'Boşluktan sonraki cümle öznesi ve fiiliyle tamdır, eksik olan yer bilgisidir. Yer bildiren "region" için "where" (= in which) gerekir.'),
      ],
      ...chunk(parseQuestions('gramer', GRAMER, 'full'), SET_SIZE),
    ],
  },
  {
    slug: 'cloze-test',
    title: 'Cloze Test',
    icon: '📝',
    description: 'Paragraf içinde bağlaç, edat, zaman ve kelime boşlukları.',
    sets: [
      [
        q('c1', 'Cloze · Bağlaç', '(1) numaralı boşluğa uygun ifadeyi seçin.',
          ['Unless', 'Although', 'While', 'Until', 'In case'], 'C',
          'Uyku ile beynin bilgi işlemesi aynı anda gerçekleşir. Eş zamanlılık için "While" (-iken) gerekir.', SLEEP_PASSAGE),
        q('c2', 'Cloze · Edat', '(2) numaralı boşluğa uygun ifadeyi seçin.',
          ['of', 'with', 'for', 'at', 'on'], 'A',
          '"be deprived of" = -den yoksun kalmak. Bu yapı "of" edatıyla kullanılır.', SLEEP_PASSAGE),
        q('c3', 'Cloze · Zaman', '(3) numaralı boşluğa uygun ifadeyi seçin.',
          ['will increase', 'had been increased', 'is increased', 'has increased', 'to increase'], 'D',
          '"In recent years" geçmişte başlayıp bugüne uzanan bir süreyi anlatır ve present perfect ister. Özne "use" tekil olduğu için "has increased".', SLEEP_PASSAGE),
        q('c4', 'Cloze · Subjunctive', '(4) numaralı boşluğa uygun ifadeyi seçin.',
          ['to switch off', 'be switched off', 'are switching off', 'having switched off', 'switches off'], 'B',
          '"recommend that + özne + yalın fiil" yapısı gerekir. Ekranlar kapatılır (edilgen): "be switched off".', SLEEP_PASSAGE),
        q('c5', 'Cloze · Geçiş ifadesi', '(5) numaralı boşluğa uygun ifadeyi seçin.',
          ['In contrast', 'Otherwise', 'As a result', 'Nevertheless', 'In addition'], 'E',
          'Önceki öneriye ikinci bir öneri ekleniyor. Ekleme anlamını "In addition" (ayrıca) verir.', SLEEP_PASSAGE),
        q('c6', 'Cloze · Kelime', '(6) numaralı boşluğa uygun ifadeyi seçin.',
          ['shortage', 'absence', 'damage', 'quality', 'conflict'], 'D',
          'Düzenli uyku saatlerinin iyileştirebileceği (improve) şey uyku kalitesidir: "sleep quality".', SLEEP_PASSAGE),
      ],
      ...chunk(parseQuestions('cloze', CLOZE, 'cloze', 'Cloze'), SET_SIZE),
    ],
  },
  {
    slug: 'cumle-tamamlama',
    title: 'Cümle Tamamlama',
    icon: '🔗',
    description: 'Yarım verilen cümleyi anlam ve dil bilgisi açısından tamamla.',
    sets: [
      [
        q('t1', 'Cümle tamamlama', 'Although solar panels have become considerably cheaper over the last decade, ----.',
          ['they are now within reach of most families', 'many households still cannot afford the initial installation cost', 'their price has dropped sharply in this period', 'more and more people prefer to install them', 'they have become popular thanks to lower prices'], 'B',
          '"Although" zıtlık ister: paneller ucuzladı ↔ birçok hane ilk kurulum maliyetini hâlâ karşılayamıyor. Diğer seçenekler ucuzlamayla aynı yöndedir.'),
        q('t2', 'Cümle tamamlama', '----, the museum had to extend its opening hours.',
          ['Unless the exhibition attracts more visitors', 'Even though very few people were interested in the exhibition', 'As long as the tickets are sold online', 'Since the exhibition drew far more visitors than expected', 'Before the exhibition will have been opened'], 'D',
          'Açılış saatlerinin uzatılmasının nedeni aranıyor. Beklenenden çok ziyaretçi gelmesi hem anlamca hem zamanca (past) uyumludur.'),
        q('t3', 'Cümle tamamlama', 'The more people rely on digital maps, ----.',
          ['the less they use their natural sense of direction', 'they are losing their sense of direction', 'so that paper maps are rarely printed', 'the most useful application is navigation', 'as they travel to unfamiliar cities'], 'A',
          '"The more ..., the less ..." paralel karşılaştırma yapısıdır (ne kadar çok ..., o kadar az ...). İkinci bölüm de "the + karşılaştırma" ile başlamalıdır.'),
        q('t4', 'Cümle tamamlama', 'Antibiotics should be taken only when prescribed by a doctor; otherwise, ----.',
          ['they are among the most effective drugs', 'doctors have prescribed them for decades', 'patients recover more quickly thanks to them', 'they were first used in the twentieth century', 'bacteria may develop resistance to them'], 'E',
          '"otherwise" (aksi takdirde) uyulmadığında doğacak olumsuz sonucu bildirir: bakterilerin direnç geliştirmesi.'),
        q('t5', 'Cümle tamamlama', '---- so that patients in remote areas can consult specialists without travelling long distances.',
          ['The specialists had refused to work in rural areas', 'Travelling to big cities has become more expensive', 'The hospital has launched an online consultation service', 'Many patients complained about long waiting times', 'The number of doctors in the region was declining'], 'C',
          '"so that" amaç bildirir. Uzaktaki hastaların uzmana ulaşması amacıyla yapılan eylem, çevrim içi danışma hizmetinin başlatılmasıdır.'),
        q('t6', 'Cümle tamamlama', 'By the time the rescue team reached the village, ----.',
          ['the flood will have destroyed several houses', 'most of the residents had already been evacuated', 'the villagers have been waiting for help for days', 'heavy rain is expected to continue', 'people are being taken to safer areas'], 'B',
          '"By the time + past simple" ana cümlede past perfect ister: ekip vardığında sakinlerin çoğu çoktan tahliye edilmişti.'),
      ],
      ...chunk(parseQuestions('cumle', CUMLE, 'untyped', 'Cümle tamamlama'), SET_SIZE),
    ],
  },
  {
    slug: 'ceviri',
    title: 'Çeviri',
    icon: '🌍',
    description: 'İngilizceden Türkçeye ve Türkçeden İngilizceye en yakın çeviri.',
    sets: [
      [
        q('v1', 'İngilizce → Türkçe', 'Although early diagnosis increases the chance of successful treatment, many patients ignore the first symptoms.',
          ['Erken tanı başarılı tedavi şansını artırdığı için pek çok hasta ilk belirtileri önemser.', 'Pek çok hasta ilk belirtileri göz ardı ettiğinden başarılı tedavi şansı azalmaktadır.', 'Erken tanı başarılı tedavi şansını artırsa da pek çok hasta ilk belirtileri göz ardı eder.', 'İlk belirtiler göz ardı edilmezse erken tanı ve başarılı tedavi şansı artar.', 'Erken tanı, ilk belirtileri göz ardı eden hastalarda bile tedavinin başarılı olmasını sağlar.'], 'C',
          '"Although" = -sa da / -e rağmen. Zıtlığı ve "ignore the first symptoms" (ilk belirtileri göz ardı etmek) ifadesini doğru aktaran yalnızca C\'dir.'),
        q('v2', 'İngilizce → Türkçe', 'The report suggests that air pollution may be responsible for more deaths than previously thought.',
          ['Rapor, hava kirliliğinin daha önce düşünülenden daha fazla ölüme yol açıyor olabileceğini öne sürüyor.', 'Rapor, hava kirliliğinin düşünülenden daha fazla ölüme yol açtığını kesin olarak kanıtlıyor.', 'Rapora göre hava kirliliği daha önce düşünüldüğü kadar çok ölüme yol açmıyor olabilir.', 'Rapor, artan ölümlerden hava kirliliğinin sorumlu olduğunun önceden de düşünüldüğünü belirtiyor.', 'Hava kirliliğinden kaynaklanan ölümlerin önlenebileceği raporda öne sürülüyor.'], 'A',
          '"suggests" = öne sürüyor, "may be" = olabilir, "than previously thought" = daha önce düşünülenden. B kesinlik kattığı, C anlamı tersine çevirdiği için yanlıştır.'),
        q('v3', 'İngilizce → Türkçe', 'It was not until the 19th century that the importance of hygiene in hospitals was fully understood.',
          ['19. yüzyıla kadar hastanelerde hijyene büyük önem verildi.', 'Hastanelerde hijyenin önemi 19. yüzyılda bile tam olarak anlaşılamamıştı.', '19. yüzyılda hastaneler hijyenin önemini anlayan ilk kurumlar oldu.', 'Hijyenin önemi 19. yüzyıldan önce hastanelerde tam olarak anlaşılmıştı.', 'Hastanelerde hijyenin önemi ancak 19. yüzyılda tam olarak anlaşıldı.'], 'E',
          '"It was not until ... that" = ancak ...de. Eylem o tarihte gerçekleşmiştir; cümle Türkçeye olumlu aktarılır.'),
        q('v4', 'Türkçe → İngilizce', 'Uzmanlar, çocukların ekran başında geçirdiği sürenin sınırlandırılması gerektiğini vurguluyor.',
          ['Experts emphasize that children should limit the time their parents spend in front of screens.', 'Experts emphasize that the time children spend in front of screens should be limited.', 'According to experts, children who spend limited time in front of screens are more successful.', 'Experts have limited the time that children spend in front of screens.', 'It is emphasized that experts should spend time with children instead of screens.'], 'B',
          '"sınırlandırılması gerektiğini" edilgen bir gereklilik bildirir: "should be limited". Özne "the time children spend" (çocukların geçirdiği süre) olmalıdır.'),
        q('v5', 'Türkçe → İngilizce', 'Bu ilaç, yan etkileri tam olarak araştırılmadan piyasaya sürülmüştür.',
          ['This drug was put on the market after its side effects had been fully investigated.', 'This drug was withdrawn from the market because its side effects had not been fully investigated.', 'The side effects of this drug will be fully investigated before it is put on the market.', 'This drug was put on the market before its side effects had been fully investigated.', 'Unless its side effects are fully investigated, this drug cannot be put on the market.'], 'D',
          '"araştırılmadan" = before ... had been investigated. İlaç piyasaya sürülmüştür (was put on the market), araştırma ise tamamlanmamıştır.'),
        q('v6', 'Türkçe → İngilizce', 'Şehirler büyüdükçe temiz su kaynaklarına olan ihtiyaç da artmaktadır.',
          ['As cities grow, the need for clean water resources also increases.', 'Cities grow only when clean water resources increase.', 'Although cities are growing, the need for clean water resources is not increasing.', 'Because the need for clean water resources is increasing, cities cannot grow.', 'Cities that need clean water resources grow faster than others.'], 'A',
          '"-dıkça" birlikte ilerleyen iki değişimi anlatır ve "as" ile karşılanır: "As cities grow, ... also increases."'),
      ],
      ...translationSets(),
    ],
  },
  {
    slug: 'okuma',
    title: 'Okuma Parçası',
    icon: '📖',
    description: 'Kısa akademik metinler: ayrıntı, kelime ve ana fikir soruları.',
    sets: [
      [
        q('r1', 'Okuma · Ayrıntı', 'According to the passage, trees help to cool cities by ----.',
          ['absorbing the noise of heavy traffic', 'providing shade and releasing water vapour', 'reducing the number of heavy storms', 'making streets look more attractive', 'increasing the capacity of drainage systems'], 'B',
          'İkinci cümlede açıkça belirtiliyor: "By providing shade and releasing water vapour, they can lower the temperature".', TREES_PASSAGE),
        q('r2', 'Okuma · Ayrıntı', 'It is stated in the passage that people living in low-income neighbourhoods ----.',
          ['prefer to live in areas without trees', 'are responsible for planting their own trees', 'pay more for drainage systems', 'are often more affected by extreme heat', 'have moved to wealthier districts'], 'D',
          'Metinde "residents of low-income neighbourhoods are often more exposed to extreme heat" deniyor. "exposed to" ile "affected by" burada aynı durumu anlatır.', TREES_PASSAGE),
        q('r3', 'Okuma · Kelime', 'The word "address" in the last sentence is closest in meaning to ----.',
          ['deal with', 'ignore', 'cause', 'describe', 'postpone'], 'A',
          '"address a problem" = bir sorunu ele almak, çözmeye çalışmak. Belediyelerin öncelikli ağaç dikmesi bir çözüm çabasıdır: "deal with".', TREES_PASSAGE),
        q('r4', 'Okuma · Ayrıntı', 'Recent studies mentioned in the passage show that ----.',
          ['placebos contain a small amount of active ingredient', 'patients must be deceived for placebos to work', 'some patients may benefit even when they know they are taking a placebo', 'real drugs are less effective than sugar pills', 'caring staff should not give placebos to patients'], 'C',
          'Bazı hastalar, haplarının plasebo olduğu açıkça söylendiği hâlde ("openly told") iyileşme bildirmiştir. Bu, aldatmanın şart olduğu görüşünü sarsar.', PLACEBO_PASSAGE),
        q('r5', 'Okuma · Ayrıntı', 'Researchers warn that placebos ----.',
          ['cause pain and tiredness in most patients', 'should replace expensive medicines', 'work only in hospitals', 'are more dangerous than real drugs', 'are not capable of curing diseases such as cancer'], 'E',
          'Son cümlede plaseboların ağrı ve yorgunluk gibi belirtileri etkilediği, ancak "cannot cure diseases like cancer" olduğu belirtiliyor.', PLACEBO_PASSAGE),
        q('r6', 'Okuma · Ana fikir', 'What is the passage mainly about?',
          ['How the placebo effect may work and what its limits are', 'Why patients refuse to take real drugs', 'The history of sugar pills in medicine', 'New treatments developed for cancer', 'The training of hospital staff'], 'A',
          'Metin plasebo etkisini tanımlar, nasıl işleyebileceğini tartışır ve sınırlarını belirtir. Diğer seçenekler metinde ya hiç geçmez ya da yalnızca ayrıntıdır.', PLACEBO_PASSAGE),
      ],
      ...chunk(parseQuestions('okuma', OKUMA, 'full', 'Okuma'), SET_SIZE),
    ],
  },
];

/** Bugün ekranındaki kısa karışık set */
export const MIXED_MODULE: StudyModule = {
  slug: 'karisik',
  title: 'Karışık Set',
  icon: '✏️',
  description: 'Kelime, gramer ve bağlaçtan kısa bir ısınma.',
  sets: [SAMPLE_QUESTIONS],
};

export function findStudyModule(slug: string | undefined): StudyModule | undefined {
  return [MIXED_MODULE, ...STUDY_MODULES].find((m) => m.slug === slug);
}
