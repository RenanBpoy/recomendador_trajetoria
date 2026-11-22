from dataclasses import replace
from sqlalchemy import update
from app.core.errors import ApplicationError, ResourceNotFoundError
from app.domain.avatar_mascote import SALOMAO_AVATARS, AVATAR_PREFIX
from app.models.academic import UsuarioModel


async def save_mascot_avatar(session, profile, choice):
    if choice is not None and choice not in SALOMAO_AVATARS:
        raise ApplicationError("Escolha uma das imagens do Salomão.", code="avatar_mascote_invalido")
    path = AVATAR_PREFIX + choice if choice is not None else None
    try:
        identifier = await session.scalar(
            update(UsuarioModel).where(UsuarioModel.id == profile.id)
            .values(avatar_path=path).returning(UsuarioModel.id)
            .execution_options(synchronize_session=False)
        )
        if identifier is None:
            raise ResourceNotFoundError("Perfil do usuário", profile.id)
        await session.commit()
    except Exception:
        await session.rollback()
        raise
    # Mantém identificação/PPC oficiais da sessão, sem usar campos legados nulos.
    return replace(profile, avatar_path=path, avatar_url=None)
