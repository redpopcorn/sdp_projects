CREATE TABLE IF NOT EXISTS mentor_chats (
  owner_hash text NOT NULL,
  id uuid NOT NULL,
  scope text NOT NULL CHECK (scope IN ('all','ord0','ord1')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_hash, id)
);
CREATE TABLE IF NOT EXISTS mentor_turns (
  owner_hash text NOT NULL,
  chat_id uuid NOT NULL,
  position integer NOT NULL CHECK (position >= 0),
  question text NOT NULL,
  answer text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_hash,chat_id,position),
  FOREIGN KEY (owner_hash,chat_id) REFERENCES mentor_chats(owner_hash,id) ON DELETE CASCADE
);
