"""
Limpia la base de datos y crea 30 leads de prueba que simulan el flujo completo:
- Clientes en distintos pasos del bot (captura activa)
- Clientes en cada etapa del pipeline CRM
- Mix de flujo unidad y mayorista
- Datos colombianos realistas
"""
import json
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import datetime, timedelta, timezone
from app.database import _ensure_engine, init_db
from app.models import Base, EtapaCRM, Lead, LeadStatus, ProcessedMessage
from sqlalchemy.orm import Session
import app.database as _db

def ago(days=0, hours=0, minutes=0):
    return datetime.now(timezone.utc) - timedelta(days=days, hours=hours, minutes=minutes)

# ── 30 leads definidos a mano ──────────────────────────────────────────────────
# Cada uno representa un punto distinto del flujo: captura, pipeline, recurrente, etc.

LEADS = [

    # ── BOT EN CAPTURA: leads que aún no terminan el flujo ─────────────────────

    # 1. Recién llegó — solo mandó "hola", esperando nombre
    dict(
        telefono="573001000001", nombre=None, ciudad=None,
        tipo_negocio=None, tipo_tienda=None, presupuesto=None,
        paso_actual=1, estado=LeadStatus.EN_PROGRESO,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=1),
    ),

    # 2. Dio su nombre, esperando elegir tipo de cliente
    dict(
        telefono="573001000002", nombre="Valentina Ríos", ciudad=None,
        tipo_negocio=None, tipo_tienda=None, presupuesto=None,
        paso_actual=6, estado=LeadStatus.EN_PROGRESO,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=2),
    ),

    # 3. Eligió mayorista, esperando ciudad
    dict(
        telefono="573001000003", nombre="Carlos Montoya", ciudad=None,
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda=None, presupuesto=None,
        paso_actual=5, estado=LeadStatus.EN_PROGRESO,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=3),
    ),

    # 4. Dio ciudad, esperando respuesta ¿ya compró?
    dict(
        telefono="573001000004", nombre="Paola Vargas", ciudad="Pereira",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda=None, presupuesto=None,
        paso_actual=2, estado=LeadStatus.EN_PROGRESO,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=4),
    ),

    # 5. Respondió ¿ya compró?, esperando urgencia
    dict(
        telefono="573001000005", nombre="Diego Herrera", ciudad="Manizales",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto=None,
        paso_actual=4, estado=LeadStatus.EN_PROGRESO,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=5),
    ),

    # ── NUEVO LEAD: completaron el bot, asesor no ha contactado ───────────────

    # 6. Flujo unidad completo — espera asesor
    dict(
        telefono="573001000006", nombre="Luisa Cardona", ciudad=None,
        tipo_negocio="🛍️ Compra por unidad", tipo_tienda=None, presupuesto=None,
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(hours=6),
    ),

    # 7. Flujo mayorista completo — espera asesor
    dict(
        telefono="573001000007", nombre="Andrés Zapata", ciudad="Barranquilla",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(days=1),
    ),

    # 8. Mayorista nuevo, quiere explorar — sin urgencia inmediata
    dict(
        telefono="573001000008", nombre="Mónica Salazar", ciudad="Cúcuta",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="👀 Estoy explorando",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.NUEVO, created_at=ago(days=2),
    ),

    # ── CONTACTADO: asesor ya habló con el cliente ─────────────────────────────

    # 9. Reciente, primer contacto hoy
    dict(
        telefono="573001000009", nombre="Juliana Ospina", ciudad="Medellín",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.CONTACTADO, created_at=ago(days=3),
    ),

    # 10. Contactado hace 2 días
    dict(
        telefono="573001000010", nombre="Felipe Muñoz", ciudad="Bogotá",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.CONTACTADO, created_at=ago(days=5),
    ),

    # ── INTERESADO: mostró interés real, preparando cotización ────────────────

    # 11. Interesado en lote de tallas 4-8
    dict(
        telefono="573001000011", nombre="Carolina Mejía", ciudad="Cali",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.INTERESADO, created_at=ago(days=4),
        notas="Interesada en conjuntos escolares. Preguntó por descuento >20 prendas.",
    ),

    # 12. Interesado urgente
    dict(
        telefono="573001000012", nombre="Jorge Acosta", ciudad="Santa Marta",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.INTERESADO, created_at=ago(days=6),
        notas="Necesita para evento del colegio el viernes. Urgente.",
    ),

    # ── COTIZACIÓN ENVIADA ─────────────────────────────────────────────────────

    # 13. Cotización enviada, seguimiento pendiente
    dict(
        telefono="573001000013", nombre="Natalia Gómez", ciudad="Medellín",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.COTIZACION, created_at=ago(days=7),
        notas="Cotización enviada: 30 prendas mix tallas 4-12. Total $1.8M. Responde mañana.",
        email="natalia.gomez@tiendaninos.co",
    ),

    # 14. Cotización en revisión con su socio
    dict(
        telefono="573001000014", nombre="Ricardo Patiño", ciudad="Bucaramanga",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.COTIZACION, created_at=ago(days=9),
        notas="Revisa con su socio. Seguimiento el jueves.",
    ),

    # ── PENDIENTE DE PAGO ─────────────────────────────────────────────────────

    # 15. Aceptó, enviará transferencia
    dict(
        telefono="573001000015", nombre="Sandra Torres", ciudad="Bogotá",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.PENDIENTE_PAGO, created_at=ago(days=10),
        notas="Confirmó pedido 25 prendas. Transfiere hoy. Cta Bancolombia.",
        email="sandra.torres@boutiquekids.com",
    ),

    # 16. Pendiente hace 2 días, hacer seguimiento
    dict(
        telefono="573001000016", nombre="Iván Castillo", ciudad="Cartagena",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.PENDIENTE_PAGO, created_at=ago(days=12),
        notas="Dijo que pagaba ayer. Recordar hoy.",
    ),

    # ── PEDIDO EN PREPARACIÓN ─────────────────────────────────────────────────

    # 17. Pago confirmado, en producción
    dict(
        telefono="573001000017", nombre="Ximena Reyes", ciudad="Medellín",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.EN_PREPARACION, created_at=ago(days=14),
        notas="Pago recibido $2.1M. Pedido: 40 prendas tallas 6-14. Lista viernes.",
        email="ximena@modakids.co",
    ),

    # 18. En alistamiento
    dict(
        telefono="573001000018", nombre="Esteban Vélez", ciudad="Pereira",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.EN_PREPARACION, created_at=ago(days=16),
        notas="Pedido 18 prendas. Coordinando con producción.",
    ),

    # ── PEDIDO ENVIADO ────────────────────────────────────────────────────────

    # 19. Enviado por Servientrega
    dict(
        telefono="573001000019", nombre="Adriana Cano", ciudad="Cali",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.ENVIADO, created_at=ago(days=18),
        notas="Guía Servientrega #4892123. Llega mañana.",
        email="adriana.cano@almacen.com",
    ),

    # 20. Enviado, pendiente confirmación de recepción
    dict(
        telefono="573001000020", nombre="Hernán Díaz", ciudad="Ibagué",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.ENVIADO, created_at=ago(days=20),
        notas="Enviado hace 3 días. Verificar recepción.",
    ),

    # ── VENTA EXITOSA ─────────────────────────────────────────────────────────

    # 21. Primera venta exitosa
    dict(
        telefono="573001000021", nombre="Catalina Bermúdez", ciudad="Bogotá",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.VENTA_EXITOSA, created_at=ago(days=22),
        notas="Recibió conforme. Muy satisfecha. Agregar a lista difusión.",
        email="catalina@boutique.co",
        pedidos_json=json.dumps([
            {"numero": 1, "descripcion": "Conjuntos escolares talla 6-10", "precio": "$1.200.000", "unidades": "18", "fecha": ago(days=22).strftime("%Y-%m-%d")},
        ], ensure_ascii=False),
    ),

    # 22. Segunda venta exitosa del mes
    dict(
        telefono="573001000022", nombre="Mauricio Londoño", ciudad="Medellín",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.VENTA_EXITOSA, created_at=ago(days=25),
        notas="Pedido $3.2M. Muy contento con calidad. Recomendó a colega.",
        pedidos_json=json.dumps([
            {"numero": 1, "descripcion": "Lote mix tallas 4-12 colección verano", "precio": "$1.600.000", "unidades": "24", "fecha": ago(days=60).strftime("%Y-%m-%d")},
            {"numero": 2, "descripcion": "Conjunto fiesta talla 6-10 + accesorios", "precio": "$1.600.000", "unidades": "20", "fecha": ago(days=25).strftime("%Y-%m-%d")},
        ], ensure_ascii=False),
    ),

    # 23. Venta exitosa reciente
    dict(
        telefono="573001000023", nombre="Isabel Guerrero", ciudad="Manizales",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.VENTA_EXITOSA, created_at=ago(days=8),
        notas="Entregado 3 días antes. Excelente experiencia.",
        email="isabel.g@kids.co",
        pedidos_json=json.dumps([
            {"numero": 1, "descripcion": "Ropa informal niños talla 4-8", "precio": "$900.000", "unidades": "15", "fecha": ago(days=30).strftime("%Y-%m-%d")},
            {"numero": 2, "descripcion": "Pijamas navideñas surtidas", "precio": "$850.000", "unidades": "12", "fecha": ago(days=8).strftime("%Y-%m-%d")},
        ], ensure_ascii=False),
    ),

    # ── CLIENTE RECURRENTE ────────────────────────────────────────────────────

    # 24. Compra mensual fija
    dict(
        telefono="573001000024", nombre="Paula Ortega", ciudad="Medellín",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.CLIENTE_RECURRENTE, created_at=ago(days=60),
        notas="Compra cada 3 semanas. Agregar a difusión novedades. Prefiere tallas 8-12.",
        email="paula.ortega@tiendabebe.com",
        pedidos_json=json.dumps([
            {"numero": 1, "descripcion": "Lote casual talla 8-12", "precio": "$780.000", "unidades": "12", "fecha": ago(days=60).strftime("%Y-%m-%d")},
            {"numero": 2, "descripcion": "Conjuntos deportivos surtidos", "precio": "$920.000", "unidades": "14", "fecha": ago(days=39).strftime("%Y-%m-%d")},
            {"numero": 3, "descripcion": "Ropa escolar talla 8-10", "precio": "$850.000", "unidades": "13", "fecha": ago(days=18).strftime("%Y-%m-%d")},
            {"numero": 4, "descripcion": "Mix temporada niñas talla 6-12", "precio": "$1.100.000", "unidades": "16", "fecha": ago(days=2).strftime("%Y-%m-%d")},
        ], ensure_ascii=False),
    ),

    # 25. Cliente VIP recurrente
    dict(
        telefono="573001000025", nombre="Alejandra Silva", ciudad="Bogotá",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="📅 Este mes",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.CLIENTE_RECURRENTE, created_at=ago(days=90),
        notas="5 compras. Promedio $2.5M/pedido. Priorizar atención.",
        email="ale.silva@modababy.co",
        pedidos_json=json.dumps([
            {"numero": 1, "descripcion": "Apertura tienda — lote completo surtido", "precio": "$2.200.000", "unidades": "36", "fecha": ago(days=90).strftime("%Y-%m-%d")},
            {"numero": 2, "descripcion": "Reposición talla 4-8 colores básicos", "precio": "$1.800.000", "unidades": "28", "fecha": ago(days=70).strftime("%Y-%m-%d")},
            {"numero": 3, "descripcion": "Colección otoño niñas 6-12", "precio": "$2.500.000", "unidades": "40", "fecha": ago(days=50).strftime("%Y-%m-%d")},
            {"numero": 4, "descripcion": "Lote fiesta + gala temporada diciembre", "precio": "$3.100.000", "unidades": "48", "fecha": ago(days=30).strftime("%Y-%m-%d")},
            {"numero": 5, "descripcion": "Mix verano + pijamas surtidas", "precio": "$2.800.000", "unidades": "44", "fecha": ago(days=10).strftime("%Y-%m-%d")},
        ], ensure_ascii=False),
    ),

    # ── FRÍO / EN PAUSA ───────────────────────────────────────────────────────

    # 26. No ha respondido en 3 semanas
    dict(
        telefono="573001000026", nombre="Nicolás Castro", ciudad="Villavicencio",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="👀 Estoy explorando",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.FRIO, created_at=ago(days=30),
        notas="Dijo que volvería en 2 semanas. Retomar el 15 del mes.",
    ),

    # 27. Postergó por temporada baja
    dict(
        telefono="573001000027", nombre="Viviana Morales", ciudad="Pasto",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="✅ Sí, ya compré antes",
        presupuesto="👀 Estoy explorando",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.FRIO, created_at=ago(days=45),
        notas="Esperando temporada escolar. Contactar en agosto.",
    ),

    # ── PERDIDO ───────────────────────────────────────────────────────────────

    # 28. Compró con la competencia
    dict(
        telefono="573001000028", nombre="Raúl Jiménez", ciudad="Barranquilla",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="🔥 Esta semana",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.PERDIDO, created_at=ago(days=35),
        notas="Compró con otro proveedor. Precios similares pero entrega más rápida.",
    ),

    # 29. Presupuesto no alcanzó
    dict(
        telefono="573001000029", nombre="Camilo Vega", ciudad="Armenia",
        tipo_negocio="📦 Mayorista +6 prendas", tipo_tienda="🆕 No, primera vez",
        presupuesto="👀 Estoy explorando",
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.PERDIDO, created_at=ago(days=40),
        notas="Presupuesto insuficiente por ahora. Podría volver en Q3.",
    ),

    # 30. Interesado en unidad, cerró como perdido
    dict(
        telefono="573001000030", nombre="Daniela Ruiz", ciudad="Bogotá",
        tipo_negocio="🛍️ Compra por unidad", tipo_tienda=None, presupuesto=None,
        paso_actual=7, estado=LeadStatus.EN_ESPERA,
        etapa_crm=EtapaCRM.PERDIDO, created_at=ago(days=15),
        notas="Quería compra al por menor, precio fuera de rango. Cerrado.",
    ),
]


