-- =======================================================
-- CineGen AI - SQL Server Database Schema
-- =======================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'CineGenAI')
    CREATE DATABASE CineGenAI;
GO

USE CineGenAI;
GO

-- -------------------------------------------------------
-- Roles
-- -------------------------------------------------------
CREATE TABLE Roles (
    Id          INT           IDENTITY(1,1) PRIMARY KEY,
    Name        NVARCHAR(50)  NOT NULL UNIQUE,
    Description NVARCHAR(255) NULL,
    CreatedAt   DATETIME2     NOT NULL DEFAULT GETUTCDATE()
);
GO

INSERT INTO Roles (Name, Description) VALUES
    ('Admin',        'Platform administrator with full access'),
    ('Creator',      'Content creator with movie generation access'),
    ('Viewer',       'Read-only viewer of published content'),
    ('Moderator',    'Content moderation team member'),
    ('Enterprise',   'Enterprise plan subscriber');
GO

-- -------------------------------------------------------
-- Users
-- -------------------------------------------------------
CREATE TABLE Users (
    Id                  UNIQUEIDENTIFIER  NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    Email               NVARCHAR(256)     NOT NULL UNIQUE,
    PasswordHash        NVARCHAR(512)     NULL,
    FullName            NVARCHAR(200)     NOT NULL,
    Username            NVARCHAR(100)     NOT NULL UNIQUE,
    ProfilePictureUrl   NVARCHAR(1024)    NULL,
    RoleId              INT               NOT NULL REFERENCES Roles(Id),
    IsActive            BIT               NOT NULL DEFAULT 1,
    IsEmailVerified     BIT               NOT NULL DEFAULT 0,
    EmailVerifyToken    NVARCHAR(512)     NULL,
    PasswordResetToken  NVARCHAR(512)     NULL,
    PasswordResetExpiry DATETIME2         NULL,
    PreferredLanguage   NVARCHAR(20)      NOT NULL DEFAULT 'en',
    ExternalProvider    NVARCHAR(50)      NULL,   -- 'google' | 'microsoft'
    ExternalProviderId  NVARCHAR(256)     NULL,
    RefreshToken        NVARCHAR(512)     NULL,
    RefreshTokenExpiry  DATETIME2         NULL,
    LastLoginAt         DATETIME2         NULL,
    CreatedAt           DATETIME2         NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt           DATETIME2         NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_Users_Email    ON Users(Email);
CREATE INDEX IX_Users_Username ON Users(Username);
GO

-- -------------------------------------------------------
-- Subscriptions & Payments
-- -------------------------------------------------------
CREATE TABLE SubscriptionPlans (
    Id              INT           IDENTITY(1,1) PRIMARY KEY,
    Name            NVARCHAR(100) NOT NULL,
    Description     NVARCHAR(512) NULL,
    PriceMonthlyUSD DECIMAL(10,2) NOT NULL,
    PriceYearlyUSD  DECIMAL(10,2) NOT NULL,
    MaxMoviesPerMonth INT         NOT NULL DEFAULT 5,
    MaxRenderMinutes  INT         NOT NULL DEFAULT 60,
    MaxStorageGB      INT         NOT NULL DEFAULT 10,
    Allow4K           BIT         NOT NULL DEFAULT 0,
    AllowCommercial   BIT         NOT NULL DEFAULT 0,
    IsActive          BIT         NOT NULL DEFAULT 1,
    CreatedAt         DATETIME2   NOT NULL DEFAULT GETUTCDATE()
);
GO

INSERT INTO SubscriptionPlans (Name, Description, PriceMonthlyUSD, PriceYearlyUSD, MaxMoviesPerMonth, MaxRenderMinutes, MaxStorageGB, Allow4K, AllowCommercial) VALUES
    ('Free',       'Basic plan for hobbyists',            0,     0,     3,    30,   5,   0, 0),
    ('Creator',    'For indie filmmakers',               19.99, 199.99, 20,  300,  50,   0, 0),
    ('Pro',        'Professional movie studio',          49.99, 499.99, 100, 1200, 200,  1, 1),
    ('Enterprise', 'Unlimited for studios & companies', 199.99,1999.99, -1,  -1, 2000,  1, 1);
GO

CREATE TABLE Subscriptions (
    Id               UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId           UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
    PlanId           INT              NOT NULL REFERENCES SubscriptionPlans(Id),
    Status           NVARCHAR(50)     NOT NULL DEFAULT 'active', -- active | cancelled | expired | trial
    BillingCycle     NVARCHAR(20)     NOT NULL DEFAULT 'monthly', -- monthly | yearly
    StartDate        DATETIME2        NOT NULL,
    EndDate          DATETIME2        NOT NULL,
    AutoRenew        BIT              NOT NULL DEFAULT 1,
    ExternalSubId    NVARCHAR(256)    NULL,   -- Stripe/Razorpay subscription ID
    CreatedAt        DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt        DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE TABLE Payments (
    Id                UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId            UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    SubscriptionId    UNIQUEIDENTIFIER NULL     REFERENCES Subscriptions(Id),
    Amount            DECIMAL(12,2)    NOT NULL,
    Currency          NVARCHAR(10)     NOT NULL DEFAULT 'USD',
    Status            NVARCHAR(50)     NOT NULL, -- succeeded | failed | refunded | pending
    Provider          NVARCHAR(50)     NOT NULL, -- stripe | razorpay
    ExternalPaymentId NVARCHAR(256)    NULL,
    ExternalOrderId   NVARCHAR(256)    NULL,
    InvoiceUrl        NVARCHAR(1024)   NULL,
    FailureReason     NVARCHAR(512)    NULL,
    PaidAt            DATETIME2        NULL,
    CreatedAt         DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

-- -------------------------------------------------------
-- AI Models Registry
-- -------------------------------------------------------
CREATE TABLE AIModels (
    Id              INT           IDENTITY(1,1) PRIMARY KEY,
    Name            NVARCHAR(200) NOT NULL,
    Version         NVARCHAR(50)  NOT NULL,
    Category        NVARCHAR(100) NOT NULL, -- screenplay | storyboard | character | voice | video | trailer
    ModelPath       NVARCHAR(512) NULL,
    HuggingFaceId   NVARCHAR(256) NULL,
    Description     NVARCHAR(512) NULL,
    IsActive        BIT           NOT NULL DEFAULT 1,
    GpuMemoryGB     DECIMAL(5,2)  NULL,
    AvgInferenceMs  INT           NULL,
    SupportedLangs  NVARCHAR(512) NULL,  -- JSON array: ["en","hi","kn","ta","te"]
    CreatedAt       DATETIME2     NOT NULL DEFAULT GETUTCDATE()
);
GO

INSERT INTO AIModels (Name, Version, Category, HuggingFaceId, Description, SupportedLangs) VALUES
    ('CineGen-Screenplay-LLM', '2.0', 'screenplay', 'meta-llama/Llama-3-8b-instruct', 'Screenplay generation with multi-language support', '["en","hi","kn","ta","te"]'),
    ('CineGen-Storyboard-Diffusion', '1.5', 'storyboard', 'stabilityai/stable-diffusion-xl-base-1.0', 'Cinematic storyboard image generation', '["en"]'),
    ('CineGen-Character-Studio', '1.2', 'character', 'runwayml/stable-diffusion-v1-5', 'AI character and avatar generation', '["en"]'),
    ('CineGen-Voice-Synthesis', '3.0', 'voice', 'suno/bark', 'Multi-language voice synthesis', '["en","hi","kn","ta","te"]'),
    ('CineGen-LipSync-Pro', '1.0', 'voice', 'Rudrabha/Wav2Lip', 'High-fidelity lip synchronization', '["en","hi","kn","ta","te"]'),
    ('CineGen-Video-Gen', '1.0', 'video', 'ali-vilab/text-to-video-ms-1.7b', 'Text-to-video cinematic generation', '["en"]'),
    ('CineGen-BGM-Composer', '1.3', 'trailer', 'facebook/musicgen-large', 'Background music generation', '["en"]');
GO

-- -------------------------------------------------------
-- Movies
-- -------------------------------------------------------
CREATE TABLE Movies (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
    Title           NVARCHAR(500)    NOT NULL,
    Description     NVARCHAR(2000)   NULL,
    Genre           NVARCHAR(100)    NULL,  -- action | drama | comedy | horror | sci-fi | romance | thriller
    Language        NVARCHAR(20)     NOT NULL DEFAULT 'en',
    ToneStyle       NVARCHAR(100)    NULL,  -- dark | light | intense | humorous | emotional
    TargetFormat    NVARCHAR(50)     NULL,  -- movie | trailer | short_film | reel | youtube_short
    Status          NVARCHAR(50)     NOT NULL DEFAULT 'draft', -- draft | generating | review | rendering | completed | published | failed
    ThumbnailUrl    NVARCHAR(1024)   NULL,
    PreviewUrl      NVARCHAR(1024)   NULL,
    FinalVideoUrl   NVARCHAR(1024)   NULL,
    DurationSeconds INT              NULL,
    Resolution      NVARCHAR(20)     NULL,  -- 1080p | 4K | 720p
    FrameRate       INT              NULL,  -- 24 | 30 | 60
    IsPublic        BIT              NOT NULL DEFAULT 0,
    IsFeatured      BIT              NOT NULL DEFAULT 0,
    ViewCount       INT              NOT NULL DEFAULT 0,
    LikeCount       INT              NOT NULL DEFAULT 0,
    EthicsApproved  BIT              NULL,
    EthicsNotes     NVARCHAR(1024)   NULL,
    WatermarkEnabled BIT             NOT NULL DEFAULT 1,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    PublishedAt     DATETIME2        NULL
);
GO

CREATE INDEX IX_Movies_UserId ON Movies(UserId);
CREATE INDEX IX_Movies_Status ON Movies(Status);
GO

-- -------------------------------------------------------
-- Screenplays
-- -------------------------------------------------------
CREATE TABLE Screenplays (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    MovieId         UNIQUEIDENTIFIER NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
    Prompt          NVARCHAR(MAX)    NOT NULL,
    GeneratedText   NVARCHAR(MAX)    NULL,
    Language        NVARCHAR(20)     NOT NULL DEFAULT 'en',
    Genre           NVARCHAR(100)    NULL,
    ToneStyle       NVARCHAR(100)    NULL,
    CharacterCount  INT              NULL,
    WordCount       INT              NULL,
    AIModelId       INT              NULL     REFERENCES AIModels(Id),
    Version         INT              NOT NULL DEFAULT 1,
    IsApproved      BIT              NOT NULL DEFAULT 0,
    UserEdits       NVARCHAR(MAX)    NULL,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

-- -------------------------------------------------------
-- Scenes
-- -------------------------------------------------------
CREATE TABLE Scenes (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    MovieId         UNIQUEIDENTIFIER NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
    ScreenplayId    UNIQUEIDENTIFIER NULL     REFERENCES Screenplays(Id),
    SceneNumber     INT              NOT NULL,
    Title           NVARCHAR(500)    NULL,
    Description     NVARCHAR(MAX)    NULL,
    Location        NVARCHAR(500)    NULL,
    TimeOfDay       NVARCHAR(50)     NULL,  -- day | night | dusk | dawn
    WeatherEffect   NVARCHAR(100)    NULL,  -- sunny | rain | fog | snow | storm
    CameraAngle     NVARCHAR(100)    NULL,  -- wide | close-up | medium | aerial | POV
    CameraMovement  NVARCHAR(100)    NULL,  -- pan | tilt | dolly | zoom | static
    LightingStyle   NVARCHAR(100)    NULL,  -- natural | dramatic | backlit | neon | cinematic
    DurationSeconds INT              NULL,
    GeneratedImageUrl NVARCHAR(1024) NULL,
    GeneratedVideoUrl NVARCHAR(1024) NULL,
    Status          NVARCHAR(50)     NOT NULL DEFAULT 'pending',
    SortOrder       INT              NOT NULL DEFAULT 0,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_Scenes_MovieId ON Scenes(MovieId);
GO

-- -------------------------------------------------------
-- Storyboards
-- -------------------------------------------------------
CREATE TABLE Storyboards (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    MovieId         UNIQUEIDENTIFIER NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
    SceneId         UNIQUEIDENTIFIER NULL     REFERENCES Scenes(Id),
    FrameNumber     INT              NOT NULL,
    ImageUrl        NVARCHAR(1024)   NULL,
    Prompt          NVARCHAR(MAX)    NULL,
    NegativePrompt  NVARCHAR(MAX)    NULL,
    Annotation      NVARCHAR(1000)   NULL,
    CameraNote      NVARCHAR(500)    NULL,
    AIModelId       INT              NULL     REFERENCES AIModels(Id),
    GenerationSeed  BIGINT           NULL,
    SortOrder       INT              NOT NULL DEFAULT 0,
    IsApproved      BIT              NOT NULL DEFAULT 0,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

-- -------------------------------------------------------
-- Characters
-- -------------------------------------------------------
CREATE TABLE Characters (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    MovieId         UNIQUEIDENTIFIER NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    Name            NVARCHAR(200)    NOT NULL,
    Role            NVARCHAR(100)    NULL,   -- protagonist | antagonist | supporting | narrator
    Description     NVARCHAR(2000)   NULL,
    AvatarUrl       NVARCHAR(1024)   NULL,
    FaceModelUrl    NVARCHAR(1024)   NULL,
    CostumeStyle    NVARCHAR(500)    NULL,
    VoiceProfile    NVARCHAR(200)    NULL,
    Language        NVARCHAR(20)     NULL,
    Emotion         NVARCHAR(100)    NULL,
    IsAIGenerated   BIT              NOT NULL DEFAULT 1,
    IsRealPerson    BIT              NOT NULL DEFAULT 0,
    ConsentDocUrl   NVARCHAR(1024)   NULL,   -- required if IsRealPerson = 1
    LicenseType     NVARCHAR(100)    NULL,
    AIModelId       INT              NULL     REFERENCES AIModels(Id),
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

-- -------------------------------------------------------
-- Voice Models
-- -------------------------------------------------------
CREATE TABLE VoiceModels (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    Name            NVARCHAR(200)    NOT NULL,
    Language        NVARCHAR(20)     NOT NULL,
    Gender          NVARCHAR(20)     NULL,
    Accent          NVARCHAR(100)    NULL,
    SampleAudioUrl  NVARCHAR(1024)   NULL,
    ModelFileUrl    NVARCHAR(1024)   NULL,
    IsCloned        BIT              NOT NULL DEFAULT 0,
    ConsentDocUrl   NVARCHAR(1024)   NULL,   -- required if IsCloned = 1
    IsPublic        BIT              NOT NULL DEFAULT 0,
    IsApproved      BIT              NOT NULL DEFAULT 0,
    AIModelId       INT              NULL     REFERENCES AIModels(Id),
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

-- -------------------------------------------------------
-- Media Assets
-- -------------------------------------------------------
CREATE TABLE MediaAssets (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    MovieId         UNIQUEIDENTIFIER NULL     REFERENCES Movies(Id),
    AssetType       NVARCHAR(50)     NOT NULL, -- image | video | audio | subtitle | storyboard
    FileName        NVARCHAR(500)    NOT NULL,
    BlobUrl         NVARCHAR(1024)   NOT NULL,
    CdnUrl          NVARCHAR(1024)   NULL,
    FileSizeBytes   BIGINT           NULL,
    MimeType        NVARCHAR(100)    NULL,
    DurationSeconds INT              NULL,
    Width           INT              NULL,
    Height          INT              NULL,
    IsPublic        BIT              NOT NULL DEFAULT 0,
    Tags            NVARCHAR(1024)   NULL,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_MediaAssets_UserId  ON MediaAssets(UserId);
CREATE INDEX IX_MediaAssets_MovieId ON MediaAssets(MovieId);
GO

-- -------------------------------------------------------
-- Render Jobs
-- -------------------------------------------------------
CREATE TABLE RenderJobs (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    MovieId         UNIQUEIDENTIFIER NOT NULL REFERENCES Movies(Id) ON DELETE CASCADE,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    JobType         NVARCHAR(100)    NOT NULL, -- full_movie | scene | trailer | storyboard | voice | lipsync
    Status          NVARCHAR(50)     NOT NULL DEFAULT 'queued', -- queued | running | completed | failed | cancelled
    Priority        INT              NOT NULL DEFAULT 5,
    ProgressPercent INT              NOT NULL DEFAULT 0,
    CurrentStep     NVARCHAR(200)    NULL,
    TotalSteps      INT              NULL,
    GpuNodeId       NVARCHAR(100)    NULL,
    EstimatedSeconds INT             NULL,
    ElapsedSeconds  INT              NULL,
    OutputUrl       NVARCHAR(1024)   NULL,
    ErrorMessage    NVARCHAR(2000)   NULL,
    InputParams     NVARCHAR(MAX)    NULL,  -- JSON
    StartedAt       DATETIME2        NULL,
    CompletedAt     DATETIME2        NULL,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_RenderJobs_MovieId ON RenderJobs(MovieId);
CREATE INDEX IX_RenderJobs_Status  ON RenderJobs(Status);
GO

-- -------------------------------------------------------
-- Notifications
-- -------------------------------------------------------
CREATE TABLE Notifications (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id) ON DELETE CASCADE,
    Title           NVARCHAR(300)    NOT NULL,
    Body            NVARCHAR(1000)   NULL,
    Type            NVARCHAR(100)    NOT NULL, -- render_complete | render_failed | payment | system | moderation
    ReferenceId     UNIQUEIDENTIFIER NULL,
    ReferenceType   NVARCHAR(100)    NULL,
    IsRead          BIT              NOT NULL DEFAULT 0,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_Notifications_UserId ON Notifications(UserId);
GO

-- -------------------------------------------------------
-- Audit Logs
-- -------------------------------------------------------
CREATE TABLE AuditLogs (
    Id              BIGINT        IDENTITY(1,1) PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NULL     REFERENCES Users(Id),
    Action          NVARCHAR(200) NOT NULL,
    EntityType      NVARCHAR(100) NULL,
    EntityId        NVARCHAR(100) NULL,
    IpAddress       NVARCHAR(50)  NULL,
    UserAgent       NVARCHAR(512) NULL,
    RequestPath     NVARCHAR(512) NULL,
    RequestBody     NVARCHAR(MAX) NULL,
    ResponseStatus  INT           NULL,
    IsSuccess       BIT           NOT NULL DEFAULT 1,
    ErrorDetail     NVARCHAR(MAX) NULL,
    CreatedAt       DATETIME2     NOT NULL DEFAULT GETUTCDATE()
);
GO

CREATE INDEX IX_AuditLogs_UserId    ON AuditLogs(UserId);
CREATE INDEX IX_AuditLogs_CreatedAt ON AuditLogs(CreatedAt);
GO

-- -------------------------------------------------------
-- Content Moderation
-- -------------------------------------------------------
CREATE TABLE ModerationFlags (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    EntityType      NVARCHAR(100)    NOT NULL, -- movie | character | voicemodel | scene
    EntityId        UNIQUEIDENTIFIER NOT NULL,
    ReportedByUserId UNIQUEIDENTIFIER NULL    REFERENCES Users(Id),
    Reason          NVARCHAR(500)    NOT NULL,
    Status          NVARCHAR(50)     NOT NULL DEFAULT 'pending', -- pending | approved | rejected | escalated
    ReviewedByUserId UNIQUEIDENTIFIER NULL   REFERENCES Users(Id),
    ReviewNotes     NVARCHAR(1000)   NULL,
    AIScore         DECIMAL(5,4)     NULL,   -- 0.0 - 1.0 confidence of violation
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    ReviewedAt      DATETIME2        NULL
);
GO

-- -------------------------------------------------------
-- Copyright & Consent Records
-- -------------------------------------------------------
CREATE TABLE ConsentRecords (
    Id              UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID() PRIMARY KEY,
    UserId          UNIQUEIDENTIFIER NOT NULL REFERENCES Users(Id),
    EntityType      NVARCHAR(100)    NOT NULL, -- character | voice
    EntityId        UNIQUEIDENTIFIER NOT NULL,
    ConsentType     NVARCHAR(100)    NOT NULL, -- likeness | voice_clone | commercial
    ConsentGivenBy  NVARCHAR(500)    NOT NULL,
    DocumentUrl     NVARCHAR(1024)   NULL,
    ExpiresAt       DATETIME2        NULL,
    IsRevoked       BIT              NOT NULL DEFAULT 0,
    RevokedAt       DATETIME2        NULL,
    CreatedAt       DATETIME2        NOT NULL DEFAULT GETUTCDATE()
);
GO

PRINT 'CineGen AI schema created successfully.';
GO
