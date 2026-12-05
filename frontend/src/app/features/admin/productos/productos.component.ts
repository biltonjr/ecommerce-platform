import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AdminProductoList,
  AdminService,
  EspecificacionProducto,
  PaginatedResponse,
  ProductoCatalogo,
} from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  Boxes,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Image as ImageIcon,
  Loader,
  LucideAngularModule,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-angular';
import { ButtonComponent } from '../../../shared/components/button/button.component';


@Component({
  selector: 'app-admin-productos',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideAngularModule, ButtonComponent],
  template: `
    <div class="max-w-7xl mx-auto space-y-6">
      <section class="rounded-card border border-border-subtle bg-bg-surface/90 p-6 md:p-7">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p class="text-xs uppercase tracking-[0.25em] text-text-secondary">Catalogo</p>
            <h1 class="text-3xl font-black tracking-tight mt-1">Productos</h1>
            <p class="text-text-secondary mt-2 max-w-2xl">
              Crea, edita o desactiva SKUs del inventario principal con control fino de precio y stock minimo.
            </p>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 min-w-[320px]">
            <div class="rounded-sm border border-border-subtle bg-bg-main/60 px-3 py-2">
              <p class="text-xs uppercase tracking-[0.18em] text-text-secondary">Total</p>
              <p class="text-xl font-black mt-1">{{ total() }}</p>
            </div>
            <div class="rounded-sm border border-border-subtle bg-bg-main/60 px-3 py-2">
              <p class="text-xs uppercase tracking-[0.18em] text-text-secondary">Activos</p>
              <p class="text-xl font-black mt-1 text-emerald-400">{{ activosCount() }}</p>
            </div>
            <div class="rounded-sm border border-border-subtle bg-bg-main/60 px-3 py-2">
              <p class="text-xs uppercase tracking-[0.18em] text-text-secondary">Bajo stock</p>
              <p class="text-xl font-black mt-1 text-amber-400">{{ bajoStockCount() }}</p>
            </div>
            <div class="rounded-sm border border-border-subtle bg-bg-main/60 px-3 py-2">
              <p class="text-xs uppercase tracking-[0.18em] text-text-secondary">Agotados</p>
              <p class="text-xl font-black mt-1 text-rose-400">{{ sinStockCount() }}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="rounded-card border border-border-subtle bg-bg-surface/90 p-5 md:p-6 space-y-5">
        <div class="flex flex-col xl:flex-row gap-3 xl:items-center xl:justify-between">
          <div class="relative w-full xl:max-w-md">
            <lucide-icon [img]="Search" [size]="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"></lucide-icon>
            <input
              type="text"
              class="w-full pl-10 pr-3 py-2.5 bg-bg-main border border-border-subtle rounded-sm text-sm focus:outline-none focus:border-accent-primary"
              placeholder="Buscar por nombre o SKU"
              [value]="searchText()"
              (input)="onSearchInput($event)"
              (keyup.enter)="aplicarFiltros()"
            />
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <select
              class="bg-bg-main border border-border-subtle rounded-sm px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
              [value]="categoriaFilter()"
              (change)="onCategoriaChange($event)"
            >
              <option value="">Todas las categorias</option>
              <option *ngFor="let categoria of categorias()" [value]="categoria.id">{{ categoria.nombre }}</option>
            </select>

            <select
              class="bg-bg-main border border-border-subtle rounded-sm px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
              [value]="marcaFilter()"
              (change)="onMarcaChange($event)"
            >
              <option value="">Todas las marcas</option>
              <option *ngFor="let marca of marcas()" [value]="marca.id">{{ marca.nombre }}</option>
            </select>

            <select
              class="bg-bg-main border border-border-subtle rounded-sm px-3 py-2 text-sm text-text-primary focus:outline-none focus:border-accent-primary"
              [value]="estadoFilter()"
              (change)="onEstadoChange($event)"
            >
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Ocultos</option>
            </select>

            <app-button variant="secondary" size="sm" (onClick)="aplicarFiltros()">Filtrar</app-button>
            <app-button variant="ghost" size="sm" (onClick)="resetFiltros()">Limpiar</app-button>
            <app-button variant="primary" size="sm" (onClick)="abrirModalCrear()">
              <span class="inline-flex items-center gap-1.5">
                <lucide-icon [img]="Plus" [size]="13"></lucide-icon>
                Nuevo
              </span>
            </app-button>
          </div>
        </div>

        <div class="overflow-x-auto border border-border-subtle rounded-card">
          <table class="w-full text-left text-sm min-w-[980px]">
            <thead class="bg-bg-main border-b border-border-subtle text-text-secondary uppercase tracking-[0.12em] text-[11px]">
              <tr>
                <th class="px-4 py-3">Producto</th>
                <th class="px-4 py-3">SKU</th>
                <th class="px-4 py-3">Categoria / Marca</th>
                <th class="px-4 py-3">Precio</th>
                <th class="px-4 py-3">Stock</th>
                <th class="px-4 py-3">Estado</th>
                <th class="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>

            <tbody class="divide-y divide-border-subtle">
              <tr *ngIf="loading()">
                <td colspan="7" class="px-4 py-8 text-center text-text-secondary">Cargando productos...</td>
              </tr>

              <tr *ngFor="let product of productos()" class="hover:bg-bg-main/70 transition-colors">
                <td class="px-4 py-3">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-sm border border-border-subtle bg-bg-main overflow-hidden flex items-center justify-center shrink-0">
                      <img [src]="product.imagen_url || 'https://placehold.co/150x150/1E293B/38BDF8?text=NO+IMG'" [alt]="product.nombre" class="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p class="font-semibold text-text-primary line-clamp-1">{{ product.nombre }}</p>
                      <p class="text-xs text-text-secondary line-clamp-1">Slug: {{ product.slug }}</p>
                    </div>
                  </div>
                </td>

                <td class="px-4 py-3 text-text-secondary">{{ product.sku }}</td>

                <td class="px-4 py-3">
                  <p class="text-text-primary">{{ product.categoria_nombre || 'Sin categoria' }}</p>
                  <p class="text-xs text-text-secondary">{{ product.marca_nombre || 'Sin marca' }}</p>
                </td>

                <td class="px-4 py-3">
                  <p class="font-semibold">{{ (product.precio_oferta || product.precio) | currency:'PEN':'S/ ' }}</p>
                  <p *ngIf="product.precio_oferta" class="text-xs line-through text-text-secondary">{{ product.precio | currency:'PEN':'S/ ' }}</p>
                </td>

                <td class="px-4 py-3">
                  <span [ngClass]="{
                    'text-cyan-400': product.stock_disponible > product.stock_minimo,
                    'text-amber-400': product.stock_disponible > 0 && product.stock_disponible <= product.stock_minimo,
                    'text-rose-400': product.stock_disponible <= 0
                  }" class="font-semibold">
                    {{ product.stock_disponible }}
                  </span>
                </td>

                <td class="px-4 py-3">
                  <span class="inline-flex px-2.5 py-1 rounded-pill text-xs font-semibold"
                        [ngClass]="product.activo ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'">
                    {{ product.activo ? 'Activo' : 'Oculto' }}
                  </span>
                </td>

                <td class="px-4 py-3 text-right">
                  <div class="inline-flex items-center gap-1">
                    <button
                      type="button"
                      class="p-2 rounded-sm border border-border-subtle text-text-secondary hover:text-accent-primary hover:border-accent-primary/50 transition-colors cursor-pointer"
                      (click)="abrirModalEditar(product)"
                    >
                      <lucide-icon [img]="Edit3" [size]="14"></lucide-icon>
                    </button>

                    <button
                      type="button"
                      class="p-2 rounded-sm border border-border-subtle text-text-secondary transition-colors cursor-pointer"
                      [ngClass]="product.activo ? 'hover:text-rose-300 hover:border-rose-500/40' : 'hover:text-emerald-300 hover:border-emerald-500/40'"
                      [disabled]="deletingId() === product.id"
                      (click)="toggleEstado(product)"
                      [title]="product.activo ? 'Ocultar producto' : 'Activar producto'"
                    >
                      <lucide-icon [img]="deletingId() === product.id ? Loader : (product.activo ? Trash2 : Plus)" [size]="14" [ngClass]="{'animate-spin': deletingId() === product.id}"></lucide-icon>
                    </button>
                  </div>
                </td>
              </tr>

              <tr *ngIf="!loading() && productos().length === 0">
                <td colspan="7" class="px-4 py-8 text-center text-text-secondary">
                  No hay productos para los filtros actuales.
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
          <p class="text-text-secondary">Pagina {{ page() }} de {{ totalPages() || 1 }} · {{ total() }} registros</p>
          <div class="flex items-center gap-2">
            <app-button variant="secondary" size="sm" [disabled]="page() <= 1 || loading()" (onClick)="changePage(page() - 1)">
              Anterior
            </app-button>
            <app-button variant="secondary" size="sm" [disabled]="page() >= totalPages() || loading()" (onClick)="changePage(page() + 1)">
              Siguiente
            </app-button>
          </div>
        </div>
      </section>
    </div>

    <div *ngIf="modalOpen()" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-black/70 backdrop-blur-sm" (click)="cerrarModal()"></div>

      <section class="relative w-full max-w-2xl rounded-card border border-border-subtle bg-bg-surface p-6 md:p-7 max-h-[90vh] overflow-y-auto">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-[0.22em] text-text-secondary">Producto</p>
            <h2 class="text-2xl font-black mt-1">{{ editMode() ? 'Editar producto' : 'Nuevo producto' }}</h2>
          </div>
          <button type="button" class="p-2 rounded-sm border border-border-subtle hover:border-accent-primary/50 cursor-pointer" (click)="cerrarModal()">
            <lucide-icon [img]="X" [size]="14"></lucide-icon>
          </button>
        </div>

        <form class="mt-6 space-y-4" [formGroup]="productForm" (ngSubmit)="guardarProducto()">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">SKU</span>
              <input formControlName="sku" type="text" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>

            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Nombre</span>
              <input formControlName="nombre" type="text" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>
          </div>

          <label class="space-y-1.5 text-sm block">
            <span class="text-text-secondary">Descripcion</span>
            <textarea formControlName="descripcion" rows="3" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary resize-none"></textarea>
          </label>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Precio</span>
              <input formControlName="precio" type="number" min="0" step="0.01" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>

            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Precio oferta</span>
              <input formControlName="precio_oferta" type="number" min="0" step="0.01" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>

            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Stock Físico</span>
              <input formControlName="stock_fisico" type="number" min="0" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>

            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Stock minimo</span>
              <input formControlName="stock_minimo" type="number" min="0" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary" />
            </label>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Categoria</span>
              <select formControlName="categoria_id" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary">
                <option [ngValue]="null">Sin categoria</option>
                <option *ngFor="let categoria of categorias()" [ngValue]="categoria.id">{{ categoria.nombre }}</option>
              </select>
            </label>

            <label class="space-y-1.5 text-sm">
              <span class="text-text-secondary">Marca</span>
              <select formControlName="marca_id" class="w-full px-3 py-2 bg-bg-main border border-border-subtle rounded-sm focus:outline-none focus:border-accent-primary">
                <option [ngValue]="null">Sin marca</option>
                <option *ngFor="let marca of marcas()" [ngValue]="marca.id">{{ marca.nombre }}</option>
              </select>
            </label>
          </div>

          <!-- Imágenes del producto (hasta 4 enlaces) -->
          <div class="space-y-3 rounded-sm border border-border-subtle bg-bg-main/40 p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-sm font-semibold text-text-primary">Imágenes del producto</span>
                <p class="text-xs text-text-secondary">Agrega hasta 4 enlaces de imagen. La ranura 1 será la imagen principal.</p>
              </div>
              <span class="px-2.5 py-1 rounded-pill text-xs font-semibold border border-border-subtle bg-bg-main text-text-secondary">
                {{ filledImageCount() }} / {{ maxImagenes }}
              </span>
            </div>

            <!-- Vista rápida de las 4 ranuras -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div
                *ngFor="let slot of imagenSlots(); let i = index; trackBy: trackByIndex"
                class="relative aspect-square rounded-sm border overflow-hidden flex items-center justify-center p-2 transition-all"
                [ngClass]="slot.trim()
                  ? (i === 0 ? 'border-accent-primary bg-bg-main cursor-pointer hover:border-accent-primary' : 'border-border-subtle bg-bg-main cursor-pointer hover:border-accent-primary/60')
                  : 'border-dashed border-border-subtle bg-bg-main/40'"
                (click)="slot.trim() && abrirPreviewModal(i)"
              >
                <span
                  class="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider"
                  [ngClass]="i === 0 ? 'bg-accent-primary text-bg-main' : 'bg-bg-surface/90 text-text-secondary border border-border-subtle'"
                >
                  {{ i === 0 ? 'Principal' : '#' + (i + 1) }}
                </span>

                <ng-container *ngIf="slot.trim(); else emptySlot">
                  <img
                    [src]="slot.trim()"
                    [alt]="'Vista previa ranura ' + (i + 1)"
                    class="w-full h-full object-contain"
                    (error)="onThumbError($event)"
                  />
                </ng-container>
                <ng-template #emptySlot>
                  <div class="flex flex-col items-center gap-1 text-text-secondary/50">
                    <lucide-icon [img]="ImageIcon" [size]="18"></lucide-icon>
                    <span class="text-[10px]">Vacía</span>
                  </div>
                </ng-template>
              </div>
            </div>

            <!-- Enlaces por ranura -->
            <div class="space-y-2">
              <div
                *ngFor="let slot of imagenSlots(); let i = index; trackBy: trackByIndex"
                class="flex items-center gap-2"
              >
                <span
                  class="w-20 shrink-0 text-[11px] font-semibold uppercase tracking-wider px-2 py-1.5 rounded-sm border text-center"
                  [ngClass]="i === 0 ? 'border-accent-primary/50 bg-accent-primary/10 text-accent-primary' : 'border-border-subtle bg-bg-main text-text-secondary'"
                >
                  {{ i === 0 ? 'Principal' : 'Ranura ' + (i + 1) }}
                </span>

                <input
                  type="url"
                  [value]="slot"
                  (input)="updateImagenSlot(i, $event)"
                  [placeholder]="i === 0 ? 'https://... (enlace principal)' : 'https://... (enlace opcional)'"
                  class="flex-1 min-w-0 px-3 py-2 bg-bg-main border border-border-subtle rounded-sm text-sm focus:outline-none focus:border-accent-primary"
                />

                <button
                  type="button"
                  class="p-2 rounded-sm border border-border-subtle text-text-secondary hover:text-accent-primary hover:border-accent-primary/50 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  [disabled]="!slot.trim()"
                  (click)="abrirPreviewModal(i)"
                  title="Ver imagen"
                >
                  <lucide-icon [img]="Eye" [size]="13"></lucide-icon>
                </button>

                <button
                  *ngIf="i > 0"
                  type="button"
                  class="p-2 rounded-sm border border-border-subtle text-text-secondary hover:text-amber-300 hover:border-amber-400/50 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  [disabled]="!slot.trim()"
                  (click)="hacerPrincipal(i)"
                  title="Establecer como principal"
                >
                  <lucide-icon [img]="Star" [size]="13"></lucide-icon>
                </button>

                <button
                  type="button"
                  class="p-2 rounded-sm border border-border-subtle text-text-secondary hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0"
                  [disabled]="!slot.trim()"
                  (click)="limpiarImagenSlot(i)"
                  title="Quitar enlace"
                >
                  <lucide-icon [img]="X" [size]="13"></lucide-icon>
                </button>
              </div>
            </div>
          </div>

          <!-- Especificaciones Técnicas -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm text-text-secondary">Especificaciones Técnicas</span>
              <button
                type="button"
                (click)="addEspecificacion()"
                class="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-sm border border-accent-primary/40 text-accent-primary hover:bg-accent-primary/10 transition-colors cursor-pointer"
              >
                <lucide-icon [img]="Plus" [size]="11"></lucide-icon> Añadir
              </button>
            </div>
            <div *ngIf="especificaciones().length === 0" class="text-xs text-text-secondary/60 italic py-1">
              Sin especificaciones. Pulsa "Añadir" para agregar características técnicas.
            </div>
            <div *ngFor="let esp of especificaciones(); let i = index; trackBy: trackByIndex" class="flex items-center gap-2">
              <input
                type="text"
                [value]="esp.clave"
                (input)="updateEspecificacion(i, 'clave', $event)"
                placeholder="Ej: Color"
                class="w-2/5 px-2.5 py-2 bg-bg-main border border-border-subtle rounded-sm text-sm focus:outline-none focus:border-accent-primary"
              />
              <input
                type="text"
                [value]="esp.valor"
                (input)="updateEspecificacion(i, 'valor', $event)"
                placeholder="Ej: Negro"
                class="flex-1 px-2.5 py-2 bg-bg-main border border-border-subtle rounded-sm text-sm focus:outline-none focus:border-accent-primary"
              />
              <button
                type="button"
                (click)="removeEspecificacion(i)"
                class="p-2 rounded-sm border border-border-subtle text-text-secondary hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer shrink-0"
              >
                <lucide-icon [img]="X" [size]="12"></lucide-icon>
              </button>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" formControlName="activo" class="accent-accent-primary" />
            <span class="text-text-secondary">Producto activo</span>
          </label>

          <div *ngIf="formError()" class="rounded-sm border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {{ formError() }}
          </div>

          <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3">
            <app-button variant="ghost" type="button" (onClick)="cerrarModal()">Cancelar</app-button>
            <app-button variant="primary" type="submit" [disabled]="saving() || productForm.invalid">
              <span class="inline-flex items-center gap-2">
                <lucide-icon [img]="saving() ? Loader : Check" [size]="13" [ngClass]="saving() ? 'animate-spin' : ''"></lucide-icon>
                {{ saving() ? 'Guardando...' : editMode() ? 'Guardar cambios' : 'Crear producto' }}
              </span>
            </app-button>
          </div>
        </form>
      </section>
    </div>

    <div
      class="fixed inset-0 z-[65] flex items-center justify-center p-4 transition-opacity duration-300 ease-out"
      [class.opacity-100]="previewModalOpen()"
      [class.opacity-0]="!previewModalOpen()"
      [class.pointer-events-auto]="previewModalOpen()"
      [class.pointer-events-none]="!previewModalOpen()"
      (click)="cerrarPreviewModal()"
    >
      <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

      <section
        class="relative w-full max-w-lg rounded-card border border-border-subtle bg-bg-surface p-5 md:p-6 shadow-2xl transition-all duration-300 ease-out"
        [class.opacity-100]="previewModalOpen()"
        [class.opacity-0]="!previewModalOpen()"
        [class.translate-y-0]="previewModalOpen()"
        [class.translate-y-3]="!previewModalOpen()"
        [class.scale-100]="previewModalOpen()"
        [class.scale-95]="!previewModalOpen()"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs uppercase tracking-[0.22em] text-text-secondary">
              Previsualizacion · {{ previewImageIndex() === 0 ? 'Principal' : 'Ranura ' + (previewImageIndex() + 1) }}
            </p>
            <h3 class="text-xl font-black mt-1">Imagen del producto</h3>
          </div>
          <button
            type="button"
            class="p-2 rounded-sm border border-border-subtle hover:border-accent-primary/50 cursor-pointer"
            (click)="cerrarPreviewModal()"
          >
            <lucide-icon [img]="X" [size]="14"></lucide-icon>
          </button>
        </div>

        <div class="relative mt-4 h-[420px] w-full overflow-hidden rounded-sm border border-border-subtle bg-bg-main/70 flex items-center justify-center">
          <img
            [src]="getPreviewImageUrl()"
            alt="Previsualizacion de imagen del producto"
            class="h-full w-full object-contain"
            (error)="onPreviewImageError()"
          />

          <button
            *ngIf="filledImageCount() > 1"
            type="button"
            class="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-bg-surface/90 border border-border-subtle text-text-primary hover:border-accent-primary transition-colors cursor-pointer"
            (click)="navegarPreview(-1)"
            title="Imagen anterior"
          >
            <lucide-icon [img]="ChevronLeft" [size]="16"></lucide-icon>
          </button>

          <button
            *ngIf="filledImageCount() > 1"
            type="button"
            class="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-bg-surface/90 border border-border-subtle text-text-primary hover:border-accent-primary transition-colors cursor-pointer"
            (click)="navegarPreview(1)"
            title="Siguiente imagen"
          >
            <lucide-icon [img]="ChevronRight" [size]="16"></lucide-icon>
          </button>
        </div>

        <p *ngIf="imagePreviewError()" class="mt-2 text-xs text-amber-300">
          No se pudo cargar la imagen del enlace. Se muestra una imagen de referencia.
        </p>
      </section>
    </div>

    <!-- Confirm Delete Modal -->
    <div *ngIf="showDeleteConfirm()" class="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div class="absolute inset-0 bg-black/70 backdrop-blur-sm" (click)="cancelarDesactivacion()"></div>

      <section class="relative w-full max-w-sm rounded-card border border-border-subtle bg-bg-surface shadow-2xl overflow-hidden zoom-in-95">
        <div class="p-6 text-center space-y-4">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/10 border border-rose-500/20 mb-2">
            <lucide-icon [img]="Trash2" [size]="28" class="text-rose-500"></lucide-icon>
          </div>
          <h3 class="text-xl font-bold text-text-primary tracking-tight">Confirmar acción</h3>
          <p class="text-sm text-text-secondary leading-relaxed">
            ¿Estás seguro de que deseas desactivar el producto <span class="font-semibold text-text-primary">"{{ productToDelete()?.nombre }}"</span>? Esta acción lo ocultará de la tienda.
          </p>
        </div>
        <div class="p-5 border-t border-border-subtle bg-bg-main/50 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">
          <app-button variant="ghost" class="w-full sm:w-auto" (onClick)="cancelarDesactivacion()">Cancelar</app-button>
          <button 
            class="w-full sm:w-auto px-4 py-2 rounded-sm bg-rose-500 hover:bg-rose-600 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2"
            (click)="confirmarDesactivacion()"
            [disabled]="deletingId() === productToDelete()?.id"
          >
            <lucide-icon *ngIf="deletingId() === productToDelete()?.id" [img]="Loader" [size]="14" class="animate-spin"></lucide-icon>
            Sí, desactivar
          </button>
        </div>
      </section>
    </div>
  `,
  styles: []
})
export class AdminProductosComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);

  readonly Search = Search;
  readonly Plus = Plus;
  readonly Boxes = Boxes;
  readonly Edit3 = Edit3;
  readonly Eye = Eye;
  readonly ImageIcon = ImageIcon;
  readonly Star = Star;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly Trash2 = Trash2;
  readonly X = X;
  readonly Check = Check;
  readonly Loader = Loader;

  readonly productos = signal<AdminProductoList[]>([]);
  readonly categorias = signal<ProductoCatalogo[]>([]);
  readonly marcas = signal<ProductoCatalogo[]>([]);

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly deletingId = signal<number | null>(null);

  readonly total = signal(0);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly totalPages = signal(0);

  readonly activosCount = signal(0);
  readonly sinStockCount = signal(0);
  readonly bajoStockCount = signal(0);

  readonly modalOpen = signal(false);
  readonly previewModalOpen = signal(false);
  readonly editMode = signal(false);
  readonly editingProductId = signal<number | null>(null);
  readonly formError = signal('');

  readonly showDeleteConfirm = signal(false);
  readonly productToDelete = signal<AdminProductoList | null>(null);

  readonly searchText = signal('');
  readonly categoriaFilter = signal<string>('');
  readonly marcaFilter = signal<string>('');
  readonly estadoFilter = signal<string>('');
  readonly maxImagenes = 4;
  readonly imagenSlots = signal<string[]>(['', '', '', '']);
  readonly previewImageIndex = signal<number>(0);
  readonly imagePreviewError = signal(false);
  private readonly imagePreviewPlaceholder = 'https://placehold.co/600x400/1E293B/38BDF8?text=PREVIEW';

  // Lista dinámica de especificaciones, fuera del FormGroup
  readonly especificaciones = signal<EspecificacionProducto[]>([]);

  readonly productForm = this.fb.group({
    sku: ['', [Validators.required, Validators.minLength(1)]],
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    descripcion: [''],
    precio: [0, [Validators.required, Validators.min(0)]],
    precio_oferta: [null as number | null],
    stock_fisico: [0, [Validators.required, Validators.min(0)]],
    stock_minimo: [0, [Validators.required, Validators.min(0)]],
    categoria_id: [null as number | null],
    marca_id: [null as number | null],
    activo: [true],
  });

  ngOnInit(): void {
    this.loadMetadata();
    this.cargarProductos();
  }

  trackByIndex(index: number, obj: any): any {
    return index;
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchText.set(target.value);
  }

  onCategoriaChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.categoriaFilter.set(target.value);
  }

  onMarcaChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.marcaFilter.set(target.value);
  }

  onEstadoChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.estadoFilter.set(target.value);
  }

  aplicarFiltros(): void {
    this.page.set(1);
    this.cargarProductos();
  }

  resetFiltros(): void {
    this.searchText.set('');
    this.categoriaFilter.set('');
    this.marcaFilter.set('');
    this.estadoFilter.set('');
    this.page.set(1);
    this.cargarProductos();
  }

  changePage(nextPage: number): void {
    if (nextPage < 1 || (this.totalPages() > 0 && nextPage > this.totalPages())) {
      return;
    }

    this.page.set(nextPage);
    this.cargarProductos();
  }

  abrirModalCrear(): void {
    this.editMode.set(false);
    this.editingProductId.set(null);
    this.formError.set('');
    this.especificaciones.set([]);
    this.imagenSlots.set(['', '', '', '']);
    this.previewImageIndex.set(0);
    this.imagePreviewError.set(false);
    this.previewModalOpen.set(false);
    this.productForm.reset({
      sku: '',
      nombre: '',
      descripcion: '',
      precio: 0,
      precio_oferta: null,
      stock_fisico: 0,
      stock_minimo: 0,
      categoria_id: null,
      marca_id: null,
      activo: true,
    });
    this.modalOpen.set(true);
  }

  addEspecificacion(): void {
    this.especificaciones.update(list => [...list, { clave: '', valor: '' }]);
  }

  removeEspecificacion(index: number): void {
    this.especificaciones.update(list => list.filter((_, i) => i !== index));
  }

  updateEspecificacion(index: number, field: 'clave' | 'valor', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.especificaciones.update(list => {
      const updated = [...list];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  }

  abrirModalEditar(product: AdminProductoList): void {
    this.editMode.set(true);
    this.editingProductId.set(product.id);
    this.formError.set('');
    this.especificaciones.set([]);

    this.adminService.getProductoDetalle(product.slug).subscribe({
      next: (detail) => {
        this.imagePreviewError.set(false);
        this.previewModalOpen.set(false);
        this.previewImageIndex.set(0);
        this.productForm.reset({
          sku: detail.sku,
          nombre: detail.nombre,
          descripcion: detail.descripcion ?? '',
          precio: detail.precio,
          precio_oferta: detail.precio_oferta ?? null,
          stock_fisico: detail.stock_fisico,
          stock_minimo: detail.stock_minimo,
          categoria_id: detail.categoria_id ?? null,
          marca_id: detail.marca_id ?? null,
          activo: detail.activo,
        });
        const urls =
          detail.imagenes && detail.imagenes.length > 0
            ? detail.imagenes.map((img) => img.url)
            : detail.imagen_url
              ? [detail.imagen_url]
              : [];
        const slots = Array.from({ length: this.maxImagenes }, (_, idx) => urls[idx] ?? '');
        this.imagenSlots.set(slots);
        this.especificaciones.set(detail.especificaciones ? [...detail.especificaciones] : []);
        this.modalOpen.set(true);
      },
      error: () => {
        this.formError.set('No se pudo cargar el detalle del producto.');
      },
    });
  }

  cerrarModal(): void {
    if (this.saving()) {
      return;
    }
    this.modalOpen.set(false);
    this.previewModalOpen.set(false);
    this.formError.set('');
    this.especificaciones.set([]);
    this.imagenSlots.set(['', '', '', '']);
    this.previewImageIndex.set(0);
    this.imagePreviewError.set(false);
  }

  updateImagenSlot(index: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.imagenSlots.update((slots) => {
      const updated = [...slots];
      updated[index] = value;
      return updated;
    });
    if (this.previewImageIndex() === index) {
      this.imagePreviewError.set(false);
      if (!value.trim()) {
        this.previewModalOpen.set(false);
      }
    }
  }

  limpiarImagenSlot(index: number): void {
    this.imagenSlots.update((slots) => {
      const updated = [...slots];
      updated[index] = '';
      return updated;
    });
    if (this.previewImageIndex() === index) {
      this.previewModalOpen.set(false);
      this.imagePreviewError.set(false);
    }
  }

  hacerPrincipal(index: number): void {
    if (index <= 0 || index >= this.maxImagenes) {
      return;
    }
    this.imagenSlots.update((slots) => {
      const targetUrl = slots[index]?.trim();
      if (!targetUrl) {
        return slots;
      }
      const updated = [...slots];
      const previousPrimary = updated[0];
      updated[0] = updated[index];
      updated[index] = previousPrimary;
      return updated;
    });
  }

  filledImageCount(): number {
    return this.imagenSlots().filter((url) => url.trim() !== '').length;
  }

  abrirPreviewModal(index: number): void {
    const url = this.imagenSlots()[index]?.trim();
    if (!url) {
      return;
    }
    this.previewImageIndex.set(index);
    this.imagePreviewError.set(false);
    this.previewModalOpen.set(true);
  }

  cerrarPreviewModal(): void {
    this.previewModalOpen.set(false);
  }

  navegarPreview(delta: number): void {
    const filledIndices = this.imagenSlots()
      .map((url, idx) => (url.trim() ? idx : -1))
      .filter((idx) => idx !== -1);

    if (filledIndices.length <= 1) {
      return;
    }

    const currentPos = filledIndices.indexOf(this.previewImageIndex());
    const nextPos = (currentPos + delta + filledIndices.length) % filledIndices.length;
    this.previewImageIndex.set(filledIndices[nextPos]);
    this.imagePreviewError.set(false);
  }

  onThumbError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.src = this.imagePreviewPlaceholder;
  }

  onPreviewImageError(): void {
    this.imagePreviewError.set(true);
  }

  getPreviewImageUrl(): string {
    if (this.imagePreviewError()) {
      return this.imagePreviewPlaceholder;
    }
    return this.imagenSlots()[this.previewImageIndex()]?.trim() || this.imagePreviewPlaceholder;
  }

  guardarProducto(): void {
    if (this.productForm.invalid || this.saving()) {
      this.productForm.markAllAsTouched();
      this.toast.warning('Completa los campos requeridos del producto.');
      return;
    }

    this.saving.set(true);
    this.formError.set('');

    const payload = this.buildPayload();

    if (this.editMode()) {
      const productId = this.editingProductId();
      if (!productId) {
        this.formError.set('No se pudo identificar el producto a editar.');
        this.toast.error('No se pudo identificar el producto a editar.');
        this.saving.set(false);
        return;
      }

      this.adminService.updateProducto(productId, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.modalOpen.set(false);
          this.previewModalOpen.set(false);
          this.toast.success('Producto actualizado correctamente.');
          this.cargarProductos();
        },
        error: () => {
          this.formError.set('No se pudo actualizar el producto. Revisa los campos ingresados.');
          this.saving.set(false);
        },
      });
      return;
    }

    const createPayload = {
      sku: payload.sku,
      nombre: payload.nombre,
      descripcion: payload.descripcion,
      precio: payload.precio,
      precio_oferta: payload.precio_oferta,
      stock_minimo: payload.stock_minimo,
      categoria_id: payload.categoria_id,
      marca_id: payload.marca_id,
      stock_fisico: payload.stock_fisico,
      imagen_url: payload.imagen_url,
      imagenes: payload.imagenes,
      especificaciones: payload.especificaciones,
    };

    this.adminService.createProducto(createPayload).subscribe({
      next: () => {
        this.saving.set(false);
        this.modalOpen.set(false);
        this.previewModalOpen.set(false);
        this.toast.success('Producto creado correctamente.');
        this.cargarProductos();
      },
      error: () => {
        this.formError.set('No se pudo crear el producto. Revisa datos de SKU y precio.');
        this.saving.set(false);
      },
    });
  }

  toggleEstado(product: AdminProductoList): void {
    if (this.deletingId()) {
      return;
    }
    
    if (product.activo) {
      this.productToDelete.set(product);
      this.showDeleteConfirm.set(true);
    } else {
      this.deletingId.set(product.id);
      this.adminService.updateProducto(product.id, { activo: true }).subscribe({
        next: () => {
          this.toast.success(`Producto "${product.nombre}" activado.`);
          this.deletingId.set(null);
          this.cargarProductos();
        },
        error: () => {
          this.toast.error('Error al activar el producto.');
          this.deletingId.set(null);
        }
      });
    }
  }

  cancelarDesactivacion(): void {
    this.showDeleteConfirm.set(false);
    this.productToDelete.set(null);
  }

  confirmarDesactivacion(): void {
    const product = this.productToDelete();
    if (!product || this.deletingId()) {
      return;
    }

    this.deletingId.set(product.id);

    this.adminService.deleteProducto(product.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.toast.success(`Producto "${product.nombre}" desactivado.`);
        this.cancelarDesactivacion();
        this.cargarProductos();
      },
      error: () => {
        this.deletingId.set(null);
        this.cancelarDesactivacion();
      },
    });
  }

  private cargarProductos(): void {
    this.loading.set(true);

    this.adminService.getProductos({
      page: this.page(),
      page_size: this.pageSize(),
      buscar: this.searchText().trim(),
      categoria_id: this.toNumericNullable(this.categoriaFilter()),
      marca_id: this.toNumericNullable(this.marcaFilter()),
      orden: 'recientes',
      activo: this.toBooleanNullable(this.estadoFilter()),
    }).subscribe({
      next: (response) => {
        this.applyPagination(response);
        this.loading.set(false);
      },
      error: () => {
        this.productos.set([]);
        this.total.set(0);
        this.totalPages.set(0);
        this.activosCount.set(0);
        this.sinStockCount.set(0);
        this.bajoStockCount.set(0);
        this.loading.set(false);
      },
    });
  }

  private applyPagination(response: PaginatedResponse<AdminProductoList>): void {
    this.productos.set(response.items);
    this.page.set(response.page);
    this.pageSize.set(response.page_size);
    this.total.set(response.total);
    this.totalPages.set(response.total_pages);

    if (response.meta) {
      this.activosCount.set(response.meta['activos'] || 0);
      this.sinStockCount.set(response.meta['agotados'] || 0);
      this.bajoStockCount.set(response.meta['bajo_stock'] || 0);
    } else {
      const list = response.items;
      this.activosCount.set(list.filter((item) => item.activo).length);
      this.sinStockCount.set(list.filter((item) => item.stock_disponible <= 0).length);
      this.bajoStockCount.set(list.filter((item) => item.stock_disponible > 0 && item.stock_disponible <= item.stock_minimo).length);
    }
  }

  private loadMetadata(): void {
    this.adminService.getCategorias().subscribe({
      next: (response) => this.categorias.set(response.items),
      error: () => {
        this.categorias.set([]);
      },
    });

    this.adminService.getMarcas().subscribe({
      next: (response) => this.marcas.set(response.items),
      error: () => {
        this.marcas.set([]);
      },
    });
  }

  private toNumericNullable(value: string): number | null {
    if (!value) {
      return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private toBooleanNullable(value: string): boolean | null | '' {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return '';
  }

  private buildPayload() {
    const value = this.productForm.getRawValue();

    const precioOferta =
      value.precio_oferta === null || value.precio_oferta === undefined || value.precio_oferta === ('' as unknown as number)
        ? null
        : Number(value.precio_oferta);

    const especificaciones = this.especificaciones()
      .filter(e => e.clave.trim() !== '' && e.valor.trim() !== '')
      .map(e => ({ clave: e.clave.trim(), valor: e.valor.trim() }));

    const imagenes = this.imagenSlots()
      .map((url) => url.trim())
      .filter((url) => url !== '')
      .slice(0, this.maxImagenes);

    return {
      sku: String(value.sku ?? '').trim(),
      nombre: String(value.nombre ?? '').trim(),
      descripcion: String(value.descripcion ?? '').trim(),
      precio: Number(value.precio ?? 0),
      precio_oferta: precioOferta,
      stock_fisico: Number(value.stock_fisico ?? 0),
      stock_minimo: Number(value.stock_minimo ?? 0),
      categoria_id: value.categoria_id ?? null,
      marca_id: value.marca_id ?? null,
      imagen_url: imagenes[0] ?? null,
      imagenes,
      activo: Boolean(value.activo),
      especificaciones,
    };
  }
}
