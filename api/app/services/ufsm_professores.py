"""Consultas de docentes na DTI; nunca utiliza turmas do banco legado."""
from urllib.parse import urlencode

from app.core.errors import ApplicationError, DataSourceUnavailableError, ResourceNotFoundError
from app.services.professores import estatisticas
from app.services.ufsm_offerings import cached_academic_data


class UfsmProfessoresService:
    def __init__(self, auth, token):
        self.auth = auth
        self.token = token

    async def _get(self, path, *, object_result=False):
        return await cached_academic_data(
            self.auth, self.token, path, ttl=600, object_result=object_result,
        )

    async def buscar(self, nome, limite, inicio):
        nome = nome.strip()
        if len(nome) < 3:
            raise ApplicationError("Digite pelo menos 3 caracteres do nome.", code="nome_professor_curto")
        rows = await self._get("/professores?" + urlencode({"nome": nome}))
        return {
            "itens": [{"id": row["id"], "nome": row["nome"]} for row in rows[inicio:inicio + limite]],
            "tem_mais": inicio + limite < len(rows),
            "limite_busca": 50,
        }

    async def perfil(self, professor_id):
        if not str(professor_id).isascii() or not str(professor_id).isdecimal() or int(professor_id) <= 0:
            raise ResourceNotFoundError("Professor", str(professor_id))
        row = await self._get(f"/professores/{int(professor_id)}", object_result=True)
        turmas = list({str(turma["id"]): turma for turma in row.get("turmas") or []}.values())
        return {"id": row["id"], "nome": row["nome"], "fonte_dados": "UFSM", "turmas": turmas}

    async def resultados(self, professor_id, turma_id):
        professor = await self.perfil(professor_id)
        turma = next((row for row in professor["turmas"] if str(row["id"]) == str(turma_id)), None)
        if turma is None:
            raise ResourceNotFoundError("Turma do professor", str(turma_id))
        data = await self._get(f'/turmas/{turma["id"]}/resultados', object_result=True)
        counts = data.get("resultados")
        if not isinstance(counts, dict):
            raise DataSourceUnavailableError("A DTI não retornou os resultados desta turma.")
        aprovados = int(counts.get("aprovacoes") or 0)
        reprovados = int(counts.get("reprovacoesPorNota") or 0) + int(counts.get("reprovacoesPorFrequencia") or 0)
        total = int(counts.get("totalRegistros") or 0)
        return {"turma_id": turma["id"], "fonte_dados": "UFSM",
                **estatisticas(aprovados, reprovados, total),
                "reprovacoes_por_nota": int(counts.get("reprovacoesPorNota") or 0),
                "reprovacoes_por_frequencia": int(counts.get("reprovacoesPorFrequencia") or 0)}
