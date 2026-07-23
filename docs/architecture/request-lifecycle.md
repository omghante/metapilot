# Request Lifecycle Specification

This document details the exact, step-by-step traversal of HTTP REST requests and WebSocket connections through the MetaPilot architecture stack.

---

## 1. HTTP REST Request Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Client as Next.js Web App
    participant Daphne as Daphne ASGI Server
    participant CorsMW as CorsMiddleware
    participant SecurityMW as SecurityMiddleware
    participant TenantMW as TenantMiddleware
    participant AuthMW as AuthMiddleware (JWT)
    participant ViewSet as DRF ViewSet
    participant Serializer as DRF Serializer
    participant Model as Django Model / DB

    Client->>Daphne: POST /api/clients/ (Authorization: Bearer <JWT>)
    Daphne->>CorsMW: Forward HTTP Request Scope
    CorsMW->>SecurityMW: Verify CORS Origin Header
    SecurityMW->>TenantMW: Enforce Security Headers
    TenantMW->>TenantMW: Resolve Tenant ID (X-Tenant-ID header / User claim)
    TenantMW->>AuthMW: Attach request.tenant object
    AuthMW->>AuthMW: Decode & Validate JWT Access Token
    AuthMW->>ViewSet: Attach request.user & permissions
    ViewSet->>ViewSet: Check Permission Classes (IsAuthenticated, IsSuperAdmin)
    ViewSet->>Serializer: Pass request payload (validated_data)
    Serializer->>Serializer: Perform field & business rule validations
    Serializer->>Model: Execute save() / create()
    Model->>DB: Perform SQL Transaction / Fernet encryption
    DB-->>Model: Return saved object instance
    Model-->>Serializer: Serialization to JSON DTO
    Serializer-->>ViewSet: Return Response(data, status=201)
    ViewSet-->>Client: HTTP 201 Created Response
```

### Detailed Pipeline Traversal Breakdown

#### Phase A: Socket Ingestion & ASGI Processing
1. **TCP Socket Ingestion**: Daphne listens on `0.0.0.0:8000` via Twisted event loop.
2. **ASGI Scope Construction**: Converts raw HTTP headers into an ASGI scope dictionary:
   ```python
   {
       'type': 'http',
       'method': 'POST',
       'path': '/api/clients/',
       'headers': [(b'host', b'localhost:8000'), (b'authorization', b'Bearer eyJ...'), (b'x-tenant-id', b'96598ec0...')]
   }
   ```

#### Phase B: Django Middleware Pipeline Execution
3. **`CorsMiddleware`**: Evaluates `Origin` header against `CORS_ALLOWED_ORIGINS` (`http://localhost:3000`). If preflight `OPTIONS` request, returns `200 OK` immediately with CORS response headers.
4. **`SecurityMiddleware` & `WhiteNoiseMiddleware`**: Applies strict transport security, content-type nosniff rules, and static asset routing.
5. **`TenantMiddleware` (`tenants.middleware`)**:
   - Inspects `X-Tenant-ID` HTTP header.
   - If missing, decodes JWT access token claim `tenant_id`.
   - Queries database: `Tenant.objects.filter(id=tenant_id, is_active=True).first()`.
   - Attaches resolved instance to `request.tenant`.
6. **`AuthenticationMiddleware` & SimpleJWT (`rest_framework_simplejwt.authentication.JWTAuthentication`)**:
   - Extracts Bearer token from `Authorization` header.
   - Decodes token using `settings.SECRET_KEY` and algorithm `HS256`.
   - Verifies signature, expiration timestamp (`exp`), and ensures token type is `access`.
   - Fetches active user and attaches `request.user`.

#### Phase C: ViewSet & Permission Execution
7. **DRF Permission Layer**: Evaluates `permission_classes = [IsAuthenticated, IsSuperAdmin]`. If user role fails RBAC check, raises `PermissionDenied` (`403 Forbidden`).
8. **Serializer Field & Business Validation**:
   - `TenantSerializer.is_valid(raise_exception=True)` runs validations on `name`, `slug`, and `wa_access_token`.
   - Verifies slug uniqueness in database.
9. **Cryptographic Encryption & Model Persistence**:
   - Inside `TenantSerializer.create()`, calls `config.set_value(wa_access_token)`.
   - `TenantConfig.set_value()` encrypts plaintext access token using `Fernet(settings.FERNET_KEY)`.
   - Executes SQL `INSERT` inside atomic transaction (`transaction.atomic()`).

#### Phase D: Response Serialization
10. **DTO Construction**: Serializer maps model attributes to JSON representation (omitting sensitive decrypted values).
11. **HTTP Output Dispatch**: Returns `Response(data, status=status.HTTP_201_CREATED)` back through middleware stack to client.

---

## 2. WebSocket Request & Connection Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Browser as Browser (useInbox Hook)
    participant Daphne as Daphne ASGI Server
    participant Router as Channels ProtocolTypeRouter
    participant AuthStack as AuthMiddlewareStack
    participant Consumer as InboxConsumer
    participant Redis as Redis Channel Layer

    Browser->>Daphne: WSCONNECT /ws/inbox/<tenant_id>/
    Daphne->>Router: Route WebSocket Handshake
    Router->>AuthStack: Authenticate WS Session & JWT
    AuthStack->>Consumer: Invoke connect(scope)
    Consumer->>Consumer: Extract tenant_id from URL kwargs
    Consumer->>Consumer: Verify user belongs to tenant_id
    Consumer->>Redis: group_add(f"inbox_{tenant_id}", channel_name)
    Redis-->>Consumer: Group Registration Confirmed
    Consumer->>Browser: Accept WS Connection (Handshake 101)
    
    note over Browser, Redis: Realtime Event Broadcast Loop
    Redis->>Consumer: Event (new_message / status_update)
    Consumer->>Browser: Send JSON Event Frame
    
    Browser->>Consumer: WSDISCONNECT
    Consumer->>Redis: group_discard(f"inbox_{tenant_id}", channel_name)
    Consumer-->>Browser: Close Connection
```

### Detailed Pipeline Traversal Breakdown

1. **Protocol Protocol Routing**: `core/asgi.py` routes `websocket` connections through `ProtocolTypeRouter` to `URLRouter`.
2. **Channel Group Registration**: `InboxConsumer.connect()` extracts `tenant_id` from URL keyword arguments, verifies agent membership, and calls `async_to_sync(self.channel_layer.group_add)(f"inbox_{tenant_id}", self.channel_name)`.
3. **Redis Subscription**: The connection is registered under Redis Pub/Sub channel `inbox_<tenant_id>` in Redis DB 1.
4. **Realtime Broadcast Dispatch**:
   - Inbound webhook arrives or agent replies to conversation.
   - Django publishes event: `channel_layer.group_send(f"inbox_{tenant_id}", {"type": "new_message", "data": ...})`.
   - Redis broadcasts event payload to all connected WebSocket worker processes.
   - `InboxConsumer` encodes payload as JSON string and pushes frame over WebSocket connection.
