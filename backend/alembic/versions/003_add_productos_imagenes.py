"""
add productos_imagenes table for multi-image gallery (up to 4 slots)

Revision ID: 003
Revises: 002
Create Date: 2026-12-04 22:15:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '003'
down_revision: Union[str, None] = '002'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'productos_imagenes' not in existing_tables:
        op.create_table(
            'productos_imagenes',
            sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
            sa.Column('producto_id', sa.Integer(), nullable=False),
            sa.Column('url', sa.Text(), nullable=False),
            sa.Column('orden', sa.SmallInteger(), server_default=sa.text('0'), nullable=False),
            sa.Column(
                'fecha_creacion',
                sa.DateTime(timezone=True),
                server_default=sa.func.current_timestamp(),
                nullable=False,
            ),
            sa.ForeignKeyConstraint(['producto_id'], ['productos.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('producto_id', 'orden', name='uq_producto_imagen_orden'),
            sa.CheckConstraint('orden >= 0 AND orden < 4', name='check_producto_imagen_orden_rango'),
            sa.CheckConstraint("btrim(url) <> ''", name='check_producto_imagen_url_no_vacia'),
        )

    existing_indexes = {idx['name'] for idx in inspector.get_indexes('productos_imagenes')}
    if 'idx_productos_imagenes_producto_id' not in existing_indexes:
        op.create_index(
            'idx_productos_imagenes_producto_id',
            'productos_imagenes',
            ['producto_id'],
            unique=False,
        )

    # Backfill: migrar imagen_url existente a la ranura 0 sin duplicar
    op.execute(
        """
        INSERT INTO productos_imagenes (producto_id, url, orden)
        SELECT id, btrim(imagen_url), 0
        FROM productos
        WHERE imagen_url IS NOT NULL AND btrim(imagen_url) <> ''
        ON CONFLICT (producto_id, orden) DO NOTHING;
        """
    )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'productos_imagenes' in existing_tables:
        existing_indexes = {idx['name'] for idx in inspector.get_indexes('productos_imagenes')}
        if 'idx_productos_imagenes_producto_id' in existing_indexes:
            op.drop_index('idx_productos_imagenes_producto_id', table_name='productos_imagenes')
        op.drop_table('productos_imagenes')
