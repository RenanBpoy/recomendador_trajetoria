from uuid import UUID
from fastapi import APIRouter, Query, Request
from app.core.errors import ResourceNotFoundError
from app.dependencies.auth import CurrentProfileDep
from app.dependencies.professores import ProfessoresServiceDep
from app.schemas.common import ApiResponse, ErrorResponse, response_meta
from app.schemas.professores import BuscaProfessoresOut, PerfilProfessorOut
from app.schemas.ufsm_professores import PerfilProfessorUfsmOut, ResultadosTurmaUfsmOut
from app.services.ufsm_professores import UfsmProfessoresService

router = APIRouter(prefix='/professores', tags=['Professores'])


def example(data):
    return {200: {'content': {'application/json': {'examples': {'exemplo': {'value': {'data': data, 'meta': {'request_id': 'exemplo-professores'}}}}}}},
            401: {'model': ErrorResponse}, 404: {'model': ErrorResponse}}


@router.get('', response_model=ApiResponse[BuscaProfessoresOut], summary='Pesquisar professores por nome',
    description='Sessão UFSM: busca na DTI, mínimo de 3 caracteres e até 50 resultados. Sessões legadas preservam a fonte anterior. Requer login.',
    responses=example({'itens': [{'id': 12328, 'nome': 'ANDREA SCHWERTNER CHARAO'}], 'tem_mais': False, 'limite_busca': 50}))
async def buscar(request: Request, profile: CurrentProfileDep, service: ProfessoresServiceDep,
    nome: str = Query('', max_length=120), limite: int = Query(30, ge=1, le=100), inicio: int = Query(0, ge=0)):
    return ApiResponse(data=BuscaProfessoresOut.model_validate(await service.buscar(nome, limite, inicio)), meta=response_meta(request))


@router.get('/{professor_id}', response_model=ApiResponse[PerfilProfessorUfsmOut | PerfilProfessorOut],
    summary='Consultar perfil e turmas de um professor',
    responses=example({'id': 12328, 'nome': 'ANDREA SCHWERTNER CHARAO', 'fonte_dados': 'UFSM', 'turmas': []}),
    description='Sessão UFSM: perfil e turmas vêm exclusivamente da DTI, inclusive participações em co-docência. Resultados são carregados sob demanda por turma; não constituem avaliação da qualidade docente.')
async def perfil(professor_id: str, request: Request, profile: CurrentProfileDep, service: ProfessoresServiceDep):
    if isinstance(service, UfsmProfessoresService):
        data = PerfilProfessorUfsmOut.model_validate(await service.perfil(professor_id))
    else:
        try:
            identifier = UUID(professor_id)
        except ValueError:
            raise ResourceNotFoundError('Professor', professor_id) from None
        data = PerfilProfessorOut.model_validate(await service.perfil(identifier))
    return ApiResponse(data=data, meta=response_meta(request))


@router.get('/{professor_id}/turmas/{turma_id}/resultados',
    response_model=ApiResponse[ResultadosTurmaUfsmOut],
    summary='Consultar resultados de uma turma do professor na DTI',
    responses=example({'turma_id': 9001, 'fonte_dados': 'UFSM', 'aprovados': 6, 'reprovados': 4, 'outros_resultados': 0, 'resultados_avaliados': 10, 'taxa_aprovacao': 60.0, 'reprovacoes_por_nota': 2, 'reprovacoes_por_frequencia': 2}),
    description='Valida que a turma pertence ao perfil docente. Aprovação = aprovações / (aprovações + reprovações por nota e frequência). Demais situações não entram no denominador. Uma turma pode ter mais de um docente.')
async def resultados(professor_id: int, turma_id: int, request: Request,
    profile: CurrentProfileDep, service: ProfessoresServiceDep):
    if not isinstance(service, UfsmProfessoresService):
        raise ResourceNotFoundError('Turma institucional', turma_id)
    return ApiResponse(data=ResultadosTurmaUfsmOut.model_validate(await service.resultados(professor_id, turma_id)),
                       meta=response_meta(request))
