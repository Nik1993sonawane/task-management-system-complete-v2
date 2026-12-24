from django.db import connection, transaction
from django.utils import timezone


def mark_expired_tasks_overdue():
    """Mark past-due, unfinished Laravel tasks as OVERDUE in the shared DB."""
    today = timezone.localdate()
    now = timezone.now()

    with transaction.atomic():
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE tasks
                SET status = 'OVERDUE', updated_at = %s
                WHERE due_date < %s
                  AND status NOT IN ('DONE', 'CLOSED', 'OVERDUE')
                """,
                [now, today],
            )
            updated_count = cursor.rowcount

    return updated_count, today
