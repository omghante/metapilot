# AI Chatbot & Vision Pipeline Architecture

MetaPilot incorporates dual AI engines integrated via **OpenRouter**:
1. **Platform Assistant (`chatbot` module)**: Interactively assists operators in the dashboard.
2. **WhatsApp AI Auto-Responder (`wa_chatbot` module)**: Automatically processes incoming WhatsApp customer text & media messages.

---

## AI Processing Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer (WhatsApp)
    participant Webhook as Webhook View
    participant Worker as Celery Worker
    participant RAG as Tenant Knowledge Base
    participant OpenRouter as OpenRouter API
    participant Meta as Meta Graph API

    Customer->>Webhook: Inbound Message (Text / Image)
    Webhook->>Worker: Dispatch Auto-Reply Task
    Worker->>RAG: Retrieve Tenant Prompt & Context Docs
    RAG-->>Worker: Return Prompt Context
    
    alt Message has Image Attachment
        Worker->>OpenRouter: Prompt Vision Model (openai/gpt-4o) + Image URL
    else Text Message
        Worker->>OpenRouter: Prompt Text Model (stepfun/step-3.5-flash) + Context
    end

    OpenRouter-->>Worker: Generated AI Response Text
    Worker->>Meta: POST /messages (Outbound Auto-Reply)
    Meta-->>Customer: Deliver WhatsApp Response
```

---

## Model Configuration & Environment Overrides

| Setting Key | Environment Variable | Default Model | Purpose |
| :--- | :--- | :--- | :--- |
| `WA_CHATBOT_TEXT_MODEL` | `WA_CHATBOT_TEXT_MODEL` | `stepfun/step-3.5-flash` | Fast, cost-efficient 196B MoE LLM for text responses |
| `WA_CHATBOT_VISION_MODEL` | `WA_CHATBOT_VISION_MODEL` | `openai/gpt-4o` | Multimodal vision analysis for customer image attachments |
| `WA_CHATBOT_MAX_HISTORY` | `WA_CHATBOT_MAX_HISTORY` | `15` | Maximum conversation message turn memory |
| `WA_CHATBOT_FALLBACK_MESSAGE` | `WA_CHATBOT_FALLBACK_MESSAGE` | *"Thank you! Our team will get back to you shortly."* | Fallback when context is missing or API times out |
