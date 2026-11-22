from dataclasses import replace
from datetime import time
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.core.errors import DataSourceUnavailableError
from app.domain.entities import ComponenteCurricular, HorarioOfertaTurma, UserProfile
from app.providers import ufsm_recommendation as provider_module
from app.services.requisitos_recomendacao import RequisitosRecomendacao
from app.services.recomendacoes import RecomendacaoService
from tests.fakes import FakeAcademicDataProvider
from tests.test_recomendacoes import EmptyPlanRepository, EmptyQuestionnaireRepository


def condition(code, kind="DISCIPLINA_APROVADA", **kwargs):
    return {"tipo": kind, "disciplinaCodigo": code, "disciplinaNome": code, **kwargs}


def rule(*conditions):
    return {"situacaoRequisitos": "INFORMADOS", "preRequisitos": {
        "operador": "OU", "grupos": [{"operador": "E", "condicoes": list(conditions)}]},
        "correquisitos": []}


def checker(rules, approved=(), history=(), components=(), equivalents=None, sem_cadastro=False):
    return RequisitosRecomendacao(rules, {"historico": list(history), "componentes": list(components)},
        NS(disciplinas_cumpridas_oficiais=frozenset(approved)), equivalents or {}, sem_cadastro=sem_cadastro)


def test_prerequisite_needs_prior_approval_not_same_plan():
    c = checker({"DEST": rule(condition("BASE"))})
    blocked = c.avaliar("DEST", {"BASE", "DEST"})
    assert blocked.codigo == "PRE_REQUISITO_NAO_CUMPRIDO"
    assert "BASE" in blocked.motivo
    assert checker(c.rules, approved={"BASE"}).avaliar("DEST") is None


def test_and_or_alternatives_are_not_flattened():
    r = rule(condition("A"), condition("B"))
    r["preRequisitos"]["grupos"].append({"operador": "E", "condicoes": [condition("C")]})
    assert checker({"D": r}, approved={"A"}).avaliar("D") is not None
    assert checker({"D": r}, approved={"A", "B"}).avaliar("D") is None
    assert checker({"D": r}, approved={"C"}).avaliar("D") is None


def test_unknown_condition_blocks_unless_an_alternative_is_satisfied():
    r = rule({"tipo": "DESCONHECIDO"})
    assert checker({"D": r}).avaliar("D").codigo == "PRE_REQUISITO_NAO_VERIFICAVEL"
    r["preRequisitos"]["grupos"].append({"operador": "E", "condicoes": [condition("C")]})
    assert checker({"D": r}, approved={"C"}).avaliar("D") is None


def test_approvals_adaptation_and_equivalence_are_valid():
    c = checker({"D": rule(condition("OLD"))}, history=[
        {"disciplina_codigo": "NEW", "cumprido": True, "grupo_situacao": "APROVEITAMENTO"}],
        equivalents={"OLD": frozenset({"OLD", "NEW"}), "NEW": frozenset({"OLD", "NEW"})})
    assert c.avaliar("D") is None


def test_corequisite_needs_approval_or_actual_simultaneity():
    c = checker({"D": rule(condition("C", "CORREQUISITO"))})
    assert c.avaliar("D") is not None
    assert c.avaliar("D", {"C", "D"}) is None
    c = checker({"D": rule(condition("C", "CORREQUISITO", permiteMatriculaSimultanea=False))})
    assert c.avaliar("D", {"C", "D"}) is not None


def test_optional_corequisite_list_does_not_break_or():
    r = rule(condition("C", "CORREQUISITO"))
    r["preRequisitos"]["grupos"].append({"operador": "E", "condicoes": [condition("A")]})
    r["correquisitos"] = [{"disciplinaCodigo": "C", "permiteMatriculaSimultanea": True}]
    assert checker({"D": r}, approved={"A"}).avaliar("D") is None


@pytest.mark.parametrize(("kind", "minimum", "fulfilled"), [
    ("CARGA_HORARIA_VENCIDA", 60, True), ("CARGA_HORARIA_VENCIDA", 61, False),
    ("CREDITOS_VENCIDOS", 4, True), ("CREDITOS_VENCIDOS", 5, False),
    ("DISCIPLINAS_VENCIDAS", 1, True), ("DISCIPLINAS_VENCIDAS", 2, False),
])
def test_numeric_requirements_do_not_sum_repeated_attempts(kind, minimum, fulfilled):
    row = {"disciplina_codigo": "A", "cumprido": True, "carga_horaria": 60, "creditos": 4}
    r = rule({"tipo": kind, "minimo": minimum})
    result = checker({"D": r}, history=[row, row]).avaliar("D")
    assert (result is None) == fulfilled


def test_missing_credit_metadata_does_not_become_zero_or_estimated_credits():
    result = checker({"D": rule({"tipo": "CREDITOS_VENCIDOS", "minimo": 4})},
        history=[{"disciplina_codigo": "A", "cumprido": True}]).avaliar("D")
    assert result.codigo == "PRE_REQUISITO_NAO_VERIFICAVEL"


def test_structure_filter_uses_only_the_requested_structure():
    row = {"disciplina_codigo": "A", "cumprido": True, "carga_horaria": 60, "estrutura": {"id": 1}}
    r = rule({"tipo": "CARGA_HORARIA_VENCIDA", "minimo": 60, "estrutura": {"id": 2}})
    assert checker({"D": r}, history=[row]).avaliar("D") is not None


