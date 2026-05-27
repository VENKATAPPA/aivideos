# CineGen AI — Architecture Reference

## System Components

### 1. Presentation Layer
- **Next.js 14** with App Router (SSR + CSR)
- **Three.js** hero canvas with animated rings and film reel
- **Framer Motion** for page and component animations
- **Redux Toolkit** for global state (auth, movies, render jobs, UI)
- **SignalR** WebSocket for real-time render progress

### 2. API Gateway Layer
- **NGINX** handles TLS termination, rate limiting (60 req/min general, 10/min AI endpoints), WebSocket proxy, and request routing
- API calls → `api.cinegen.ai → cinegen-backend-svc:80`
- WebSocket → `/hubs/*` upgraded to WS protocol

### 3. Application Layer (ASP.NET Core 8)
- JWT Bearer token authentication (access + refresh token rotation)
- Role-based authorization: Admin | Creator | Viewer | Moderator | Enterprise
- Rate limiting per IP via `AspNetCoreRateLimit`
- Audit middleware logs all mutating operations
- Exception middleware converts domain errors to RFC 7807 problem details
- **SignalR Hubs**: `RenderProgressHub` + `NotificationHub` with user-scoped groups

### 4. AI Microservices (Python FastAPI)
Each service runs independently with its own GPU allocation:

| Service | Model | GPU VRAM | Port |
|---|---|---|---|
| Screenplay | LLaMA-3 8B | 8 GB | 8001 |
| Storyboard | SDXL 1.0 | 12 GB | 8002 |
| Character | SDXL 1.0 | 12 GB | 8003 |
| Voice | Bark + Wav2Lip | 8 GB | 8004 |
| Video | Text-to-Video | 20 GB | 8005 |
| Trailer + BGM | MusicGen Large | 12 GB | 8006 |

All services share:
- API key authentication (`X-API-Key` header)
- Prometheus metrics (`/metrics`)
- Health check endpoint (`/health`)
- Azure Blob upload for generated assets

### 5. Data Layer
- **SQL Server 2022** — primary relational store, Gen5 Serverless
- **Azure Redis Cache** — Celery task broker, response caching, session store
- **Azure Blob Storage** — video, audio, image, storyboard assets
- **Azure CDN** — global media delivery with cache rules

### 6. Infrastructure Layer
- **AKS** with system node pool (Standard_D4s_v3) + GPU node pool (Standard_NC6s_v3)
- GPU nodes tainted with `sku=gpu:NoSchedule` — only AI pods scheduled there
- **HPA** scales backend pods based on CPU (70%) and memory (80%) targets
- **cert-manager** manages TLS certificates from Let's Encrypt
- **Azure Key Vault** stores all secrets, injected as Kubernetes secrets

## Data Flow: Movie Generation

```
1. User submits prompt via /studio/screenplay
2. POST /api/movies/{id}/generate-screenplay → AIOrchestrationService
3. Content moderation check on prompt text
4. HTTP POST to ai-screenplay:8001/generate with API key
5. LLaMA-3 generates screenplay text
6. Screenplay saved to SQL Server (Screenplays table)
7. Movie status updated to "screenplay_ready"
8. Response returned to client

9. User clicks "Generate Storyboard"
10. POST /api/movies/{id}/generate-storyboard
11. HTTP POST to ai-storyboard:8002/generate with screenplay text
12. SDXL generates 3 frames per scene (9:16 cinematic crop)
13. Frames uploaded to Azure Blob Storage → CDN URLs
14. Storyboard records saved (Storyboards table)

15. User clicks "Start Render"
16. POST /api/movies/{id}/render
17. RenderJob record created (status: queued)
18. Job pushed to Redis queue via Celery
19. GPU worker picks up job
20. Real-time progress via SignalR: RenderProgress events
21. Completed → SignalR: RenderCompleted + movie updated
22. Notification created → SignalR: Notification event
```

## Security Model

### Authentication Flow
```
Client → POST /api/auth/login
  → Verify email/password (BCrypt)
  → Issue JWT access token (60 min)
  → Issue refresh token (30 days, HttpOnly cookie)

Client → [access token expires]
  → POST /api/auth/refresh (cookie sent automatically)
  → New access token issued

SignalR → JWT passed as query param ?access_token=xxx
  → JwtBearerEvents.OnMessageReceived extracts it
  → Standard JWT validation applies
```

### Content Moderation Pipeline
```
User Prompt
  → Moderation Service (AI classifier)
  → Score 0.0–1.0
  → If score > 0.85: reject with 422
  → If score <= 0.85: proceed to AI generation
  → Generated output → second-pass moderation
  → Flagged output → ModerationFlags table
  → Admin review queue
```
