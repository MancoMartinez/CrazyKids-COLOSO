"""Tests del catálogo mayorista y del circuito portal → CRM.

El valor del módulo no está en el CRUD de productos sino en la sincronía:
que un pedido enviado desde el portal del cliente aterrice en la ficha del
lead, mueva la etapa del pipeline y deje rastro en la bitácora sin que
nadie transcriba nada. Eso es lo que cubre la mayoría de estos tests.
"""
import json

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app import catalog_service as cs
from app.catalog_seed import seed_catalogo
from app.config import get_settings
from app.crm_router import _make_token
from app.database import get_session
from app.main import create_app
from app.models import (
    Base,
    EstadoPedido,
    EtapaCRM,
    Lead,
    MovimientoLead,
    Pedido,
    Producto,
    TipoMovimiento,
)


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def db_session() -> Session:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    Base.metadata.create_all(engine)
    maker = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
    s = maker()
    try:
        yield s
    finally:
        s.close()
        engine.dispose()


@pytest.fixture
def app(db_session: Session):
    application = create_app()
    application.dependency_overrides[get_session] = lambda: db_session
    return application


@pytest.fixture
def client(app) -> TestClient:
    """Cliente anónimo: es como llega el mayorista al portal."""
    return TestClient(app, follow_redirects=False)


@pytest.fixture
def admin(app) -> TestClient:
    c = TestClient(app, follow_redirects=False)
    c.cookies.set("crm_session", _make_token("admin", get_settings().crm_admin_password))
    return c


@pytest.fixture
def vendor(app) -> TestClient:
    c = TestClient(app, follow_redirects=False)
    c.cookies.set("crm_session", _make_token("vendor", get_settings().crm_vendor_password))
    return c


@pytest.fixture
def catalogo(db_session: Session) -> None:
    seed_catalogo(db_session)


@pytest.fixture
def lead(db_session: Session) -> Lead:
    lead = Lead(
        telefono="573001112233",
        nombre="Tienda Pepito",
        ciudad="Medellín",
        etapa_crm=EtapaCRM.NUEVO.value,
    )
    db_session.add(lead)
    db_session.commit()
    db_session.refresh(lead)
    return lead


def _producto(session: Session, referencia: str) -> Producto:
    return session.execute(
        select(Producto).where(Producto.referencia == referencia)
    ).scalar_one()


def _curva_valida(session: Session, referencia: str) -> list[dict]:
    """Líneas que justo alcanzan la curva mínima de una referencia."""
    p = _producto(session, referencia)
    tallas = json.loads(p.tallas_json)
    # Reparte la curva mínima entre las dos primeras tallas, como en la vida real.
    mitad = p.curva_minima // 2
    return [
        {"referencia": referencia, "talla": tallas[0], "color": "Blanco", "cantidad": mitad},
        {"referencia": referencia, "talla": tallas[1], "color": "Blanco",
         "cantidad": p.curva_minima - mitad},
    ]


# ── Seed ──────────────────────────────────────────────────────────────────────

def test_seed_carga_referencias(db_session: Session):
    creados = seed_catalogo(db_session)
    assert creados > 20
    total = db_session.execute(select(Producto)).scalars().all()
    assert all(p.precio_sugerido > p.precio_mayorista for p in total), (
        "todo producto debe dejar margen al mayorista"
    )
    assert all(p.curva_minima > 0 for p in total)


def test_seed_es_idempotente(db_session: Session):
    seed_catalogo(db_session)
    n1 = db_session.execute(select(Producto)).scalars().all()
    assert seed_catalogo(db_session) == 0
    n2 = db_session.execute(select(Producto)).scalars().all()
    assert len(n1) == len(n2)


# ── Portal público ────────────────────────────────────────────────────────────

def test_portal_publico_responde_sin_login(client: TestClient, catalogo):
    r = client.get("/catalogo")
    assert r.status_code == 200
    assert "Crazy Kids" in r.text


