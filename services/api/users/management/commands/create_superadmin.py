"""
Django Management Command to create a Super Admin user.

Usage:
  python manage.py create_superadmin --email admin@example.com --password mysecretpass
"""
import getpass
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth import get_user_model

User = get_user_model()


class Command(BaseCommand):
    help = "Create a Super Admin user"

    def add_arguments(self, parser):
        parser.add_argument("--email", type=str, help="Super Admin email address")
        parser.add_argument("--password", type=str, help="Super Admin password (min 8 characters)")
        parser.add_argument("--first-name", type=str, default="Super", help="First name")
        parser.add_argument("--last-name", type=str, default="Admin", help="Last name")

    def handle(self, *args, **options):
        email = options.get("email")
        password = options.get("password")
        first_name = options.get("first_name", "Super")
        last_name = options.get("last_name", "Admin")

        if not email:
            email = input("Enter Super Admin Email: ").strip()

        if not email:
            raise CommandError("Email is required.")

        if User.objects.filter(email__iexact=email).exists():
            raise CommandError(f"User with email '{email}' already exists.")

        if not password:
            while True:
                p1 = getpass.getpass("Enter Password: ")
                if len(p1) < 8:
                    self.stderr.write("Password must be at least 8 characters long.")
                    continue
                p2 = getpass.getpass("Confirm Password: ")
                if p1 != p2:
                    self.stderr.write("Passwords do not match.")
                    continue
                password = p1
                break

        if len(password) < 8:
            raise CommandError("Password must be at least 8 characters long.")

        try:
            user = User.objects.create_superuser(
                email=email.lower().strip(),
                password=password,
                first_name=first_name,
                last_name=last_name,
            )
            self.stdout.write(self.style.SUCCESS(f"\nSuper Admin created successfully!"))
            self.stdout.write(f"  ID:    {user.id}")
            self.stdout.write(f"  Email: {user.email}")
            self.stdout.write(f"  Role:  {user.role}\n")
        except Exception as e:
            raise CommandError(f"Failed to create Super Admin: {e}")
