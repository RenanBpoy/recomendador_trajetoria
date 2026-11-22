from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field


from app.domain.questionario_contexto import OPCOES_CONTEXTUAIS, pergunta_contextual


class QuestionarioRespostaRequest(BaseModel):
    valor: int = Field(ge=1, le=10)


class QuestionarioConclusaoRequest(BaseModel):
    questionario_id: int
    respostas: dict[int, int] = Field(min_length=1, max_length=100)


class QuestionarioPerguntaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    codigo: str
    ordem_global: int
    ordem_secao: int
    texto: str
    peso_recomendacao: float
    resposta_invertida: bool
    resposta: int | None = None


    @computed_field
    @property
    def tipo_resposta(self) -> str:
        return "ESCOLHA_UNICA" if pergunta_contextual(self.codigo) else "ESCALA"

    @computed_field
    @property
    def influencia_recomendacao(self) -> bool:
        return not pergunta_contextual(self.codigo)

    @computed_field
    @property
    def opcoes_resposta(self) -> list[dict[str, int | str]]:
        return list(OPCOES_CONTEXTUAIS.get(self.codigo, ()))


class QuestionarioSecaoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    codigo: str
    ordem: int
    titulo: str
    descricao: str
    orientacao: str | None = None
    perguntas: list[QuestionarioPerguntaOut]


class QuestionarioPreenchimentoOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID | None
    status: Literal["NAO_INICIADO", "EM_ANDAMENTO", "CONCLUIDO"]
    total_perguntas: int
    total_respondidas: int
    atualizado_em: datetime | None = None
    concluido_em: datetime | None = None


class QuestionarioAtualOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    codigo: str
    versao: int
    titulo: str
    descricao: str
    escala_minima: int
    escala_maxima: int
    secoes: list[QuestionarioSecaoOut]
    preenchimento: QuestionarioPreenchimentoOut
