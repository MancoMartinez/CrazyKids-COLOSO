"""Generador de datos de demo para el CRM."""
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models import EtapaCRM, Lead, LeadStatus

NOMBRES = [
    "Valentina","Daniela","Camila","Juliana","Paola","Andrea","Natalia","Carolina",
    "Mariana","Alejandra","Diana","Lorena","Marcela","Viviana","Claudia","Sandra",
    "Yulieth","Luisa","Isabel","Catalina","Paula","Mónica","Adriana","Ximena",
    "Carlos","Juan","Andrés","David","Felipe","Santiago","Sebastián","Miguel",
    "Jhon","Diego","Mauricio","Alejandro","Jorge","Ricardo","Luis","Fernando",
    "Cristian","Iván","Hernán","Oscar","Raúl","Esteban","Nicolás","Camilo","Daniel",
]
APELLIDOS = [
    "García","Rodríguez","López","Martínez","González","Hernández","Pérez","Ramírez",
    "Torres","Flores","Díaz","Reyes","Morales","Cruz","Vargas","Jiménez","Ríos",
    "Castillo","Muñoz","Romero","Medina","Castro","Ruiz","Suárez","Herrera","Gómez",
    "Ortiz","Rojas","Vega","Mendoza","Silva","Guerrero","Acosta","Bernal","Osorio",
    "Cardona","Patiño","Valencia","Montoya","Aguilar","Zapata","Salazar","Cano","Vélez",
]
CIUDADES = [
    ("Medellín", 22), ("Bogotá", 20), ("Cali", 11), ("Barranquilla", 8),
    ("Cartagena", 6), ("Bucaramanga", 5), ("Pereira", 4), ("Manizales", 3),
    ("Santa Marta", 3), ("Cúcuta", 3), ("Ibagué", 2), ("Villavicencio", 2),
    ("Armenia", 2), ("Neiva", 2), ("Montería", 2), ("Pasto", 2),
    ("Popayán", 1), ("Tunja", 1), ("Sincelejo", 1),
]
URGENCIAS = [
    ("esta_semana", "🔥 Esta semana",     25),
    ("este_mes",    "📅 Este mes",         45),
    ("explorando",  "👀 Estoy explorando", 30),
]
TIPOS_CLIENTE = [
    ("unidad",    "🛍️ Compra por unidad",    30),
    ("mayorista", "📦 Mayorista +6 prendas", 70),
]
COMPRO_ANTES = [
    ("compro_si", "✅ Sí, ya compré antes", 40),
    ("compro_no", "🆕 No, primera vez",      60),
]
ETAPAS = [
    (EtapaCRM.NUEVO,              20),
    (EtapaCRM.CONTACTADO,         18),
    (EtapaCRM.INTERESADO,         15),
    (EtapaCRM.COTIZACION,         12),
    (EtapaCRM.PENDIENTE_PAGO,      8),
    (EtapaCRM.EN_PREPARACION,      6),
    (EtapaCRM.ENVIADO,             5),
    (EtapaCRM.VENTA_EXITOSA,       7),
    (EtapaCRM.CLIENTE_RECURRENTE,  3),
    (EtapaCRM.FRIO,                4),
    (EtapaCRM.PERDIDO,             2),
]


def _weighted(options):
    items, weights = zip(*[(v, w) for *v, w in options])
    result = random.choices(items, weights=weights, k=1)[0]
    return result[0] if len(result) == 1 else result


def _phone():
    prefixes = ["300","301","302","303","304","305","310","311","312","313","314","315","316","317","318","319","320","321","322","323","324","300","301","302","313","316","320"]
    return "57" + random.choice(prefixes) + str(random.randint(1000000, 9999999))


def generate_leads(n: int = 500) -> list[Lead]:
    leads = []
    now = datetime.now(timezone.utc)
    phones_used = set()

    for _ in range(n):
        nombre = random.choice(NOMBRES) + " " + random.choice(APELLIDOS)
        phone = _phone()
        while phone in phones_used:
            phone = _phone()
        phones_used.add(phone)

        etapa = _weighted(ETAPAS)
        ciudad = _weighted(CIUDADES)
        urgencia_key, urgencia_label = _weighted(URGENCIAS)
        tipo_cliente_key, tipo_cliente_label = _weighted(TIPOS_CLIENTE)
        compro_key, compro_label = _weighted(COMPRO_ANTES)

        days_back = {
            EtapaCRM.NUEVO: 3,
            EtapaCRM.CONTACTADO: 14,
            EtapaCRM.INTERESADO: 21,
            EtapaCRM.COTIZACION: 30,
            EtapaCRM.PENDIENTE_PAGO: 45,
            EtapaCRM.EN_PREPARACION: 60,
            EtapaCRM.ENVIADO: 75,
            EtapaCRM.VENTA_EXITOSA: 90,
            EtapaCRM.CLIENTE_RECURRENTE: 120,
            EtapaCRM.FRIO: 60,
            EtapaCRM.PERDIDO: 90,
        }[etapa]
        created = now - timedelta(days=random.randint(0, days_back), hours=random.randint(0, 23))

        if etapa == EtapaCRM.NUEVO:
            paso = 6
            estado = LeadStatus.EN_PROGRESO.value
            nombre_val = None
            ciudad_val = None
            urgencia_val = None
            tipo_cliente_val = None
            compro_val = None
        else:
            paso = 7
            estado = LeadStatus.EN_ESPERA.value
            nombre_val = nombre
            ciudad_val = ciudad
            urgencia_val = urgencia_label
            tipo_cliente_val = tipo_cliente_label
            compro_val = compro_label

        lead = Lead(
            telefono=phone,
            nombre=nombre_val,
            ciudad=ciudad_val,
            presupuesto=urgencia_val,
            tipo_negocio=tipo_cliente_val,
            tipo_tienda=compro_val,
            paso_actual=paso,
            estado=estado,
            etapa_crm=etapa.value,
            created_at=created,
            updated_at=created,
        )
        leads.append(lead)
    return leads


def seed_demo(session: Session) -> int:
    from sqlalchemy import select, func
    count = session.execute(select(func.count()).select_from(Lead)).scalar()
    if count and count > 20:
        return 0
    leads = generate_leads(500)
    session.add_all(leads)
    session.commit()
    return len(leads)
