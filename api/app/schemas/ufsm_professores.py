from typing import Any, Literal
from pydantic import BaseModel


class PerfilProfessorUfsmOut(BaseModel):
    id: int
    nome: str
    fonte_dados: Literal["UFSM"]
    turmas: list[dict[str, Any]]


class ResultadosTurmaUfsmOut(BaseModel):
    turma_id: int
    fonte_dados: Literal["UFSM"]
    aprovados: int
    reprovados: int
    outros_resultados: int
    resultados_avaliados: int
    taxa_aprovacao: float | None
    reprovacoes_por_nota: int
    reprovacoes_por_frequencia: int
