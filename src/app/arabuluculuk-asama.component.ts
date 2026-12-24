import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ArabuluculukDosyasi, ArabuluculukSonucu } from '../app.models';
import { ArsivKlasorSeciciComponent, type ArsivKlasorSiralama } from './arsiv-klasor-secici.component';

export type AsamaBilgileri = Pick<ArabuluculukDosyasi, 'sonuc' | 'tutanakDuzenlemeTarihi' | 'arsivYeri'>;

export interface ArabuluculukAsamaIstegi {
  dosyaId: number;
  dosyaNo: string;
  onceki: string;
  hedef: string;
  kaynak: 'durum' | 'form' | 'formKaydet' | 'odeme';
  eksik: Record<keyof AsamaBilgileri, boolean>;
  hata: string;
  kaydediliyor: boolean;
}

@Component({
  selector: 'app-arabuluculuk-asama',
  standalone: true,
  imports: [FormsModule, ArsivKlasorSeciciComponent],
  template: `
    <dialog #pencere aria-labelledby="asama-baslik" aria-describedby="asama-ozet" (cancel)="$event.preventDefault(); vazgec()">
      <form (ngSubmit)="kaydet.emit(bilgiler)">
        <h2 id="asama-baslik">Eksik bilgileri tamamlayın</h2>
        <p id="asama-ozet">{{ istek.dosyaNo }} · {{ istek.onceki }} → <strong>{{ istek.hedef }}</strong></p>
        @if (istek.kaynak === 'odeme') {
          <p>Onayladığınızda kalan alacak tahsil edilecek ve dosya kapatılacak.</p>
        } @else if (istek.kaynak === 'form') {
          <p>Bilgiler forma aktarılacak. Dosyayı kaydettiğinizde aşama değişecek.</p>
        }
        <fieldset [disabled]="istek.kaydediliyor">
          @if (istek.eksik.sonuc) {
            <label>İşlem Sonucu
              <select name="sonuc" required [(ngModel)]="bilgiler.sonuc">
                <option value="">Sonuç seçin</option>
                @for (sonuc of sonuclar; track sonuc) { <option [value]="sonuc">{{ sonuc }}</option> }
              </select>
            </label>
          }
          @if (istek.eksik.tutanakDuzenlemeTarihi) {
            <label>Tutanağın Düzenlendiği Tarih
              <input name="tarih" type="date" required [(ngModel)]="bilgiler.tutanakDuzenlemeTarihi">
            </label>
          }
          @if (istek.eksik.arsivYeri) {
            <section>
              <div class="baslik">
                Arşiv / Klasör Konumu
                @if (klasorler.length) {
                  <button type="button" (click)="yeniKlasor = !yeniKlasor; bilgiler.arsivYeri = ''">{{ yeniKlasor ? 'Listeden seç' : 'Yeni klasör' }}</button>
                }
              </div>
              @if (yeniKlasor || !klasorler.length) {
                <label>Yeni klasör adı<input name="klasor" type="text" required [(ngModel)]="bilgiler.arsivYeri"></label>
              } @else {
                <app-arsiv-klasor-secici [secenekler]="klasorler" [(secili)]="bilgiler.arsivYeri"
                  [siralama]="siralama" (siralamaChange)="siralamaChange.emit($event)" />
              }
            </section>
          }
        </fieldset>
        @if (istek.hata) { <p role="alert">{{ istek.hata }}</p> }
        <footer>
          <button type="button" [disabled]="istek.kaydediliyor" (click)="vazgec()">İptal</button>
          <button type="submit" class="onay" [disabled]="istek.kaydediliyor">
            {{ istek.kaydediliyor ? 'Kaydediliyor…' : onayMetni[istek.kaynak] }}
          </button>
        </footer>
      </form>
    </dialog>
  `,
  styles: [`
    dialog { position: fixed; inset: 0; margin: auto; width: min(500px, calc(100vw - 28px)); max-height: calc(100dvh - 28px); overflow-y: auto; padding: clamp(16px, 4vw, 24px); border: 1px solid #cbd5e1; border-radius: 18px; background: white; color: #0f172a; box-shadow: 0 20px 60px #0f172a40; }
    dialog::backdrop { background: #0f172a80; }
    h2 { font-size: 19px; font-weight: 800; }
    p { margin-top: 8px; font-size: 14px; color: #475569; overflow-wrap: anywhere; }
    fieldset { display: grid; gap: 16px; margin: 20px 0; min-width: 0; }
    label, .baslik { min-width: 0; font-size: 14px; font-weight: 700; }
    input, select { display: block; width: 100%; min-width: 0; min-height: 44px; padding: 8px 12px; margin-top: 5px; border: 1px solid #94a3b8; border-radius: 8px; background: white; font-weight: 400; font-size: 16px; }
    section { border-top: 1px solid #e2e8f0; padding-top: 12px; }
    .baslik, footer { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: 10px; }
    .baslik { margin-bottom: 10px; }
    .baslik button { color: #1d4ed8; font-size: 13px; padding: 6px 0; }
    [role=alert] { color: #9f1239; background: #fff1f2; border-radius: 8px; padding: 10px; }
    footer { justify-content: flex-end; margin-top: 18px; }
    footer button { border: 1px solid #cbd5e1; padding: 11px 14px; border-radius: 10px; font-size: 14px; font-weight: 700; }
    button.onay { background: #6d28d9; color: white !important; border-color: #6d28d9; }
    button:disabled { opacity: .6; }
  `]
})
export class ArabuluculukAsamaComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) istek!: ArabuluculukAsamaIstegi;
  @Input({ required: true }) sonuclar!: ArabuluculukSonucu[];
  @Input({ required: true }) klasorler!: string[];
  @Input({ required: true }) siralama!: ArsivKlasorSiralama;
  @Output() siralamaChange = new EventEmitter<ArsivKlasorSiralama>();
  @Output() kaydet = new EventEmitter<AsamaBilgileri>();
  @Output() iptal = new EventEmitter<void>();
  @ViewChild('pencere', { static: true }) pencere!: ElementRef<HTMLDialogElement>;
  bilgiler: AsamaBilgileri = { sonuc: '' };
  yeniKlasor = false;
  readonly onayMetni = {
    durum: 'Aşamayı değiştir', form: 'Forma aktar', formKaydet: 'Dosyayı kaydet', odeme: 'Ödemeyi kaydet ve kapat'
  };

  ngAfterViewInit() { this.pencere.nativeElement.showModal(); }
  ngOnDestroy() { this.pencere.nativeElement.close(); }
  vazgec() { if (!this.istek.kaydediliyor) this.iptal.emit(); }
}
