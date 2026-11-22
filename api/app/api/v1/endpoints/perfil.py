from typing import Literal

from fastapi import APIRouter, Body, Depends, File, Request, UploadFile, status

from app.dependencies.auth import CurrentAccessToken, CurrentProfileDep, DatabaseSession, PerfilServiceDep, require_legacy_profile_features
from app.services.ufsm_auth import LOCAL_PREFIX
from app.services.avatar_mascote import save_mascot_avatar
from app.schemas.auth import (
    EmailUpdateOut,
    MascotAvatarRequest,
    OperationMessageOut,
    SelectCurriculumRequest,
    UpdateEmailRequest,
    UpdatePasswordRequest,
    UpdatePersonalDataRequest,
    UserProfileOut,
)
from app.schemas.common import ApiResponse, ErrorResponse, response_meta

router = APIRouter(prefix="/perfil", tags=["Perfil"])


@router.delete(
    "/conta",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[OperationMessageOut],
    responses={
        200: {"content": {"application/json": {"examples": {
            "conta_excluida": {"value": {
                "data": {"mensagem": "Conta excluída definitivamente."},
                "meta": {"request_id": "exemplo-exclusao-conta"},
            }}
        }}}},
        401: {"model": ErrorResponse},
        422: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    summary="Excluir definitivamente a própria conta",
    description="Exige sessão válida e confirmacao=EXCLUIR. Remove fotos, perfil, históricos enviados, equivalências manuais, questionário e plano. Preserva dados acadêmicos dos diários de classe. Não aceita o ID de outro usuário.",
)
async def delete_account(
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
    confirmacao: Literal["EXCLUIR"],
) -> ApiResponse[OperationMessageOut]:
    await service.delete_account(profile=profile, access_token=access_token)
    return ApiResponse(
        data=OperationMessageOut(mensagem="Conta excluída definitivamente."),
        meta=response_meta(request),
    )


@router.get(
    "",
    response_model=ApiResponse[UserProfileOut],
    responses={401: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Consultar o perfil do usuário logado",
)
async def get_profile(
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[UserProfileOut]:
    if not access_token.startswith(LOCAL_PREFIX):
        profile = await service.with_avatar_url(
            profile=profile,
            access_token=access_token,
        )
    return ApiResponse(
        data=UserProfileOut.model_validate(profile),
        meta=response_meta(request),
    )


@router.put(
    "/ppc",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[UserProfileOut],
    responses={401: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Salvar o PPC utilizado pelo estudante",
)
async def select_curriculum(
    body: SelectCurriculumRequest,
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[UserProfileOut]:
    updated = await service.select_curriculum(user_id=profile.id, ppc_id=body.ppc_id)
    updated = await service.with_avatar_url(
        profile=updated,
        access_token=access_token,
    )
    return ApiResponse(
        data=UserProfileOut.model_validate(updated),
        meta=response_meta(request),
    )


@router.patch(
    "/dados-pessoais",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[UserProfileOut],
    responses={401: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Atualizar nome e data de nascimento",
)
async def update_personal_data(
    body: UpdatePersonalDataRequest,
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[UserProfileOut]:
    updated = await service.update_personal_data(
        user_id=profile.id,
        nome=body.nome,
        data_nascimento=body.data_nascimento,
    )
    updated = await service.with_avatar_url(
        profile=updated,
        access_token=access_token,
    )
    return ApiResponse(
        data=UserProfileOut.model_validate(updated),
        meta=response_meta(request),
    )


@router.put(
    "/email",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[EmailUpdateOut],
    responses={401: {"model": ErrorResponse}, 409: {"model": ErrorResponse}},
    summary="Solicitar a alteração do e-mail da conta",
)
async def update_email(
    body: UpdateEmailRequest,
    request: Request,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[EmailUpdateOut]:
    user = await service.update_email(
        access_token=access_token,
        email=body.email,
    )
    return ApiResponse(
        data=EmailUpdateOut(
            email_solicitado=body.email,
            confirmacao_necessaria=user.email.lower() != body.email,
        ),
        meta=response_meta(request),
    )


@router.put(
    "/senha",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[OperationMessageOut],
    responses={401: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Alterar a senha da conta",
)
async def update_password(
    body: UpdatePasswordRequest,
    request: Request,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[OperationMessageOut]:
    await service.update_password(
        access_token=access_token,
        password=body.senha,
    )
    return ApiResponse(
        data=OperationMessageOut(mensagem="Senha atualizada com sucesso."),
        meta=response_meta(request),
    )


@router.post(
    "/avatar",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[UserProfileOut],
    status_code=status.HTTP_201_CREATED,
    responses={401: {"model": ErrorResponse}, 422: {"model": ErrorResponse}},
    summary="Enviar ou substituir a foto do perfil",
)
async def upload_avatar(
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
    arquivo: UploadFile = File(...),
) -> ApiResponse[UserProfileOut]:
    content = await arquivo.read(5 * 1024 * 1024 + 1)
    updated = await service.upload_avatar(
        profile=profile,
        access_token=access_token,
        content=content,
        content_type=arquivo.content_type or "",
    )
    return ApiResponse(
        data=UserProfileOut.model_validate(updated),
        meta=response_meta(request),
    )


@router.delete(
    "/avatar",
    dependencies=[Depends(require_legacy_profile_features)],
    response_model=ApiResponse[UserProfileOut],
    responses={401: {"model": ErrorResponse}, 404: {"model": ErrorResponse}},
    summary="Remover a foto do perfil",
)
async def delete_avatar(
    request: Request,
    profile: CurrentProfileDep,
    access_token: CurrentAccessToken,
    service: PerfilServiceDep,
) -> ApiResponse[UserProfileOut]:
    updated = await service.delete_avatar(
        profile=profile,
        access_token=access_token,
    )
    return ApiResponse(
        data=UserProfileOut.model_validate(updated),
        meta=response_meta(request),
    )



@router.put(
    "/avatar-mascote",
    response_model=ApiResponse[UserProfileOut],
    summary="Escolher um avatar do Salomão",
    description="Preferência local disponível também para sessões UFSM. Atualiza apenas o avatar do usuário autenticado, persistindo entre logins. Não altera os dados institucionais. Envie null para voltar ao ícone padrão.",
    responses={
        200: {"content": {"application/json": {"examples": {"avatar_salvo": {"value": {
            "data": {"id": "00000000-0000-0000-0000-000000000001", "matricula": "202600001",
                     "curso_codigo": "314", "nome": "Estudante de exemplo", "avatar_mascote": "reading"},
            "meta": {"request_id": "exemplo-avatar"}
        }}}}}},
        401: {"model": ErrorResponse}, 404: {"model": ErrorResponse}, 422: {"model": ErrorResponse},
    },
)
async def select_mascot_avatar(
    request: Request, profile: CurrentProfileDep, session: DatabaseSession,
    body: MascotAvatarRequest = Body(openapi_examples={
        "salomao_lendo": {"value": {"avatar_mascote": "reading"}},
        "icone_padrao": {"value": {"avatar_mascote": None}},
    }),
) -> ApiResponse[UserProfileOut]:
    updated = await save_mascot_avatar(session, profile, body.avatar_mascote)
    return ApiResponse(data=UserProfileOut.model_validate(updated), meta=response_meta(request))
