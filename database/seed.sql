-- =======================================================
-- CineGen AI - Seed Data
-- =======================================================
USE CineGenAI;
GO

-- Admin user (password: Admin@123 - bcrypt hash placeholder)
INSERT INTO Users (Id, Email, PasswordHash, FullName, Username, RoleId, IsActive, IsEmailVerified, PreferredLanguage)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'admin@cinegen.ai',
    '$2a$12$PLACEHOLDER_BCRYPT_HASH_ADMIN',
    'CineGen Administrator',
    'cinegen_admin',
    1, 1, 1, 'en'
);
GO

-- Demo creator user
INSERT INTO Users (Id, Email, PasswordHash, FullName, Username, RoleId, IsActive, IsEmailVerified, PreferredLanguage)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    'demo@cinegen.ai',
    '$2a$12$PLACEHOLDER_BCRYPT_HASH_DEMO',
    'Demo Creator',
    'demo_creator',
    2, 1, 1, 'en'
);
GO

-- Demo subscriptions
INSERT INTO Subscriptions (UserId, PlanId, Status, BillingCycle, StartDate, EndDate)
VALUES
    ('00000000-0000-0000-0000-000000000001', 4, 'active', 'yearly',  GETUTCDATE(), DATEADD(YEAR,1,GETUTCDATE())),
    ('00000000-0000-0000-0000-000000000002', 2, 'active', 'monthly', GETUTCDATE(), DATEADD(MONTH,1,GETUTCDATE()));
GO

PRINT 'Seed data inserted successfully.';
GO
