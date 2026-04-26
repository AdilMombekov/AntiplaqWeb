export interface StylometryResult {
  yuleK: number;           // Yule's K — лексическое разнообразие
  hapaxRatio: number;      // Доля слов встречающихся 1 раз
  avgSentenceLen: number;  // Средняя длина предложения (слов)
  styleShiftDetected: boolean; // Высокая дисперсия → смена стиля
}

export function analyzeStylometry(text: string): StylometryResult {
  if (!text || text.trim().length < 50) {
    return { yuleK: 0, hapaxRatio: 0, avgSentenceLen: 0, styleShiftDetected: false };
  }

  const words = text
    .toLowerCase()
    .split(/[\s\n\r\t]+/)
    .map(w => w.replace(/[^a-zа-яёA-ZА-ЯЁ]/g, ''))
    .filter(w => w.length > 1);

  if (words.length === 0) return { yuleK: 0, hapaxRatio: 0, avgSentenceLen: 0, styleShiftDetected: false };

  // Frequency map
  const freq = new Map<string, number>();
  for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);

  // Yule's K = 10^4 * (Σ V_m * m^2 - N) / N^2
  // where V_m = count of words appearing exactly m times, N = total words
  const N = words.length;
  const vmMap = new Map<number, number>();
  for (const cnt of freq.values()) vmMap.set(cnt, (vmMap.get(cnt) ?? 0) + 1);

  let sum = 0;
  for (const [m, vm] of vmMap) sum += vm * m * m;
  const yuleK = parseFloat((10000 * (sum - N) / (N * N)).toFixed(2));

  // Hapax legomena ratio
  const hapax = vmMap.get(1) ?? 0;
  const hapaxRatio = parseFloat((hapax / freq.size).toFixed(4));

  // Avg sentence length
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 5);
  const sentLens = sentences.map(s =>
    s.trim().split(/\s+/).filter(w => /[a-zA-ZА-ЯЁа-яё]/.test(w)).length
  ).filter(l => l > 0);

  const avgSentenceLen = sentLens.length > 0
    ? parseFloat((sentLens.reduce((a, b) => a + b, 0) / sentLens.length).toFixed(1))
    : 0;

  // Style shift: high std deviation in sentence lengths
  let styleShiftDetected = false;
  if (sentLens.length >= 5) {
    const mean = sentLens.reduce((a, b) => a + b, 0) / sentLens.length;
    const variance = sentLens.reduce((s, l) => s + (l - mean) ** 2, 0) / sentLens.length;
    styleShiftDetected = Math.sqrt(variance) > mean * 0.6;
  }

  return { yuleK, hapaxRatio, avgSentenceLen, styleShiftDetected };
}
