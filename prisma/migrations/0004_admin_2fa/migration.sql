-- =============================================================================
-- proshnoarchive.com  |  0004_admin_2fa.sql  |  PostgreSQL 16+
-- Exactly one active super admin; sessions record completion of the 2FA step.
-- =============================================================================

BEGIN;

CREATE UNIQUE INDEX uq_users_one_active_super_admin
  ON users (role) WHERE role = 'super_admin' AND deleted_at IS NULL;

ALTER TABLE sessions ADD COLUMN two_factor_at timestamptz;

COMMIT;
