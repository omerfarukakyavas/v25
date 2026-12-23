import { ChangeDetectorRef, Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ArabuluculukTarifeleri, TarifeSatiri, TarifeTaslagi, UyusmazlikTuru, UYUSMAZLIK_TURLERI,
  bosTarife, tarifeAnahtari, tarifeyiDogrula
} from './arabuluculuk-tarife';

@Component({
  selector: 'app-arabuluculuk-tarife',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './arabuluculuk-tarife.component.html'
})
export class ArabuluculukTarifeComponent implements OnChanges {
  constructor(private cdr: ChangeDetectorRef) {}
  @Input({ required: true }) tarifeler!: ArabuluculukTarifeleri;
  @Input({ required: true }) kaydet!: (anahtar: string, satirlar: TarifeSatiri[]) => Promise<void>;
  @Input() ilkYil = new Date().getFullYear();
  @Input() ilkTur: UyusmazlikTuru = 'İşçi İşveren';
  readonly turler = UYUSMAZLIK_TURLERI;
  yil = this.ilkYil;
  tur = this.ilkTur;
  satirlar: TarifeTaslagi[] = [];
  acik = false;
  degisti = false;
  kaydediliyor = false;
  hata = '';
  mesaj = '';

  ngOnChanges(changes: SimpleChanges) {
    if (!this.degisti && !this.kaydediliyor) {
      const dosyaSecimiDegisti = changes['ilkYil'] || changes['ilkTur'];
      if (!this.acik || dosyaSecimiDegisti) {
        this.yil = this.ilkYil;
        this.tur = this.ilkTur;
      }
      this.yukle(this.acik && !dosyaSecimiDegisti);
    }
  }

  get kayitliYillar() {
    return [...new Set(Object.keys(this.tarifeler)
      .filter(k => this.tarifeler[k]?.length)
      .map(k => Number(k.split('_')[0])))].sort((a, b) => b - a);
  }

  get mevcut() {
    return this.tarifeler[tarifeAnahtari(this.yil, this.tur)] || [];
  }

  get yilGecerli() {
    return Number.isInteger(this.yil) && this.yil >= 1900 && this.yil <= 9999;
  }

  yukle(mesajiKoru = false) {
    const mevcut = this.mevcut;
    const standart = bosTarife();
    const standartMi = mevcut.every(s => standart.some(d => d.enAz === s.enAz && d.enCok === s.enCok));
    this.satirlar = standartMi
      ? standart.map(d => ({ ...d, ...mevcut.find(s => s.enAz === d.enAz) }))
      : mevcut.map(s => ({ ...s }));
    this.degisti = false;
    this.hata = '';
    if (!mesajiKoru) this.mesaj = '';
  }

  degisiklik() {
    this.degisti = true;
    this.mesaj = '';
    this.hata = '';
  }

  ekle() {
    const son = this.satirlar.at(-1);
    this.satirlar.push({ enAz: son?.enCok ? son.enCok + 1 : null, enCok: null, tutar: null });
    this.degisiklik();
  }

  sil(index: number) {
    this.satirlar.splice(index, 1);
    this.degisiklik();
  }

  async uygula() {
    if (this.kaydediliyor || !this.yilGecerli) return;
    this.hata = '';
    try {
      const satirlar = tarifeyiDogrula(this.satirlar);
      if (!satirlar.length && !this.mevcut.length) {
        this.hata = 'En az bir aralık için ücret girin.';
        return;
      }
      if (!satirlar.length && !confirm(this.yil + ' / ' + this.tur + ' için tüm ücretler silinsin mi?')) return;
      this.kaydediliyor = true;
      await this.kaydet(tarifeAnahtari(this.yil, this.tur), satirlar);
      this.yukle();
      this.mesaj = this.yil + ' / ' + this.tur + ' tarifesi kaydedildi.';
    } catch (e) {
      this.hata = this.kaydediliyor ? 'Tarife kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.' : (e as Error).message;
    } finally {
      this.kaydediliyor = false;
      this.cdr.markForCheck();
    }
  }
}
