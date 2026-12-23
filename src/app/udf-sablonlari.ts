import type { ArabuluculukDosyasi, ArabuluculukSonucu } from '../app.models';

export const udfBelgeleri = [
  { tur: 'anlasma', ad: 'Son Tutanak · Anlaşma', sonuc: 'Anlaşma', dosyaAdi: 'Son Tutanak - Anlasma' },
  { tur: 'anlasamama', ad: 'Son Tutanak · Anlaşamama', sonuc: 'Anlaşamama', dosyaAdi: 'Son Tutanak - Anlasamama' },
  { tur: 'vazgecme', ad: 'Son Tutanak · Vazgeçme', sonuc: 'Vazgeçme', dosyaAdi: 'Son Tutanak - Vazgecme' },
  { tur: 'belge', ad: 'Anlaşma Belgesi', sonuc: 'Anlaşma', dosyaAdi: 'Anlasma Belgesi' }
] as const;

export type UdfTur = typeof udfBelgeleri[number]['tur'];
export interface UdfSablonDeposu {
  oku(tur: UdfTur): Promise<string | null>;
  kaydet(tur: UdfTur, metin: string | null): Promise<void>;
  indir(xml: string, ad: string): void;
}

export function udfBelgesi(tur: UdfTur) {
  return udfBelgeleri.find(b => b.tur === tur)!;
}

export function onerilenUdf(d: ArabuluculukDosyasi): UdfTur {
  return udfBelgeleri.find(b => b.sonuc === d.sonuc)?.tur || 'anlasma';
}

export function udfTaslakMi(tur: UdfTur, sonuc?: ArabuluculukSonucu | '') {
  return !!sonuc && sonuc !== udfBelgesi(tur).sonuc;
}

const ortak = `KONU\t\t: {{UYUSMAZLIK_TURU}}
TÜR\t\t: {{BASVURU_TURU}}
Bürosu\t\t: {{BURO}}
Büro Dosya No\t: {{BURO_NO}}
Arb. No\t\t: {{ARABULUCULUK_NO}}

ARABULUCU
Adı ve Soyadı\t\t: {{ARABULUCU}}
Sicil No\t\t: {{SICIL_NO}}
Adres\t\t: {{ARABULUCU_ADRES}}

{{TARAFLAR}}

Arabuluculuk Konusu Uyuşmazlık: {{BASVURU_KONUSU}}`;

const sonTutanak = `Süreç başlangıç ve bitiş tarihleri: {{BUROYA_BASVURU_TARIHI}} - {{SUREC_BITIS_TARIHI}}
Son Tutanağın Düzenlendiği Yer ve Tarihi: {{TUTANAK_YERI}} - {{TUTANAK_DUZENLEME_TARIHI}}`;

const sonucMetinleri = {
  anlasma: `SONUÇ\t:  ANLAŞMA

{{BASVURU_ACIKLAMASI}} Başvurucu ve diğer taraf ile görüşülmüş, talep ve cevapları hakkında bilgi alınmış, arabuluculuk hakkında bilgilendirme yapılmıştır.

{{DAVET_EDILENLER}} davet mektubuyla toplantıya davet edilmiştir. Taraflar toplantıya talepleri üzerine {{TOPLANTI_YONTEMI}} yöntemiyle katılmışlardır.

{{KATILANLAR}} toplantıya katılmışlardır.

Görüşme sonucunda ANLAŞMA BELGESİNDEKİ şartlarda anlaşma sağlanmıştır. Anlaşılan konu: {{ANLASILAN_KONU}}.

İşbu arabuluculuk son tutanağı katılan tarafların elektronik imzasına sunulmuştur.{{IMZA_TARIHI}}`,
  anlasamama: `SONUÇ\t:  ANLAŞAMAMA

Yukarıda belirtilen uyuşmazlığa ilişkin arabuluculuk süreci anlaşma sağlanamadan sona ermiştir.

{{ACIKLAMA}}
{{IMZA_TARIHI}}`,
  vazgecme: `SONUÇ\t:  VAZGEÇME

Yukarıda belirtilen uyuşmazlığa ilişkin arabuluculuk süreci vazgeçme nedeniyle sona ermiştir.

{{ACIKLAMA}}
{{IMZA_TARIHI}}`
};

