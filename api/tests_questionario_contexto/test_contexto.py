from types import SimpleNamespace as NS
import pytest
from app.core.errors import ApplicationError
from app.domain.questionario_contexto import CODIGO_CUIDADOS_MATERNOS
from app.schemas.questionarios import QuestionarioPerguntaOut
from app.services.questionarios import QuestionarioService
from app.services.recomendacoes import RecomendacaoService


def questionnaire(questions):
    return NS(escala_minima=1, escala_maxima=10, preenchimento=NS(status="CONCLUIDO"),
              secoes=[NS(perguntas=questions)])


def question(code, answer, weight=1.4):
    return NS(codigo=code, resposta=answer, texto="Pergunta", peso_recomendacao=weight,
              resposta_invertida=False)


@pytest.mark.parametrize("answer", [None, 1, 2, 3])
@pytest.mark.parametrize("weight", [0, 1, 100])
def test_context_answer_never_changes_index_or_applied_weights(answer, weight):
    scored = [question("CONTEXTO_TEMPO_ESTUDO", 8)]
    base = RecomendacaoService._questionnaire_index(questionnaire(scored))
    with_context = RecomendacaoService._questionnaire_index(
        questionnaire(scored + [question(CODIGO_CUIDADOS_MATERNOS, answer, weight)]))
    assert with_context == base


@pytest.mark.parametrize("value", [1, 2, 3])
def test_context_allows_only_defined_options(value):
    QuestionarioService._validate_context_answer(CODIGO_CUIDADOS_MATERNOS, value)


@pytest.mark.parametrize("value", [0, 4, 10])
def test_context_rejects_scale_values_not_in_options(value):
    with pytest.raises(ApplicationError):
        QuestionarioService._validate_context_answer(CODIGO_CUIDADOS_MATERNOS, value)


def test_api_distinguishes_context_from_scored_scale():
    data = QuestionarioPerguntaOut(id=10, codigo=CODIGO_CUIDADOS_MATERNOS,
        ordem_global=10, ordem_secao=1, texto="Contexto", peso_recomendacao=1,
        resposta_invertida=False).model_dump()
    assert data["tipo_resposta"] == "ESCOLHA_UNICA"
    assert data["influencia_recomendacao"] is False
    assert [op["texto"] for op in data["opcoes_resposta"]] == ["Sim", "Não", "Prefiro não responder"]
    data["codigo"] = "CONTEXTO_TEMPO_ESTUDO"
    assert QuestionarioPerguntaOut.model_validate(data).tipo_resposta == "ESCALA"
