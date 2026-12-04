import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from app.api.v1.endpoints.consultas import router
from app.core.errors import AuthenticationError, register_exception_handlers
from app.dependencies.auth import get_current_profile
from app.dependencies.consultas import get_disciplinas_consulta_service
from app.services.consultas import ConsultasAcademicasService
from app.services.ufsm_disciplinas import UfsmDisciplinasService


class DisciplinasDtiRouteTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.app = FastAPI()
        register_exception_handlers(self.app)
        self.app.include_router(router)
        self.service = UfsmDisciplinasService(SimpleNamespace(), 'fake-token')
        self.app.dependency_overrides[get_current_profile] = lambda: SimpleNamespace(matricula='TESTE')
        self.app.dependency_overrides[get_disciplinas_consulta_service] = lambda: self.service

    async def test_blank_query_does_not_fetch_catalog(self):
        with patch('app.services.ufsm_disciplinas.cached_academic_data', new_callable=AsyncMock) as fetch:
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url='http://test') as client:
                response = await client.get('/consultas/disciplinas')
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()['data']['itens'], [])
            fetch.assert_not_awaited()

    async def test_name_query_returns_actionable_error(self):
        async with AsyncClient(transport=ASGITransport(app=self.app), base_url='http://test') as client:
            response = await client.get('/consultas/disciplinas', params={'busca': 'Sistemas Operacionais'})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['error']['code'], 'codigo_disciplina_invalido')

    async def test_institutional_detail_serializes_only_official_catalog_fields(self):
        row = {'codigo': 'ELC1080', 'nome': 'Teste', 'cargaHoraria': 60, 'creditos': 4, 'cargaHorariaExtensao': 0, 'ativa': False}
        with patch('app.services.ufsm_disciplinas.cached_academic_data', new_callable=AsyncMock, return_value=row):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url='http://test') as client:
                response = await client.get('/consultas/disciplinas/ELC1080')
        self.assertEqual(response.status_code, 200)
        data = response.json()['data']
        self.assertEqual(data['fonte_dados'], 'UFSM')
        self.assertEqual(data['carga_horaria'], 60)
        self.assertFalse(data['ativa'])
        self.assertNotIn('turmas', data)
        self.assertNotIn('taxa_aprovacao', data)

    async def test_unknown_discipline_returns_404(self):
        with patch('app.services.ufsm_disciplinas.cached_academic_data', new_callable=AsyncMock, return_value=None):
            async with AsyncClient(transport=ASGITransport(app=self.app), base_url='http://test') as client:
                response = await client.get('/consultas/disciplinas/ELC9999')
        self.assertEqual(response.status_code, 404)

    async def test_legacy_session_preserves_existing_service(self):
        provider = object()
        with patch('app.dependencies.consultas.UfsmAuthService') as auth:
            service = get_disciplinas_consulta_service(object(), provider, object(), 'legacy-token', object())
        self.assertIsInstance(service, ConsultasAcademicasService)
        self.assertIs(service.provider, provider)
        auth.assert_not_called()

    async def test_invalid_institutional_token_never_falls_back(self):
        with patch('app.dependencies.consultas.UfsmAuthService') as auth:
            auth.return_value.academic_token.side_effect = AuthenticationError('Sessão expirada')
            with self.assertRaises(AuthenticationError):
                get_disciplinas_consulta_service(object(), object(), object(), 'ufsm_invalid', object())
