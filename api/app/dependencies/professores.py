from typing import Annotated
from fastapi import Depends

from app.dependencies.auth import AppSettings, CurrentAccessToken, CurrentProfileDep, DatabaseSession
from app.repositories.professores import SqlAlchemyProfessoresRepository
from app.services.professores import ProfessoresService
from app.services.ufsm_auth import LOCAL_PREFIX, UfsmAuthService
from app.services.ufsm_professores import UfsmProfessoresService


def get_professores_service(
    session: DatabaseSession, settings: AppSettings,
    access_token: CurrentAccessToken, profile: CurrentProfileDep,
):
    if access_token.startswith(LOCAL_PREFIX):
        auth = UfsmAuthService(settings, session)
        return UfsmProfessoresService(auth, auth.academic_token(access_token))
    return ProfessoresService(SqlAlchemyProfessoresRepository(session))


ProfessoresServiceDep = Annotated[ProfessoresService | UfsmProfessoresService, Depends(get_professores_service)]
