import type { ArabuluculukDosyasi, UdfArabulucu } from '../app.models';
import { udfBelgesi, udfEtiket, udfMetinKontrol, udfSablonDogrula, UdfTur, varsayilanUdf } from './udf-sablonlari';
import { udfYaz } from './udf-yaz';

export type TutanakAlanlari = Record<string, string>;

const gruplar = [
  { kod: 'BASVURUCU', tip: 'Başvurucu', baslik: 'Başvurucu' },
  { kod: 'DIGER_TARAF', tip: 'Diğer Taraf', baslik: 'Karşı taraf' }
] as const;

export function tutanakEngeli(d: ArabuluculukDosyasi) {
  if (!gruplar.every(g => d.taraflar?.some(t => t.tip === g.tip))) {
    return 'Belge hazırlamak için dosyaya başvurucu ve karşı taraf ekleyin.';
  }
  if (d.taraflar.some(t => !gruplar.some(g => g.tip === t.tip))) return 'Taraf tiplerini kontrol edin.';
  return '';
}

export function tutanakTaraflari(a: TutanakAlanlari) {
  return gruplar.flatMap(g => {
    const sayi = Number(a[g.kod + '_SAYISI']);
    return Array.from({ length: sayi }, (_, i) => ({
      onEk: g.kod + '_' + (i + 1), baslik: g.baslik + (sayi > 1 ? ' ' + (i + 1) : ''), kod: g.kod
    }));
  });
}

export function tutanakAlanlari(d: ArabuluculukDosyasi, kaynak: TutanakAlanlari, profil: UdfArabulucu): TutanakAlanlari {
  const alanlar: TutanakAlanlari = {
    ARABULUCU: profil.adSoyad, SICIL_NO: profil.sicilNo, ARABULUCU_ADRES: profil.adres,
    TUTANAK_YERI: profil.adres, BUROYA_BASVURU_TARIHI: d.buroyaBasvuruTarihi || '',
    TUTANAK_DUZENLEME_TARIHI: d.tutanakDuzenlemeTarihi || '',
    SUREC_BITIS_TARIHI: '', IMZA_TARIHI: '', ANLASILAN_KONU: '', ACIKLAMA: '',
    ANLASMA_SARTLARI: d.anlasmaSartlari || '', BASVURU_TURU: d.basvuruTuru,
    TOPLANTI_TARIHI: d.toplantiTarihi || '', TOPLANTI_SAATI: d.toplantiSaati || ''
  };
  const kopyala = (key: string) => {
    const deger = String(kaynak[key] ?? '').trim();
    alanlar[key] = deger === '-' ? '' : deger;
  };
  ['BURO', 'BURO_NO', 'ARABULUCULUK_NO', 'UYUSMAZLIK_TURU', 'BASVURU_KONUSU', 'TOPLANTI_YONTEMI'].forEach(kopyala);
  for (const g of gruplar) alanlar[g.kod + '_SAYISI'] = String(d.taraflar.filter(t => t.tip === g.tip).length);
  for (const { onEk } of tutanakTaraflari(alanlar)) {
    for (const alan of ['AD', 'TC_VKN', 'ADRES', 'VEKIL', 'TELEFON', 'EPOSTA', 'VEKIL_TELEFON', 'VEKIL_EPOSTA']) {
      kopyala(onEk + '_' + alan);
    }
  }
  return alanlar;
}

export function tutanakProfili(a: TutanakAlanlari): UdfArabulucu {
  return { adSoyad: a['ARABULUCU'].trim(), sicilNo: a['SICIL_NO'].trim(), adres: a['ARABULUCU_ADRES'].trim() };
}

