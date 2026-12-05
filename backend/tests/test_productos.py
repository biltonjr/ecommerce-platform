"""
Tests de productos, categorías, marcas y panel de admin.
"""

import time
import pytest
from httpx import AsyncClient


def unique_name(prefix: str) -> str:
    return f"{prefix}_{int(time.time()*1000)}"


@pytest.mark.asyncio
async def test_list_categorias_public(client: AsyncClient):
    r = await client.get("/api/v1/categorias")
    assert r.status_code == 200
    body = r.json()
    assert "items" in body
    assert "total" in body
    assert isinstance(body["items"], list)


@pytest.mark.asyncio
async def test_create_categoria_admin(client: AsyncClient, admin_headers: dict):
    nombre = unique_name("Cat Test")
    r = await client.post("/api/v1/categorias",
        json={"nombre": nombre, "descripcion": "Test"},
        headers=admin_headers)
    assert r.status_code == 201
    data = r.json()
    assert data["nombre"] == nombre
    assert "slug" in data
    assert data["activo"] is True


@pytest.mark.asyncio
async def test_create_categoria_client_forbidden(client: AsyncClient, client_headers: dict):
    r = await client.post("/api/v1/categorias",
        json={"nombre": "Intento Hackear"},
        headers=client_headers)
    assert r.status_code == 403
    assert r.json()["error"] == "FORBIDDEN"


@pytest.mark.asyncio
async def test_list_marcas_public(client: AsyncClient):
    r = await client.get("/api/v1/marcas")
    assert r.status_code == 200
    assert "items" in r.json()


@pytest.mark.asyncio
async def test_create_marca_admin(client: AsyncClient, admin_headers: dict):
    nombre = unique_name("Marca Test")
    r = await client.post("/api/v1/marcas",
        json={"nombre": nombre},
        headers=admin_headers)
    assert r.status_code == 201
    assert r.json()["nombre"] == nombre


@pytest.mark.asyncio
async def test_create_producto_admin(client: AsyncClient, admin_headers: dict):
    # Crear categoria y marca para este test
    cat_nombre = unique_name("CatProd")
    r = await client.post("/api/v1/categorias", json={"nombre": cat_nombre}, headers=admin_headers)
    assert r.status_code == 201
    cat_id = r.json()["id"]

    marca_nombre = unique_name("MarcaProd")
    r = await client.post("/api/v1/marcas", json={"nombre": marca_nombre}, headers=admin_headers)
    assert r.status_code == 201
    marca_id = r.json()["id"]

    sku = f"TST-{int(time.time())}"
    r = await client.post("/api/v1/productos",
        json={
            "sku": sku,
            "nombre": f"Producto {sku}",
            "precio": 199.99,
            "stock_fisico": 50,
            "stock_minimo": 5,
            "categoria_id": cat_id,
            "marca_id": marca_id,
            "especificaciones": [{"clave": "Color", "valor": "Rojo"}],
        },
        headers=admin_headers)
    assert r.status_code == 201
    data = r.json()
    assert data["sku"] == sku
    assert data["stock_disponible"] == 50
    assert len(data["especificaciones"]) == 1
    assert data["categoria_nombre"] == cat_nombre
    assert data["marca_nombre"] == marca_nombre


@pytest.mark.asyncio
async def test_producto_multiples_imagenes_crud(client: AsyncClient, admin_headers: dict):
    sku = f"IMG-{int(time.time() * 1000)}"
    urls_iniciales = [
        "https://example.com/img-1.jpg",
        "https://example.com/img-2.jpg",
        "https://example.com/img-3.jpg",
        "https://example.com/img-4.jpg",
    ]

    # 1. Crear producto con 4 enlaces de imagen
    r = await client.post(
        "/api/v1/productos",
        json={
            "sku": sku,
            "nombre": f"Producto Multi Imagen {sku}",
            "precio": 250.0,
            "stock_fisico": 10,
            "stock_minimo": 2,
            "imagenes": urls_iniciales,
        },
        headers=admin_headers,
    )
    assert r.status_code == 201, r.text
    created = r.json()
    producto_id = created["id"]
    assert created["imagen_url"] == urls_iniciales[0]
    assert [img["url"] for img in created["imagenes"]] == urls_iniciales
    assert [img["orden"] for img in created["imagenes"]] == [0, 1, 2, 3]

    # 2. Consultar por slug devuelve las 4 imágenes en orden
    r_get = await client.get(f"/api/v1/productos/{created['slug']}")
    assert r_get.status_code == 200
    assert [img["url"] for img in r_get.json()["imagenes"]] == urls_iniciales

    # 3. Actualizar orden/cantidad de enlaces sincroniza imagen_url con la ranura 0
    urls_actualizadas = [
        "https://example.com/img-3.jpg",
        "https://example.com/img-1.jpg",
    ]
    r_upd = await client.put(
        f"/api/v1/productos/{producto_id}",
        json={"imagenes": urls_actualizadas},
        headers=admin_headers,
    )
    assert r_upd.status_code == 200, r_upd.text
    updated = r_upd.json()
    assert updated["imagen_url"] == urls_actualizadas[0]
    assert [img["url"] for img in updated["imagenes"]] == urls_actualizadas
    assert [img["orden"] for img in updated["imagenes"]] == [0, 1]

    # 4. Limpiar todas las imágenes deja imagen_url en None y lista vacía
    r_clear = await client.put(
        f"/api/v1/productos/{producto_id}",
        json={"imagenes": []},
        headers=admin_headers,
    )
    assert r_clear.status_code == 200, r_clear.text
    cleared = r_clear.json()
    assert cleared["imagen_url"] is None
    assert cleared["imagenes"] == []

    # Limpieza: desactivar producto de prueba para no ensuciar catálogo
    await client.delete(f"/api/v1/productos/{producto_id}", headers=admin_headers)