def run():
    init_db()
    _db._ensure_engine()
    engine = _db._engine
    with Session(engine) as session:
        deleted_leads = session.query(Lead).delete()
        deleted_msgs  = session.query(ProcessedMessage).delete()
        session.commit()
        print(f"🗑️  Eliminados: {deleted_leads} leads, {deleted_msgs} mensajes procesados")

        for data in LEADS:
            d = dict(data)
            now          = d.pop("created_at")
            notas        = d.pop("notas", None)
            email        = d.pop("email", None)
            pedidos_json = d.pop("pedidos_json", None)
            etapa_raw    = d.pop("etapa_crm")
            estado_raw   = d.pop("estado")
            etapa  = etapa_raw.value  if isinstance(etapa_raw,  EtapaCRM)   else etapa_raw
            estado = estado_raw.value if isinstance(estado_raw, LeadStatus) else estado_raw
            lead = Lead(
                **d,
                etapa_crm=etapa,
                estado=estado,
                notas=notas,
                email=email,
                pedidos_json=pedidos_json,
                created_at=now,
                updated_at=now,
            )
            session.add(lead)

        session.commit()
        total = session.query(Lead).count()
        print(f"✅ Creados {total} leads de prueba\n")

        from app.models import EtapaCRM as E
        from sqlalchemy import func, select as sa_select
        rows = session.execute(
            sa_select(Lead.etapa_crm, func.count()).group_by(Lead.etapa_crm).order_by(Lead.etapa_crm)
        ).fetchall()

        labels = {
            "nuevo": "🆕 Nuevo lead", "contactado": "📞 Contactado",
            "interesado": "🔥 Interesado", "cotizacion": "📄 Cotización enviada",
            "pendiente_pago": "⏳ Pendiente de pago", "en_preparacion": "🏭 En preparación",
            "enviado": "🚚 Pedido enviado", "venta_exitosa": "✅ Venta exitosa",
            "cliente_recurrente": "🔄 Cliente recurrente", "frio": "❄️ Frío / En pausa",
            "perdido": "🚫 Perdido",
        }
        for etapa, count in rows:
            print(f"  {labels.get(etapa, etapa):<28} {count}")


if __name__ == "__main__":
    run()
