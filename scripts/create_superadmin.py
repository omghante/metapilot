#!/usr/bin/env python3
"""
Script to create a Super Admin user in MetaPilot API.

Usage:
  python scripts/create_superadmin.py
  python scripts/create_superadmin.py --email admin@example.com --password mysecretpass --first-name Admin --last-name User
"""
import os
import sys
import getpass
import argparse
from pathlib import Path

# Setup Django environment
REPO_ROOT = Path(__file__).resolve().parent.parent
API_DIR = REPO_ROOT / "services" / "api"
sys.path.insert(0, str(API_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")

try:
    import django
    django.setup()
except Exception as e:
    print(f"❌ Error initializing Django: {e}")
    sys.exit(1)

from django.contrib.auth import get_user_model

User = get_user_model()


def main():
    parser = argparse.ArgumentParser(description="Create a Super Admin user for MetaPilot.")
    parser.add_argument("--email", help="Super Admin email address")
    parser.add_argument("--password", help="Super Admin password (min 8 characters)")
    parser.add_argument("--first-name", default="Super", help="First name")
    parser.add_argument("--last-name", default="Admin", help="Last name")
    args = parser.parse_args()

    email = args.email
    password = args.password
    first_name = args.first_name
    last_name = args.last_name

    # Interactive prompts if arguments were not provided
    if not email:
        email = input("Enter Super Admin Email: ").strip()

    if not email:
        print("❌ Error: Email is required.")
        sys.exit(1)

    if User.objects.filter(email__iexact=email).exists():
        print(f"❌ Error: User with email '{email}' already exists.")
        sys.exit(1)

    if not password:
        while True:
            p1 = getpass.getpass("Enter Password: ")
            if len(p1) < 8:
                print("❌ Password must be at least 8 characters long. Try again.")
                continue
            p2 = getpass.getpass("Confirm Password: ")
            if p1 != p2:
                print("❌ Passwords do not match. Try again.")
                continue
            password = p1
            break

    if len(password) < 8:
        print("❌ Error: Password must be at least 8 characters long.")
        sys.exit(1)

    try:
        user = User.objects.create_superuser(
            email=email.lower().strip(),
            password=password,
            first_name=first_name,
            last_name=last_name,
        )
        print("\n✅ Super Admin created successfully!")
        print(f"   ID:         {user.id}")
        print(f"   Email:      {user.email}")
        print(f"   Role:       {user.role}")
        print(f"   First Name: {user.first_name}")
        print(f"   Last Name:  {user.last_name}\n")
    except Exception as e:
        print(f"❌ Failed to create Super Admin: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
