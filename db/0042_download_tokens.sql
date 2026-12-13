-- B3: single-use download tokens (POST issues a 30-second URL; GET consumes it once).
-- Mirrors the DownloadToken model in prisma/schema.prisma.

CREATE TABLE download_tokens (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  token_hash       text NOT NULL,
  user_id          bigint NOT NULL REFERENCES users(id),
  question_file_id bigint NOT NULL REFERENCES question_files(id),
  format           file_format NOT NULL,
  expires_at       timestamptz NOT NULL,
  used_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_download_tokens_hash ON download_tokens (token_hash);
CREATE INDEX ix_download_tokens_user_created ON download_tokens (user_id, created_at DESC);
CREATE INDEX ix_download_tokens_expires ON download_tokens (expires_at);
