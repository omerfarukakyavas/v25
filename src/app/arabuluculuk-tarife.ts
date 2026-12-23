import type { ArabuluculukDosyasi } from '../app.models';

export type UyusmazlikTuru = ArabuluculukDosyasi['uyusmazlikTuru'];
export const UYUSMAZLIK_TURLERI: UyusmazlikTuru[] = ['Kira', 'İşçi İşveren', 'Ticari', 'Boşanma', 'Ortaklığın Giderilmesi', 'Tüketici'];

export interface TarifeSatiri {
  enAz: number;
  enCok: number | null;
  tutar: number;
}

export type TarifeTaslagi = { [K in keyof TarifeSatiri]: TarifeSatiri[K] | null };
export type ArabuluculukTarifeleri = Record<string, TarifeSatiri[]>;

export function tarifeAnahtari(yil: number, tur: UyusmazlikTuru) {
  return yil + '_' + tur;
}

export function bosTarife(): TarifeTaslagi[] {
  return [
    { enAz: 2, enCok: 2, tutar: null },
    { enAz: 3, enCok: 5, tutar: null },
    { enAz: 6, enCok: 10, tutar: null },
    { enAz: 11, enCok: null, tutar: null }
  ];
}

export function tarifeyiDogrula(taslak: TarifeTaslagi[]): TarifeSatiri[] {
  const satirlar: TarifeSatiri[] = [];
  for (const { enAz, enCok, tutar } of taslak) {
    if (tutar === null) continue;
    if (enAz === null || !Number.isSafeInteger(enAz) || enAz < 2 ||
        (enCok !== null && (!Number.isSafeInteger(enCok) || enCok < enAz))) {
      throw new Error('Taraf sayısı en az 2 olmalı. Üst sınır, alt sınırdan küçük olamaz.');
    }
    if (!Number.isFinite(tutar) || tutar <= 0 || Number(tutar.toFixed(2)) !== tutar) {
      throw new Error('Tutarı sıfırdan büyük ve en fazla iki ondalık basamakla girin.');
    }
    satirlar.push({ enAz, enCok, tutar });
  }
  satirlar.sort((a, b) => a.enAz - b.enAz);
  if (satirlar.some((satir, i) => i > 0 && (satirlar[i - 1].enCok ?? Infinity) >= satir.enAz)) {
    throw new Error('Taraf sayısı aralıkları çakışıyor. Her sayı yalnızca bir aralıkta olmalı.');
  }
  return satirlar;
}

export function adaletBakanligiMi(ad = '') {
  const sade = ad.toLocaleLowerCase('tr-TR').normalize('NFD')
    .replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');
  return /^(tc|turkiyecumhuriyeti)?adaletbakanligi$/.test(sade);
}

export function bakanlikTarifesi(
  dosya: Partial<ArabuluculukDosyasi>, muhatap: string | undefined, tarafSayisi: number,
  tarifeler: ArabuluculukTarifeleri, yilSecimi: number | null
) {
  if (dosya.basvuruTuru !== 'Dava Şartı' || !adaletBakanligiMi(muhatap)) return null;
  const tutanakYili = Number(dosya.tutanakDuzenlemeTarihi?.slice(0, 4)) || null;
  const yil = yilSecimi ?? tutanakYili ?? new Date().getFullYear();
  const tur = dosya.uyusmazlikTuru;
  const uygunSonuc = dosya.sonuc === 'Anlaşamama' || dosya.sonuc === 'Vazgeçme';
  const satirlar = tur && uygunSonuc && tarafSayisi >= 2 ? tarifeler[tarifeAnahtari(yil, tur)] : null;
  const eslesen = Array.isArray(satirlar) ? satirlar.filter(s =>
    s.enAz <= tarafSayisi && (s.enCok === null || tarafSayisi <= s.enCok)
  ) : [];
  const tutar = eslesen.length === 1 && Number.isFinite(eslesen[0].tutar) && eslesen[0].tutar > 0
    ? eslesen[0].tutar : null;
  return { yil, tutanakYili, tur, tarafSayisi, uygunSonuc, tutar };
}
