import { ChangeDetectorRef, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { udfAlanlari, udfBelgesi, udfBelgeleri, udfSablonDogrula, UdfSablonDeposu, UdfTur, varsayilanUdf } from './udf-sablonlari';
import { udfDuzeniYukle, udfYaz } from './udf-yaz';

@Component({
  selector: 'app-udf-sablon-editor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './udf-sablon-editor.component.html'
})
export class UdfSablonEditorComponent {
  @Input({ required: true }) depo!: UdfSablonDeposu;
  @Input() sabitTur?: UdfTur;
  @Output() metinYuklendi = new EventEmitter<string | null>();
  @Output() aciklik = new EventEmitter<boolean>();
  private readonly cdr = inject(ChangeDetectorRef);
  readonly belgeler = udfBelgeleri;
  tur: UdfTur = 'anlasma';
  alanlar = udfAlanlari(this.tur);
  acik = false;
  mesgul = false;
  metin = '';
  ilkMetin = '';
  mesaj = '';
  hata = '';

  get degisti() { return this.metin !== this.ilkMetin; }

  async ac(tur: UdfTur) {
    if (this.mesgul || (this.degisti && !window.confirm('Kaydedilmemiş şablon değişiklikleri bırakılacak. Devam edilsin mi?'))) return;
    this.mesgul = true;
    this.aciklik.emit(true);
    this.mesaj = this.hata = '';
    try {
      const kayit = await this.depo.oku(tur);
      this.ilkMetin = this.metin = kayit ?? varsayilanUdf(tur);
      this.tur = tur;
      this.alanlar = udfAlanlari(tur);
      this.acik = true;
      this.metinYuklendi.emit(kayit);
    } catch {
      this.aciklik.emit(this.acik);
      this.hata = 'Şablon yüklenemedi. Bağlantınızı kontrol edip yeniden deneyin.';
    } finally {
      this.mesgul = false;
      this.cdr.markForCheck();
    }
  }

  kapat() {
    if (this.degisti && !window.confirm('Değişiklikleri kaydetmeden kapatmak istiyor musunuz?')) return;
    this.acik = false;
    this.aciklik.emit(false);
    this.metin = this.ilkMetin;
    this.hata = this.mesaj = '';
  }

  guncelle(metin: string) {
    this.metin = metin;
    this.hata = this.mesaj = '';
  }

  ekle(kutu: HTMLTextAreaElement, alan: string) {
    kutu.setRangeText('{{' + alan + '}}', kutu.selectionStart, kutu.selectionEnd, 'end');
    this.guncelle(kutu.value);
    kutu.focus();
  }

  varsayilanaDon() {
    if (this.degisti && !window.confirm('Düzenlediğiniz metin yerine varsayılan şablon getirilsin mi?')) return;
    this.guncelle(varsayilanUdf(this.tur));
    this.mesaj = 'Varsayılan metin yüklendi. Hesabınıza uygulamak için şablonu kaydedin.';
  }

  async uygula(indir: boolean) {
    if (this.mesgul) return;
    this.hata = this.mesaj = '';
    try {
      udfSablonDogrula(this.tur, this.metin);
    } catch (e) {
      this.hata = (e as Error).message;
      return;
    }
    this.mesgul = true;
    try {
      if (indir) {
        const belge = udfYaz(await udfDuzeniYukle(), this.metin);
        this.depo.indir(belge.xml, 'Sablon - ' + udfBelgesi(this.tur).dosyaAdi + '.udf');
      } else {
        const kayit = this.metin === varsayilanUdf(this.tur) ? null : this.metin;
        await this.depo.kaydet(this.tur, kayit);
        this.ilkMetin = this.metin;
        this.metinYuklendi.emit(kayit);
        this.mesaj = kayit ? 'Şablon hesabınıza kaydedildi.' : 'Varsayılan şablona dönüldü.';
      }
    } catch {
      this.hata = indir ? 'UDF şablonu indirilemedi.' : 'Şablon kaydedilemedi. Düzenlemeleriniz hâlâ burada.';
    } finally {
      this.mesgul = false;
      this.cdr.markForCheck();
    }
  }
}
