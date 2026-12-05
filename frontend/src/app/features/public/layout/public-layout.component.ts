import { Component, HostListener, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { LucideAngularModule, Search, ShoppingBag, User, Menu, LogOut, X, AlertTriangle, Tag } from 'lucide-angular';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { CheckoutService } from '../../../core/services/checkout.service';
import { CartSidebarComponent } from '../../../shared/components/cart-sidebar/cart-sidebar.component';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterOutlet, RouterModule, LucideAngularModule, CartSidebarComponent],
  template: `
    <div class="min-h-screen flex flex-col bg-bg-main text-text-primary">

      <!-- Navbar -->
      <header class="sticky top-0 z-50 bg-bg-main/90 backdrop-blur-md border-b border-border-subtle">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

          <!-- Logo -->
          <div class="flex-shrink-0 flex items-center cursor-pointer" routerLink="/" (click)="closeNavigationLayers()">
            <div class="w-8 h-8 rounded-sm bg-accent-primary flex items-center justify-center mr-3">
              <span class="text-text-inverse font-bold font-sans tracking-tighter">PR</span>
            </div>
            <span class="text-xl font-bold tracking-tight">ProTech</span>
          </div>

          <!-- Navigation Links (Desktop) -->
          <nav class="hidden md:flex items-center space-x-7">
            <a
              routerLink="/"
              (click)="closeNavigationLayers()"
              class="transition-all duration-200 hover:text-accent-primary hover:-translate-y-0.5 cursor-pointer"
              [ngClass]="isOnHomeRoute() ? 'text-text-primary font-medium' : 'text-text-secondary'"
            >
              Inicio
            </a>

            <button
              type="button"
              class="transition-all duration-200 hover:text-accent-primary hover:-translate-y-0.5 cursor-pointer"
              [ngClass]="isOnCatalogRoute() && !isOnOffersRoute() ? 'text-text-primary font-medium' : 'text-text-secondary'"
              (click)="navigateToCatalog()"
            >
              Catálogo
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 transition-all duration-200 hover:text-accent-primary hover:-translate-y-0.5 cursor-pointer"
              [ngClass]="isOnOffersRoute() ? 'text-accent-primary font-semibold' : 'text-text-secondary'"
              (click)="navigateToOffers()"
            >
              <lucide-icon [img]="Tag" [size]="14"></lucide-icon>
              Ofertas
            </button>

            <a
              routerLink="/categorias"
              (click)="closeNavigationLayers()"
              class="transition-all duration-200 hover:text-accent-primary hover:-translate-y-0.5 cursor-pointer"
              [ngClass]="isOnPath('/categorias') ? 'text-text-primary font-medium' : 'text-text-secondary'"
            >
              Categorías
            </a>

            <a
              routerLink="/marcas"
              (click)="closeNavigationLayers()"
              class="transition-all duration-200 hover:text-accent-primary hover:-translate-y-0.5 cursor-pointer"
              [ngClass]="isOnPath('/marcas') ? 'text-text-primary font-medium' : 'text-text-secondary'"
            >
              Marcas
            </a>
          </nav>

          <!-- Icons -->
          <div class="flex items-center space-x-5">
            <button
              class="text-text-secondary hover:text-text-primary transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
              [ngClass]="isSearchOpen() ? 'text-accent-primary' : ''"
              aria-label="Buscar"
              type="button"
              (click)="toggleSearch()"
            >
              <lucide-icon [img]="Search" [size]="20"></lucide-icon>
            </button>

            <!-- Login / Profile -->
            <button
              *ngIf="!authService.isAuthenticated()"
              class="text-text-secondary hover:text-text-primary transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
              aria-label="Iniciar sesión"
              routerLink="/auth/login"
            >
              <lucide-icon [img]="User" [size]="20"></lucide-icon>
            </button>

            <div *ngIf="authService.isAuthenticated()" class="flex items-center space-x-4">
              <button
                *ngIf="!authService.isAdmin()"
                class="text-text-secondary transition-all duration-200 hover:text-text-primary hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
                [ngClass]="isOnPath('/mi-perfil') ? 'text-accent-primary' : ''"
                aria-label="Mi perfil"
                routerLink="/mi-perfil"
                (click)="closeNavigationLayers()"
              >
                <lucide-icon [img]="User" [size]="20"></lucide-icon>
              </button>

              <button
                *ngIf="authService.isAdmin()"
                class="text-accent-primary hover:text-accent-hover transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
                aria-label="Panel de Administración"
                routerLink="/admin/dashboard"
                (click)="closeNavigationLayers()"
              >
                <lucide-icon [img]="User" [size]="20"></lucide-icon>
              </button>

              <button
                (click)="authService.logout()"
                class="text-text-secondary hover:text-red-400 transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none cursor-pointer"
                aria-label="Cerrar sesión"
              >
                <lucide-icon [img]="LogOut" [size]="20"></lucide-icon>
              </button>
            </div>

            <!-- Cart Toggle -->
            <button
              (click)="isCartOpen.set(true)"
              class="relative text-text-secondary hover:text-text-primary transition-all duration-200 hover:scale-110 active:scale-95 focus:outline-none group cursor-pointer"
              aria-label="Carrito"
            >
              <lucide-icon [img]="ShoppingBag" [size]="20"></lucide-icon>
              <!-- Cart Badge -->
              <span
                *ngIf="cartService.totalItems() > 0"
                class="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent-primary text-[10px] font-bold text-text-inverse ring-2 ring-bg-main group-hover:scale-110 transition-transform"
              >
                {{ cartService.totalItems() }}
              </span>
            </button>

            <!-- Mobile Menu -->
            <button
              class="md:hidden text-text-secondary hover:text-text-primary focus:outline-none ml-2 cursor-pointer"
              aria-label="Menú"
              type="button"
              (click)="toggleMobileMenu()"
            >
              <lucide-icon [img]="isMobileMenuOpen() ? X : Menu" [size]="24"></lucide-icon>
            </button>
          </div>
        </div>

        <!-- Unified Search Bar -->
        <div *ngIf="isSearchOpen()" class="border-t border-border-subtle bg-bg-surface/90">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
            <input
              type="search"
              class="w-full bg-bg-main border border-border-subtle rounded-pill px-4 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
              placeholder="Busca por nombre o SKU..."
              [ngModel]="headerSearch()"
              (ngModelChange)="headerSearch.set($event)"
              (keyup.enter)="submitHeaderSearch()"
            >
            <button class="text-sm px-4 py-2 rounded-pill bg-accent-primary text-text-inverse font-medium hover:bg-accent-hover transition-colors cursor-pointer" type="button" (click)="submitHeaderSearch()">
              Buscar
            </button>
          </div>
        </div>

        <!-- Mobile Navigation -->
        <div *ngIf="isMobileMenuOpen()" class="md:hidden border-t border-border-subtle bg-bg-surface/95">
          <div class="max-w-7xl mx-auto px-4 py-4 flex flex-col space-y-2">
            <a
              routerLink="/"
              (click)="closeNavigationLayers()"
              class="px-3 py-2.5 rounded-sm text-sm transition-colors"
              [ngClass]="isOnHomeRoute() ? 'bg-bg-main text-text-primary font-semibold' : 'text-text-secondary hover:text-text-primary'"
            >
              Inicio
            </a>

            <button
              type="button"
              class="w-full text-left px-3 py-2.5 rounded-sm text-sm transition-colors"
              [ngClass]="isOnCatalogRoute() && !isOnOffersRoute() ? 'bg-bg-main text-text-primary font-semibold' : 'text-text-secondary hover:text-text-primary'"
              (click)="navigateToCatalog()"
            >
              Catálogo
            </button>

            <button
              type="button"
              class="w-full text-left px-3 py-2.5 rounded-sm text-sm inline-flex items-center gap-2 transition-colors"
              [ngClass]="isOnOffersRoute() ? 'bg-accent-primary/10 text-accent-primary font-semibold' : 'text-text-secondary hover:text-accent-primary'"
              (click)="navigateToOffers()"
            >
              <lucide-icon [img]="Tag" [size]="14"></lucide-icon>
              Ofertas
            </button>

            <a
              routerLink="/categorias"
              (click)="closeNavigationLayers()"
              class="px-3 py-2.5 rounded-sm text-sm transition-colors"
              [ngClass]="isOnPath('/categorias') ? 'bg-bg-main text-text-primary font-semibold' : 'text-text-secondary hover:text-text-primary'"
            >
              Categorías
            </a>

            <a
              routerLink="/marcas"
              (click)="closeNavigationLayers()"
              class="px-3 py-2.5 rounded-sm text-sm transition-colors"
              [ngClass]="isOnPath('/marcas') ? 'bg-bg-main text-text-primary font-semibold' : 'text-text-secondary hover:text-text-primary'"
            >
              Marcas
            </a>

            <button
              *ngIf="authService.isAuthenticated() && !authService.isAdmin()"
              type="button"
              class="w-full text-left px-3 py-2.5 rounded-sm text-sm border-t border-border-subtle pt-3 text-text-secondary hover:text-text-primary"
              (click)="goToProfile()"
            >
              Mi perfil y pedidos
            </button>
          </div>
        </div>
      </header>

      <!-- Pending Orders Alert -->
      <div
        *ngIf="authService.isAuthenticated() && !authService.isAdmin() && pendingOrdersCount() > 0"
        class="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2"
      >
        <div class="max-w-7xl mx-auto flex items-center justify-center gap-2 text-sm">
          <lucide-icon [img]="AlertTriangle" [size]="16" class="text-amber-400"></lucide-icon>
          <span class="text-amber-200">
            Tienes <strong class="text-amber-100">{{ pendingOrdersCount() }}</strong> pedido{{ pendingOrdersCount() > 1 ? 's' : '' }} pendiente{{ pendingOrdersCount() > 1 ? 's' : '' }} de pago.
          </span>
          <button
            type="button"
            class="text-amber-100 underline hover:text-white transition-colors ml-1 cursor-pointer"
            routerLink="/mi-perfil"
            (click)="closeNavigationLayers()"
          >
            Ver en historial
          </button>
        </div>
      </div>

      <!-- Main Content Area -->
      <main class="flex-grow">
        <router-outlet></router-outlet>
      </main>

      <!-- Footer -->
      <footer id="site-footer" class="bg-bg-surface border-t border-border-subtle pt-16 pb-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            <div class="md:col-span-1">
              <div class="flex items-center mb-4">
                <div class="w-6 h-6 rounded-sm bg-accent-primary flex items-center justify-center mr-2">
                  <span class="text-text-inverse font-bold text-xs tracking-tighter">PR</span>
                </div>
                <span class="text-lg font-bold">ProTech</span>
              </div>
              <p class="text-text-secondary text-sm leading-relaxed">
                Equipamiento premium para el profesional moderno. Elegancia, rendimiento y calidad inigualable en cada dispositivo.
              </p>
            </div>

            <div>
              <h4 class="text-text-primary font-bold mb-4">Tienda</h4>
              <ul class="space-y-2 text-sm text-text-secondary">
                <li><button type="button" class="hover:text-accent-primary transition-colors cursor-pointer" (click)="navigateToCatalog()">Todos los productos</button></li>
                <li><button type="button" class="hover:text-accent-primary transition-colors cursor-pointer" (click)="navigateToOffers()">Ofertas</button></li>
                <li><a routerLink="/categorias" (click)="closeNavigationLayers()" class="hover:text-accent-primary transition-colors">Categorías</a></li>
                <li><a routerLink="/marcas" (click)="closeNavigationLayers()" class="hover:text-accent-primary transition-colors">Marcas</a></li>
                <li><button type="button" class="hover:text-accent-primary transition-colors cursor-pointer" (click)="navigateToCatalog('precio_desc')">Premium</button></li>
              </ul>
            </div>

            <div>
              <h4 class="text-text-primary font-bold mb-4">Soporte</h4>
              <ul class="space-y-2 text-sm text-text-secondary">
                <li><a href="#site-footer" class="hover:text-accent-primary transition-colors">Preguntas Frecuentes</a></li>
                <li><a href="#site-footer" class="hover:text-accent-primary transition-colors">Envíos y Devoluciones</a></li>
                <li><a href="#site-footer" class="hover:text-accent-primary transition-colors">Contáctanos</a></li>
              </ul>
            </div>

            <div>
              <h4 class="text-text-primary font-bold mb-4">Mantente al día</h4>
              <p class="text-text-secondary text-sm mb-4">Suscríbete a nuestro boletín para lanzamientos exclusivos.</p>
              <div class="flex">
                <input type="email" placeholder="Correo electrónico" class="bg-bg-main border border-border-subtle rounded-l-sm px-4 py-2 text-sm w-full focus:outline-none focus:border-accent-primary text-text-primary">
                <button class="bg-accent-primary text-text-inverse font-medium px-4 py-2 rounded-r-sm hover:bg-accent-hover transition-colors text-sm cursor-pointer">
                  Suscribirse
                </button>
              </div>
            </div>
          </div>

          <div class="border-t border-border-subtle pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-text-secondary">
            <p>&copy; 2026 ProTech Inc. Todos los derechos reservados.</p>
            <div class="flex space-x-4 mt-4 md:mt-0">
              <a href="#" class="hover:text-text-primary">Política de Privacidad</a>
              <a href="#" class="hover:text-text-primary">Términos de Servicio</a>
            </div>
          </div>
        </div>
      </footer>
      
      <!-- Shopping Cart Sidebar -->
      <app-cart-sidebar [isOpen]="isCartOpen()" (close)="isCartOpen.set(false)"></app-cart-sidebar>
    </div>
  `,
  styles: []
})
export class PublicLayoutComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly router = inject(Router);

  cartService = inject(CartService);
  authService = inject(AuthService);
  private readonly checkoutService = inject(CheckoutService);
  isCartOpen = signal(false);
  pendingOrdersCount = signal(0);
  isSearchOpen = signal(false);
  isMobileMenuOpen = signal(false);
  headerSearch = signal('');

  readonly Search = Search;
  readonly ShoppingBag = ShoppingBag;
  readonly User = User;
  readonly Menu = Menu;
  readonly LogOut = LogOut;
  readonly X = X;
  readonly AlertTriangle = AlertTriangle;
  readonly Tag = Tag;

  ngOnInit() {
    this.loadPendingOrders();
  }

  private loadPendingOrders(): void {
    if (!this.authService.isAuthenticated() || this.authService.isAdmin()) {
      return;
    }
    this.checkoutService.getPedidos(1, 100)
      .pipe(takeUntil(this.destroy$))
      .subscribe((res) => {
        const pendientes = res.items.filter((p) => p.estado === 'pendiente');
        this.pendingOrdersCount.set(pendientes.length);
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:keydown.escape')
  onEscapePressed() {
    this.closeNavigationLayers();
  }

  private getCurrentPath(): string {
    return this.router.url.split('?')[0].split('#')[0];
  }

  isOnHomeRoute(): boolean {
    return this.getCurrentPath() === '/';
  }

  isOnCatalogRoute(): boolean {
    return this.getCurrentPath() === '/catalogo';
  }

  isOnOffersRoute(): boolean {
    return this.isOnCatalogRoute() && this.router.url.includes('en_oferta=true');
  }

  isOnPath(path: string): boolean {
    return this.getCurrentPath() === path;
  }

  toggleSearch() {
    this.isSearchOpen.update((value) => !value);
    this.isMobileMenuOpen.set(false);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen.update((value) => !value);
    this.isSearchOpen.set(false);
  }

  closeNavigationLayers() {
    this.isSearchOpen.set(false);
    this.isMobileMenuOpen.set(false);
  }

  submitHeaderSearch() {
    const term = this.headerSearch().trim();
    this.closeNavigationLayers();

    void this.router.navigate(['/catalogo'], {
      queryParams: {
        buscar: term || null,
        page: null,
      },
    });
  }

  navigateToCatalog(orden: 'reciente' | 'precio_desc' = 'reciente') {
    this.closeNavigationLayers();

    void this.router.navigate(['/catalogo'], {
      queryParams: orden === 'reciente' ? {} : { orden, page: null },
    });
  }

  navigateToOffers() {
    this.closeNavigationLayers();

    void this.router.navigate(['/catalogo'], {
      queryParams: { en_oferta: 'true', page: null },
    });
  }

  goToProfile() {
    this.closeNavigationLayers();
    void this.router.navigate(['/mi-perfil']);
  }
}
