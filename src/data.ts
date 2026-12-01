export type Item = { id: string; big: string; name: string; word?: string; emoji?: string; speak: string; lang: 'ar-EG' | 'en-US'; color?: string; count?: number; clip?: string[] };

const ar = (l: string, nm: string, word: string, emoji: string): Item => ({ id: 'ar' + l, big: l, name: nm, word, emoji, speak: `حرف ${nm}. ${word}`, lang: 'ar-EG' });
export const arabic: Item[] = [
  ar('ا', 'ألف', 'أرنب', '🐰'), ar('ب', 'باء', 'بطة', '🦆'), ar('ت', 'تاء', 'تفاحة', '🍎'), ar('ث', 'ثاء', 'ثعلب', '🦊'),
  ar('ج', 'جيم', 'جمل', '🐪'), ar('ح', 'حاء', 'حصان', '🐴'), ar('خ', 'خاء', 'خروف', '🐑'), ar('د', 'دال', 'دجاجة', '🐔'),
  ar('ذ', 'ذال', 'ذرة', '🌽'), ar('ر', 'راء', 'ريشة', '🪶'), ar('ز', 'زاي', 'زرافة', '🦒'), ar('س', 'سين', 'سمكة', '🐟'),
  ar('ش', 'شين', 'شمس', '☀️'), ar('ص', 'صاد', 'صاروخ', '🚀'), ar('ض', 'ضاد', 'ضفدع', '🐸'), ar('ط', 'طاء', 'طائرة', '✈️'),
  ar('ظ', 'ظاء', 'ظرف', '✉️'), ar('ع', 'عين', 'عصفور', '🐦'), ar('غ', 'غين', 'غزال', '🦌'), ar('ف', 'فاء', 'فيل', '🐘'),
  ar('ق', 'قاف', 'قمر', '🌙'), ar('ك', 'كاف', 'كتاب', '📖'), ar('ل', 'لام', 'ليمونة', '🍋'), ar('م', 'ميم', 'موزة', '🍌'),
  ar('ن', 'نون', 'نحلة', '🐝'), ar('هـ', 'هاء', 'هدية', '🎁'), ar('و', 'واو', 'وردة', '🌹'), ar('ي', 'ياء', 'يد', '✋'),
];

const digits = ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠'];
const numNames = ['واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة'];
export const numbers: Item[] = digits.map((d, i) => ({ id: 'n' + (i + 1), big: d, name: numNames[i], emoji: '⭐', count: i + 1, speak: ['واحد','اتنين','تلاتة','أربعة','خمسة','ستّة','سبعة','تمانية','تسعة','عشرة'][i], lang: 'ar-EG' as const }));

const en = (l: string, word: string, emoji: string): Item => ({ id: 'en' + l, big: l, name: l, word, emoji, speak: `${l}. ${l} for ${word}`, lang: 'en-US' });
export const english: Item[] = [
  en('A', 'Apple', '🍎'), en('B', 'Ball', '⚽'), en('C', 'Cat', '🐱'), en('D', 'Dog', '🐶'), en('E', 'Egg', '🥚'), en('F', 'Fish', '🐟'),
  en('G', 'Grapes', '🍇'), en('H', 'Hat', '🎩'), en('I', 'Ice cream', '🍦'), en('J', 'Juice', '🧃'), en('K', 'Kite', '🪁'), en('L', 'Lion', '🦁'),
  en('M', 'Moon', '🌙'), en('N', 'Nest', '🪺'), en('O', 'Orange', '🍊'), en('P', 'Pizza', '🍕'), en('Q', 'Queen', '👑'), en('R', 'Rabbit', '🐰'),
  en('S', 'Sun', '☀️'), en('T', 'Tree', '🌳'), en('U', 'Umbrella', '☂️'), en('V', 'Van', '🚐'), en('W', 'Watch', '⌚'), en('X', 'X-ray', '🩻'),
  en('Y', 'Yacht', '⛵'), en('Z', 'Zebra', '🦓'),
];

const col = (id: string, name: string, color: string): Item => ({ id: 'c' + id, big: '', name, color, speak: name, lang: 'ar-EG' });
export const colors: Item[] = [
  col('r', 'أحمر', '#e53935'), col('b', 'أزرق', '#1e88e5'), col('y', 'أصفر', '#fdd835'), col('g', 'أخضر', '#43a047'),
  col('o', 'برتقالي', '#fb8c00'), col('p', 'بنفسجي', '#8e24aa'), col('k', 'وردي', '#f06292'), col('w', 'بني', '#6d4c41'),
];
export const shapes: Item[] = [
  { id: 's1', big: '●', name: 'دائرة', speak: 'دائرة', lang: 'ar-EG' }, { id: 's2', big: '■', name: 'مربع', speak: 'مربع', lang: 'ar-EG' },
  { id: 's3', big: '▲', name: 'مثلث', speak: 'مثلث', lang: 'ar-EG' }, { id: 's4', big: '★', name: 'نجمة', speak: 'نجمة', lang: 'ar-EG' },
  { id: 's5', big: '♥', name: 'قلب', speak: 'قلب', lang: 'ar-EG' },
];

const p2 = (n: number) => String(n).padStart(2, '0');
arabic.forEach((it, i) => { it.clip = ['ar_l' + p2(i + 1), 'ar_w' + p2(i + 1)]; });
numbers.forEach((it, i) => { it.clip = ['num' + p2(i + 1)]; });
colors.forEach((it, i) => { it.clip = ['col' + p2(i + 1)]; });
shapes.forEach((it, i) => { it.clip = ['shp' + p2(i + 1)]; });
english.forEach((it, i) => { it.clip = ['en_l' + p2(i + 1), 'en_f' + p2(i + 1)]; });
