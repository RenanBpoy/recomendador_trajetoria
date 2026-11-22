import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from app.core.errors import ApplicationError, ResourceNotFoundError
from app.schemas.professores import BuscaProfessoresOut
from app.schemas.ufsm_professores import PerfilProfessorUfsmOut
from app.services.ufsm_professores import UfsmProfessoresService


class ProfessorDtiTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.service = UfsmProfessoresService(SimpleNamespace(), "test-token")

    async def test_search_requires_three_characters_without_request(self):
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock) as fetch:
            with self.assertRaises(ApplicationError):
                await self.service.buscar(" A ", 50, 0)
            fetch.assert_not_awaited()

    async def test_search_encodes_name_and_uses_dti_integer_ids(self):
        rows = [{"id": 12328, "nome": "ANDREA SCHWERTNER CHARAO"}]
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock, return_value=rows) as fetch:
            result = await self.service.buscar(" Andrea ", 50, 0)
            self.assertEqual(fetch.await_args.args[2], "/professores?nome=Andrea")
            data = BuscaProfessoresOut.model_validate(result)
            self.assertEqual(data.itens[0].id, 12328)
            self.assertFalse(data.tem_mais)
            self.assertEqual(data.limite_busca, 50)

    async def test_profile_deduplicates_turmas_without_fetching_results(self):
        row = {"id": 12328, "nome": "ANDREA", "turmas": [
            {"id": 10, "disciplinaCodigo": "ELC1000"}, {"id": 10, "disciplinaCodigo": "ELC1000"}]}
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock, return_value=row) as fetch:
            result = PerfilProfessorUfsmOut.model_validate(await self.service.perfil("12328"))
            self.assertEqual(len(result.turmas), 1)
            self.assertEqual(result.fonte_dados, "UFSM")
            self.assertEqual(fetch.await_count, 1)

    async def test_results_are_only_from_professors_own_turma(self):
        self.service.perfil = AsyncMock(return_value={"turmas": [{"id": 10}]})
        counts = {"resultados": {"aprovacoes": 6, "reprovacoesPorNota": 2,
                  "reprovacoesPorFrequencia": 2, "totalRegistros": 12}}
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock, return_value=counts) as fetch:
            result = await self.service.resultados(12328, 10)
            self.assertEqual(fetch.await_args.args[2], "/turmas/10/resultados")
            self.assertEqual(result["taxa_aprovacao"], 60)
            self.assertEqual(result["outros_resultados"], 2)
            self.assertEqual(result["reprovados"], 4)

    async def test_wrong_turma_is_rejected_before_results_request(self):
        self.service.perfil = AsyncMock(return_value={"turmas": [{"id": 10}]})
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock) as fetch:
            with self.assertRaises(ResourceNotFoundError):
                await self.service.resultados(12328, 999)
            fetch.assert_not_awaited()

    async def test_zero_results_have_no_approval_rate(self):
        self.service.perfil = AsyncMock(return_value={"turmas": [{"id": 10}]})
        with patch("app.services.ufsm_professores.cached_academic_data", new_callable=AsyncMock,
                   return_value={"resultados": {"totalRegistros": 4, "emAndamento": 4}}):
            result = await self.service.resultados(12328, 10)
            self.assertIsNone(result["taxa_aprovacao"])
            self.assertEqual(result["resultados_avaliados"], 0)
