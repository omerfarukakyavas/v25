import type { ArabuluculukDosyasi, UdfArabulucu } from '../app.models';

export type TutanakAlanlari = Record<string, string>;

export const tutanakTaraflari = [
  { onEk: 'BASVURUCU_1', baslik: 'Başvurucu' },
  { onEk: 'DIGER_TARAF_1', baslik: 'Karşı taraf' }
] as const;

export function tutanakEngeli(d: ArabuluculukDosyasi) {
  if (d.basvuruTuru !== 'Dava Şartı') return 'Bu şablon yalnızca dava şartı dosyaları içindir.';
  if (d.sonuc && d.sonuc !== 'Anlaşma') return 'Dosya sonucu anlaşma olmadığı için bu şablon kullanılamaz.';
  const taraflar = d.taraflar || [];
  if (taraflar.length !== 2 || !taraflar.some(t => t.tip === 'Başvurucu') || !taraflar.some(t => t.tip === 'Diğer Taraf')) {
    return 'Bu şablon bir başvurucu ve bir karşı taraf içindir. Taraf atlamamak için indirme kapalı.';
  }
  return '';
}

export function tutanakAlanlari(d: ArabuluculukDosyasi, kaynak: TutanakAlanlari, profil: UdfArabulucu): TutanakAlanlari {
  const alanlar: TutanakAlanlari = {
    ARABULUCU: profil.adSoyad, SICIL_NO: profil.sicilNo, ARABULUCU_ADRES: profil.adres,
    TUTANAK_YERI: profil.adres, BUROYA_BASVURU_TARIHI: d.buroyaBasvuruTarihi || '',
    TUTANAK_DUZENLEME_TARIHI: d.tutanakDuzenlemeTarihi || '',
    SUREC_BITIS_TARIHI: '', IMZA_TARIHI: '', ANLASILAN_KONU: ''
  };
  const kopyala = (key: string) => {
    alanlar[key] = kaynak[key] === '-' ? '' : kaynak[key]?.trim() || '';
  };
  ['BURO', 'BURO_NO', 'ARABULUCULUK_NO', 'UYUSMAZLIK_TURU', 'BASVURU_KONUSU', 'TOPLANTI_YONTEMI',
    'BASVURUCU_SAYISI', 'DIGER_TARAF_SAYISI'].forEach(kopyala);
  for (const { onEk } of tutanakTaraflari) {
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

export function tutanakDegerleri(alanlar: TutanakAlanlari) {
  const a: TutanakAlanlari = {};
  for (const [key, ham] of Object.entries(alanlar)) {
    const deger = ham.replace(/\s+/g, ' ').trim();
    if (/[\u0000-\u001f\ufffe\uffff]|\]\]>|\{\{|\}\}/.test(deger)) {
      throw new Error('Alanlarda desteklenmeyen karakter veya doldurulmamış yer tutucu var.');
    }
    a[key] = deger;
  }
  if (!a['ARABULUCU'] || !a['SICIL_NO'] || !a['ARABULUCU_ADRES']) throw new Error('Arabulucu adı, sicil numarası ve adresini girin.');
  if (!a['BURO_NO'] || !a['ARABULUCULUK_NO'] || !a['BURO']) throw new Error('Büro ve dosya numaralarını tamamlayın.');
  if (!a['UYUSMAZLIK_TURU'] || !a['BASVURU_KONUSU'] || !a['TOPLANTI_YONTEMI']) throw new Error('Uyuşmazlık türü, başvuru konusu ve toplantı yöntemini tamamlayın.');
  if (!a['ANLASILAN_KONU']) throw new Error('Anlaşılan konuyu belirtin.');
  if (!a['TUTANAK_YERI']) throw new Error('Tutanağın düzenlendiği yeri belirtin.');
  if (!a['BUROYA_BASVURU_TARIHI'] || !a['SUREC_BITIS_TARIHI'] || !a['TUTANAK_DUZENLEME_TARIHI']) {
    throw new Error('Süreç başlangıç, bitiş ve tutanak tarihlerini tamamlayın.');
  }
  if (a['BUROYA_BASVURU_TARIHI'] > a['SUREC_BITIS_TARIHI']) throw new Error('Süreç bitişi başlangıçtan önce olamaz.');
  if (a['IMZA_TARIHI'] && a['IMZA_TARIHI'] < a['TUTANAK_DUZENLEME_TARIHI']) throw new Error('İmza tarihi tutanak tarihinden önce olamaz.');
  for (const key of ['BUROYA_BASVURU_TARIHI', 'SUREC_BITIS_TARIHI', 'TUTANAK_DUZENLEME_TARIHI']) a[key] = tarih(a[key]);
  a['IMZA_TARIHI'] = a['IMZA_TARIHI'] ? ' İmza tarihi: ' + tarih(a['IMZA_TARIHI']) : '';
  a['BURO_HITAP'] = a['BURO'].toLocaleUpperCase('tr-TR').replace(/\s+ARABULUCULUK BÜROSU$/, '') + ' ARABULUCULUK BÜROSUNA';
  a['ARABULUCU_BUYUK'] = a['ARABULUCU'].toLocaleUpperCase('tr-TR');
  a['ANLASILAN_KONU'] = a['ANLASILAN_KONU'].replace(/\.$/, '');
  for (const { onEk, baslik } of tutanakTaraflari) {
    const p = onEk + '_';
    const vekil = a[p + 'VEKIL'];
    if (!a[p + 'AD']) throw new Error(baslik + ' adını tamamlayın.');
    const iletisim = vekil ? p + 'VEKIL_' : p;
    const tel = a[iletisim + 'TELEFON'];
    const eposta = a[iletisim + 'EPOSTA'];
    a[p + 'SIFAT'] = baslik + (vekil ? ' vekili' : '');
    a[p + 'KATILAN'] = vekil || a[p + 'AD'];
    a[p + 'ILETISIM_TEL'] = tel || '-';
    a[p + 'ILETISIM'] = [tel, eposta].filter(Boolean).join(', ') || '-';
    a[p + 'KATILIM_TEL'] = tel && a['TOPLANTI_YONTEMI'] === 'Telekonferans' ? ' ' + tel + ' numaralı telefonundan' : '';
    for (const key of ['VEKIL', 'TC_VKN', 'ADRES']) a[p + key] ||= '-';
  }
  return a;
}

