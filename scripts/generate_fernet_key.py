#!/usr/bin/env python3
"""
Script to generate a valid Fernet key for API secret encryption.

Usage:
  python scripts/generate_fernet_key.py
  python scripts/generate_fernet_key.py --write-env
"""
import sys
import argparse
from pathlib import Path

try:
    from cryptography.fernet import Fernet
except ImportError:
    print("❌ Error: 'cryptography' package is required. Install it using: pip install cryptography")
    sys.exit(1)


def main():
    parser = argparse.ArgumentParser(description="Generate a 32 url-safe base64-encoded Fernet key for MetaPilot API.")
    parser.add_argument("--write-env", action="store_true", help="Write or update FERNET_KEY in services/api/.env")
    args = parser.parse_args()

    key = Fernet.generate_key().decode()
    print(f"\n🔑 Generated Fernet Key:\n\n  FERNET_KEY={key}\n")

    if args.write_env:
        env_path = Path(__file__).resolve().parent.parent / "services" / "api" / ".env"
        env_example = env_path.parent / ".env.example"

        if not env_path.exists():
            if env_example.exists():
                content = env_example.read_text()
            else:
                content = f"FERNET_KEY={key}\n"
            env_path.write_text(content)

        lines = env_path.read_text().splitlines()
        updated = False
        new_lines = []
        for line in lines:
            if line.startswith("FERNET_KEY="):
                new_lines.append(f"FERNET_KEY={key}")
                updated = True
            else:
                new_lines.append(line)
        if not updated:
            new_lines.append(f"FERNET_KEY={key}")

        env_path.write_text("\n".join(new_lines) + "\n")
        print(f"✅ Successfully updated {env_path}")
    else:
        print("💡 To use this key, set it in your environment or services/api/.env file:")
        print(f"   FERNET_KEY={key}\n")
        print("   Or run with --write-env to automatically update services/api/.env:\n")
        print("   python scripts/generate_fernet_key.py --write-env\n")


if __name__ == "__main__":
    main()
