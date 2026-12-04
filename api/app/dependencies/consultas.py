from typing import Annotated
from fastapi import Depends
from app.dependencies.auth import DatabaseSession
from app.dependencies.providers import AcademicProvider
from app.repositories.consultas import SqlAlchemyConsultasAcademicasRepository
from app.services.consultas import ConsultasAcademicasService


def get_consultas_service(session: DatabaseSession, provider: AcademicProvider):
    return ConsultasAcademicasService(SqlAlchemyConsultasAcademicasRepository(session), provider)


ConsultasServiceDep = Annotated[ConsultasAcademicasService, Depends(get_consultas_service)]

from app.dependencies.auth import AppSettings, CurrentAccessToken, CurrentProfileDep
from app.services.ufsm_auth import LOCAL_PREFIX, UfsmAuthService
from app.services.ufsm_disciplinas import UfsmDisciplinasService


def get_disciplinas_consulta_service(
    session: DatabaseSession, provider: AcademicProvider, settings: AppSettings,
    access_token: CurrentAccessToken, profile: CurrentProfileDep,
):
    if access_token.startswith(LOCAL_PREFIX):
        auth = UfsmAuthService(settings, session)
        return UfsmDisciplinasService(auth, auth.academic_token(access_token))
    return get_consultas_service(session, provider)


DisciplinasConsultaServiceDep = Annotated[
    ConsultasAcademicasService | UfsmDisciplinasService, Depends(get_disciplinas_consulta_service)
]
