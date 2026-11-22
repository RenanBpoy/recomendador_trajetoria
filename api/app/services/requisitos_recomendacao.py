"""Regras formais da recomendação. Dados da DTI; avaliação local explicável.

Pré-requisito exige aprovação anterior, não matrícula no mesmo plano.
Correquisito admite simultaneidade somente se a turma realmente for selecionada.
Condições desconhecidas/incompletas não são consideradas cumpridas.
"""
from dataclasses import dataclass
from app.services.recomendacoes import RecomendacaoService


@dataclass(frozen=True)
class BloqueioRequisito:
    codigo: str
    motivo: str


class RequisitosRecomendacao:
    def __init__(self, rules, snapshot, profile, equivalent_codes, *, sem_cadastro=False):
        self.rules = rules
        self.snapshot = snapshot
        self.equivalents = equivalent_codes
        self.history = [*snapshot.get("historico", []), *snapshot.get("aproveitamentos_requisitos", [])]
        self.components = snapshot.get("componentes", [])
        self.approved = set(profile.disciplinas_cumpridas_oficiais)
        self.attended = set()
        for row in self.history:
            code = row["disciplina_codigo"]
            if row.get("cumprido") is True:
                self.approved.add(code)
            if row.get("cumprido") is True or row.get("grupo_situacao") == "REPROVADO_NOTA":
                self.attended.add(code)
        for row in self.components:
            if (row.get("tentativa_oficial") or {}).get("cumprido") is True:
                self.approved.add(row.get("disciplina_codigo"))
        self.approved.discard(None)
        self.alertas = (
            "A DTI não tem regras de pré-requisito cadastradas para este PPC; não é possível garantir a verificação formal.",
        ) if sem_cadastro else ()
        self.sem_cadastro = sem_cadastro

    def _contains(self, code, values):
        return bool(code and set(RecomendacaoService._equivalent_codes(code, self.equivalents)) & values)

    def _total(self, field, structure):
        # Não soma tentativas repetidas, nem códigos equivalentes em duplicidade.
        rows = [r for r in self.history if r.get("cumprido") is True]
        recorded_codes = {r["disciplina_codigo"] for r in rows}
        rows += [
            {**r, "cumprido": True}
            for r in self.components
            if (r.get("tentativa_oficial") or {}).get("cumprido") is True
            and (r.get("tentativa_oficial") or {}).get("disciplina_codigo") not in recorded_codes
        ]
        groups = {}
        for row in rows:
            code = row.get("disciplina_codigo")
            if not code:
                continue
            if structure is not None:
                row_structure = (row.get("estrutura") or {}).get("id")
                if row_structure is None:
                    return None
                if row_structure != structure:
                    continue
            key = tuple(sorted(RecomendacaoService._equivalent_codes(code, self.equivalents)))
            groups.setdefault(key, []).append(row)
        if field == "disciplinas":
            return len(groups)
        total = 0
        for group in groups.values():
            values = [r[field] for r in group if type(r.get(field)) in (int, float) and r[field] >= 0]
            if not values:
                return None
            total += max(values)
        return total

    def _condition(self, condition, simultaneous):
        kind = condition.get("tipo")
        code = condition.get("disciplinaCodigo")
        title = " — ".join(str(v) for v in (code, condition.get("disciplinaNome")) if v)
        if kind in {"DISCIPLINA_APROVADA", "CORREQUISITO", "DISCIPLINA_FREQUENTADA"}:
            if not code:
                return None, "A regra não identifica a disciplina exigida."
            if kind == "DISCIPLINA_APROVADA":
                return self._contains(code, self.approved), f"Aprovação em {title}"
            if kind == "DISCIPLINA_FREQUENTADA":
                return self._contains(code, self.attended), f"Frequência cumprida em {title}"
            satisfied = self._contains(code, self.approved) or (
                condition.get("permiteMatriculaSimultanea", True) is True
                and self._contains(code, simultaneous))
            return satisfied, f"Correquisito {title}: precisa estar aprovado ou incluído no mesmo plano"
        structure = condition.get("estrutura") or {}
        structure_id = structure.get("id")
        suffix = f" na estrutura {structure.get('nome') or structure_id}" if structure else ""
        if structure and structure_id is None:
            return None, "A regra não identifica a estrutura curricular exigida."
        if kind in {"CARGA_HORARIA_VENCIDA", "CREDITOS_VENCIDOS", "DISCIPLINAS_VENCIDAS"}:
            minimum = condition.get("minimo")
            if type(minimum) is not int or minimum < 0:
                return None, "A regra não informa um mínimo válido."
            field, label = {
                "CARGA_HORARIA_VENCIDA": ("carga_horaria", "horas aprovadas"),
                "CREDITOS_VENCIDOS": ("creditos", "créditos aprovados"),
                "DISCIPLINAS_VENCIDAS": ("disciplinas", "disciplinas aprovadas"),
            }[kind]
            actual = self._total(field, structure_id)
            text = f"Pelo menos {minimum} {label}{suffix}"
            if actual is None:
                return None, text + " (dados oficiais insuficientes para verificar)"
            return actual >= minimum, text + f"; identificado: {actual:g}"
        if kind == "PERIODO_VENCIDO":
            period = condition.get("periodo")
            if type(period) is not int or period <= 0:
                return None, "A regra não identifica o período exigido."
            components = [c for c in self.components
                          if c.get("tipo_componente") == "DISCIPLINA_OBRIGATORIA"
                          and c.get("semestre_recomendado") and c["semestre_recomendado"] <= period
                          and (not structure or (c.get("estrutura") or {}).get("id") == structure_id)]
            if not components:
                return None, f"Não foi possível verificar as disciplinas até o {period}º período."
            # O critério de avanço de 50% não dispensa requisitos formais.
            missing = [c["disciplina_codigo"] for c in components
                       if not self._contains(c.get("disciplina_codigo"), self.approved)]
            return not missing, f"Conclusão das obrigatórias até o {period}º período" + (
                ": pendentes " + ", ".join(missing) if missing else "")
        return None, f"Condição não interpretada com segurança: {kind or 'tipo ausente'}"

    def _evaluate(self, node, simultaneous):
        if not isinstance(node, dict):
            return None, "Regra incompleta na DTI."
        if "tipo" in node:
            return self._condition(node, simultaneous)
        children = node.get("grupos") if "grupos" in node else node.get("condicoes")
        operator = node.get("operador")
        if operator not in {"E", "OU"} or not isinstance(children, list) or not children:
            return None, "Expressão de pré-requisitos incompleta na DTI."
        values = [self._evaluate(child, simultaneous) for child in children]
        states = [v[0] for v in values]
        if operator == "E":
            state = False if False in states else None if None in states else True
        else:
            state = True if True in states else None if None in states else False
        pending = [text for satisfied, text in values if satisfied is not True]
        return state, (" E " if operator == "E" else " OU ").join(f"({t})" for t in pending)

    def avaliar(self, code, simultaneous=frozenset()):
        if self.sem_cadastro:
            return None
        rule = self.rules.get(code)
        if rule is None:
            return None  # Lista em lote contém todas as disciplinas com regras.
        status = rule.get("situacaoRequisitos")
        if status == "SEM_REQUISITOS":
            return None
        if status != "INFORMADOS":
            return BloqueioRequisito("PRE_REQUISITO_NAO_VERIFICAVEL",
                "Não consegui verificar os pré-requisitos desta disciplina com os dados da DTI.")
        expression = rule.get("preRequisitos")
        # A permissão explícita do catálogo prevalece sobre a condição resumida.
        permissions = {
            row.get("disciplinaCodigo"): row.get("permiteMatriculaSimultanea")
            for row in rule.get("correquisitos") or []
            if type(row.get("permiteMatriculaSimultanea")) is bool
        }
        def with_permissions(node):
            if not isinstance(node, dict):
                return node
            updated = dict(node)
            if updated.get("tipo") == "CORREQUISITO" and updated.get("disciplinaCodigo") in permissions:
                updated["permiteMatriculaSimultanea"] = permissions[updated["disciplinaCodigo"]]
            for key in ("grupos", "condicoes"):
                if isinstance(updated.get(key), list):
                    updated[key] = [with_permissions(child) for child in updated[key]]
            return updated
        expression = with_permissions(expression)
        results = [self._evaluate(expression, simultaneous)] if expression else []
        # A lista de correquisitos também pode ser repetida dentro da expressão.
        # Não transforma uma alternativa OU em exigência E.
        def mentioned(node):
            if not isinstance(node, dict):
                return set()
            return ({node.get("disciplinaCodigo")} if node.get("tipo") == "CORREQUISITO" else set()) | {
                value for child in (node.get("grupos") or node.get("condicoes") or []) for value in mentioned(child)
            }
        mentioned_codes = mentioned(expression)
        for cor in rule.get("correquisitos") or []:
            if cor.get("disciplinaCodigo") not in mentioned_codes:
                results.append(self._condition({**cor, "tipo": "CORREQUISITO"}, simultaneous))
        if not results:
            results = [(None, "A DTI marcou requisitos informados, mas não trouxe as condições.")]
        missing = [text for state, text in results if state is not True]
        if not missing:
            return None
        known_failure = any(state is False for state, _ in results)
        return BloqueioRequisito(
            "PRE_REQUISITO_NAO_CUMPRIDO" if known_failure else "PRE_REQUISITO_NAO_VERIFICAVEL",
            ("Não recomendei esta disciplina porque falta cumprir: " if known_failure else
             "Não recomendei esta disciplina porque não consegui verificar: ") + "; ".join(missing) + ".")