def test_portal_con_token_saluda_al_cliente(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()

    r = client.get(f"/c/{token}")
    assert r.status_code == 200
    assert "Tienda" in r.text, "el portal debe personalizarse con el nombre del lead"


def test_token_invalido_degrada_a_catalogo_publico(client: TestClient, catalogo):
    """Un enlace viejo reenviado por WhatsApp debe seguir vendiendo, no dar 404."""
    r = client.get("/c/token-que-no-existe")
    assert r.status_code == 200
    assert 'const TOKEN = ""' in r.text


def test_api_productos_solo_devuelve_activos(
    client: TestClient, db_session: Session, catalogo
):
    p = _producto(db_session, "CK-1042")
    p.activo = False
    db_session.commit()

    refs = [x["referencia"] for x in client.get("/api/catalogo/productos").json()]
    assert "CK-1042" not in refs


def test_api_productos_filtra_y_busca(client: TestClient, catalogo):
    solo_jeans = client.get("/api/catalogo/productos?categoria=jean").json()
    assert solo_jeans and all(p["categoria"] == "jean" for p in solo_jeans)

    por_ref = client.get("/api/catalogo/productos?buscar=CK-1042").json()
    assert [p["referencia"] for p in por_ref] == ["CK-1042"]


def test_margen_se_calcula_sobre_precio_mayorista(client: TestClient, catalogo):
    p = next(x for x in client.get("/api/catalogo/productos").json()
             if x["referencia"] == "CK-1042")
    esperado = round((p["precio_sugerido"] - p["precio_mayorista"]) / p["precio_mayorista"] * 100)
    assert p["margen_pct"] == esperado


# ── Envío de pedido: el circuito completo ─────────────────────────────────────

def test_pedido_del_portal_aterriza_en_el_lead(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()

    r = client.post("/api/catalogo/pedido", json={
        "token": token,
        "lineas": _curva_valida(db_session, "CK-1042"),
        "nota": "Despachar antes del 20",
    })
    assert r.status_code == 201
    data = r.json()

    assert data["lead_id"] == lead.id
    assert data["canal"] == "portal"
    assert data["estado"] == EstadoPedido.ENVIADO.value
    assert data["total_unidades"] == 6
    assert data["nota"] == "Despachar antes del 20"

    p = _producto(db_session, "CK-1042")
    assert data["total_valor"] == 6 * p.precio_mayorista


def test_pedido_congela_precio_y_nombre_del_producto(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    """El pedido histórico no puede cambiar si mañana suben el precio."""
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()
    precio_original = _producto(db_session, "CK-1042").precio_mayorista

    client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    })

    _producto(db_session, "CK-1042").precio_mayorista = 99999
    db_session.commit()

    pedido = db_session.execute(select(Pedido)).scalars().one()
    assert all(i.precio_unitario == precio_original for i in pedido.items)


def test_pedido_avanza_la_etapa_del_pipeline(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()

    client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    })

    db_session.refresh(lead)
    assert lead.etapa_crm == EtapaCRM.INTERESADO.value


def test_pedido_no_retrocede_un_lead_avanzado(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    """Un cliente que ya está en pendiente de pago no vuelve a 'interesado'
    solo porque mandó otra selección desde el catálogo."""
    lead.etapa_crm = EtapaCRM.PENDIENTE_PAGO.value
    db_session.commit()
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()

    client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    })

    db_session.refresh(lead)
    assert lead.etapa_crm == EtapaCRM.PENDIENTE_PAGO.value


def test_pedido_deja_rastro_en_la_bitacora(
    client: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()

    client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    })

    movs = db_session.execute(
        select(MovimientoLead).where(MovimientoLead.lead_id == lead.id)
    ).scalars().all()
    assert len(movs) == 1
    assert movs[0].tipo == TipoMovimiento.VENTA.value
    assert "CK-P-" in movs[0].detalle


def test_pedido_sin_token_queda_sin_lead_pero_se_guarda(
    client: TestClient, db_session: Session, catalogo
):
    """Alguien que llegó por el catálogo público igual puede pedir: es una
    venta entrante que el vendedor rastrea por el código."""
    r = client.post("/api/catalogo/pedido", json={
        "lineas": _curva_valida(db_session, "CK-1042"),
    })
    assert r.status_code == 201
    assert r.json()["lead_id"] is None
    assert db_session.execute(select(Pedido)).scalars().one()


# ── Curva mínima: la regla comercial ──────────────────────────────────────────

