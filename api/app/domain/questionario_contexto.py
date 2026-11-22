"""Metadados de contextualização; estas respostas nunca entram na recomendação."""
CODIGO_CUIDADOS_MATERNOS = "CONTEXTUALIZACAO_CUIDADOS_MATERNOS"
TEXTO_CUIDADOS_MATERNOS = "Neste semestre, você concilia os estudos com responsabilidades de cuidado como mãe?"
OPCOES_CONTEXTUAIS = {
    CODIGO_CUIDADOS_MATERNOS: (
        {"valor": 1, "texto": "Sim"},
        {"valor": 2, "texto": "Não"},
        {"valor": 3, "texto": "Prefiro não responder"},
    ),
}


def pergunta_contextual(codigo: str) -> bool:
    return codigo in OPCOES_CONTEXTUAIS
