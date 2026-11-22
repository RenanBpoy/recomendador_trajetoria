"""Avatares locais permitidos; nunca armazenar URLs ou caminhos do cliente."""
SALOMAO_AVATARS = frozenset({
    "calendar",
    "checklist",
    "presenting",
    "reading",
    "salomao-celebrating",
    "salomao-coffee",
    "salomao-happy",
    "salomao-heart",
    "salomao-looking-back",
    "salomao-pondering",
    "salomao-sleeping",
    "salomao-surprised",
    "salomao-waving",
    "settings",
    "thinking",
    "upload",
    "verified",
})
AVATAR_PREFIX = "salomao:"


def mascot_from_path(path: str | None) -> str | None:
    if isinstance(path, str) and path.startswith(AVATAR_PREFIX):
        candidate = path[len(AVATAR_PREFIX):]
        return candidate if candidate in SALOMAO_AVATARS else None
    return None
