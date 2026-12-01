"""Carga inicial del catálogo con referencias representativas.

Crazy Kids todavía no entrega el maestro de productos ni la fotografía, así
que este seed existe para que el portal y el CRM se puedan ver, probar y
aprobar con datos que se comportan como los reales: curvas mínimas, rangos
de talla por edad, precios mayorista/sugerido con márgenes plausibles del
sector y estados de stock mezclados.

Al cargar el maestro real basta reemplazar `PRODUCTOS`: nada del resto del
sistema depende de estos valores.
"""
from __future__ import annotations

import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import EstadoStock, Producto

# Curvas de talla por segmento de edad, como se manejan en confección infantil.
T_BEBE = ["0-3M", "3-6M", "6-9M", "9-12M", "12-18M", "18-24M"]
T_INFANTIL = ["2", "4", "6", "8", "10"]
T_JUNIOR = ["8", "10", "12", "14", "16"]

# (ref, nombre, categoria, genero, coleccion, tallas, colores,
#  precio_mayorista, precio_sugerido, curva, empaque, material, stock, destacado)
PRODUCTOS = [
    ("CK-1042", "Camiseta básica algodón peinado", "camiseta", "unisex", "Básicos Todo el Año",
     T_INFANTIL, ["Blanco", "Negro", "Azul rey", "Rosa"], 11500, 26000, 6,
     "Paquete x6", "Algodón peinado 30/1", EstadoStock.DISPONIBLE, True),

    ("CK-1043", "Camiseta manga larga rayada", "camiseta", "nino", "Básicos Todo el Año",
     T_INFANTIL, ["Marino/Blanco", "Gris/Negro"], 14200, 32000, 6,
     "Paquete x6", "Algodón/poliéster 60/40", EstadoStock.DISPONIBLE, False),

    ("CK-1051", "Camiseta estampada dinosaurio", "camiseta", "nino", "Primavera 26",
     T_INFANTIL, ["Verde militar", "Mostaza", "Blanco"], 13800, 32000, 6,
     "Paquete x6", "Algodón peinado 30/1", EstadoStock.BAJO, False),

    ("CK-1058", "Camiseta corazón brillante", "camiseta", "nina", "Primavera 26",
     T_INFANTIL, ["Rosa palo", "Lila", "Blanco"], 13800, 32000, 6,
     "Paquete x6", "Algodón peinado 30/1", EstadoStock.DISPONIBLE, False),

    ("CK-1120", "Body manga corta broche entrepierna", "body", "bebe", "Línea Bebé",
     T_BEBE, ["Blanco", "Marfil", "Celeste", "Rosa"], 9800, 22000, 12,
     "Paquete x12", "Algodón 100% suavizado", EstadoStock.DISPONIBLE, True),

    ("CK-1124", "Body manga larga con pie", "body", "bebe", "Línea Bebé",
     T_BEBE, ["Blanco", "Gris jaspe"], 12400, 28000, 12,
     "Paquete x12", "Algodón 100% suavizado", EstadoStock.DISPONIBLE, False),

    ("CK-1131", "Enterizo polar con capota", "enterizo", "bebe", "Línea Bebé",
     T_BEBE, ["Beige", "Gris", "Rosa"], 26500, 58000, 6,
     "Paquete x6", "Polar antipilling", EstadoStock.PREVENTA, False),

    ("CK-1210", "Conjunto camiseta + short deportivo", "conjunto", "nino", "Primavera 26",
     T_INFANTIL, ["Marino", "Negro", "Verde"], 28900, 64000, 6,
     "Paquete x6", "Algodón/licra", EstadoStock.DISPONIBLE, True),

    ("CK-1214", "Conjunto blusa + falda short", "conjunto", "nina", "Primavera 26",
     T_INFANTIL, ["Rosa", "Blanco/Azul", "Amarillo"], 31500, 70000, 6,
     "Paquete x6", "Viscosa/algodón", EstadoStock.DISPONIBLE, True),

    ("CK-1220", "Conjunto sudadera + buzo cierre", "conjunto", "unisex", "Colegial 26",
     T_JUNIOR, ["Gris jaspe", "Negro", "Marino"], 42000, 92000, 6,
     "Paquete x6", "Perchado 280g", EstadoStock.DISPONIBLE, False),

    ("CK-1305", "Jean clásico cinco bolsillos", "jean", "nino", "Básicos Todo el Año",
     T_INFANTIL, ["Azul medio", "Azul oscuro", "Negro"], 32000, 72000, 6,
     "Paquete x6", "Denim 12oz con licra", EstadoStock.DISPONIBLE, True),

    ("CK-1308", "Jean skinny tiro alto", "jean", "nina", "Básicos Todo el Año",
     T_JUNIOR, ["Azul claro", "Azul oscuro"], 34500, 78000, 6,
     "Paquete x6", "Denim 11oz con licra", EstadoStock.BAJO, False),

    ("CK-1312", "Pantalón jogger algodón", "pantalon", "unisex", "Básicos Todo el Año",
     T_INFANTIL, ["Negro", "Gris", "Verde militar", "Beige"], 24500, 55000, 6,
     "Paquete x6", "Algodón perchado", EstadoStock.DISPONIBLE, False),

    ("CK-1318", "Pantalón colegial gabardina", "pantalon", "unisex", "Colegial 26",
     T_JUNIOR, ["Gris", "Azul oscuro", "Beige"], 29800, 66000, 6,
     "Paquete x6", "Gabardina stretch", EstadoStock.DISPONIBLE, False),

    ("CK-1401", "Vestido flores manga corta", "vestido", "nina", "Primavera 26",
     T_INFANTIL, ["Rosa flores", "Azul flores", "Amarillo"], 27500, 62000, 6,
     "Paquete x6", "Viscosa fluida", EstadoStock.DISPONIBLE, True),

    ("CK-1405", "Vestido fiesta tul y lentejuela", "vestido", "nina", "Fiesta & Ocasión",
     T_INFANTIL, ["Rosa", "Marfil", "Vino"], 52000, 118000, 4,
     "Paquete x4", "Tul bordado forrado", EstadoStock.BAJO, False),

    ("CK-1412", "Falda plisada colegial", "falda", "nina", "Colegial 26",
     T_JUNIOR, ["Gris", "Azul oscuro", "Escocés"], 24000, 54000, 6,
     "Paquete x6", "Gabardina plisada", EstadoStock.DISPONIBLE, False),

    ("CK-1502", "Buzo capota con bolsillo canguro", "buzo", "unisex", "Básicos Todo el Año",
     T_INFANTIL, ["Gris jaspe", "Negro", "Rosa", "Marino"], 31000, 70000, 6,
     "Paquete x6", "Perchado 280g", EstadoStock.DISPONIBLE, True),

    ("CK-1508", "Buzo cuello redondo estampado", "buzo", "nino", "Primavera 26",
     T_INFANTIL, ["Mostaza", "Verde", "Marino"], 28500, 64000, 6,
     "Paquete x6", "Perchado 260g", EstadoStock.DISPONIBLE, False),

    ("CK-1601", "Chaqueta impermeable rompevientos", "chaqueta", "unisex", "Primavera 26",
     T_INFANTIL, ["Amarillo", "Azul rey", "Rosa neón"], 45000, 99000, 4,
     "Paquete x4", "Poliéster impermeable", EstadoStock.PREVENTA, False),

    ("CK-1605", "Chaqueta jean forrada", "chaqueta", "unisex", "Básicos Todo el Año",
     T_JUNIOR, ["Azul medio", "Negro"], 56000, 125000, 4,
     "Paquete x4", "Denim 13oz forro sherpa", EstadoStock.DISPONIBLE, False),

    ("CK-1702", "Short deportivo con cordón", "short", "nino", "Primavera 26",
     T_INFANTIL, ["Negro", "Marino", "Verde", "Gris"], 16500, 38000, 6,
     "Paquete x6", "Microfibra liviana", EstadoStock.DISPONIBLE, False),

    ("CK-1706", "Short ciclista algodón licra", "short", "nina", "Primavera 26",
     T_INFANTIL, ["Negro", "Rosa", "Lila"], 14200, 33000, 6,
     "Paquete x6", "Algodón/licra 95/5", EstadoStock.DISPONIBLE, False),

    ("CK-1801", "Pijama dos piezas estampada", "pijama", "unisex", "Línea Descanso",
     T_INFANTIL, ["Azul estrellas", "Rosa nubes", "Gris"], 25800, 58000, 6,
     "Paquete x6", "Algodón peinado", EstadoStock.DISPONIBLE, True),

    ("CK-1805", "Pijama enteriza polar", "pijama", "bebe", "Línea Descanso",
     T_BEBE, ["Gris", "Beige", "Celeste"], 29500, 66000, 6,
     "Paquete x6", "Polar antipilling", EstadoStock.AGOTADO, False),

    ("CK-1902", "Camisa cuadros manga larga", "camisa", "nino", "Fiesta & Ocasión",
     T_INFANTIL, ["Rojo cuadros", "Azul cuadros"], 33000, 74000, 4,
     "Paquete x4", "Franela algodón", EstadoStock.DISPONIBLE, False),

    ("CK-1906", "Camisa blanca ceremonia", "camisa", "nino", "Fiesta & Ocasión",
     T_JUNIOR, ["Blanco", "Celeste"], 31500, 70000, 4,
     "Paquete x4", "Popelina algodón", EstadoStock.DISPONIBLE, False),

    ("CK-2001", "Set 3 medias tobilleras", "accesorio", "unisex", "Básicos Todo el Año",
     ["Única 2-4", "Única 6-8", "Única 10-12"], ["Surtido claro", "Surtido oscuro"],
     8500, 20000, 12, "Paquete x12", "Algodón/spandex",
     EstadoStock.DISPONIBLE, False),
]


