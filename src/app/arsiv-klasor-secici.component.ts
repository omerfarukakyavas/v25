import { Component, EventEmitter, Input, Output, type OnChanges, type SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';

export type ArsivKlasorSiralama = 'olusturma' | 'ad';

@Component({
  selector: 'app-arsiv-klasor-secici',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section aria-label="Arşiv klasörü seçimi">
      <div class="fields">
        <label>Klasör ara
          <input type="search" [(ngModel)]="arama" [ngModelOptions]="{standalone: true}" placeholder="Klasör adı yazın...">
        </label>
        <label>Klasör sıralaması
          <select [ngModel]="siralama" (ngModelChange)="siralamaSec($event)" [ngModelOptions]="{standalone: true}">
            <option value="olusturma">Oluşturma sırası</option>
            <option value="ad">Alfabetik (A–Z)</option>
          </select>
        </label>
      </div>
      @if (eslesenKlasorler; as klasorler) {
        <label class="selection">Klasör seç
          <select [ngModel]="secili || ''" (ngModelChange)="sec($event)" [ngModelOptions]="{standalone: true}">
            <option value="">Seçim yok</option>
            @if (secili && !klasorler.includes(secili)) {
              <optgroup label="Mevcut seçim (arama dışında)">
                <option [value]="secili">{{ secili }}</option>
              </optgroup>
            }
            @for (klasor of klasorler; track klasor) {
              <option [value]="klasor">{{ klasor }}</option>
            }
          </select>
        </label>
        @if (arama.trim()) {
          <p role="status">{{ klasorler.length ? klasorler.length + ' klasör bulundu.' : 'Aramanıza uygun klasör bulunamadı.' }}{{ secili && !klasorler.includes(secili) ? ' Mevcut seçiminiz korunuyor.' : '' }}</p>
        } @else if (!klasorler.length) {
          <p role="status">Henüz klasör yok. Aşağıdan yeni klasör ekleyebilirsiniz.</p>
        }
      }
    </section>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
    label { display: block; min-width: 0; color: #334155; font-size: 12px; font-weight: 700; }
    .selection { margin-top: 12px; }
    input, select { display: block; box-sizing: border-box; width: 100%; min-width: 0; min-height: 44px; margin-top: 4px; padding: 10px 12px; border: 1px solid #94a3b8; border-radius: 8px; background: #fff; color: #0f172a; font: inherit; font-size: 14px; font-weight: 400; }
    input::placeholder { color: #64748b; }
    input:focus-visible, select:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    p { margin: 8px 0 0; color: #475569; font-size: 12px; line-height: 1.5; }
    @media(max-width: 600px) { .fields { grid-template-columns: minmax(0, 1fr); } input, select { font-size: 16px; } }
  `]
})
export class ArsivKlasorSeciciComponent implements OnChanges {
  @Input() secenekler: string[] = [];
  @Input() secili?: string | null;
  @Input() siralama: ArsivKlasorSiralama = 'olusturma';
  @Output() seciliChange = new EventEmitter<string>();
  @Output() siralamaChange = new EventEmitter<ArsivKlasorSiralama>();
  arama = '';

  ngOnChanges(changes: SimpleChanges) {
    // A newly added folder must stay visible even when the previous search did not match it.
    if (changes['secili']) this.arama = '';
  }

  get eslesenKlasorler(): string[] {
    const kelimeler = this.arama.trim().toLocaleLowerCase('tr-TR').split(/\s+/).filter(Boolean);
    const sonuc = this.secenekler.filter(ad => kelimeler.every(kelime => ad.toLocaleLowerCase('tr-TR').includes(kelime)));
    return this.siralama === 'ad'
      ? sonuc.sort((a, b) => a.localeCompare(b, 'tr-TR', { sensitivity: 'base', numeric: true }))
      : sonuc;
  }

  sec(ad: string) {
    if (ad && !this.secenekler.includes(ad)) return;
    this.seciliChange.emit(ad);
    this.arama = '';
  }

  siralamaSec(siralama: ArsivKlasorSiralama) {
    if (siralama !== 'ad' && siralama !== 'olusturma') return;
    this.siralamaChange.emit(siralama);
  }
}
