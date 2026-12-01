"""Tests del CRM: responsable manual por lead + bitácora de movimientos.

Cubre autenticación, asignación/reasignación, validaciones, registro
automático de movimientos (etapa, venta, asignación), filtros de
supervisión y las vistas HTML que muestran todo esto.
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app import crm_router
from app.config import get_settings
from app.crm_router import _clean_detalle, _clean_responsable, _make_token
from app.database import get_session
from app.main import create_app
from app.models import Base, EtapaCRM, Lead, MovimientoLead, TipoMovimiento


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def db_session() -> Session:
    """SQLite en memoria compartida entre la app y el test."""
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
def anon(app) -> TestClient:
    """Cliente sin sesión: sirve para verificar que todo exige login."""
    return TestClient(app, follow_redirects=False)


def _login(client: TestClient, role: str) -> None:
    settings = get_settings()
    pwd = settings.crm_admin_password if role == "admin" else settings.crm_vendor_password
    client.cookies.set("crm_session", _make_token(role, pwd))


@pytest.fixture
def client(app) -> TestClient:
    c = TestClient(app, follow_redirects=False)
    _login(c, "admin")
    return c


@pytest.fixture
def vendor_client(app) -> TestClient:
    c = TestClient(app, follow_redirects=False)
    _login(c, "vendor")
    return c


def _crear_lead(session: Session, **kwargs) -> Lead:
    datos = {
        "telefono": "573001112233",
        "nombre": "Tienda Pepito",
        "ciudad": "Medellín",
        "etapa_crm": EtapaCRM.NUEVO.value,
    }
    datos.update(kwargs)
    lead = Lead(**datos)
    session.add(lead)
    session.commit()
    session.refresh(lead)
    return lead


def _movs(session: Session, lead_id: int | None = None) -> list[MovimientoLead]:
    stmt = select(MovimientoLead).order_by(MovimientoLead.id)
    if lead_id is not None:
        stmt = stmt.where(MovimientoLead.lead_id == lead_id)
    return list(session.execute(stmt).scalars().all())


# ── Helpers puros ─────────────────────────────────────────────────────────────

class TestHelpers:
    def test_normaliza_espacios(self):
        assert _clean_responsable("  Juan   Pérez  ") == "Juan Pérez"

    def test_vacio_devuelve_none(self):
        assert _clean_responsable("") is None
        assert _clean_responsable("   ") is None
        assert _clean_responsable(None) is None

    def test_vacio_obligatorio_es_400(self):
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as exc:
            _clean_responsable("  ", required=True)
        assert exc.value.status_code == 400

    def test_recorta_a_120(self):
        assert len(_clean_responsable("x" * 500)) == 120

    def test_detalle_recorta_y_vacia(self):
        assert _clean_detalle("  ") is None
        assert len(_clean_detalle("y" * 900)) == 500


# ── Autenticación ─────────────────────────────────────────────────────────────

class TestAuth:
    @pytest.mark.parametrize("method,path", [
        ("get", "/crm/api/leads"),
        ("get", "/crm/api/responsables"),
        ("get", "/crm/api/movimientos"),
        ("get", "/crm/api/leads/1/movimientos"),
        ("post", "/crm/api/leads/1/movimientos"),
        ("put", "/crm/api/leads/1/responsable"),
        ("delete", "/crm/api/leads/1/responsable"),
    ])
    def test_sin_sesion_redirige_a_login(self, anon: TestClient, method, path):
        resp = getattr(anon, method)(path, **({"json": {}} if method in {"post", "put"} else {}))
        assert resp.status_code == 307
        assert resp.headers["Location"] == "/crm/login"

    def test_cookie_invalida_no_autentica(self, app):
        c = TestClient(app, follow_redirects=False)
        c.cookies.set("crm_session", "admin:falsificado")
        assert c.get("/crm/api/leads").status_code == 307

    def test_vendor_no_ve_analytics(self, vendor_client: TestClient):
        assert vendor_client.get("/crm/analytics").status_code == 403

    def test_vendor_si_puede_asignar(self, vendor_client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = vendor_client.put(
            f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "Ana"}
        )
        assert resp.status_code == 200


# ── Asignación manual del responsable ─────────────────────────────────────────

class TestAsignarResponsable:
    def test_lead_nuevo_sin_responsable(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        assert client.get(f"/crm/api/leads/{lead.id}").json()["responsable"] is None

    def test_asigna_y_registra_movimiento(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.put(
            f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "  Ana  Gómez "}
        )
        assert resp.status_code == 200
        assert resp.json()["responsable"] == "Ana Gómez"

        db_session.expire_all()
        assert db_session.get(Lead, lead.id).responsable == "Ana Gómez"
        movs = _movs(db_session, lead.id)
        assert len(movs) == 1
        assert movs[0].tipo == TipoMovimiento.ASIGNACION.value
        assert movs[0].responsable == "Ana Gómez"
        assert "Ana Gómez" in movs[0].detalle

    def test_autor_distinto_queda_firmado(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.put(
            f"/crm/api/leads/{lead.id}/responsable",
            json={"responsable": "Ana", "autor": "Supervisor Juan", "nota": "Reparto semanal"},
        )
        mov = _movs(db_session, lead.id)[0]
        assert mov.responsable == "Supervisor Juan"
        assert mov.detalle == "Reparto semanal"

    def test_reasignacion_deja_rastro_del_anterior(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        client.put(f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "Carlos"})
        mov = _movs(db_session, lead.id)[-1]
        assert "Ana" in mov.detalle and "Carlos" in mov.detalle

    def test_nombre_vacio_es_400(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.put(f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "   "})
        assert resp.status_code == 400
        assert _movs(db_session, lead.id) == []

    def test_nombre_largo_se_recorta(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.put(
            f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "N" * 400}
        )
        assert len(resp.json()["responsable"]) == 120

    def test_lead_inexistente_es_404(self, client: TestClient):
        assert client.put(
            "/crm/api/leads/9999/responsable", json={"responsable": "Ana"}
        ).status_code == 404

    def test_quitar_responsable(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        resp = client.delete(f"/crm/api/leads/{lead.id}/responsable?autor=Juan")
        assert resp.status_code == 200
        assert resp.json()["responsable"] is None

        db_session.expire_all()
        assert db_session.get(Lead, lead.id).responsable is None
        mov = _movs(db_session, lead.id)[-1]
        assert mov.responsable == "Juan"
        assert "Ana" in mov.detalle

    def test_quitar_sin_autor_firma_al_anterior(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        client.delete(f"/crm/api/leads/{lead.id}/responsable")
        assert _movs(db_session, lead.id)[-1].responsable == "Ana"

    def test_quitar_lead_libre_no_registra_nada(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        assert client.delete(f"/crm/api/leads/{lead.id}/responsable").status_code == 200
        assert _movs(db_session, lead.id) == []

    def test_quitar_lead_inexistente_es_404(self, client: TestClient):
        assert client.delete("/crm/api/leads/9999/responsable").status_code == 404

    def test_patch_general_asigna_y_registra(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.patch(
            f"/crm/api/leads/{lead.id}", json={"responsable": "Ana", "autor": "Juan"}
        )
        assert resp.json()["responsable"] == "Ana"
        mov = _movs(db_session, lead.id)[-1]
        assert mov.tipo == TipoMovimiento.ASIGNACION.value
        assert mov.responsable == "Juan"

    def test_patch_general_desasigna_con_string_vacio(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        resp = client.patch(f"/crm/api/leads/{lead.id}", json={"responsable": ""})
        assert resp.json()["responsable"] is None
        assert _movs(db_session, lead.id)[-1].detalle == "Lead sin responsable"

    def test_patch_sin_cambio_no_duplica_movimiento(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        client.patch(f"/crm/api/leads/{lead.id}", json={"responsable": "Ana"})
        assert _movs(db_session, lead.id) == []

    def test_patch_otros_campos_no_genera_movimiento(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        client.patch(f"/crm/api/leads/{lead.id}", json={"notas": "Llamar el lunes"})
        assert _movs(db_session, lead.id) == []


# ── Movimientos por cambio de etapa ───────────────────────────────────────────

class TestMovimientosEtapa:
    def test_cambio_de_etapa_con_responsable(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.patch(
            f"/crm/api/leads/{lead.id}/etapa",
            json={"etapa_crm": "interesado", "responsable": "Ana", "nota": "Pidió catálogo"},
        )
        assert resp.status_code == 200
        assert resp.json()["responsable"] == "Ana"

        mov = _movs(db_session, lead.id)[-1]
        assert mov.tipo == TipoMovimiento.ETAPA.value
        assert (mov.etapa_desde, mov.etapa_hasta) == ("nuevo", "interesado")
        assert mov.responsable == "Ana"
        assert mov.detalle == "Pidió catálogo"

    def test_hereda_responsable_del_lead(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Carlos")
        client.patch(f"/crm/api/leads/{lead.id}/etapa", json={"etapa_crm": "contactado"})
        assert _movs(db_session, lead.id)[-1].responsable == "Carlos"

    def test_sin_responsable_no_registra(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.patch(f"/crm/api/leads/{lead.id}/etapa", json={"etapa_crm": "contactado"})
        assert resp.status_code == 200
        assert resp.json()["etapa_crm"] == "contactado"
        assert _movs(db_session, lead.id) == []

    def test_etapa_invalida_es_400(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.patch(
            f"/crm/api/leads/{lead.id}/etapa",
            json={"etapa_crm": "inventada", "responsable": "Ana"},
        )
        assert resp.status_code == 400
        assert _movs(db_session, lead.id) == []

    def test_etapa_lead_inexistente_es_404(self, client: TestClient):
        assert client.patch(
            "/crm/api/leads/9999/etapa", json={"etapa_crm": "contactado"}
        ).status_code == 404

    def test_patch_general_cambia_etapa_y_registra(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Ana")
        client.patch(f"/crm/api/leads/{lead.id}", json={"etapa_crm": "venta_exitosa"})
        mov = _movs(db_session, lead.id)[-1]
        assert mov.tipo == TipoMovimiento.ETAPA.value
        assert (mov.etapa_desde, mov.etapa_hasta) == ("nuevo", "venta_exitosa")

    def test_broadcast_incluye_responsable(self, client: TestClient, db_session: Session, monkeypatch):
        eventos = []
        monkeypatch.setattr(crm_router, "_broadcast", eventos.append)
        lead = _crear_lead(db_session)
        client.put(f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "Ana"})
        client.patch(
            f"/crm/api/leads/{lead.id}/etapa",
            json={"etapa_crm": "contactado", "responsable": "Ana"},
        )
        tipos = [e["type"] for e in eventos]
        assert "responsable" in tipos and "etapa" in tipos
        assert eventos[-1]["responsable"] == "Ana"


# ── Movimientos por venta / pedido ────────────────────────────────────────────

class TestMovimientosVenta:
    def test_pedido_registra_venta(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/pedidos",
            json={"descripcion": "Conjuntos talla 6", "precio": "$850.000",
                  "unidades": "12", "responsable": "Ana"},
        )
        assert resp.status_code == 200
        assert resp.json()["num_pedidos"] == 1
        assert resp.json()["responsable"] == "Ana"

        mov = _movs(db_session, lead.id)[-1]
        assert mov.tipo == TipoMovimiento.VENTA.value
        assert mov.responsable == "Ana"
        assert "Pedido #1" in mov.detalle and "Conjuntos talla 6" in mov.detalle

    def test_pedido_sin_responsable_no_registra(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(f"/crm/api/leads/{lead.id}/pedidos", json={"descripcion": "X"})
        assert resp.status_code == 200
        assert _movs(db_session, lead.id) == []

    def test_pedido_no_pisa_responsable_existente(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session, responsable="Carlos")
        resp = client.post(f"/crm/api/leads/{lead.id}/pedidos", json={"descripcion": "X"})
        assert resp.json()["responsable"] == "Carlos"
        assert _movs(db_session, lead.id)[-1].responsable == "Carlos"

    def test_eliminar_pedido_registra_quien(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.post(
            f"/crm/api/leads/{lead.id}/pedidos",
            json={"descripcion": "X", "responsable": "Ana"},
        )
        resp = client.delete(f"/crm/api/leads/{lead.id}/pedidos/0?responsable=Juan")
        assert resp.status_code == 200
        assert resp.json()["num_pedidos"] == 0
        mov = _movs(db_session, lead.id)[-1]
        assert mov.responsable == "Juan"
        assert "Pedido #1 eliminado" == mov.detalle

    def test_indice_invalido_es_400(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        assert client.delete(f"/crm/api/leads/{lead.id}/pedidos/5").status_code == 400


# ── Bitácora: consulta y anotación manual ─────────────────────────────────────

class TestBitacora:
    def test_crear_nota_manual(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/movimientos",
            json={"responsable": "Ana", "detalle": "Llamé, confirma pago el viernes"},
        )
        assert resp.status_code == 201
        cuerpo = resp.json()
        assert cuerpo["tipo"] == "nota"
        assert cuerpo["tipo_label"] == "Nota de seguimiento"
        assert cuerpo["responsable"] == "Ana"
        assert cuerpo["created_at"]
        assert len(_movs(db_session, lead.id)) == 1

    def test_tipo_explicito(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/movimientos",
            json={"tipo": "venta", "responsable": "Ana", "detalle": "Abono $200.000"},
        )
        assert resp.json()["tipo"] == "venta"

    def test_tipo_invalido_es_400(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/movimientos",
            json={"tipo": "hackeo", "responsable": "Ana", "detalle": "x"},
        )
        assert resp.status_code == 400
        assert _movs(db_session, lead.id) == []

    def test_responsable_obligatorio(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/movimientos", json={"detalle": "Sin firma"}
        )
        assert resp.status_code == 400
        assert _movs(db_session, lead.id) == []

    def test_detalle_obligatorio(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        resp = client.post(
            f"/crm/api/leads/{lead.id}/movimientos",
            json={"responsable": "Ana", "detalle": "   "},
        )
        assert resp.status_code == 400

    def test_lead_inexistente_es_404(self, client: TestClient):
        resp = client.post(
            "/crm/api/leads/9999/movimientos", json={"responsable": "Ana", "detalle": "x"}
        )
        assert resp.status_code == 404

    def test_historial_orden_mas_reciente_primero(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        for i in range(3):
            client.post(
                f"/crm/api/leads/{lead.id}/movimientos",
                json={"responsable": "Ana", "detalle": f"nota {i}"},
            )
        historial = client.get(f"/crm/api/leads/{lead.id}/movimientos").json()
        assert [m["detalle"] for m in historial] == ["nota 2", "nota 1", "nota 0"]

    def test_historial_respeta_limit(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        for i in range(5):
            client.post(
                f"/crm/api/leads/{lead.id}/movimientos",
                json={"responsable": "Ana", "detalle": f"n{i}"},
            )
        assert len(client.get(f"/crm/api/leads/{lead.id}/movimientos?limit=2").json()) == 2
        # limit fuera de rango se acota, no revienta
        assert len(client.get(f"/crm/api/leads/{lead.id}/movimientos?limit=0").json()) == 1
        assert len(client.get(f"/crm/api/leads/{lead.id}/movimientos?limit=9999").json()) == 5

    def test_historial_solo_del_lead_pedido(self, client: TestClient, db_session: Session):
        a = _crear_lead(db_session, telefono="573001110001")
        b = _crear_lead(db_session, telefono="573001110002")
        client.post(f"/crm/api/leads/{a.id}/movimientos",
                    json={"responsable": "Ana", "detalle": "de A"})
        client.post(f"/crm/api/leads/{b.id}/movimientos",
                    json={"responsable": "Bea", "detalle": "de B"})
        historial = client.get(f"/crm/api/leads/{a.id}/movimientos").json()
        assert [m["detalle"] for m in historial] == ["de A"]

    def test_historial_lead_inexistente_es_404(self, client: TestClient):
        assert client.get("/crm/api/leads/9999/movimientos").status_code == 404

    def test_etiquetas_de_etapa_legibles(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.patch(
            f"/crm/api/leads/{lead.id}/etapa",
            json={"etapa_crm": "venta_exitosa", "responsable": "Ana"},
        )
        mov = client.get(f"/crm/api/leads/{lead.id}/movimientos").json()[0]
        assert mov["etapa_desde_label"] == "Nuevo lead"
        assert mov["etapa_hasta_label"] == "Venta exitosa"


# ── Supervisión global ────────────────────────────────────────────────────────

class TestSupervision:
    def test_bitacora_global_filtra_por_responsable(self, client: TestClient, db_session: Session):
        a = _crear_lead(db_session, telefono="573001110001")
        b = _crear_lead(db_session, telefono="573001110002")
        client.post(f"/crm/api/leads/{a.id}/movimientos",
                    json={"responsable": "Ana", "detalle": "x"})
        client.post(f"/crm/api/leads/{b.id}/movimientos",
                    json={"responsable": "Bea", "detalle": "y"})

        todos = client.get("/crm/api/movimientos").json()
        assert len(todos) == 2
        solo_ana = client.get("/crm/api/movimientos?responsable=Ana").json()
        assert [m["responsable"] for m in solo_ana] == ["Ana"]

    def test_bitacora_global_filtra_por_tipo(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.put(f"/crm/api/leads/{lead.id}/responsable", json={"responsable": "Ana"})
        client.post(f"/crm/api/leads/{lead.id}/movimientos",
                    json={"responsable": "Ana", "detalle": "nota"})
        solo_asig = client.get("/crm/api/movimientos?tipo=asignacion").json()
        assert len(solo_asig) == 1
        assert solo_asig[0]["tipo"] == "asignacion"

    def test_bitacora_global_tipo_invalido_es_400(self, client: TestClient):
        assert client.get("/crm/api/movimientos?tipo=nope").status_code == 400

    def test_listado_de_responsables_con_conteo(self, client: TestClient, db_session: Session):
        a = _crear_lead(db_session, telefono="573001110001", responsable="Ana")
        _crear_lead(db_session, telefono="573001110002", responsable="Ana")
        _crear_lead(db_session, telefono="573001110003")
        client.post(f"/crm/api/leads/{a.id}/movimientos",
                    json={"responsable": "Supervisor", "detalle": "auditoría"})

        datos = client.get("/crm/api/responsables").json()
        por_nombre = {r["nombre"]: r["leads"] for r in datos["responsables"]}
        assert por_nombre["Ana"] == 2
        # Alguien que solo aparece en la bitácora también figura, con 0 leads
        assert por_nombre["Supervisor"] == 0
        assert datos["sin_asignar"] == 1

    def test_filtra_leads_por_responsable(self, client: TestClient, db_session: Session):
        _crear_lead(db_session, telefono="573001110001", responsable="Ana")
        _crear_lead(db_session, telefono="573001110002", responsable="Bea")
        _crear_lead(db_session, telefono="573001110003")

        de_ana = client.get("/crm/api/leads?responsable=Ana").json()
        assert [l["telefono"] for l in de_ana] == ["573001110001"]

        libres = client.get("/crm/api/leads?responsable=sin_asignar").json()
        assert [l["telefono"] for l in libres] == ["573001110003"]

        assert len(client.get("/crm/api/leads").json()) == 3


# ── Integridad de datos ───────────────────────────────────────────────────────

class TestIntegridad:
    def test_borrar_lead_borra_su_bitacora(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.post(f"/crm/api/leads/{lead.id}/movimientos",
                    json={"responsable": "Ana", "detalle": "x"})
        assert len(_movs(db_session)) == 1

        assert client.delete(f"/crm/api/leads/{lead.id}").status_code == 200
        assert _movs(db_session) == []

    def test_seed_30_limpia_la_bitacora(self, client: TestClient, db_session: Session):
        lead = _crear_lead(db_session)
        client.post(f"/crm/api/leads/{lead.id}/movimientos",
                    json={"responsable": "Ana", "detalle": "x"})
        assert client.post("/crm/admin/seed-30").status_code == 200
        assert _movs(db_session) == []

    def test_modelo_defaults(self, db_session: Session):
        lead = _crear_lead(db_session)
        mov = MovimientoLead(lead_id=lead.id, responsable="Ana")
        db_session.add(mov)
        db_session.commit()
        db_session.refresh(mov)
        assert mov.tipo == TipoMovimiento.NOTA.value
        assert mov.created_at is not None
        assert mov.etapa_desde is None and mov.detalle is None

    def test_relacion_orm_ordena_desc(self, db_session: Session):
        lead = _crear_lead(db_session)
        for i in range(3):
            db_session.add(MovimientoLead(lead_id=lead.id, responsable=f"R{i}", detalle=str(i)))
        db_session.commit()
        db_session.refresh(lead)
        assert [m.detalle for m in lead.movimientos] == ["2", "1", "0"]


# ── Vistas HTML ───────────────────────────────────────────────────────────────

class TestVistas:
    def test_kanban_muestra_responsable(self, client: TestClient, db_session: Session):
        _crear_lead(db_session, responsable="Ana Gómez")
        html = client.get("/crm").text
        assert "Ana Gómez" in html
        assert "Bitácora de movimientos" in html
        assert 'id="me-input"' in html

    def test_lista_muestra_columna_responsable(self, client: TestClient, db_session: Session):
        _crear_lead(db_session, responsable="Ana Gómez")
        _crear_lead(db_session, telefono="573001110002")
        html = client.get("/crm/lista").text
        assert "Responsable" in html
        assert "Ana Gómez" in html
        assert "Sin asignar" in html

    def test_analytics_tabla_de_desempeno(self, client: TestClient, db_session: Session):
        _crear_lead(db_session, telefono="573001110001", responsable="Ana",
                    etapa_crm=EtapaCRM.VENTA_EXITOSA.value)
        _crear_lead(db_session, telefono="573001110002", responsable="Ana",
                    etapa_crm=EtapaCRM.PERDIDO.value)
        _crear_lead(db_session, telefono="573001110003")
        html = client.get("/crm/analytics").text
        assert "Desempeño por responsable" in html
        assert "Ana" in html
        assert "Sin asignar" in html

    def test_analytics_cuenta_bien_por_responsable(self, client: TestClient, db_session: Session):
        for i, etapa in enumerate([
            EtapaCRM.VENTA_EXITOSA.value, EtapaCRM.CLIENTE_RECURRENTE.value,
            EtapaCRM.PERDIDO.value, EtapaCRM.CONTACTADO.value,
        ]):
            _crear_lead(db_session, telefono=f"57300111000{i}", responsable="Ana", etapa_crm=etapa)

        resp = client.get("/crm/analytics")
        assert resp.status_code == 200
        # 2 ganados sobre 4 leads = 50% de cierre
        assert "50.0%" in resp.text