@pytest.mark.asyncio
async def test_producto_rechaza_mas_de_4_imagenes(client: AsyncClient, admin_headers: dict):
    sku = f"IMG5-{int(time.time() * 1000)}"
    r = await client.post(
        "/api/v1/productos",
        json={
            "sku": sku,
            "nombre": f"Producto Exceso Imagenes {sku}",
            "precio": 100.0,
            "stock_fisico": 5,
            "stock_minimo": 1,
            "imagenes": [f"https://example.com/img-{i}.jpg" for i in range(5)],
        },
        headers=admin_headers,
    )
    assert r.status_code == 422


@pytest.mark.asyncio
async def test_get_producto_by_slug(client: AsyncClient):
    r = await client.get("/api/v1/productos")
    assert r.status_code == 200
    items = r.json()["items"]
    assert len(items) > 0, "Se necesita al menos un producto en la BD"
    slug = items[0]["slug"]
    r2 = await client.get(f"/api/v1/productos/{slug}")
    assert r2.status_code == 200
    assert r2.json()["slug"] == slug


@pytest.mark.asyncio
async def test_producto_not_found(client: AsyncClient):
    r = await client.get("/api/v1/productos/slug-que-no-existe-jamas-xyz123")
    assert r.status_code == 404
    assert r.json()["error"] == "NOT_FOUND"


@pytest.mark.asyncio
async def test_list_productos_con_filtros(client: AsyncClient):
    r = await client.get("/api/v1/productos?precio_min=1&precio_max=999999&orden=precio_asc")
    assert r.status_code == 200
    assert "items" in r.json()


@pytest.mark.asyncio
async def test_producto_client_cannot_create(client: AsyncClient, client_headers: dict):
    r = await client.post("/api/v1/productos",
        json={"sku": "HACK-001", "nombre": "Hack", "precio": 1, "stock_fisico": 1, "stock_minimo": 1},
        headers=client_headers)
    assert r.status_code == 403


@pytest.mark.asyncio
async def test_admin_kpis(client: AsyncClient, admin_headers: dict):
    r = await client.get("/api/v1/admin/dashboard/kpis", headers=admin_headers)
    assert r.status_code == 200
    kpis = r.json()
    for key in ["ventas_totales", "total_pedidos", "ticket_promedio",
                "usuarios_registrados", "productos_activos"]:
        assert key in kpis, f"Falta clave KPI: {key}"
    assert kpis["ventas_totales"] >= 0
    assert kpis["total_pedidos"] >= 0


@pytest.mark.asyncio
async def test_admin_kpis_forbidden_for_client(client: AsyncClient, client_headers: dict):
    r = await client.get("/api/v1/admin/dashboard/kpis", headers=client_headers)
    assert r.status_code == 403


@pytest.mark.asyncio
async def test_admin_kpis_requires_auth(client: AsyncClient):
    r = await client.get("/api/v1/admin/dashboard/kpis")
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_admin_ventas_por_periodo(client: AsyncClient, admin_headers: dict):
    for periodo in ["dia", "semana", "mes"]:
        r = await client.get(f"/api/v1/admin/dashboard/ventas?periodo={periodo}", headers=admin_headers)
        assert r.status_code == 200, f"Falló para periodo={periodo}"
        assert isinstance(r.json(), list)


@pytest.mark.asyncio
async def test_admin_pdf_report(client: AsyncClient, admin_headers: dict):
    r = await client.get("/api/v1/admin/reportes/ventas/pdf", headers=admin_headers)
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert len(r.content) > 100  # PDF no vacío
