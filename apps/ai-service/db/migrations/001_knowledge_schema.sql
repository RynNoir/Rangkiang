-- Knowledge schema (owner: AI engineer). PRD 5.3, 7.1-7.3.
-- Draft v1. Rules enforced in the database, not only in code:
--   * nothing is 'verified' without a validation record by a real validator (PRD 15)
--   * AI-generated expressions can never be 'verified' (PRD 6.3)
--   * every graph relationship carries source_id, confidence, verification_status, region, notes (PRD 7.2)

CREATE EXTENSION IF NOT EXISTS vector;
CREATE SCHEMA IF NOT EXISTS knowledge;

-- Validator decisions. Created first because verified rows elsewhere must point at one.
CREATE TABLE knowledge.validation_records (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    target_type     text NOT NULL CHECK (target_type IN ('document', 'entity', 'relationship', 'expression')),
    target_id       text NOT NULL,
    validator_name  text NOT NULL CHECK (validator_name <> ''),
    validator_role  text NOT NULL CHECK (validator_role <> ''),  -- e.g. guru senior, akademisi, praktisi budaya
    decision        text NOT NULL CHECK (decision IN ('verified', 'rejected', 'needs_revision')),
    notes           text,
    validated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON knowledge.validation_records (target_type, target_id);

-- One row per file in apps/ai-service/data/sources (id = file stem).
CREATE TABLE knowledge.documents (
    id                  text PRIMARY KEY,
    title               text NOT NULL,
    url                 text NOT NULL,
    pdf_url             text,
    doi                 text,
    publisher           text,
    authors             text,
    year                int,
    license             text NOT NULL,
    source_type         text NOT NULL CHECK (source_type IN ('encyclopedia', 'journal_article', 'book', 'government', 'other')),
    accessed            date NOT NULL,
    verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'rejected')),
    validation_id       bigint REFERENCES knowledge.validation_records (id),
    metadata            jsonb NOT NULL DEFAULT '{}',
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    CHECK (verification_status <> 'verified' OR validation_id IS NOT NULL)
);

CREATE TABLE knowledge.document_chunks (
    id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_id  text NOT NULL REFERENCES knowledge.documents (id) ON DELETE CASCADE,
    chunk_index  int NOT NULL,
    content      text NOT NULL CHECK (content <> ''),
    page         int,  -- printed page; NULL when unknown, never guessed
    pdf_page     int,
    content_tsv  tsvector GENERATED ALWAYS AS (to_tsvector('indonesian', content)) STORED,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (document_id, chunk_index)
);
CREATE INDEX ON knowledge.document_chunks USING gin (content_tsv);

-- 768 dims: gemini-embedding-001 with output_dimensionality=768 (HNSW supports up to 2000).
CREATE TABLE knowledge.embeddings (
    chunk_id    bigint PRIMARY KEY REFERENCES knowledge.document_chunks (id) ON DELETE CASCADE,
    model       text NOT NULL,
    embedding   vector(768) NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON knowledge.embeddings USING hnsw (embedding vector_cosine_ops);

CREATE TABLE knowledge.cultural_entities (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name                text NOT NULL CHECK (name <> ''),
    entity_type         text NOT NULL CHECK (entity_type IN (
                            'tradition', 'art', 'expression', 'value', 'custom',
                            'learning_material', 'source', 'practitioner', 'place', 'other')),
    description         text,
    aliases             text[] NOT NULL DEFAULT '{}',
    region              text,
    verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'rejected')),
    validation_id       bigint REFERENCES knowledge.validation_records (id),
    created_at          timestamptz NOT NULL DEFAULT now(),
    CHECK (verification_status <> 'verified' OR validation_id IS NOT NULL)
);
CREATE UNIQUE INDEX ON knowledge.cultural_entities (lower(name), entity_type);

CREATE TABLE knowledge.cultural_relationships (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_entity_id    bigint NOT NULL REFERENCES knowledge.cultural_entities (id) ON DELETE CASCADE,
    target_entity_id    bigint NOT NULL REFERENCES knowledge.cultural_entities (id) ON DELETE CASCADE,
    relation_type       text NOT NULL CHECK (relation_type IN (
                            'HAS_CULTURAL_VALUE', 'RELATED_TO', 'HAS_MEANING', 'SUPPORTED_BY',
                            'APPLIED_IN', 'CAN_BE_TAUGHT_THROUGH', 'VALIDATED_BY')),
    source_id           text NOT NULL REFERENCES knowledge.documents (id),
    confidence          numeric(3, 2) NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'rejected')),
    validation_id       bigint REFERENCES knowledge.validation_records (id),
    region              text,  -- NULL = not stated in the source
    notes               text,
    extracted_by        text NOT NULL CHECK (extracted_by IN ('human', 'ai')),
    created_at          timestamptz NOT NULL DEFAULT now(),
    CHECK (source_entity_id <> target_entity_id),
    CHECK (verification_status <> 'verified' OR validation_id IS NOT NULL),
    UNIQUE (source_entity_id, target_entity_id, relation_type, source_id)
);
CREATE INDEX ON knowledge.cultural_relationships (source_entity_id);
CREATE INDEX ON knowledge.cultural_relationships (target_entity_id);

CREATE TABLE knowledge.cultural_expressions (
    id                  bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    expression_type     text NOT NULL CHECK (expression_type IN ('petatah_petitih', 'pasambahan', 'pantun', 'other')),
    text                text NOT NULL CHECK (text <> ''),
    meaning             text,
    interpretation      text,
    usage_context       text,
    language            text NOT NULL DEFAULT 'Minangkabau',
    region              text,
    origin              text NOT NULL CHECK (origin IN ('traditional', 'ai_generated')),
    verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'rejected')),
    validation_id       bigint REFERENCES knowledge.validation_records (id),
    created_at          timestamptz NOT NULL DEFAULT now(),
    CHECK (verification_status <> 'verified' OR validation_id IS NOT NULL),
    CHECK (origin <> 'ai_generated' OR verification_status <> 'verified')
);
CREATE INDEX ON knowledge.cultural_expressions (expression_type, verification_status);

-- Page-level evidence linking an entity, relationship or expression to a document.
CREATE TABLE knowledge.source_references (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_id      text NOT NULL REFERENCES knowledge.documents (id) ON DELETE CASCADE,
    page             int,
    pdf_page         int,
    quote            text,
    entity_id        bigint REFERENCES knowledge.cultural_entities (id) ON DELETE CASCADE,
    relationship_id  bigint REFERENCES knowledge.cultural_relationships (id) ON DELETE CASCADE,
    expression_id    bigint REFERENCES knowledge.cultural_expressions (id) ON DELETE CASCADE,
    created_at       timestamptz NOT NULL DEFAULT now(),
    CHECK (num_nonnulls(entity_id, relationship_id, expression_id) = 1)
);
