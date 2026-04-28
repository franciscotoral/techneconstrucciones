import { Component, inject } from '@angular/core';
import { DOCUMENT, CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { environment } from '../environments/environment';

interface Faq {
  pregunta: string;
  respuesta: string;
}

const TIPOS_ARCHIVO_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

@Component({
  selector: 'app-techne-construcciones-landing',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, HttpClientModule],
  templateUrl: './techne-construcciones-landing.component.html',
  styleUrls: ['./techne-construcciones-landing.component.css'],
})
export class TechneConstruccionesLandingComponent {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private doc = inject(DOCUMENT);

  phone = environment.phone;
  email = environment.email;
  waNumber = environment.waNumber;
  privacyUrl = environment.privacyUrl;
  legalUrl = environment.legalUrl;
  formEndpoint = environment.formEndpoint;

  currentYear = new Date().getFullYear();
  faqAbierta: number | null = null;
  enviando = false;
  enviado = false;
  errorEnvio = false;
  adjuntos: File[] = [];
  adjuntosError: string | null = null;

  zonas = [
    'Las Tablas',
    'Sanchinarro',
    'Montecarmelo',
    'Alcobendas',
    'San Sebastian de los Reyes',
    'Valdebebas',
    'La Moraleja',
    'Tres Cantos',
  ];

  faqs: Faq[] = [
    {
      pregunta: '¿Cuánto tardáis en reformar un baño?',
      respuesta:
        'Para un baño estándar (aprox. 4 m²), el plazo habitual es de 5 a 7 días laborables. Antes de comenzar se entrega un plan detallado día a día.',
    },
    {
      pregunta: '¿Os encargáis de los escombros?',
      respuesta:
        'Sí, el servicio incluye protección de zonas de paso, demolición, retirada de escombros a punto limpio autorizado y limpieza final.',
    },
    {
      pregunta: '¿Dais garantía?',
      respuesta:
        'Todos los trabajos cuentan con garantía legal y seguro de responsabilidad civil. Se emite factura oficial.',
    },
  ];

  form: FormGroup;

  get waUrl(): string {
    return `https://wa.me/${this.waNumber}`;
  }

  get waComunidadUrl(): string {
    const msg = encodeURIComponent('Hola, soy presidente/administrador de una comunidad en Madrid y me interesa el diagnóstico energético');
    return `https://wa.me/${this.waNumber}?text=${msg}`;
  }

  get phoneHref(): string {
    return `tel:${this.phone.replace(/\s/g, '')}`;
  }

  get f() {
    return this.form.controls;
  }

  constructor() {
    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      telefono: ['', [Validators.required, Validators.pattern(/^[6789]\d{2}[\s-]?\d{3}[\s-]?\d{3}$/)]],
      email: ['', [Validators.required, Validators.email]],
      tipoTrabajo: ['', Validators.required],
      ubicacion: ['', Validators.required],
      fechaObjetivo: [''],
      mensaje: ['', [Validators.maxLength(1000)]],
      privacidad: [false, Validators.requiredTrue],
    });

    // JSON-LD schema para SEO — se inyecta una sola vez en el <head>
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'GeneralContractor',
      name: 'Techne Construcciones',
      image: environment.logoUrl,
      telephone: this.phone,
      email: this.email,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Madrid',
        addressRegion: 'Madrid',
        addressCountry: 'ES',
      },
      priceRange: '$$',
      areaServed: this.zonas,
    };

    const script = this.doc.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    this.doc.head.appendChild(script);
  }

  toggleFaq(index: number): void {
    this.faqAbierta = this.faqAbierta === index ? null : index;
  }

  scrollToContacto(): void {
    document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
  }

  scrollToContactoConTipo(tipo: string): void {
    this.form.patchValue({ tipoTrabajo: tipo });
    document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
  }

  onWhatsappClick(_source: string): void { /* analytics hook */ }
  onPhoneClick(): void { /* analytics hook */ }
  onEmailClick(): void { /* analytics hook */ }

  onAdjuntosChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    this.adjuntos = [];
    this.adjuntosError = null;

    if (!files) return;

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        this.adjuntosError = 'Uno o mas archivos superan los 10MB.';
        return;
      }
      if (!TIPOS_ARCHIVO_PERMITIDOS.includes(file.type)) {
        this.adjuntosError = 'Solo se permiten imagenes (JPG, PNG, WEBP, GIF) y PDF.';
        return;
      }
      this.adjuntos.push(file);
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.adjuntosError) return;

    this.enviando = true;
    this.errorEnvio = false;
    this.enviado = false;

    const formValue = this.form.getRawValue();
    const fd = new FormData();
    fd.append('nombre', String(formValue.nombre ?? ''));
    fd.append('telefono', String(formValue.telefono ?? '').replace(/\D/g, ''));
    fd.append('email', String(formValue.email ?? ''));
    fd.append('tipoTrabajo', String(formValue.tipoTrabajo ?? ''));
    fd.append('ubicacion', String(formValue.ubicacion ?? ''));
    fd.append('fechaObjetivo', String(formValue.fechaObjetivo ?? ''));
    fd.append('mensaje', String(formValue.mensaje ?? ''));
    fd.append('privacidad', String(formValue.privacidad ?? false));

    this.adjuntos.forEach((file) => fd.append('adjuntos', file, file.name));

    this.http.post(this.formEndpoint, fd).subscribe({
      next: () => {
        this.enviando = false;
        this.enviado = true;
        this.errorEnvio = false;
        this.form.reset();
        this.adjuntos = [];
      },
      error: () => {
        this.enviando = false;
        this.errorEnvio = true;
        this.enviado = false;
      },
    });
  }
}
