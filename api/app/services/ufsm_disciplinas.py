"""Consulta pontual ao catálogo oficial da DTI, sem fallback para o banco legado."""
import re
from urllib.parse import quote

from app.core.errors import ApplicationError, DataSourceUnavailableError, ResourceNotFoundError
from app.services.ufsm_offerings import cached_academic_data


def codigo_disciplina(value):
    code = value.strip().upper()
    if not re.fullmatch(r"[A-Z0-9][A-Z0-9._-]{1,39}", code) or not any(char.isdigit() for char in code):
        raise ApplicationError(
            "Informe o código completo da disciplina, como ELC1080. A DTI não oferece busca por nome.",
            code="codigo_disciplina_invalido",
        )
    return code


class UfsmDisciplinasService:
    def __init__(self, auth, token):
        self.auth = auth
        self.token = token

    async def _catalogo(self, code):
        row = await cached_academic_data(
            self.auth, self.token, f"/disciplinas/{quote(code, safe='')}",
            ttl=600, object_result=True, allow_missing=True,
        )
        if row is None:
            return None
        if (not isinstance(row.get("codigo"), str) or row["codigo"].strip().upper() != code
                or not isinstance(row.get("nome"), str) or not row["nome"].strip()):
            raise DataSourceUnavailableError("A DTI retornou uma disciplina inválida.")
        return {
            "fonte_dados": "UFSM", "codigo": code, "nome": row["nome"],
            "carga_horaria": row.get("cargaHoraria"), "creditos": row.get("creditos"),
            "carga_horaria_extensao": row.get("cargaHorariaExtensao"), "ativa": row.get("ativa"),
        }

    async def buscar(self, busca, inicio, limite):
        if not busca.strip():
            return {"itens": [], "tem_mais": False}
        code = codigo_disciplina(busca)
        if inicio:
            return {"itens": [], "tem_mais": False}
        row = await self._catalogo(code)
        return {"itens": [{"codigo": row["codigo"], "nome": row["nome"]}] if row else [], "tem_mais": False}

    async def disciplina(self, codigo):
        code = codigo_disciplina(codigo)
        row = await self._catalogo(code)
        if row is None:
            raise ResourceNotFoundError("Disciplina", code)
        return row
