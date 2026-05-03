import { Component, inject, AfterViewInit, OnDestroy, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, DOCUMENT, CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { environment } from '../environments/environment';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
export class TechneConstruccionesLandingComponent implements AfterViewInit, OnDestroy {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private doc = inject(DOCUMENT);
  private platformId = inject(PLATFORM_ID);

  private gsapCtx: gsap.Context | null = null;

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

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    gsap.registerPlugin(ScrollTrigger);

    this.gsapCtx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // ── Animaciones estándar (hero + scroll sections + diagnóstico) ──
      mm.add('(prefers-reduced-motion: no-preference)', () => {

        // 1. Hero (carga de página)
        gsap.timeline({ defaults: { ease: 'power2.out' } })
          .from('.hero-eyebrow',      { autoAlpha: 0, y: 20, duration: 0.5 })
          .from('.hero-h1',           { autoAlpha: 0, y: 30, duration: 0.7 }, 0.1)
          .from('.hero-subtitle',     { autoAlpha: 0, y: 20, duration: 0.6 }, 0.2)
          .from('.badge-list .badge', { autoAlpha: 0, y: 15, duration: 0.5, stagger: 0.08 }, 0.3)
          .from('.hero-ctas',         { autoAlpha: 0, y: 20, duration: 0.5 }, 0.5)
          .from('.hero-visual',       { autoAlpha: 0, scale: 0.95, duration: 0.8 }, 0.2);

        // 2. Secciones con ScrollTrigger
        const scrollSections = [
          { id: '#servicios',   title: '#servicios .section-title',   items: '.service-card',             stagger: 0.1  },
          { id: '#proceso',     title: '#proceso .section-title',     items: '.timeline-step',            stagger: 0.1  },
          { id: '#comunidades', title: '#comunidades .section-title', items: '.comunidades-checklist li', stagger: 0.08 },
          { id: '#zonas',       title: '#zonas .section-title',       items: '.zona-chip',                stagger: 0.06 },
          { id: '#por-que',     title: '#por-que .section-title',     items: '.reason-item',              stagger: 0.1  },
          { id: '#faq',         title: '#faq .section-title',         items: '.faq-item',                 stagger: 0.1  },
        ];

        scrollSections.forEach(({ id, title, items, stagger }) => {
          gsap.from(title, {
            autoAlpha: 0, y: 30, duration: 0.6, ease: 'power2.out',
            scrollTrigger: { trigger: id, start: 'top 80%', toggleActions: 'play none none reverse' },
          });
          gsap.from(items, {
            autoAlpha: 0, y: 25, duration: 0.5, stagger, ease: 'power2.out',
            scrollTrigger: { trigger: id, start: 'top 80%', toggleActions: 'play none none reverse' },
          });
        });

        // Proyectos: fade-up del header de sección (la galería tiene su propia animación)
        gsap.from('#proyectos .section-title, #proyectos .section-subtitle', {
          autoAlpha: 0, y: 30, duration: 0.6, ease: 'power2.out', stagger: 0.15,
          scrollTrigger: { trigger: '#proyectos', start: 'top 80%', toggleActions: 'play none none reverse' },
        });

        // 3. Diagnóstico Energético — efectos especiales
        gsap.from('.comunidades-precio-box', {
          autoAlpha: 0, scale: 0.9, duration: 0.6, ease: 'back.out(1.5)',
          scrollTrigger: { trigger: '.comunidades-precio-box', start: 'top 80%', toggleActions: 'play none none reverse' },
        });

        gsap.to('.badge-nuevo-servicio', {
          scale: 1.03, duration: 1.5, ease: 'sine.inOut', repeat: -1, yoyo: true,
        });
      });

      // ── Galería horizontal: solo desktop + motion permitido ──────────
      mm.add('(prefers-reduced-motion: no-preference) and (min-width: 768px)', () => {
        const stage = document.querySelector<HTMLElement>('.proyectos-stage');
        const track = document.querySelector<HTMLElement>('.proyectos-track');
        if (!stage || !track) return;

        // Distancia de desplazamiento horizontal = ancho del track - ancho del viewport
        const getScrollDist = () => track.scrollWidth - window.innerWidth;

        // Desplazamiento horizontal principal (sigue el scroll de forma lineal)
        gsap.to(track, {
          x: () => -getScrollDist(),
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            pin: true,
            scrub: 1,
            start: 'top top',
            end: () => `+=${getScrollDist()}`,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });

        // Parallax sutil: cada imagen flota ligeramente en Y a velocidad distinta
        const yOffsets = [0, 45, -28, 55, -22, 35];
        document.querySelectorAll<HTMLElement>('.proyecto-item').forEach((item, i) => {
          gsap.to(item, {
            y: yOffsets[i],
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top top',
              end: () => `+=${getScrollDist()}`,
              scrub: 2,
            },
          });
        });
      });
    });
  }

  ngOnDestroy(): void {
    this.gsapCtx?.revert();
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
