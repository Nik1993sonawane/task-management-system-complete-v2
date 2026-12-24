from django.core.management.base import BaseCommand
from task_overdue.services import mark_expired_tasks_overdue


class Command(BaseCommand):
    help = "Automatically mark pending past-due tasks as OVERDUE"

    def handle(self, *args, **options):
        updated_count, today = mark_expired_tasks_overdue()

        self.stdout.write(
            self.style.SUCCESS(
                f"Overdue update completed. {updated_count} task(s) marked OVERDUE. Date: {today}"
            )
        )
