# 🎬 CineGen AI — AI-Powered Cinematic Movie Creation Platform

> Transform your story into a cinematic masterpiece using AI.  
> Screenplay → Storyboard → Characters → Voices → Full Movie — in minutes.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Architecture](#architecture)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Quick Start](#quick-start)
7. [AI Workflow](#ai-workflow)
8. [API Documentation](#api-documentation)
9. [Database Schema](#database-schema)
10. [Deployment Guide](#deployment-guide)
11. [Environment Variables](#environment-variables)
12. [Ethical AI & Legal Compliance](#ethical-ai--legal-compliance)
13. [Multi-Language Support](#multi-language-support)
14. [Contributing](#contributing)

---

## Overview

**CineGen AI** is a production-ready, cloud-native platform that enables creators to generate full cinematic movies, trailers, music videos, short films, and social media promotional content entirely using Artificial Intelligence.

**Supported output formats:**
- 🎬 Full Movies (MP4 / MOV)
- 🎥 Trailers (90–180 seconds)
- 📱 Instagram Reels & TikTok clips
- ▶️ YouTube Shorts (60s portrait 9:16)
- 🎞️ 4K Cinematic Export

**Supported languages:**
- 🇮🇳 Kannada · Hindi · Tamil · Telugu
- 🇬🇧 English

---

## Features

| Category | Features |
|---|---|
| **AI Script Writer** | LLM screenplay generation, genre/tone control, multi-language |
| **AI Storyboard** | Diffusion-based scene visualization, camera angle suggestions |
| **AI Character Studio** | Avatar creation, facial customization, emotion control |
| **AI Voice Studio** | Multi-language synthesis, consent-based cloning, lip-sync |
| **AI Scene Generator** | Text-to-video, cinematic transitions, weather/time VFX |
| **AI BGM Composer** | MusicGen-powered original scores per genre |
| **AI Trailer Generator** | Auto-cut trailers, BGM mixing, viral social clips |
| **Movie Editor** | Timeline editing, subtitle editor, music sync |
| **Rendering Pipeline** | GPU queue, real-time progress via SignalR, distributed rendering |
| **Admin Dashboard** | User management, content moderation, GPU/AI analytics |
| **Payments** | Razorpay + Stripe, subscription plans, invoices |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USERS / CLIENTS                         │
│           Browser (Next.js) │ Mobile (React Native)             │
└────────────────────┬────────────────────────────────────────────┘
                     │ HTTPS / WSS
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NGINX REVERSE PROXY                          │
│         Rate Limiting · TLS Termination · WebSocket Proxy       │
└────────┬──────────────────────────────────┬────────────────────┘
         │                                  │
         ▼                                  ▼
┌─────────────────┐                ┌──────────────────┐
│  ASP.NET Core   │                │  Next.js Frontend│
│  Web API (REST) │                │  (SSR + CSR)     │
│  + SignalR Hubs │                │  TailwindCSS     │
│  JWT Auth       │                │  Framer Motion   │
│  Redis Cache    │                │  Three.js        │
└────────┬────────┘                └──────────────────┘
         │ Internal Service Mesh
         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PYTHON AI MICROSERVICES                        │
│                                                                 │
│  ┌──────────────┐  ┌────────────┐  ┌─────────────┐            │
│  │ Screenplay   │  │ Storyboard │  │  Character  │            │
│  │ LLaMA-3 8B  │  │ SDXL 1.0   │  │  SDXL 1.0  │            │
│  │ Port: 8001   │  │ Port: 8002 │  │  Port: 8003 │            │
│  └──────────────┘  └────────────┘  └─────────────┘            │
│                                                                 │
│  ┌──────────────┐  ┌────────────┐  ┌─────────────┐            │
│  │ Voice/LipSync│  │  Video Gen │  │   Trailer   │            │
│  │ Bark + Wav2Lip│  │ T2V Model  │  │ + MusicGen  │            │
│  │ Port: 8004   │  │ Port: 8005 │  │  Port: 8006 │            │
│  └──────────────┘  └────────────┘  └─────────────┘            │
└────────────────────────────┬────────────────────────────────────┘
                             │
            ┌────────────────┼────────────────┐
            ▼                ▼                ▼
    ┌──────────────┐  ┌───────────┐  ┌──────────────┐
    │  SQL Server  │  │  Redis    │  │  Azure Blob  │
    │  (primary DB)│  │  (cache/  │  │  Storage +   │
    │              │  │   queue)  │  │  CDN         │
    └──────────────┘  └───────────┘  └──────────────┘
```

---

## Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| Next.js 14 | SSR/CSR React framework |
| TailwindCSS | Utility-first styling |
| Framer Motion | Cinematic animations |
| Redux Toolkit | State management |
| Three.js + R3F | 3D hero canvas |
| SignalR Client | Real-time render updates |
| React Hook Form + Zod | Form validation |

### Backend
| Technology | Purpose |
|---|---|
| ASP.NET Core 8 | REST API |
| SignalR | Real-time WebSocket hub |
| JWT Bearer | Authentication |
| Entity Framework Core | ORM |
| Serilog | Structured logging |
| AspNetCoreRateLimit | API rate limiting |

### AI Services
| Model | Task |
|---|---|
| LLaMA-3 8B Instruct | Screenplay generation |
| Stable Diffusion XL | Storyboard & character images |
| Bark (Suno) | Multi-language voice synthesis |
| Wav2Lip | Lip synchronization |
| Text-to-Video MS 1.7B | Scene video generation |
| MusicGen Large | Background music |

### Infrastructure
| Technology | Purpose |
|---|---|
| Azure AKS | Kubernetes orchestration |
| Azure GPU VMs (NC6s_v3) | AI model inference |
| Azure SQL | Primary database |
| Azure Redis Cache | Session/queue caching |
| Azure Blob + CDN | Media storage & delivery |
| Azure Key Vault | Secrets management |
| Terraform | Infrastructure as code |
| GitHub Actions | CI/CD pipelines |

---

## Project Structure

```
CineGen-AI/
├── frontend/                    # Next.js 14 application
│   ├── src/
│   │   ├── app/                 # App router pages
│   │   │   ├── page.tsx         # Landing page
│   │   │   ├── dashboard/       # Creator dashboard
│   │   │   ├── studio/          # Movie studio workspace
│   │   │   └── auth/            # Login / Register
│   │   ├── components/
│   │   │   ├── ui/              # Reusable UI components
│   │   │   └── dashboard/       # Dashboard-specific components
│   │   ├── store/               # Redux Toolkit store + slices
│   │   ├── hooks/               # Custom React hooks
│   │   └── utils/               # API client, SignalR, helpers
│   ├── package.json
│   └── tailwind.config.ts
│
├── backend/                     # ASP.NET Core 8 solution
│   ├── CineGenAI.API/
│   │   ├── Controllers/         # REST API controllers
│   │   ├── Hubs/                # SignalR hubs (render, notifications)
│   │   ├── Middleware/          # Exception handling, audit logging
│   │   └── Program.cs
│   ├── CineGenAI.Core/
│   │   ├── Models/              # Domain entities
│   │   ├── DTOs/                # Request/response DTOs
│   │   └── Interfaces/          # Service interfaces
│   └── CineGenAI.Infrastructure/
│       ├── Data/                # EF Core DbContext
│       └── Services/            # Service implementations
│
├── ai-services/                 # Python FastAPI microservices
│   ├── shared/                  # Shared config, auth, storage
│   ├── screenplay/              # LLM screenplay generation (port 8001)
│   ├── storyboard/              # SDXL storyboard images (port 8002)
│   ├── character/               # AI character avatars (port 8003)
│   ├── voice/                   # Bark + Wav2Lip (port 8004)
│   ├── video/                   # Text-to-video scenes (port 8005)
│   └── trailer/                 # Trailer + MusicGen BGM (port 8006)
│
├── database/
│   ├── schema.sql               # Complete SQL Server schema
│   └── seed.sql                 # Initial seed data
│
├── docker/
│   ├── docker-compose.yml       # Full stack local development
│   ├── Dockerfile.backend       # ASP.NET Core multi-stage build
│   ├── Dockerfile.frontend      # Next.js optimized build
│   ├── Dockerfile.ai            # GPU-enabled Python AI services
│   └── nginx.conf               # Reverse proxy configuration
│
├── kubernetes/
│   └── manifests/
│       ├── namespace.yaml
│       ├── backend-deployment.yaml
│       ├── ai-services-deployment.yaml
│       └── ingress.yaml
│
├── infrastructure/
│   └── terraform/
│       ├── main.tf              # AKS, ACR, SQL, Redis, Blob, CDN
│       ├── variables.tf
│       └── outputs.tf
│
└── .github/
    └── workflows/
        ├── ci-cd.yml            # Build, test, deploy pipeline
        └── terraform.yml        # Infrastructure provisioning
```

---

## Quick Start

### Prerequisites
- Docker Desktop 4.x + NVIDIA Container Toolkit (for GPU services)
- Node.js 20+
- .NET SDK 8.0
- Python 3.11+

### 1. Clone & Configure

```bash
git clone https://github.com/your-org/cinegen-ai.git
cd cinegen-ai
cp docker/.env.example docker/.env
# Edit docker/.env with your API keys
```

### 2. Start with Docker Compose

```bash
cd docker
docker compose up -d
```

This starts:
- SQL Server on port 1433
- Redis on port 6379
- ASP.NET Core API on port 5000
- Next.js frontend on port 3000
- All 6 AI microservices (8001–8006)
- NGINX reverse proxy on port 80/443

### 3. Initialize Database

```bash
docker exec cinegen-sqlserver /opt/mssql-tools/bin/sqlcmd \
  -S localhost -U sa -P 'CineGen@2025!' \
  -i /docker-entrypoint-initdb.d/schema.sql
```

### 4. Access the Application

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:5000 |
| Swagger | http://localhost:5000/swagger |
| Screenplay AI | http://localhost:8001/docs |
| Storyboard AI | http://localhost:8002/docs |

### 5. Local Development (without Docker)

**Backend:**
```bash
cd backend
dotnet restore
dotnet run --project CineGenAI.API
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**AI Services (requires Python 3.11 + CUDA):**
```bash
cd ai-services/screenplay
pip install -r ../shared/requirements.txt
uvicorn main:app --port 8001 --reload
```

---

## AI Workflow

```
User Prompt
    │
    ▼
[1] AI Screenplay Generator
    • LLM generates full screenplay in target language
    • Genre, tone, duration, character count control
    • Ethical content check (moderation filter)
    │
    ▼
[2] AI Storyboard Generator
    • Parses screenplay into scene descriptions
    • SDXL generates 3 frames per scene (wide/medium/close-up)
    • Applies cinematic style prompts + negative prompts
    │
    ▼
[3] AI Character Studio
    • Generates portrait + full-body fictional avatars
    • Costume, emotion, and role-based customization
    • Consent workflow required for real-person likeness
    │
    ▼
[4] AI Voice Studio
    • Bark synthesis in 5 languages
    • Gender, accent, emotion modifiers
    • Wav2Lip lip-sync on generated video
    │
    ▼
[5] AI Scene Generator
    • Text-to-video for each screenplay scene
    • Camera angle, lighting, weather effects applied
    • ffmpeg assembly into continuous clips
    │
    ▼
[6] AI Trailer + BGM Composer
    • MusicGen generates original score per genre/mood
    • Auto-cuts best scenes into trailer
    • YouTube Shorts portrait crop available
    │
    ▼
[7] GPU Render Queue
    • SignalR real-time progress updates
    • Distributed Azure GPU VM rendering
    • Watermarking, export format conversion
    │
    ▼
Final Movie Export (MP4 / MOV / 4K / Reels / Shorts)
```

---

## API Documentation

Interactive Swagger documentation available at `/swagger` when running.

### Key Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login with JWT |
| POST | `/api/auth/refresh` | Refresh access token |
| GET  | `/api/movies` | Get user's movies |
| POST | `/api/movies` | Create new movie |
| POST | `/api/movies/{id}/generate-screenplay` | AI screenplay generation |
| POST | `/api/movies/{id}/generate-storyboard` | AI storyboard |
| POST | `/api/movies/{id}/generate-characters` | AI character creation |
| POST | `/api/movies/{id}/generate-voices` | AI voice synthesis |
| POST | `/api/movies/{id}/render` | Start render job |
| POST | `/api/movies/{id}/generate-trailer` | AI trailer |
| POST | `/api/payments/stripe/create-session` | Stripe checkout |
| POST | `/api/payments/razorpay/create-order` | Razorpay order |
| GET  | `/api/admin/dashboard` | Admin stats |

### SignalR Hubs

| Hub | URL | Events |
|---|---|---|
| Render Progress | `/hubs/render` | `RenderProgress`, `RenderCompleted`, `RenderFailed` |
| Notifications | `/hubs/notifications` | `Notification` |

---

## Database Schema

Core tables:
- **Users** — accounts, OAuth, JWT refresh tokens
- **Roles** — Admin, Creator, Viewer, Moderator, Enterprise
- **Movies** — movie metadata, status, format, watermark settings
- **Screenplays** — versioned AI-generated scripts
- **Scenes** — camera, lighting, weather, video URLs
- **Storyboards** — AI frames per scene
- **Characters** — avatars, consent records, voice profiles
- **VoiceModels** — cloned/synthetic voice models
- **RenderJobs** — GPU job queue with real-time progress
- **MediaAssets** — blob storage references, CDN URLs
- **Subscriptions** — plan, billing cycle, status
- **Payments** — Stripe + Razorpay transactions
- **ModerationFlags** — content safety reviews
- **ConsentRecords** — legal consent for likeness/voice
- **AuditLogs** — full audit trail

---

## Deployment Guide

### Azure Production Deployment

**1. Provision infrastructure:**
```bash
cd infrastructure/terraform
terraform init
terraform apply \
  -var="environment=production" \
  -var="sql_admin_username=cinegen_admin" \
  -var="sql_admin_password=YOUR_SECURE_PASSWORD" \
  -var="aad_admin_object_id=YOUR_AAD_OBJECT_ID"
```

**2. Push images to ACR:**
```bash
az acr login --name cinegenacr
docker build -f docker/Dockerfile.backend -t cinegenacr.azurecr.io/cinegen-backend:latest ./backend
docker push cinegenacr.azurecr.io/cinegen-backend:latest
```

**3. Deploy to AKS:**
```bash
az aks get-credentials --resource-group cinegen-production-rg --name cinegen-production-aks
kubectl apply -f kubernetes/manifests/
```

**4. Configure secrets:**
```bash
kubectl create secret generic cinegen-secrets \
  --from-literal=sql-connection-string="YOUR_SQL_CONNECTION" \
  --from-literal=jwt-secret-key="YOUR_JWT_SECRET" \
  -n cinegen-ai
```

### CI/CD via GitHub Actions

Set the following repository secrets:
```
AZURE_CREDENTIALS         → Azure service principal JSON
ACR_USERNAME              → ACR username
ACR_PASSWORD              → ACR password
SQL_ADMIN_USERNAME        → SQL admin username
SQL_ADMIN_PASSWORD        → SQL admin password
AAD_ADMIN_OBJECT_ID       → Azure AD object ID
AZURE_CLIENT_ID           → Service principal client ID
AZURE_CLIENT_SECRET       → Service principal secret
AZURE_SUBSCRIPTION_ID     → Azure subscription ID
AZURE_TENANT_ID           → Azure tenant ID
```

Push to `develop` → deploys to **staging**.  
Push to `main` → deploys to **production** with smoke tests.

---

## Environment Variables

### Backend (`appsettings.json` / environment)
```
ConnectionStrings__DefaultConnection    SQL Server connection string
Jwt__SecretKey                          256-bit JWT signing key
Jwt__Issuer                             Token issuer (CineGenAI)
Jwt__Audience                           Token audience
Redis__ConnectionString                 Redis connection string
Azure__BlobStorage__ConnectionString    Azure Blob Storage
Azure__CdnBaseUrl                       CDN base URL
AIServices__ScreenplayServiceUrl        http://ai-screenplay:8001
AIServices__ApiKey                      Internal AI service API key
Stripe__SecretKey                       Stripe secret key
Razorpay__KeyId                         Razorpay key ID
Razorpay__KeySecret                     Razorpay key secret
```

### AI Services (`.env`)
```
API_KEY                                 Internal API key
AZURE_BLOB_CONNECTION_STRING            Azure Blob Storage
REDIS_URL                               Redis broker URL
DEVICE                                  cuda | cpu
LLM_MODEL_ID                            HuggingFace model ID
SDXL_MODEL_ID                           SDXL model ID
VOICE_MODEL_ID                          Bark model ID
MUSICGEN_MODEL_ID                       MusicGen model ID
```

### Frontend (`.env.local`)
```
NEXT_PUBLIC_API_URL                     https://api.cinegen.ai/api
NEXT_PUBLIC_STRIPE_PK                   Stripe publishable key
NEXT_PUBLIC_RAZORPAY_KEY_ID             Razorpay key ID
```

---

## Ethical AI & Legal Compliance

CineGen AI is built with **responsible AI** as a core principle:

### Deepfake Prevention
- Real-person likeness generation is **blocked by default**
- Requires explicit uploaded consent documentation
- Legal team review workflow for sensitive use cases

### Voice Cloning Consent
- Voice cloning is disabled unless `ConsentDocUrl` is provided and verified
- Consent records stored with expiry dates and revocation support

### Content Moderation
- All user prompts pass through AI content moderation before generation
- Generated content scored and flagged if threshold exceeded
- Admin moderation queue for flagged content

### Copyright Safety
- All AI-generated content is watermarked
- Commercial use requires Pro/Enterprise subscription
- Generated music uses royalty-free AI models (MusicGen)

### Audit Trail
- All API mutations are logged to `AuditLogs` table
- IP address, user agent, request path, response status tracked

### Fictional AI Actors
- Only fictional AI-generated characters permitted by default
- Licensed digital avatars supported through consent workflow

---

## Multi-Language Support

| Language | Code | Screenplay | Voice | Subtitles |
|---|---|---|---|---|
| English  | `en` | ✅ | ✅ | ✅ |
| Hindi    | `hi` | ✅ | ✅ | ✅ |
| Kannada  | `kn` | ✅ | ✅ | ✅ |
| Tamil    | `ta` | ✅ | ✅ | ✅ |
| Telugu   | `te` | ✅ | ✅ | ✅ |

Voice presets for each language use region-appropriate Bark speaker profiles.
LLM prompts are language-instructed via system prompts.

---

## Subscription Plans

| Plan | Price | Movies/month | Render mins | Storage | 4K | Commercial |
|---|---|---|---|---|---|---|
| Free | $0 | 3 | 30 | 5 GB | ❌ | ❌ |
| Creator | $19.99/mo | 20 | 300 | 50 GB | ❌ | ❌ |
| Pro | $49.99/mo | 100 | 1200 | 200 GB | ✅ | ✅ |
| Enterprise | $199.99/mo | Unlimited | Unlimited | 2 TB | ✅ | ✅ |

---

## License

© 2025 CineGen AI. All rights reserved.

Built with ❤️ for filmmakers, storytellers, and creators worldwide.