export function varsayilanUdf(tur: UdfTur): string {
  const belge = tur === 'belge';
  const baslik = belge ? 'ANLAŞMA BELGESİ' : 'SON TUTANAK\n' + udfBelgesi(tur).sonuc.toLocaleUpperCase('tr-TR');
  const govde = belge
    ? `Düzenlendiği yer ve tarih: {{TUTANAK_YERI}} - {{TUTANAK_DUZENLEME_TARIHI}}

ANLAŞMA ŞARTLARI

{{ANLASMA_SARTLARI}}

{{IMZA_TARIHI}}`
    : sonTutanak + '\n\n' + sonucMetinleri[tur];
  return [baslik, ortak, govde, '{{IMZALAR}}'].join('\n\n');
}

export const udfAlanAdlari = {
  ARABULUCULUK_NO: 'Arabuluculuk no', BURO_NO: 'Büro no', BURO: 'Büro',
  BASVURU_TURU: 'Başvuru türü', UYUSMAZLIK_TURU: 'Uyuşmazlık türü', BASVURU_KONUSU: 'Başvuru konusu',
  TARAFLAR: 'Tüm taraf ve vekil bilgileri', BASVURUCU: 'Başvurucu adları', DIGER_TARAFLAR: 'Karşı taraf adları',
  BASVURUCU_SAYISI: 'Başvurucu sayısı', DIGER_TARAF_SAYISI: 'Karşı taraf sayısı',
  ARABULUCU: 'Arabulucu', SICIL_NO: 'Sicil no', ARABULUCU_ADRES: 'Arabulucu adresi',
  BUROYA_BASVURU_TARIHI: 'Süreç başlangıcı', SUREC_BITIS_TARIHI: 'Süreç bitişi',
  TUTANAK_YERI: 'Düzenleme yeri', TUTANAK_DUZENLEME_TARIHI: 'Düzenleme tarihi',
  TOPLANTI_YONTEMI: 'Toplantı yöntemi', TOPLANTI_TARIHI: 'Toplantı tarihi', TOPLANTI_SAATI: 'Toplantı saati',
  BASVURU_ACIKLAMASI: 'Başvuru ve görevlendirme', DAVET_EDILENLER: 'Davet edilenler ve iletişim',
  KATILANLAR: 'Katılanlar', ACIKLAMA: 'Ek açıklama', IMZALAR: 'İmza satırları', IMZA_TARIHI: 'İmza tarihi (etiketli)',
  ANLASILAN_KONU: 'Anlaşılan konu', ANLASMA_SARTLARI: 'Anlaşma şartları'
};

export function udfAlanlari(tur: UdfTur) {
  return Object.entries(udfAlanAdlari).filter(([alan]) =>
    (alan !== 'ANLASILAN_KONU' || tur === 'anlasma') && (alan !== 'ANLASMA_SARTLARI' || tur === 'belge'));
}

export const udfEtiket = /\{\{([A-Z0-9_]+)\}\}/g;

export function udfMetinKontrol(metin: string) {
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\]\]>|\{\{|\}\}/.test(metin)) {
    throw new Error('Desteklenmeyen karakter veya hatalı yer tutucu var.');
  }
}

export function udfSablonDogrula(tur: UdfTur, metin: string) {
  if (!metin.trim() || metin.length > 24000) throw new Error('Şablon 1 ile 24.000 karakter arasında olmalı.');
  const izinli = new Set(udfAlanlari(tur).map(([alan]) => alan));
  const sabitMetin = metin.replace(udfEtiket, (etiket, alan) => {
    if (!izinli.has(alan)) throw new Error('Bu belgede tanınmayan yer tutucu: ' + etiket);
    return '';
  });
  udfMetinKontrol(sabitMetin);
  if (/[{}]/.test(sabitMetin)) throw new Error('Yer tutucuların süslü parantezlerini kontrol edin.');
  const zorunlu = ['ARABULUCULUK_NO', 'TARAFLAR'];
  if (tur === 'belge') zorunlu.push('ANLASMA_SARTLARI');
  for (const alan of zorunlu) {
    if (!metin.includes('{{' + alan + '}}')) throw new Error('Şablona {{' + alan + '}} alanını ekleyin.');
  }
}
