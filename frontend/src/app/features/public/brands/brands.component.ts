import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ArrowRight, LucideAngularModule, Search } from 'lucide-angular';
import { Marca, ProductService } from '../../../core/services/product.service';
import { SeoService } from '../../../core/services/seo.service';
import { ButtonComponent } from '../../../shared/components/button/button.component';

@Component({
  selector: 'app-brands',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, LucideAngularModule, ButtonComponent],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <!-- Header -->
      <div class="mb-10 border-b border-border-subtle pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div class="max-w-2xl">
          <p class="text-xs uppercase tracking-[0.22em] text-accent-primary font-semibold mb-2">Partners</p>
          <h1 class="text-4xl font-bold text-text-primary tracking-tight mb-2">Marcas Oficiales</h1>
          <p class="text-text-secondary">
            Selecciona una marca para ver directamente todos sus dispositivos disponibles en ProTech.
          </p>
        </div>

        <div class="relative w-full lg:w-72">
          <lucide-icon [img]="Search" [size]="16" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"></lucide-icon>
          <input
            type="search"
            placeholder="Buscar marca..."
            class="w-full bg-bg-surface border border-border-subtle rounded-pill py-2.5 pl-10 pr-4 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
            [ngModel]="searchTerm()"
            (ngModelChange)="searchTerm.set($event)"
          />
        </div>
      </div>

      <!-- Counter -->
      <div *ngIf="!loading()" class="mb-6 flex items-center justify-between text-sm text-text-secondary">
        <span>
          {{ filteredMarcas().length }} marca{{ filteredMarcas().length === 1 ? '' : 's' }} disponible{{ filteredMarcas().length === 1 ? '' : 's' }}
        </span>
        <a routerLink="/catalogo" class="inline-flex items-center gap-1.5 hover:text-accent-primary transition-colors">
          Ver todo el catálogo
          <lucide-icon [img]="ArrowRight" [size]="14"></lucide-icon>
        </a>
      </div>

      <!-- Loading Skeletons -->
      <div *ngIf="loading()" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        <div *ngFor="let i of [1,2,3,4,5,6,7,8]" class="h-32 rounded-card border border-border-subtle bg-bg-surface animate-pulse"></div>
      </div>

      <!-- Brands Grid -->
      <div *ngIf="!loading() && filteredMarcas().length > 0" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        <a
          *ngFor="let brand of filteredMarcas(); trackBy: trackById"
          [routerLink]="['/catalogo']"
          [queryParams]="{ marca_id: brand.id }"
          class="group flex flex-col justify-between rounded-card border border-border-subtle bg-bg-surface p-6 transition-all duration-300 hover:border-accent-primary hover:-translate-y-0.5 hover:shadow-[0_0_24px_rgba(223,227,29,0.12)]"
        >
          <div class="flex items-center justify-between gap-3 mb-6">
            <div class="w-11 h-11 rounded-sm border border-border-subtle bg-bg-main flex items-center justify-center font-bold text-sm tracking-tight text-accent-primary group-hover:bg-accent-primary group-hover:text-text-inverse group-hover:border-accent-primary transition-colors">
              {{ getMonogram(brand.nombre) }}
            </div>
            <lucide-icon
              [img]="ArrowRight"
              [size]="16"
              class="text-text-secondary group-hover:text-accent-primary group-hover:translate-x-1 transition-all"
            ></lucide-icon>
          </div>

          <div>
            <h2 class="text-xl font-bold text-text-primary group-hover:text-accent-primary transition-colors">
              {{ brand.nombre }}
            </h2>
            <p class="text-xs text-text-secondary mt-1 uppercase tracking-[0.14em]">
              Ver productos
            </p>
          </div>
        </a>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading() && filteredMarcas().length === 0" class="flex flex-col items-center justify-center py-20 text-center">
        <div class="w-14 h-14 mb-4 rounded-full bg-bg-surface border border-border-subtle flex items-center justify-center text-text-secondary">
          <lucide-icon [img]="Search" [size]="22"></lucide-icon>
        </div>
        <h3 class="text-xl font-bold text-text-primary mb-2">Sin resultados</h3>
        <p class="text-text-secondary mb-6">No encontramos marcas que coincidan con "{{ searchTerm() }}".</p>
        <app-button variant="secondary" (onClick)="searchTerm.set('')">Limpiar búsqueda</app-button>
      </div>
    </div>
  `,
  styles: [],
})
export class BrandsComponent implements OnInit, OnDestroy {
  private readonly productService = inject(ProductService);
  private readonly seoService = inject(SeoService);
  private readonly destroy$ = new Subject<void>();

  readonly loading = signal(true);
  readonly marcas = signal<Marca[]>([]);
  readonly searchTerm = signal('');

  readonly filteredMarcas = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    if (!query) {
      return this.marcas();
    }
    return this.marcas().filter((brand) => brand.nombre.toLowerCase().includes(query));
  });

  readonly Search = Search;
  readonly ArrowRight = ArrowRight;

  ngOnInit(): void {
    this.seoService.setBrandsSeo();
    this.productService
      .getMarcas()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.marcas.set(res.items);
          this.loading.set(false);
        },
        error: () => {
          this.marcas.set([]);
          this.loading.set(false);
        },
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getMonogram(nombre: string): string {
    const clean = nombre.trim();
    if (!clean) return 'PR';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  trackById(index: number, item: Marca): number {
    return item.id;
  }
}
