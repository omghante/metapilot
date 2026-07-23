# Guide: Managing Tenants & Agencies

Operational guide for Super Admins and Agency Admins managing tenant client accounts.

---

## Creating a New Tenant Account

1. Navigate to `/dashboard/clients/create`.
2. Enter Client Name, Slug, Agency link, and Meta Access Token.
3. Submit form. The backend automatically encrypts the access token using Fernet AES-256 before saving to `tenants_tenantconfig`.

---

## Adding Team Members
1. Navigate to `/dashboard/users` and click **"Add User"**.
2. Assign role (`TENANT_ADMIN` or `TENANT_USER`).
3. The user will receive an email invitation to log in.