def test_curva_insuficiente_se_rechaza_con_detalle(
    client: TestClient, db_session: Session, catalogo
):
    r = client.post("/api/catalogo/pedido", json={
        "lineas": [{"referencia": "CK-1042", "talla": "2", "color": "Blanco", "cantidad": 2}],
    })
    assert r.status_code == 422
    faltantes = r.json()["detail"]["faltantes"]
    assert faltantes == [{"referencia": "CK-1042", "pedido": 2, "minimo": 6}]


def test_curva_se_suma_entre_tallas_no_por_talla(
    client: TestClient, db_session: Session, catalogo
):
    """En mayoreo la curva es 'N unidades de la referencia repartidas entre
    tallas', no N de cada talla. Seis líneas de 1 unidad cumplen curva de 6."""
    r = client.post("/api/catalogo/pedido", json={
        "lineas": [
            {"referencia": "CK-1042", "talla": t, "color": c, "cantidad": 1}
            for t, c in [("2", "Blanco"), ("4", "Blanco"), ("6", "Blanco"),
                         ("2", "Negro"), ("4", "Negro"), ("6", "Negro")]
        ],
    })
    assert r.status_code == 201
    assert r.json()["total_unidades"] == 6


def test_curva_se_valida_por_referencia_independiente(
    client: TestClient, db_session: Session, catalogo
):
    """Una referencia completa no le presta unidades a otra incompleta."""
    lineas = _curva_valida(db_session, "CK-1042")
    lineas.append({"referencia": "CK-1305", "talla": "2", "color": "Azul medio", "cantidad": 1})

    r = client.post("/api/catalogo/pedido", json={"lineas": lineas})
    assert r.status_code == 422
    assert [f["referencia"] for f in r.json()["detail"]["faltantes"]] == ["CK-1305"]


def test_pedido_vacio_se_rechaza(client: TestClient, catalogo):
    assert client.post("/api/catalogo/pedido", json={"lineas": []}).status_code == 400


def test_cantidades_invalidas_se_ignoran(client: TestClient, db_session: Session, catalogo):
    lineas = _curva_valida(db_session, "CK-1042")
    lineas += [
        {"referencia": "CK-1042", "talla": "8", "color": "Negro", "cantidad": 0},
        {"referencia": "CK-1042", "talla": "10", "color": "Negro", "cantidad": "abc"},
        {"referencia": "NO-EXISTE", "talla": "2", "color": "X", "cantidad": 50},
    ]
    r = client.post("/api/catalogo/pedido", json={"lineas": lineas})
    assert r.status_code == 201
    assert r.json()["total_unidades"] == 6


# ── Enlace personalizado ──────────────────────────────────────────────────────

def test_portal_link_es_estable_entre_llamadas(
    vendor: TestClient, db_session: Session, lead: Lead
):
    """El vendedor puede reenviar el enlace sin invalidar el anterior."""
    a = vendor.post(f"/crm/api/leads/{lead.id}/portal-link").json()
    b = vendor.post(f"/crm/api/leads/{lead.id}/portal-link").json()
    assert a["token"] == b["token"]
    assert a["url"].endswith(f"/c/{a['token']}")
    assert "catálogo" in a["mensaje"].lower()


def test_portal_link_exige_sesion(client: TestClient, lead: Lead):
    r = client.post(f"/crm/api/leads/{lead.id}/portal-link")
    assert r.status_code in (302, 307, 401, 403)


# ── Administración desde el CRM ───────────────────────────────────────────────

def test_vista_catalogo_crm_requiere_login(client: TestClient):
    assert client.get("/crm/catalogo").status_code in (302, 307, 401, 403)


def test_vista_catalogo_crm_renderiza(admin: TestClient, catalogo):
    r = admin.get("/crm/catalogo")
    assert r.status_code == 200
    assert "CK-1042" in r.text


def test_crear_producto_exige_admin(vendor: TestClient):
    r = vendor.post("/crm/api/productos", json={"referencia": "CK-9999", "nombre": "X"})
    assert r.status_code in (302, 307, 401, 403)


def test_crear_producto(admin: TestClient, db_session: Session):
    r = admin.post("/crm/api/productos", json={
        "referencia": "ck-9001",
        "nombre": "Camiseta prueba",
        "categoria": "camiseta",
        "tallas": "2, 4, 6",
        "colores": ["Blanco", "Negro"],
        "precio_mayorista": 10000,
        "precio_sugerido": 22000,
        "curva_minima": 6,
    })
    assert r.status_code == 201
    data = r.json()
    assert data["referencia"] == "CK-9001", "la referencia se normaliza a mayúsculas"
    assert data["tallas"] == ["2", "4", "6"], "acepta lista escrita con comas"
    assert data["margen_pct"] == 120


