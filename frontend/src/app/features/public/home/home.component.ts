import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Subject, forkJoin, takeUntil } from 'rxjs';
import {
  ArrowRight,
  Cpu,
  CreditCard,
  Headphones,
  Laptop,
  LucideAngularModule,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Tag,
  Truck,
  Tv,
  Watch,
} from 'lucide-angular';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { ProductCardComponent, ProductData } from '../../../shared/components/product-card/product-card.component';
import { Categoria, Marca, ProductService } from '../../../core/services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { SeoService } from '../../../core/services/seo.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule, LucideAngularModule, ButtonComponent, ProductCardComponent],
  template: `
    <div class="relative overflow-hidden">
      <!-- Hero Editorial -->
      <section class="relative border-b border-border-subtle">
        <div
          class="pointer-events-none absolute inset-0 opacity-[0.07]"
          style="background-image: linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px); background-size: 56px 56px;"
        ></div>
        <div
          class="pointer-events-none absolute -top-28 right-0 h-[420px] w-[420px] rounded-full blur-3xl opacity-15"
          style="background: radial-gradient(circle, #dfe31d 0%, transparent 70%);"
        ></div>

        <div class="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-24">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <!-- Left Copy -->
            <div class="lg:col-span-7 space-y-7">
              <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-pill border border-accent-primary/30 bg-accent-primary/10 text-accent-primary text-xs font-semibold uppercase tracking-[0.2em]">
                <lucide-icon [img]="Sparkles" [size]="13"></lucide-icon>
                ProTech · Selección 2026
              </div>

              <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-text-primary">
                Hardware de precisión para elevar tu
                <span class="text-accent-primary">setup diario.</span>
              </h1>

              <p class="text-base sm:text-lg text-text-secondary max-w-xl leading-relaxed">
                Laptops, audio de referencia, monitores y dispositivos insignia seleccionados por su rendimiento real, diseño y respaldo oficial.
              </p>

              <div class="flex flex-wrap items-center gap-4 pt-1">
                <a routerLink="/catalogo">
                  <app-button variant="primary" size="lg">
                    <span class="inline-flex items-center gap-2">
                      Explorar catálogo
                      <lucide-icon [img]="ArrowRight" [size]="17"></lucide-icon>
                    </span>
                  </app-button>
                </a>

                <a [routerLink]="['/catalogo']" [queryParams]="{ en_oferta: 'true' }">
                  <app-button variant="secondary" size="lg">
                    <span class="inline-flex items-center gap-2">
                      <lucide-icon [img]="Tag" [size]="16"></lucide-icon>
                      Ver ofertas
                    </span>
                  </app-button>
                </a>
              </div>

              <div class="pt-4 border-t border-border-subtle/80 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-text-secondary">
                <span class="inline-flex items-center gap-2">
                  <lucide-icon [img]="Truck" [size]="15" class="text-accent-primary"></lucide-icon>
                  Envío express 24–48h
                </span>
                <span class="inline-flex items-center gap-2">
                  <lucide-icon [img]="ShieldCheck" [size]="15" class="text-accent-primary"></lucide-icon>
                  Garantía oficial 2 años
                </span>
                <span class="inline-flex items-center gap-2">
                  <lucide-icon [img]="CreditCard" [size]="15" class="text-accent-primary"></lucide-icon>
                  Pago protegido con Stripe
                </span>
              </div>
            </div>

            <!-- Right Featured Hardware Card -->
            <div class="lg:col-span-5">
              <div
                *ngIf="loading()"
                class="aspect-[4/4.4] rounded-card border border-border-subtle bg-bg-surface animate-pulse"
              ></div>

              <a
                *ngIf="!loading() && featuredProduct() as hero"
                [routerLink]="['/producto', getProductSlug(hero)]"
                class="group relative block rounded-card border border-border-subtle bg-bg-surface/95 p-6 sm:p-7 overflow-hidden transition-all duration-300 hover:border-accent-primary hover:shadow-[0_0_32px_rgba(223,227,29,0.14)]"
              >
                <div class="flex items-center justify-between gap-3 mb-5">
                  <span class="text-[11px] font-bold uppercase tracking-[0.22em] text-text-secondary">
                    Destacado · {{ hero.categoria_nombre || 'ProTech' }}
                  </span>
                  <span
                    *ngIf="hero.precio_oferta"
                    class="px-2.5 py-1 rounded-pill bg-accent-primary text-text-inverse text-xs font-bold"
                  >
                    -{{ getDiscountPercentage(hero) }}%
                  </span>
                </div>

                <div
                  class="aspect-[4/3] rounded-sm overflow-hidden flex items-center justify-center p-6 mb-6"
                  [ngClass]="requiresWhiteBg(hero.categoria_nombre) ? 'bg-white' : 'bg-bg-main/70'"
                >
                  <img
                    [src]="hero.imagen_url || 'https://placehold.co/600x450/1E293B/38BDF8?text=PROTECH'"
                    [alt]="hero.nombre"
                    class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div class="flex items-end justify-between gap-4">
                  <div class="min-w-0">
                    <h2 class="text-xl sm:text-2xl font-bold text-text-primary group-hover:text-accent-primary transition-colors truncate">
                      {{ hero.nombre }}
                    </h2>
                    <div class="mt-2 flex items-baseline gap-2.5">
                      <span class="text-2xl font-bold text-text-primary">
                        {{ (hero.precio_oferta || hero.precio) | currency:'PEN':'S/ ' }}
                      </span>
                      <span *ngIf="hero.precio_oferta" class="text-sm text-text-secondary line-through">
                        {{ hero.precio | currency:'PEN':'S/ ' }}
                      </span>
                    </div>
                  </div>

                  <span class="shrink-0 w-10 h-10 rounded-full border border-border-subtle flex items-center justify-center text-text-primary group-hover:bg-accent-primary group-hover:text-text-inverse group-hover:border-accent-primary transition-all">
                    <lucide-icon [img]="ArrowRight" [size]="18"></lucide-icon>
                  </span>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- Explora por Categoría -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Categorías</p>
            <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Explora por departamento</h2>
          </div>

          <a
            routerLink="/categorias"
            class="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent-primary transition-colors"
          >
            Ver todas las categorías
            <lucide-icon [img]="ArrowRight" [size]="15"></lucide-icon>
          </a>
        </div>

        <div *ngIf="loading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div *ngFor="let i of [1,2,3,4,5,6]" class="h-36 rounded-card border border-border-subtle bg-bg-surface animate-pulse"></div>
        </div>

        <div *ngIf="!loading() && visibleCategorias().length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <a
            *ngFor="let cat of visibleCategorias(); trackBy: trackById"
            [routerLink]="['/catalogo']"
            [queryParams]="{ categoria_id: cat.id }"
            class="group flex flex-col justify-between rounded-card border border-border-subtle bg-bg-surface p-6 transition-all duration-300 hover:border-accent-primary hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(223,227,29,0.1)]"
          >
            <div class="flex items-start justify-between gap-4 mb-5">
              <div class="w-11 h-11 rounded-sm border border-border-subtle bg-bg-main flex items-center justify-center text-accent-primary group-hover:bg-accent-primary group-hover:text-text-inverse group-hover:border-accent-primary transition-colors">
                <lucide-icon [img]="getCategoryIcon(cat.slug, cat.nombre)" [size]="20"></lucide-icon>
              </div>
              <lucide-icon
                [img]="ArrowRight"
                [size]="16"
                class="text-text-secondary group-hover:text-accent-primary group-hover:translate-x-1 transition-all"
              ></lucide-icon>
            </div>

            <div>
              <h3 class="text-lg font-bold text-text-primary group-hover:text-accent-primary transition-colors">
                {{ cat.nombre }}
              </h3>
              <p class="text-sm text-text-secondary mt-1 line-clamp-2">
                {{ cat.descripcion || 'Descubre los equipos seleccionados de esta categoría.' }}
              </p>
            </div>
          </a>
        </div>
      </section>

      <!-- Ofertas Destacadas -->
      <section *ngIf="loading() || ofertas().length > 0" class="border-y border-border-subtle bg-bg-surface/35">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Promociones</p>
              <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Ofertas destacadas</h2>
            </div>

            <a
              [routerLink]="['/catalogo']"
              [queryParams]="{ en_oferta: 'true' }"
              class="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent-primary transition-colors"
            >
              Ver todas las ofertas
              <lucide-icon [img]="ArrowRight" [size]="15"></lucide-icon>
            </a>
          </div>

          <div *ngIf="loading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div *ngFor="let i of [1,2,3,4]" class="aspect-[4/5] rounded-card border border-border-subtle bg-bg-surface animate-pulse"></div>
          </div>

          <div *ngIf="!loading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <app-product-card
              *ngFor="let product of ofertas(); trackBy: trackById"
              [product]="product"
              [requiresWhiteBg]="requiresWhiteBg(product.categoria_nombre)"
              (onAddToCart)="addToCart($event)"
            ></app-product-card>
          </div>
        </div>
      </section>

      <!-- Nuevos Ingresos -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Recién llegados</p>
            <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Nuevos ingresos</h2>
          </div>

          <a
            routerLink="/catalogo"
            class="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent-primary transition-colors"
          >
            Ver catálogo completo
            <lucide-icon [img]="ArrowRight" [size]="15"></lucide-icon>
          </a>
        </div>

        <div *ngIf="loading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div *ngFor="let i of [1,2,3,4]" class="aspect-[4/5] rounded-card border border-border-subtle bg-bg-surface animate-pulse"></div>
        </div>

        <div *ngIf="!loading() && nuevos().length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <app-product-card
            *ngFor="let product of nuevos(); trackBy: trackById"
            [product]="product"
            [isNew]="true"
            [requiresWhiteBg]="requiresWhiteBg(product.categoria_nombre)"
            (onAddToCart)="addToCart($event)"
          ></app-product-card>
        </div>
      </section>

      <!-- Marcas Oficiales -->
      <section *ngIf="!loading() && marcas().length > 0" class="border-t border-border-subtle bg-bg-surface/35">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Partners</p>
              <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Marcas oficiales</h2>
            </div>

            <a
              routerLink="/marcas"
              class="inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent-primary transition-colors"
            >
              Explorar directorio de marcas
              <lucide-icon [img]="ArrowRight" [size]="15"></lucide-icon>
            </a>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            <a
              *ngFor="let brand of visibleMarcas(); trackBy: trackById"
              [routerLink]="['/catalogo']"
              [queryParams]="{ marca_id: brand.id }"
              class="group flex items-center justify-between rounded-sm border border-border-subtle bg-bg-surface px-4 py-4 transition-all duration-200 hover:border-accent-primary hover:bg-bg-surface-hover"
            >
              <span class="font-bold tracking-tight text-text-secondary group-hover:text-text-primary transition-colors truncate">
                {{ brand.nombre }}
              </span>
              <lucide-icon
                [img]="ArrowRight"
                [size]="14"
                class="shrink-0 text-text-secondary/50 group-hover:text-accent-primary group-hover:translate-x-0.5 transition-all"
              ></lucide-icon>
            </a>
          </div>
        </div>
      </section>

      <!-- Pilares de Confianza -->
      <section class="border-t border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="flex items-start gap-4 rounded-card border border-border-subtle bg-bg-surface/60 p-6">
              <div class="p-3 rounded-sm bg-bg-main border border-border-subtle text-accent-primary shrink-0">
                <lucide-icon [img]="Truck" [size]="20"></lucide-icon>
              </div>
              <div>
                <h3 class="font-bold text-text-primary">Envío Express</h3>
                <p class="text-sm text-text-secondary mt-1">Despacho rápido y entrega garantizada en 24 a 48 horas laborables.</p>
              </div>
            </div>

            <div class="flex items-start gap-4 rounded-card border border-border-subtle bg-bg-surface/60 p-6">
              <div class="p-3 rounded-sm bg-bg-main border border-border-subtle text-accent-primary shrink-0">
                <lucide-icon [img]="ShieldCheck" [size]="20"></lucide-icon>
              </div>
              <div>
                <h3 class="font-bold text-text-primary">Garantía Extendida</h3>
                <p class="text-sm text-text-secondary mt-1">2 años de cobertura directa contra defectos de fábrica en todos los equipos.</p>
              </div>
            </div>

            <div class="flex items-start gap-4 rounded-card border border-border-subtle bg-bg-surface/60 p-6">
              <div class="p-3 rounded-sm bg-bg-main border border-border-subtle text-accent-primary shrink-0">
                <lucide-icon [img]="CreditCard" [size]="20"></lucide-icon>
              </div>
              <div>
                <h3 class="font-bold text-text-primary">Checkout Seguro</h3>
                <p class="text-sm text-text-secondary mt-1">Transacciones encriptadas con Stripe y seguimiento de pedidos en tiempo real.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [],
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly seoService = inject(SeoService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly ofertas = signal<ProductData[]>([]);
  readonly nuevos = signal<ProductData[]>([]);

  readonly visibleCategorias = computed(() => this.categorias().slice(0, 6));
  readonly visibleMarcas = computed(() => this.marcas().slice(0, 12));
  readonly featuredProduct = computed<ProductData | null>(() => {
    const deals = this.ofertas();
    if (deals.length > 0) {
      return deals[0];
    }
    const latest = this.nuevos();
    return latest.length > 0 ? latest[0] : null;
  });

  readonly ArrowRight = ArrowRight;
  readonly Sparkles = Sparkles;
  readonly Tag = Tag;
  readonly Truck = Truck;
  readonly ShieldCheck = ShieldCheck;
  readonly CreditCard = CreditCard;

  ngOnInit(): void {
    this.seoService.setHomeSeo();

    forkJoin({
      categorias: this.productService.getCategorias(),
      marcas: this.productService.getMarcas(),
      ofertas: this.productService.getProductos({ page: 1, page_size: 4, en_oferta: true, orden: 'reciente' }),
      nuevos: this.productService.getProductos({ page: 1, page_size: 4, orden: 'reciente' }),
    })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: ({ categorias, marcas, ofertas, nuevos }) => {
          this.categorias.set(categorias.items);
          this.marcas.set(marcas.items);
          this.ofertas.set(ofertas.items);
          this.nuevos.set(nuevos.items);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  addToCart(product: ProductData): void {
    if (typeof product.stock_disponible === 'number' && product.stock_disponible <= 0) {
      this.toast.warning('Este producto está agotado.', 'Carrito');
      return;
    }
    this.cartService.addToCart(product, 1);
  }

  requiresWhiteBg(categoriaNombre?: string | null): boolean {
    return categoriaNombre === 'Wearables' || categoriaNombre === 'Audio';
  }

  getProductSlug(product: ProductData): string {
    if (product.slug && product.slug.trim()) {
      return product.slug;
    }
    return product.nombre
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
  }

  getDiscountPercentage(product: ProductData): number {
    if (!product.precio_oferta || product.precio_oferta >= product.precio) {
      return 0;
    }
    return Math.round((1 - product.precio_oferta / product.precio) * 100);
  }

  getCategoryIcon(slug: string, nombre: string) {
    const key = `${slug} ${nombre}`.toLowerCase();
    if (key.includes('laptop') || key.includes('portatil')) return Laptop;
    if (key.includes('phone') || key.includes('celular') || key.includes('movil')) return Smartphone;
    if (key.includes('tv') || key.includes('televisor')) return Tv;
    if (key.includes('audio') || key.includes('audifono') || key.includes('sonido')) return Headphones;
    if (key.includes('tablet') || key.includes('ipad')) return Tablet;
    if (key.includes('watch') || key.includes('reloj') || key.includes('wearable')) return Watch;
    if (key.includes('monitor') || key.includes('pantalla')) return Monitor;
    return Cpu;
  }

  trackById(index: number, item: { id: number }): number {
    return item.id;
  }
}