def test_fifty_percent_semester_rule_does_not_fulfill_formal_period_requirement():
    components = [{"disciplina_codigo": code, "tipo_componente": "DISCIPLINA_OBRIGATORIA",
                   "semestre_recomendado": 1} for code in ("A", "B")]
    r = rule({"tipo": "PERIODO_VENCIDO", "periodo": 1})
    assert checker({"D": r}, approved={"A"}, components=components).avaliar("D") is not None
    assert checker({"D": r}, approved={"A", "B"}, components=components).avaliar("D") is None


def test_attendance_requirement_distinguishes_failures_by_grade_and_attendance():
    r = {"D": rule(condition("A", "DISCIPLINA_FREQUENTADA"))}
    row = {"disciplina_codigo": "A", "cumprido": False, "grupo_situacao": "REPROVADO_NOTA"}
    assert checker(r, history=[row]).avaliar("D") is None
    row["grupo_situacao"] = "REPROVADO_FREQUENCIA"
    assert checker(r, history=[row]).avaliar("D") is not None


def test_absent_ppc_rules_create_alert_not_a_claim_of_validation():
    c = checker({}, sem_cadastro=True)
    assert c.avaliar("D") is None
    assert "não tem regras" in c.alertas[0]


async def run_engine(rules, conflict=False):
    p = FakeAcademicDataProvider()
    profile = UserProfile(uuid4(), "202620001", "307", "Teste", ppc_id=1)
    p.histories[profile.matricula] = ()
    p.components[1] = tuple(ComponenteCurricular(
        i, 1, code, 1, i, "DISCIPLINA_OBRIGATORIA", code, code, 60)
        for i, code in enumerate(("A", "B", "C"), 1))
    template = next(iter(p.offerings.values()))
    p.offerings = {}
    for i, code in enumerate(("A", "B", "C"), 1):
        offering = replace(template, id=uuid4(), disciplina_codigo=code, disciplina_nome=code,
            ano=2026, semestre=2, horarios=(HorarioOfertaTurma(
                i, 1 if conflict and code == "B" else i, "Dia", time(8,30), time(10,30), ""),))
        p.offerings[offering.id] = offering
    c = checker(rules)
    p.get_recommendation_requirements = AsyncMock(return_value=c)
    service = RecomendacaoService(provider=p, planos=EmptyPlanRepository(), questionarios=EmptyQuestionnaireRepository())
    return await service.recommend(profile, ano=2026, semestre=2)


@pytest.mark.asyncio
async def test_engine_prioritizes_prerequisite_reason_over_offer_risk_or_hours():
    result = await run_engine({"A": rule(condition("MISSING"))})
    assert "A" not in {d.disciplina_codigo for d in result.disciplinas}
    missed = next(d for d in result.nao_selecionadas if d.disciplina_codigo == "A")
    assert missed.motivo_codigo == "PRE_REQUISITO_NAO_CUMPRIDO"
    assert "MISSING" in missed.motivo


@pytest.mark.asyncio
async def test_simultaneous_corequisites_can_both_be_recommended():
    result = await run_engine({"A": rule(condition("B", "CORREQUISITO")),
                               "B": rule(condition("A", "CORREQUISITO"))})
    assert {"A", "B"} <= {d.disciplina_codigo for d in result.disciplinas}


@pytest.mark.asyncio
async def test_corequisite_is_removed_when_its_partner_conflicts_and_cascade_is_checked():
    result = await run_engine({"A": rule(condition("B", "CORREQUISITO")),
                               "C": rule(condition("A", "CORREQUISITO"))}, conflict=True)
    assert "A" not in {d.disciplina_codigo for d in result.disciplinas}
    assert "C" not in {d.disciplina_codigo for d in result.disciplinas}
    assert {d.disciplina_codigo for d in result.nao_selecionadas
            if d.motivo_codigo == "PRE_REQUISITO_NAO_CUMPRIDO"} == {"A", "C"}


@pytest.mark.asyncio
async def test_bulk_provider_distinguishes_empty_rules_and_reuses_one_lookup(monkeypatch):
    async def get(_auth, _token, path, **kwargs):
        if path.endswith("/disciplinas/A/requisitos"):
            return {"ppcId": 1, "disciplinaCodigo": "A", "situacaoRequisitos": "SEM_REGRAS_CADASTRADAS"}
        assert path == "/ppcs/1/requisitos"
        return []
    monkeypatch.setattr(provider_module, "cached_academic_data", get)
    provider = provider_module.UfsmRecommendationProvider(None, "token", {}, NS(disciplinas_cumpridas_oficiais=()), None)
    result = await provider.get_recommendation_requirements(1, [NS(disciplina_codigo="A")], {})
    assert result.sem_cadastro


@pytest.mark.asyncio
async def test_provider_refuses_requirements_from_another_ppc(monkeypatch):
    async def get(*args, **kwargs): return [{"ppcId": 2, "disciplinaCodigo": "A"}]
    monkeypatch.setattr(provider_module, "cached_academic_data", get)
    provider = provider_module.UfsmRecommendationProvider(None, "token", {}, NS(), None)
    with pytest.raises(DataSourceUnavailableError):
        await provider.get_recommendation_requirements(1, [NS(disciplina_codigo="A")], {})

def test_explicit_no_simultaneity_overrides_condensed_corequisite_condition():
    r = rule(condition("C", "CORREQUISITO"))
    r["correquisitos"] = [{"disciplinaCodigo": "C", "permiteMatriculaSimultanea": False}]
    assert checker({"D": r}).avaliar("D", {"C", "D"}) is not None
    assert checker({"D": r}, approved={"C"}).avaliar("D") is None