def seed_catalogo(session: Session, *, forzar: bool = False) -> int:
    """Inserta las referencias que falten. Devuelve cuántas creó.

    Es idempotente por `referencia`: correrlo dos veces no duplica nada, lo
    que permite invocarlo en cada arranque sin condicionales. Con
    `forzar=True` además reescribe las que ya existan, para refrescar
    precios o estados durante una demo.
    """
    existentes = {
        r for r in session.execute(select(Producto.referencia)).scalars().all()
    }
    creados = 0

    for orden, fila in enumerate(PRODUCTOS):
        (ref, nombre, categoria, genero, coleccion, tallas, colores,
         precio_may, precio_sug, curva, empaque, material, stock, destacado) = fila

        if ref in existentes and not forzar:
            continue

        producto = (
            session.execute(
                select(Producto).where(Producto.referencia == ref)
            ).scalar_one_or_none()
            if ref in existentes else None
        )
        if producto is None:
            producto = Producto(referencia=ref)
            session.add(producto)
            creados += 1

        producto.nombre = nombre
        producto.categoria = categoria
        producto.genero = genero
        producto.coleccion = coleccion
        producto.tallas_json = json.dumps(tallas, ensure_ascii=False)
        producto.colores_json = json.dumps(colores, ensure_ascii=False)
        producto.precio_mayorista = precio_may
        producto.precio_sugerido = precio_sug
        producto.curva_minima = curva
        producto.empaque = empaque
        producto.material = material
        producto.stock_estado = stock.value
        producto.destacado = destacado
        producto.activo = True
        producto.orden = orden

    session.commit()
    return creados
