# Tutorial: First Broadcast Campaign Walkthrough

Complete end-to-end tutorial to launch your first WhatsApp broadcast campaign.

---

## Tutorial Goals
- Configure tenant WhatsApp API credentials.
- Create and approve an HSM message template.
- Launch a broadcast campaign to 100 test contacts.

---

## Step-by-Step Walkthrough

### Step 1: Login to Dashboard
Log in as Tenant Admin at `http://localhost:3000/auth/login`.

### Step 2: Create Message Template
Navigate to `/dashboard/templates`, click **"New Template"**, and enter:
- **Name**: `welcome_discount`
- **Category**: `MARKETING`
- **Body**: *"Hi {{1}}, thank you for joining! Use code {{2}} for 20% off."*

### Step 3: Launch Broadcast
Navigate to `/dashboard/campaigns`, select template `welcome_discount`, upload your CSV contact list, and click **"Dispatch Now"**.
