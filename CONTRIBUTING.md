# Contributing to MetaPilot

Thank you for your interest in contributing to MetaPilot! MetaPilot is a high-performance Multi-Tenant SaaS platform for WhatsApp Marketing, AI Auto-Responders, and Realtime Messaging.

This guide outlines our development standards, workflow, and expectations for contributions.

---

## Code of Conduct

All contributors are expected to adhere to our [Code of Conduct](file:///run/media/omghante/storage1/Github@omghante/metapilot/CODE_OF_CONDUCT.md). Please maintain a welcoming, respectful, and inclusive environment.

---

## Development Setup

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/<your-username>/metapilot.git
   cd metapilot
   ```

2. **Backend Setup (`services/api`)**:
   ```bash
   cd services/api
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   python scripts/generate_fernet_key.py --write-env
   python manage.py migrate
   python scripts/create_superadmin.py
   ```

3. **Frontend Setup (`apps`)**:
   ```bash
   cd ../apps
   yarn install
   yarn dev
   ```

---

## Branching Strategy & Git Workflow

- **`main`**: Production-ready stable branch.
- **Feature Branches**: Name branches with standard prefixes:
  - `feat/<feature-name>` for new features
  - `fix/<bug-name>` for bug fixes
  - `docs/<doc-topic>` for documentation updates
  - `refactor/<component>` for refactoring

### Commit Message Conventions

We follow Conventional Commits format:
```text
<type>(<scope>): <short summary>

[optional body]
```
**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
**Example**: `feat(scheduler): add token bucket rate limiting for broadcast jobs`

---

## Coding Standards

- **Python (Backend)**:
  - PEP 8 compliant, type hints enforced where applicable.
  - Formatted with `ruff` / `black`.
  - Mandatory unit tests for any new business logic or model changes.
- **TypeScript / Next.js (Frontend)**:
  - Strict TypeScript mode enabled.
  - ESLint and Prettier for code formatting.
  - No ad-hoc Tailwind classes if CSS design tokens exist; keep components modular.

---

## Running Tests

Before submitting a Pull Request, ensure all backend and frontend tests pass:

```bash
# Backend unit tests
cd services/api
python manage.py test

# Pytest suite
pytest tests/unit/

# Frontend linter & build check
cd ../apps
yarn lint
yarn build
```

---

## Pull Request Guidelines

1. Ensure your branch is up-to-date with `main`.
2. Include a clear description of changes, context, and motivation.
3. Link relevant issues or task IDs.
4. Ensure all automated CI checks pass.
