from unittest.mock import AsyncMock, Mock
from uuid import uuid4

import httpx
import pytest
from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from app.core.config import Settings
from app.core.database import get_db_session
from app.core.errors import ApplicationError, ResourceNotFoundError
from app.dependencies.auth import get_current_profile
from app.domain.avatar_mascote import SALOMAO_AVATARS, mascot_from_path
from app.domain.entities import UserProfile
from app.main import create_app
from app.schemas.auth import MascotAvatarRequest, UserProfileOut
from app.services.avatar_mascote import save_mascot_avatar
from app.services.ufsm_auth import UfsmAuthService


def test_all_catalog_images_are_valid_and_urls_or_paths_are_not():
    assert len(SALOMAO_AVATARS) == 17
    for choice in SALOMAO_AVATARS:
        assert MascotAvatarRequest(avatar_mascote=choice).avatar_mascote == choice
        assert mascot_from_path('salomao:' + choice) == choice
    assert MascotAvatarRequest(avatar_mascote=None).avatar_mascote is None
    for value in ('https://example.com/avatar.png', '../reading', 'salomao:reading', 'not-an-avatar'):
        with pytest.raises(ValidationError):
            MascotAvatarRequest(avatar_mascote=value)
        assert mascot_from_path(value) is None or value == 'salomao:reading'
    with pytest.raises(ValidationError):
        MascotAvatarRequest(avatar_mascote='reading', usuario_id=str(uuid4()))
    with pytest.raises(ValidationError):
        MascotAvatarRequest()


@pytest.mark.asyncio
async def test_committed_choice_is_restored_in_new_db_session_and_isolated_by_user(tmp_path):
    # Banco independente: gravação real, sessão encerrada e nova conexão.
    engine = create_async_engine('sqlite+aiosqlite:///' + str(tmp_path / 'avatars.db'))
    first, other = uuid4(), uuid4()
    async with engine.begin() as connection:
        await connection.execute(text('CREATE TABLE usuario (id VARCHAR(32) PRIMARY KEY, avatar_path TEXT)'))
        for identifier in (first, other):
            await connection.execute(text('INSERT INTO usuario(id) VALUES (:id)'), {'id': identifier.hex})
    profile = UserProfile(first, '202600001', '314', 'Teste', ppc_id=123)
    async with AsyncSession(engine) as session:
        saved = await save_mascot_avatar(session, profile, 'reading')
    assert saved.avatar_mascote == 'reading'
    assert saved.matricula == profile.matricula and saved.ppc_id == 123
    await engine.dispose()
    engine = create_async_engine('sqlite+aiosqlite:///' + str(tmp_path / 'avatars.db'))
    async with AsyncSession(engine) as session:
        rows = dict((await session.execute(text('SELECT id, avatar_path FROM usuario'))).all())
        assert rows[first.hex] == 'salomao:reading'
        assert rows[other.hex] is None
        restored = UserProfile(first, '202600001', '314', 'Teste', avatar_path=rows[first.hex])
        assert UserProfileOut.model_validate(restored).avatar_mascote == 'reading'
        reset = await save_mascot_avatar(session, restored, None)
        assert reset.avatar_mascote is None
    async with AsyncSession(engine) as session:
        assert await session.scalar(text('SELECT avatar_path FROM usuario WHERE id=:id'), {'id': first.hex}) is None
    await engine.dispose()


@pytest.mark.asyncio
async def test_failed_write_rolls_back_and_invalid_selection_never_touches_database():
    profile = UserProfile(uuid4(), '202600001', '314', 'Teste')
    session = AsyncMock()
    with pytest.raises(ApplicationError):
        await save_mascot_avatar(session, profile, 'fake')
    session.scalar.assert_not_called()
    session.scalar.return_value = None
    with pytest.raises(ResourceNotFoundError):
        await save_mascot_avatar(session, profile, 'reading')
    session.rollback.assert_awaited_once()
    session.commit.assert_not_called()


@pytest.mark.asyncio
async def test_endpoint_allows_institutional_profile_but_cannot_change_another_user():
    app = create_app()
    profile = UserProfile(uuid4(), '202600001', '314', 'Teste', ppc_id=123)
    session = AsyncMock()
    session.scalar.return_value = profile.id
    app.dependency_overrides[get_current_profile] = lambda: profile
    app.dependency_overrides[get_db_session] = lambda: session
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        response = await client.put('/api/v1/perfil/avatar-mascote', json={'avatar_mascote': 'reading'})
        assert response.status_code == 200
        assert response.json()['data']['avatar_mascote'] == 'reading'
        assert response.json()['data']['ppc_id'] == 123
        sql = session.scalar.call_args.args[0].compile()
        assert sql.params['id_1'] == profile.id
        assert sql.params['avatar_path'] == 'salomao:reading'
        assert 'nome' not in sql.params
        response = await client.put('/api/v1/perfil/avatar-mascote', json={'avatar_mascote': 'reading', 'usuario_id': str(uuid4())})
        assert response.status_code == 422
    # Sem sessão, nem mesmo o avatar pode ser alterado.
    app.dependency_overrides.clear()
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        assert (await client.put('/api/v1/perfil/avatar-mascote', json={'avatar_mascote': 'reading'})).status_code == 401


@pytest.mark.asyncio
async def test_ufsm_session_hydrates_persisted_avatar_not_legacy_identity_fields():
    identifier = uuid4()
    grade = {'curriculo': {'id': 123}, 'componentes': [{'disciplina_codigo': 'DISC1', 'tentativa_oficial': {'cumprido': True}}]}
    result = Mock()
    result.one_or_none.return_value = (identifier, '202600001', '314', 'Teste', grade, 'salomao-sleeping')
    # Somente a marca canônica salva no banco representa um avatar válido.
    session = AsyncMock()
    session.execute.return_value = result
    service = UfsmAuthService(Settings(ufsm_auth_enabled=True), session)
    profile = await service.profile('ufsm_' + 'x' * 43)
    assert profile.avatar_mascote is None
    result.one_or_none.return_value = (identifier, '202600001', '314', 'Teste', grade, 'salomao:salomao-sleeping')
    profile = await service.profile('ufsm_' + 'x' * 43)
    assert profile.avatar_mascote == 'salomao-sleeping'
    assert profile.ppc_id == 123 and profile.disciplinas_cumpridas_oficiais == frozenset({'DISC1'})


@pytest.mark.asyncio
async def test_new_login_keeps_users_existing_avatar():
    identifier = uuid4()
    inserted = Mock()
    inserted.scalar_one.return_value = identifier
    session = AsyncMock()
    session.execute.return_value = inserted
    service = UfsmAuthService(Settings(ufsm_auth_enabled=True), session)
    persisted = UserProfile(identifier, '202600001', '314', 'Teste', avatar_path='salomao:reading')
    service.profile = AsyncMock(return_value=persisted)
    result = await service._new_session(98765, {'id': 123, 'nome': 'Teste', 'matricula': '202600001', 'cursoCodigo': '314'}, 3600)
    assert result.perfil.avatar_mascote == 'reading'
    service.profile.assert_awaited_once_with(result.sessao.access_token)
    # O upsert de login nunca sobrescreve a preferência do avatar.
    assert 'avatar_path' not in str(session.execute.call_args_list[0].args[0])