function tarih(deger: string) {
  const d = new Date(deger + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== deger) throw new Error('Tarihleri kontrol edin.');
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

function liste(metinler: string[]) {
  return metinler.length < 2 ? metinler.join('') : metinler.slice(0, -1).join(', ') + ' ve ' + metinler.at(-1);
}

function tarafBilgileri(a: TutanakAlanlari) {
  const taraflar = tutanakTaraflari(a);
  const davetliler: string[] = [];
  const katilanlar: string[] = [];
  const imzalar = ['Arabulucu: ' + a['ARABULUCU'] + '  (İmza)'];
  a['TARAFLAR'] = taraflar.map(({ onEk, baslik }, i) => {
    const p = onEk + '_';
    const vekil = a[p + 'VEKIL'];
    if (!a[p + 'AD']) throw new Error(baslik + ' adını tamamlayın.');
    const iletisim = vekil ? p + 'VEKIL_' : p;
    const tel = a[iletisim + 'TELEFON'];
    const eposta = a[iletisim + 'EPOSTA'];
    const sifat = baslik + (vekil ? ' vekili' : '');
    const katilan = vekil || a[p + 'AD'];
    const ulasim = [tel, eposta].filter(Boolean).join(', ');
    davetliler.push(sifat + ' ' + katilan + (ulasim ? ' (' + ulasim + ')' : ''));
    if (a[p + 'KATILMADI'] !== '1') {
      katilanlar.push(sifat + ' ' + katilan + (tel && a['TOPLANTI_YONTEMI'] === 'Telekonferans' ? ' ' + tel + ' numaralı telefonundan' : ''));
      imzalar.push(sifat + ': ' + katilan + '  (İmza)');
    }
    return [
      'TARAF ' + (i + 1) + ' · ' + baslik,
      'Adı Soyadı / Unvanı\t: ' + a[p + 'AD'],
      'TCKN / Vergi No\t: ' + (a[p + 'TC_VKN'] || '-'),
      'Adresi\t\t: ' + (a[p + 'ADRES'] || '-'),
      'Vekili\t\t: ' + (vekil || '-'),
      (vekil ? 'Vekil telefonu' : 'Telefon') + '\t\t: ' + (tel || '-')
    ].join('\n');
  }).join('\n\n');
  for (const g of gruplar) {
    const isimler = taraflar.filter(t => t.kod === g.kod).map(t => a[t.onEk + '_AD']);
    a[g.kod === 'BASVURUCU' ? 'BASVURUCU' : 'DIGER_TARAFLAR'] = liste(isimler);
  }
  a['DAVET_EDILENLER'] = liste(davetliler);
  a['KATILANLAR'] = liste(katilanlar);
  a['IMZALAR'] = imzalar.join('\n');
}

function tutanakDegerleri(alanlar: TutanakAlanlari, metin: string, tur: UdfTur, taslak: boolean) {
  const a: TutanakAlanlari = {};
  const gerekli = (key: string) => metin.includes('{{' + key + '}}');
  for (const [key, ham] of Object.entries(alanlar)) {
    if (['ANLASMA_SARTLARI', 'ANLASILAN_KONU', 'ACIKLAMA'].includes(key) && !gerekli(key)) continue;
    const cokSatir = key === 'ANLASMA_SARTLARI' || key === 'ACIKLAMA';
    const deger = (cokSatir ? ham.replace(/\r\n?/g, '\n') : ham.replace(/\s+/g, ' ')).trim();
    udfMetinKontrol(deger);
    a[key] = deger;
  }
  const davaSarti = a['BASVURU_TURU'] === 'Dava Şartı';
  if (!a['ARABULUCU'] || !a['SICIL_NO'] || !a['ARABULUCU_ADRES']) throw new Error('Arabulucu adı, sicil numarası ve adresini girin.');
  if (!a['ARABULUCULUK_NO'] || (davaSarti && (!a['BURO_NO'] || !a['BURO']))) throw new Error('Büro ve dosya numaralarını tamamlayın.');
  if (!a['UYUSMAZLIK_TURU'] || !a['BASVURU_KONUSU']) throw new Error('Uyuşmazlık türü ve başvuru konusunu tamamlayın.');
  if (gerekli('TOPLANTI_YONTEMI') && !a['TOPLANTI_YONTEMI']) throw new Error('Toplantı yöntemini seçin.');
  if (gerekli('ANLASILAN_KONU') && !a['ANLASILAN_KONU']) throw new Error('Anlaşılan konuyu belirtin.');
  if (tur === 'belge' && !a['ANLASMA_SARTLARI']) {
    if (!taslak) throw new Error('Anlaşma şartlarını girin.');
    a['ANLASMA_SARTLARI'] = '[Anlaşma şartları henüz belirlenmedi.]';
  }
  if (gerekli('TUTANAK_YERI') && !a['TUTANAK_YERI']) throw new Error('Düzenleme yerini belirtin.');
  if (!a['TUTANAK_DUZENLEME_TARIHI'] || (gerekli('SUREC_BITIS_TARIHI') && !a['SUREC_BITIS_TARIHI']) ||
      (gerekli('BUROYA_BASVURU_TARIHI') && !a['BUROYA_BASVURU_TARIHI'])) throw new Error('Belgede kullanılan tarihleri tamamlayın.');
  if (gerekli('SUREC_BITIS_TARIHI') && a['BUROYA_BASVURU_TARIHI'] > a['SUREC_BITIS_TARIHI']) throw new Error('Süreç bitişi başlangıçtan önce olamaz.');
  if (a['IMZA_TARIHI'] && a['IMZA_TARIHI'] < a['TUTANAK_DUZENLEME_TARIHI']) throw new Error('İmza tarihi düzenleme tarihinden önce olamaz.');
  for (const key of ['BUROYA_BASVURU_TARIHI', 'SUREC_BITIS_TARIHI', 'TUTANAK_DUZENLEME_TARIHI', 'TOPLANTI_TARIHI']) {
    if (gerekli(key)) a[key] = a[key] ? tarih(a[key]) : '-';
  }
  a['IMZA_TARIHI'] = a['IMZA_TARIHI'] ? ' İmza tarihi: ' + tarih(a['IMZA_TARIHI']) : '';
  const hitap = a['BURO'].toLocaleUpperCase('tr-TR').replace(/\s+ARABULUCULUK BÜROSU$/, '') + ' ARABULUCULUK BÜROSUNA';
  a['BASVURU_ACIKLAMASI'] = davaSarti
    ? 'Başvurucu taraf yukarıda zikredilen uyuşmazlığın arabuluculuk yolu ile çözümlenmesi için ' + hitap + ' başvurmuştur. Başvuru neticesinde işbu dosyaya arabulucu olarak ' + a['ARABULUCU'].toLocaleUpperCase('tr-TR') + ' atanmıştır.'
    : 'Taraflar yukarıda belirtilen uyuşmazlık için ihtiyari arabuluculuğa başvurmuştur.';
  a['BURO'] ||= '-';
  a['BURO_NO'] ||= '-';
  if (a['ANLASILAN_KONU']) a['ANLASILAN_KONU'] = a['ANLASILAN_KONU'].replace(/\.$/, '');
  tarafBilgileri(a);
  if (gerekli('KATILANLAR') && !a['KATILANLAR']) throw new Error('Katılım bilgilerini kontrol edin.');
  return a;
}

export function tutanakXml(sablon: string, alanlar: TutanakAlanlari, tur: UdfTur = 'anlasma',
                           metin = varsayilanUdf(tur), taslak = false) {
  udfSablonDogrula(tur, metin);
  const degerler = tutanakDegerleri(alanlar, metin, tur, taslak);
  const doldurulmus = metin.replace(udfEtiket, (_, key) => {
    if (!Object.hasOwn(degerler, key)) throw new Error('Eksik UDF alanı: ' + key);
    return degerler[key];
  });
  const no = degerler['ARABULUCULUK_NO'].replace(/[\\/:*?"<>|]/g, '-').slice(0, 85);
  const ad = (taslak ? 'TASLAK - ' : '') + udfBelgesi(tur).dosyaAdi + ' - ' + no + '.udf';
  const belge = udfYaz(sablon, (taslak ? 'TASLAK • ' : '') + doldurulmus);
  return { ...belge, ad, taslak };
}
