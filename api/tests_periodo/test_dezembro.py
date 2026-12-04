from datetime import datetime
from zoneinfo import ZoneInfo

import pytest

from app.core.academic_period import current_academic_period


@pytest.mark.parametrize(('instant', 'expected'), [
    ('2026-12-01T00:00:00', (2026, 2)),
    ('2026-12-04T12:00:00', (2026, 2)),
    ('2026-12-31T23:59:59', (2026, 2)),
    ('2027-01-01T00:00:00', (2027, 1)),
    ('2027-06-30T23:59:59', (2027, 1)),
    ('2027-07-01T00:00:00', (2027, 2)),
])
def test_december_never_anticipates_next_year(instant, expected):
    local = datetime.fromisoformat(instant).replace(tzinfo=ZoneInfo('America/Sao_Paulo'))
    assert current_academic_period(local) == expected
