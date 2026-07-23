# Runbook: Rotating Fernet Encryption Keys

Procedure for re-encrypting `TenantConfig` secrets when updating `FERNET_KEY`.

---

## Procedure Steps

### 1. Generate New Fernet Key
```bash
python scripts/generate_fernet_key.py
```
*(Store `OLD_KEY` and `NEW_KEY` in environment)*

### 2. Run Key Rotation Re-encryption Script
```python
from cryptography.fernet import Fernet
from tenants.models import TenantConfig

old_fernet = Fernet(OLD_KEY.encode())
new_fernet = Fernet(NEW_KEY.encode())

for config in TenantConfig.objects.all():
    plain_val = old_fernet.decrypt(config.encrypted_value.encode()).decode()
    config.encrypted_value = new_fernet.encrypt(plain_val.encode()).decode()
    config.save()
```

### 3. Update Environment Variable
Update `FERNET_KEY` in `services/api/.env` and restart Daphne.
