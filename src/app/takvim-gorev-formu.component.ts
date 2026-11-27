import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AjandaKaydi } from '../app.models';
import { yeniTakvimGorevi, takvimGorevDosyalariniFiltrele, takvimGorevHatasi, type TakvimGorevDosyasi, type TakvimGorevTaslagi } from './takvim-gorevi';

@Component({
  selector: 'app-takvim-gorev-formu',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './takvim-gorev-formu.component.html',
  styleUrl: './takvim-gorev-formu.component.css'
})
export class TakvimGorevFormuComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input({ required: true }) tarih!: string;
  @Input() dosyalar: TakvimGorevDosyasi[] = [];
  @Input() kayitlar: AjandaKaydi[] = [];
  @Input() kaydediliyor = false;
  @Input() hata = '';
  @Output() kaydet = new EventEmitter<TakvimGorevTaslagi>();
  @Output() iptal = new EventEmitter<void>();
  @Output() kaydaGit = new EventEmitter<AjandaKaydi>();
  @ViewChild('pencere', { static: true }) pencere!: ElementRef<HTMLDialogElement>;
  taslak = yeniTakvimGorevi('');
  arama = '';
  formHatasi = '';

  ngOnInit() { this.taslak = yeniTakvimGorevi(this.tarih); }
  ngAfterViewInit() { this.pencere.nativeElement.showModal(); }
  ngOnDestroy() { this.pencere.nativeElement.close(); }
  get filtreliDosyalar() { return takvimGorevDosyalariniFiltrele(this.dosyalar, this.taslak.dosyaTuru, this.arama); }
  get secilenDosya() { return this.dosyalar.find(d => d.anahtar === this.taslak.dosyaAnahtari && d.tur === this.taslak.dosyaTuru); }
  get gunKayitlari() { return this.kayitlar.filter(k => k.tarih.slice(0, 10) === this.taslak.tarih); }
  turDegisti() {
    this.taslak.dosyaAnahtari = '';
    this.arama = '';
    this.formHatasi = '';
  }
  gonder() {
    if (this.kaydediliyor) return;
    this.formHatasi = takvimGorevHatasi(this.taslak, this.dosyalar);
    if (!this.formHatasi) this.kaydet.emit({ ...this.taslak });
  }
  iptalEt(event: Event) {
    event.preventDefault();
    if (!this.kaydediliyor) this.iptal.emit();
  }
}
