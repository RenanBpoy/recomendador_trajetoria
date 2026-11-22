from unittest.mock import AsyncMock
from uuid import uuid4
import httpx
import pytest

from app.dependencies.auth import get_current_access_token, get_current_profile, get_profile_service
from app.domain.entities import UserProfile
from app.main import create_app


@pytest.mark.asyncio
@pytest.mark.parametrize(("method", "path", "payload"), [
    ("PATCH", "/perfil/dados-pessoais", {"nome": "Teste UFSM", "data_nascimento": "2000-01-01"}),
    ("PUT", "/perfil/email", {"email": "teste@example.com"}),
    ("PUT", "/perfil/senha", {"senha": "test-password-only", "confirmacao_senha": "test-password-only"}),
    ("PUT", "/perfil/ppc", {"ppc_id": 1}),
    ("DELETE", "/perfil/conta?confirmacao=EXCLUIR", None),
    ("DELETE", "/perfil/avatar", None),
])
async def test_ufsm_never_invokes_legacy_account_operations(method, path, payload):
    app = create_app()
    service = AsyncMock()
    profile = UserProfile(uuid4(), "202600001", "314", "Teste")
    app.dependency_overrides[get_current_profile] = lambda: profile
    app.dependency_overrides[get_current_access_token] = lambda: "ufsm_fake_test_session"
    app.dependency_overrides[get_profile_service] = lambda: service
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.request(method, "/api/v1" + path, json=payload)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "ufsm_operacao_indisponivel"
    assert service.mock_calls == []
