"""
Servicio de gestión de productos.
"""

from sqlalchemy.ext.asyncio import AsyncSession

from app.exceptions import NotFoundException, ConflictException, ValidationException
from app.repositories.producto_repo import ProductoRepository
from app.schemas.producto import MAX_PRODUCT_IMAGES
from app.utils.slug import generate_slug


class ProductoService:

    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = ProductoRepository(db)

    @staticmethod
    def _normalize_image_urls(urls: list[str]) -> list[str]:
        cleaned = [url.strip() for url in urls if isinstance(url, str) and url.strip()]
        if len(cleaned) > MAX_PRODUCT_IMAGES:
            raise ValidationException(
                f"Un producto puede tener como máximo {MAX_PRODUCT_IMAGES} imágenes"
            )
        return cleaned

    async def _refresh_producto(self, producto):
        await self.db.refresh(
            producto,
            attribute_names=["categoria", "marca", "especificaciones", "imagenes"],
        )
        return producto

    async def create(self, data: dict):
        # Verificar SKU único
        existing = await self.repo.get_by_sku(data["sku"])
        if existing:
            raise ConflictException(f"Ya existe un producto con el SKU '{data['sku']}'")

        slug = generate_slug(data["nombre"])
        existing_slug = await self.repo.get_by_slug(slug)
        if existing_slug:
            slug = f"{slug}-{data['sku'].lower()}"

        especificaciones = data.pop("especificaciones", None)
        imagenes = data.pop("imagenes", None)

        if imagenes is not None:
            final_urls = self._normalize_image_urls(imagenes)
        elif data.get("imagen_url") and str(data["imagen_url"]).strip():
            final_urls = [str(data["imagen_url"]).strip()]
        else:
            final_urls = []

        data["imagen_url"] = final_urls[0] if final_urls else None

        producto = await self.repo.create(slug=slug, **data)

        if final_urls:
            await self.repo.replace_imagenes(producto.id, final_urls)

        if especificaciones:
            for esp in especificaciones:
                await self.repo.add_especificacion(producto.id, esp["clave"], esp["valor"])

        return await self._refresh_producto(producto)

    async def update(self, producto_id: int, data: dict):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")

        if "nombre" in data and data["nombre"]:
            new_slug = generate_slug(data["nombre"])
            existing_slug = await self.repo.get_by_slug(new_slug)
            if existing_slug and existing_slug.id != producto_id:
                new_slug = f"{new_slug}-{producto.sku.lower()}"
            data["slug"] = new_slug

        especificaciones = data.pop("especificaciones", None)
        has_imagenes = "imagenes" in data
        imagenes = data.pop("imagenes", None)
        has_imagen_url = "imagen_url" in data
        raw_imagen_url = data.pop("imagen_url", None)

        filtered = {k: v for k, v in data.items() if v is not None}
        await self.repo.update(producto, **filtered)

        if has_imagenes and imagenes is not None:
            final_urls = self._normalize_image_urls(imagenes)
            await self.repo.replace_imagenes(producto.id, final_urls)
            producto.imagen_url = final_urls[0] if final_urls else None
        elif has_imagen_url:
            clean_url = raw_imagen_url.strip() if isinstance(raw_imagen_url, str) else ""
            current_urls = [img.url for img in await self.repo.get_imagenes(producto.id)]
            if clean_url:
                new_urls = [clean_url, *current_urls[1:]] if current_urls else [clean_url]
                new_urls = new_urls[:MAX_PRODUCT_IMAGES]
            else:
                new_urls = current_urls[1:]
            await self.repo.replace_imagenes(producto.id, new_urls)
            producto.imagen_url = new_urls[0] if new_urls else None

        if especificaciones is not None:
            for esp in especificaciones:
                await self.repo.add_especificacion(producto.id, esp["clave"], esp["valor"])

        await self.db.flush()
        return await self._refresh_producto(producto)

    async def get_by_id(self, producto_id: int):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")
        return producto

    async def get_by_slug(self, slug: str):
        producto = await self.repo.get_by_slug(slug)
        if not producto:
            raise NotFoundException("Producto no encontrado")
        return producto

    async def list_all(self, **kwargs):
        return await self.repo.list_all(**kwargs)

    async def soft_delete(self, producto_id: int):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")
        return await self.repo.update(producto, activo=False)

    async def update_imagen(self, producto_id: int, imagen_url: str, orden: int = 0):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")

        if orden < 0 or orden >= MAX_PRODUCT_IMAGES:
            raise ValidationException(f"El orden de la imagen debe estar entre 0 y {MAX_PRODUCT_IMAGES - 1}")

        current_urls = [img.url for img in await self.repo.get_imagenes(producto.id)]
        if orden < len(current_urls):
            current_urls[orden] = imagen_url
        else:
            if len(current_urls) >= MAX_PRODUCT_IMAGES:
                raise ValidationException(
                    f"Un producto puede tener como máximo {MAX_PRODUCT_IMAGES} imágenes"
                )
            current_urls.append(imagen_url)

        await self.repo.replace_imagenes(producto.id, current_urls)
        producto.imagen_url = current_urls[0] if current_urls else None
        await self.db.flush()
        return await self._refresh_producto(producto)

    async def add_especificacion(self, producto_id: int, clave: str, valor: str):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")
        return await self.repo.add_especificacion(producto_id, clave, valor)

    async def delete_especificacion(self, producto_id: int, clave: str):
        producto = await self.repo.get_by_id(producto_id)
        if not producto:
            raise NotFoundException("Producto no encontrado")
        deleted = await self.repo.delete_especificacion(producto_id, clave)
        if not deleted:
            raise NotFoundException("Especificación no encontrada")
