# Guide: Meta WhatsApp Cloud API Setup

Step-by-step guide for setting up Meta Developer Apps and linking WhatsApp Business Accounts (WBA).

---

## Setup Steps

### 1. Create Meta Developer App
1. Go to [developers.facebook.com](https://developers.facebook.com) and create a **Business** type app.
2. Add the **WhatsApp** product to your app.

### 2. Obtain Credentials
- **Phone Number ID**: Found in WhatsApp > API Setup.
- **WhatsApp Business Account ID**: Found in WhatsApp > API Setup.
- **Permanent Access Token**: Generate a System User permanent access token in Meta Business Manager.

### 3. Configure Webhook Endpoint
- **Callback URL**: `https://your-domain.com/api/webhooks/whatsapp/`
- **Verify Token**: Enter your tenant's custom verify token.
- **Subscribed Fields**: Subscribe to `messages`.
