import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.core.errors import ApplicationError, DataSourceUnavailableError, ResourceNotFoundError
from app.services.ufsm_disciplinas import UfsmDisciplinasService


class DisciplinasDtiTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.service = UfsmDisciplinasService(SimpleNamespace(), "fake-token")

    async def test_no_initial_catalog_request(self):
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock) as get:
            self.assertEqual(await self.service.buscar(" ", 0, 30), {"itens": [], "tem_mais": False})
            get.assert_not_awaited()

    async def test_name_and_malformed_code_rejected_without_request(self):
        for term in ("Sistemas Operacionais", "Lógica", "ELC", "../ELC1080", "ELC1080?x=1"):
            with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock) as get:
                with self.assertRaises(ApplicationError):
                    await self.service.buscar(term, 0, 30)
                get.assert_not_awaited()

    async def test_exact_code_normalized_and_no_statistics_requested(self):
        row = {"codigo": "ELC1080", "nome": "Disciplina teste", "cargaHoraria": 60, "creditos": 4}
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock, return_value=row) as get:
            result = await self.service.buscar(" elc1080 ", 0, 30)
            self.assertEqual(result["itens"], [{"codigo": "ELC1080", "nome": "Disciplina teste"}])
            self.assertFalse(result["tem_mais"])
            self.assertEqual(get.await_args.args[2], "/disciplinas/ELC1080")
            self.assertEqual(get.await_count, 1)

    async def test_not_found_does_not_fallback(self):
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock, return_value=None):
            self.assertEqual((await self.service.buscar("ELC9999", 0, 30))["itens"], [])
            with self.assertRaises(ResourceNotFoundError):
                await self.service.disciplina("ELC9999")

    async def test_detail_preserves_zero_false_and_unknown(self):
        row = {"codigo": "ELC1080", "nome": "Teste", "cargaHorariaExtensao": 0, "ativa": False}
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock, return_value=row):
            result = await self.service.disciplina("ELC1080")
            self.assertEqual(result["fonte_dados"], "UFSM")
            self.assertEqual(result["carga_horaria_extensao"], 0)
            self.assertIs(result["ativa"], False)
            self.assertIsNone(result["carga_horaria"])
            self.assertNotIn("turmas", result)

    async def test_invalid_upstream_is_not_an_empty_result(self):
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock, return_value={"codigo": "OUTRO", "nome": "Teste"}):
            with self.assertRaises(DataSourceUnavailableError):
                await self.service.disciplina("ELC1080")

    async def test_upstream_error_propagates(self):
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock, side_effect=DataSourceUnavailableError("Indisponível")):
            with self.assertRaises(DataSourceUnavailableError):
                await self.service.buscar("ELC1080", 0, 30)

    async def test_offset_does_not_fetch_another_page(self):
        with patch("app.services.ufsm_disciplinas.cached_academic_data", new_callable=AsyncMock) as get:
            self.assertEqual((await self.service.buscar("ELC1080", 30, 30))["itens"], [])
            get.assert_not_awaited()
