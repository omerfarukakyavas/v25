import type { OfisGoreviBagliDosyaTuru, OfisGoreviOncelik } from '../app.models';
import { evrakGoreviGecerliTarih } from './evrak-gorevleri';

export interface TakvimGorevTaslagi {
  baslik: string;
  tarih: string;
  saat: string;
  aciklama: string;
  oncelik: OfisGoreviOncelik;
  dosyaTuru: '' | OfisGoreviBagliDosyaTuru;
  dosyaAnahtari: string;
}

export interface TakvimGorevDosyasi {
  anahtar: string;
  tur: OfisGoreviBagliDosyaTuru;
  baslik: string;
  taraflar: string;
  aramaMetni: string;
}

export function yeniTakvimGorevi(tarih: string): TakvimGorevTaslagi {
  return { baslik: '', tarih, saat: '', aciklama: '', oncelik: 'Normal', dosyaTuru: '', dosyaAnahtari: '' };
}

export function takvimGorevHatasi(taslak: TakvimGorevTaslagi, dosyalar: TakvimGorevDosyasi[]): string {
  if (!taslak.baslik.trim()) return 'Görev / işlem başlığını yazın.';
  if (!evrakGoreviGecerliTarih(taslak.tarih)) return 'Geçerli bir tarih seçin.';
  if (taslak.saat && !/^([01]\d|2[0-3]):[0-5]\d$/.test(taslak.saat)) return 'Geçerli bir saat girin.';
  if (!['Normal', 'Önemli', 'Acil'].includes(taslak.oncelik)) return 'Öncelik seçin.';
  if (taslak.dosyaTuru && !dosyalar.some(d => d.tur === taslak.dosyaTuru && d.anahtar === taslak.dosyaAnahtari)) {
    return 'Seçtiğiniz türden bir dosya seçin. Dosya kaldırılmışsa başka bir dosya seçebilirsiniz.';
  }
  return '';
}

export function takvimGorevDosyalariniFiltrele(dosyalar: TakvimGorevDosyasi[], tur: TakvimGorevTaslagi['dosyaTuru'], arama: string) {
  const metin = arama.trim().toLocaleLowerCase('tr-TR');
  return dosyalar.filter(d => d.tur === tur && (!metin || d.aramaMetni.toLocaleLowerCase('tr-TR').includes(metin)));
}
