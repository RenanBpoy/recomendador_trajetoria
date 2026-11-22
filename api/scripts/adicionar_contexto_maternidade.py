"""Adiciona a contextualização ao questionário ativo, sem apagar preenchimentos.

Executar na pasta api: python -m scripts.adicionar_contexto_maternidade
Não altera tabelas, permissões, pesos ou respostas das nove afirmações existentes.
"""
import asyncio
import sys
from sqlalchemy import func, select

from app.core.database import get_session_factory, dispose_database
from app.domain.questionario_contexto import CODIGO_CUIDADOS_MATERNOS, TEXTO_CUIDADOS_MATERNOS
from app.models.academic import QuestionarioModel, QuestionarioSecaoModel, QuestionarioPerguntaModel


async def main():
    try:
        async with get_session_factory()() as session:
            async with session.begin():
                questionario = await session.scalar(select(QuestionarioModel)
                    .where(QuestionarioModel.ativo.is_(True)).order_by(QuestionarioModel.versao.desc())
                    .limit(1).with_for_update())
                if questionario is None:
                    raise RuntimeError("Nenhum questionário ativo encontrado.")
                existente = await session.scalar(select(QuestionarioPerguntaModel).where(
                    QuestionarioPerguntaModel.questionario_id == questionario.id,
                    QuestionarioPerguntaModel.codigo == CODIGO_CUIDADOS_MATERNOS))
                if existente is not None:
                    print("A pergunta de contextualização já existe; nenhuma alteração.")
                    return
                ultima_secao = await session.scalar(select(func.max(QuestionarioSecaoModel.ordem))
                    .where(QuestionarioSecaoModel.questionario_id == questionario.id))
                ultima_pergunta = await session.scalar(select(func.max(QuestionarioPerguntaModel.ordem_global))
                    .where(QuestionarioPerguntaModel.questionario_id == questionario.id))
                secao = QuestionarioSecaoModel(
                    questionario_id=questionario.id, codigo="CONTEXTUALIZACAO_MATERNIDADE",
                    ordem=(ultima_secao or 0) + 1, titulo="Sobre seu contexto",
                    descricao="Uma última pergunta para conhecer seu contexto neste semestre.",
                    orientacao="Esta resposta é apenas de contextualização e não influencia sua recomendação. Se preferir, escolha “Prefiro não responder”.")
                session.add(secao)
                await session.flush()
                pergunta = QuestionarioPerguntaModel(
                    questionario_id=questionario.id, secao_id=secao.id,
                    codigo=CODIGO_CUIDADOS_MATERNOS, ordem_global=(ultima_pergunta or 0) + 1,
                    ordem_secao=1, texto=TEXTO_CUIDADOS_MATERNOS,
                    # Restrição existente no banco exige peso positivo. O código
                    # contextual é excluído antes do cálculo, independentemente deste valor.
                    peso_recomendacao=1, resposta_invertida=False, ativa=True)
                session.add(pergunta)
                await session.flush()
                print(f"Pergunta {pergunta.id} adicionada ao final do questionário {questionario.id}.")
    finally:
        await dispose_database()


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