def test_referencia_duplicada_da_conflicto(admin: TestClient, catalogo):
    r = admin.post("/crm/api/productos", json={"referencia": "CK-1042", "nombre": "Otra"})
    assert r.status_code == 409


def test_borrar_producto_es_baja_logica(admin: TestClient, db_session: Session, catalogo):
    p = _producto(db_session, "CK-1042")
    assert admin.delete(f"/crm/api/productos/{p.id}").status_code == 200
    db_session.expire_all()
    assert _producto(db_session, "CK-1042").activo is False


def test_estado_de_stock_invalido_se_rechaza(admin: TestClient, db_session: Session, catalogo):
    p = _producto(db_session, "CK-1042")
    r = admin.patch(f"/crm/api/productos/{p.id}", json={"stock_estado": "inventado"})
    assert r.status_code == 400


# ── Pedidos vistos desde el CRM ───────────────────────────────────────────────

def test_pedido_aparece_en_la_ficha_del_lead(
    client: TestClient, vendor: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()
    client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    })

    pedidos = vendor.get(f"/crm/api/leads/{lead.id}/pedidos-catalogo").json()
    assert len(pedidos) == 1
    assert pedidos[0]["items"][0]["referencia"] == "CK-1042"


def test_marcar_cotizado_mueve_el_lead_a_cotizacion(
    client: TestClient, vendor: TestClient, db_session: Session, lead: Lead, catalogo
):
    """El enganche que ahorra el doble trabajo: el vendedor toca un estado
    y el pipeline se mueve solo."""
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()
    pedido_id = client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    }).json()["id"]

    r = vendor.patch(f"/crm/api/pedidos/{pedido_id}",
                     json={"estado": "cotizado", "responsable": "Ana"})
    assert r.status_code == 200

    db_session.refresh(lead)
    assert lead.etapa_crm == EtapaCRM.COTIZACION.value


def test_confirmar_pedido_mueve_a_pendiente_de_pago(
    client: TestClient, vendor: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()
    pedido_id = client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    }).json()["id"]

    vendor.patch(f"/crm/api/pedidos/{pedido_id}", json={"estado": "confirmado"})
    db_session.refresh(lead)
    assert lead.etapa_crm == EtapaCRM.PENDIENTE_PAGO.value


def test_cancelar_pedido_no_mueve_el_pipeline(
    client: TestClient, vendor: TestClient, db_session: Session, lead: Lead, catalogo
):
    token = cs.asegurar_portal_token(db_session, lead)
    db_session.commit()
    pedido_id = client.post("/api/catalogo/pedido", json={
        "token": token, "lineas": _curva_valida(db_session, "CK-1042"),
    }).json()["id"]
    db_session.refresh(lead)
    etapa = lead.etapa_crm

    vendor.patch(f"/crm/api/pedidos/{pedido_id}", json={"estado": "cancelado"})
    db_session.refresh(lead)
    assert lead.etapa_crm == etapa


def test_estado_de_pedido_invalido_se_rechaza(
    client: TestClient, vendor: TestClient, db_session: Session, catalogo
):
    pedido_id = client.post("/api/catalogo/pedido", json={
        "lineas": _curva_valida(db_session, "CK-1042"),
    }).json()["id"]
    r = vendor.patch(f"/crm/api/pedidos/{pedido_id}", json={"estado": "inventado"})
    assert r.status_code == 400


# ── Resumen que sale por WhatsApp ─────────────────────────────────────────────

def test_resumen_whatsapp_trae_lo_accionable(db_session: Session, lead: Lead, catalogo):
    pedido = cs.crear_pedido(
        db_session, lead=lead, lineas=_curva_valida(db_session, "CK-1042"),
    )
    db_session.commit()

    texto = cs.resumen_whatsapp(pedido, lead)
    assert pedido.codigo in texto
    assert lead.nombre in texto
    assert lead.telefono in texto
    assert "CK-1042" in texto
    assert "6 unidades" in texto