const icerik = /<content><!\[CDATA\[([\s\S]*?)\]\]><\/content>/;
const etiket = /\{\{([A-Z0-9_]+)\}\}/g;
export function tutanakXml(sablon: string, alanlar: TutanakAlanlari) {
  const xml = sablon.replace(/\r\n?/g, '\n');
  const kaynak = xml.match(icerik)?.[1];
  if (!kaynak || !kaynak.includes('{{ARABULUCULUK_NO}}')) throw new Error('UDF şablonu okunamadı.');
  const degerler = tutanakDegerleri(alanlar);
  let metin = '';
  let konum = 0;
  // UYAP stores all text in one UTF-16 pool; images and styled spans reference that pool.
  const yeni = xml.replace(/startOffset="(\d+)" length="(\d+)"/g, (_, bas, boy) => {
    if (Number(bas) !== konum || konum + Number(boy) > kaynak.length) throw new Error('UDF biçim bilgisi tutarsız.');
    const eski = kaynak.slice(konum, konum + Number(boy));
    konum += Number(boy);
    const parca = eski.replace(etiket, (_, key) => {
      if (!Object.hasOwn(degerler, key)) throw new Error('Eksik UDF alanı: ' + key);
      return degerler[key];
    });
    const ofset = metin.length;
    metin += parca;
    return 'startOffset="' + ofset + '" length="' + parca.length + '"';
  });
  if (kaynak.slice(konum) !== '\n' || /\{\{|\}\}|\]\]>/.test(metin)) throw new Error('Şablondaki tüm alanlar doldurulamadı.');
  metin += '\n';
  return {
    xml: yeni.replace(icerik, () => '<content><![CDATA[' + metin + ']]></content>'),
    metin: metin.replace(/¸/g, '').trim(),
    ad: 'Son Tutanak - Anlasma - ' + degerler['ARABULUCULUK_NO'].replace(/[\\/:*?"<>|]/g, '-').slice(0, 85) + '.udf'
  };
}
