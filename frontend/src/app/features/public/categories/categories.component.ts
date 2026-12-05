import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import {
  ArrowRight,
  Cpu,
  Headphones,
  Laptop,
  LucideAngularModule,
  Monitor,
  Search,
  Smartphone,
  Tablet,
  Tv,
  Watch,
} from 'lucide-angular';
import { Categoria, ProductService } from '../../../core/services/product.service';
import { SeoService } from '../../../core/services/seo.service';
import { ButtonComponent } from '../../../shared/components/button/button.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideAngularModule, ButtonComponent],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <!-- Header -->
      <div class="mb-10 border-b border-border-subtle pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div class="max-w-2xl">
          <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Departamentos</p>
          <h1 class="text-4xl font-bold text-text-primary tracking-tight mb-2">Categorías</h1>
          <p class="text-text-secondary">
            Elige un departamento para explorar sus productos con filtros de marca, precio y promociones.
          </p>
        </div>

        <div class="relative w-full lg:w-72">
          <lucide-icon [img]="Search" [size]="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"></lucide-icon>
          <input
            type="search"
            placeholder="Filtrar categorías..."
            class="w-full bg-bg-surface border border-border-subtle rounded-pill py-2.5 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
          />
        </div>
      </div>

      <!-- Counter -->
      <div *ngIf="!loading()" class="mb-6 flex items-center justify-between text-sm text-text-secondary">
        <span>
          {{ filteredCategorias().length }} categoría{{ filteredCategorias().length === 1 ? '' : 's' }} disponible{{ filteredCategorias().length === 1 ? '' : 's' }}
        </span>
        <a routerLink="/catalogo" class="inline-flex items-center gap-1.5 hover:text-accent-primary transition-colors">
          Ver todo el catálogo
          <lucide-icon [img]="ArrowRight" [size]="14"></lucide-icon>
        </a>
      </div>

      <!-- Loading Skeletons -->
      <div *ngIf="loading()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div *ngFor="let i of [1,2,3,4,5,6]" class="h-48 rounded-card border border-border-subtle bg-bg-surface animate-pulse"></div>
      </div>

      <!-- Categories Grid -->
      <div *ngIf="!loading() && filteredCategorias().length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <a
          *ngFor="let cat of filteredCategorias(); trackBy: trackById"
          [routerLink]="['/catalogo']"
          [queryParams]="{ categoria_id: cat.id }"
          class="group flex flex-col justify-between rounded-card border border-border-subtle bg-bg-surface p-7 transition-all duration-300 hover:border-accent-primary hover:-translate-y-0.5 hover:shadow-[0_0_24px_rgba(223,227,29,0.12)]"
        >
          <div>
            <div class="flex items-start justify-between gap-4 mb-6">
              <div class="w-12 h-12 rounded-sm border border-border-subtle bg-bg-main flex items-center justify-center text-accent-primary group-hover:bg-accent-primary group-hover:text-text-inverse group-hover:border-accent-primary transition-colors">
                <lucide-icon [img]="getCategoryIcon(cat.slug, cat.nombre)" [size]="22"></lucide-icon>
              </div>
              <span class="text-[11px] uppercase tracking-[0.18em] text-text-secondary/70 font-mono">
                /{{ cat.slug }}
              </span>
            </div>

            <h2 class="text-xl font-bold text-text-primary group-hover:text-accent-primary transition-colors">
              {{ cat.nombre }}
            </h2>
            <p class="text-sm text-text-secondary mt-2 leading-relaxed">
              {{ cat.descripcion || 'Explora los últimos lanzamientos y equipos seleccionados en esta categoría.' }}
            </p>
          </div>

          <div class="mt-6 pt-4 border-t border-border-subtle/70 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-text-secondary group-hover:text-accent-primary transition-colors">
            <span>Explorar productos</span>
            <lucide-icon [img]="ArrowRight" [size]="15" class="group-hover:translate-x-1 transition-transform"></lucide-icon>
          </div>
        </a>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading() && filteredCategorias().length === 0" class="flex flex-col items-center justify-center py-20 text-center">
        <div class="w-14 h-14 mb-4 rounded-full bg-bg-surface border border-border-subtle flex items-center justify-center text-text-secondary">
          <lucide-icon [img]="Search" [size]="22"></lucide-icon>
        </div>
        <h3 class="text-xl font-bold text-text-primary mb-2">Sin resultados</h3>
        <p class="text-text-secondary mb-6">No encontramos categorías que coincidan con "{{ searchTerm() }}".</p>
        <app-button variant="secondary" (onClick)="searchTerm.set('')">Limpiar búsqueda</app-button>
      </div>
    </div>
  `,
  styles: [],
})
export class CategoriesComponent implements OnInit, OnDestroy {
  private readonly productService = inject(ProductService);
  private readonly seoService = inject(SeoService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly categorias = signal<Categoria[]>([]);
  readonly searchTerm = signal('');

  readonly filteredCategorias = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.categorias();
    }
    return this.categorias().filter(
      (cat) =>
        cat.nombre.toLowerCase().includes(query) ||
        (cat.descripcion ?? '').toLowerCase().includes(query)
    );
  });

  readonly Search = Search;
  readonly ArrowRight = ArrowRight;

  ngOnInit(): void {
    this.seoService.setCategoriesSeo();
    this.productService
      .getCategorias()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.categorias.set(res.items);
          this.loading.set(false);
        },
        error: () => {
          this.categorias.set([]);
          this.loading.set(false);
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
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

  trackById(index: number, item: Categoria): number {
    return item.id;
  }
}
