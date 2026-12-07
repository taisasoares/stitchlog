CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(200) NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_password_hash_format
        CHECK (password_hash ~ '^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$')
);

CREATE UNIQUE INDEX users_email_lower_key ON users (LOWER(email));

CREATE TABLE categories (
    id       SERIAL PRIMARY KEY,
    user_id  INTEGER NOT NULL,
    name     VARCHAR(100) NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT categories_name_not_blank CHECK (BTRIM(name) <> ''),
    UNIQUE (user_id, id)
);

CREATE UNIQUE INDEX categories_user_name_lower_key ON categories (user_id, LOWER(name));

CREATE TABLE tags (
    id       SERIAL PRIMARY KEY,
    user_id  INTEGER NOT NULL,
    name     VARCHAR(80) NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT tags_name_not_blank CHECK (BTRIM(name) <> ''),
    UNIQUE (user_id, id)
);

CREATE UNIQUE INDEX tags_user_name_lower_key ON tags (user_id, LOWER(name));

CREATE TABLE materials (
    id       SERIAL PRIMARY KEY,
    user_id  INTEGER NOT NULL,
    name     VARCHAR(120) NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT materials_name_not_blank CHECK (BTRIM(name) <> ''),
    UNIQUE (user_id, id)
);

CREATE UNIQUE INDEX materials_user_name_lower_key ON materials (user_id, LOWER(name));

CREATE TABLE recipes (
    id                 SERIAL PRIMARY KEY,
    user_id            INTEGER NOT NULL,
    category_id        INTEGER,
    title              VARCHAR(200) NOT NULL,
    description        TEXT,
    difficulty         VARCHAR(50) NOT NULL,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at         TIMESTAMPTZ,
    current_version_id INTEGER,
    CONSTRAINT recipes_difficulty_allowed
        CHECK (difficulty IN ('Iniciante', 'Intermediário', 'Avançado')),
    UNIQUE (user_id, id),
    CONSTRAINT recipes_category_id_fkey
        FOREIGN KEY (user_id, category_id) REFERENCES categories (user_id, id)
);

CREATE INDEX recipes_category_id_idx ON recipes (category_id);
CREATE INDEX recipes_trash_idx ON recipes (user_id, deleted_at) WHERE deleted_at IS NOT NULL;

CREATE TABLE recipe_images (
    recipe_id  INTEGER PRIMARY KEY REFERENCES recipes (id) ON DELETE CASCADE,
    filename   VARCHAR(255) NOT NULL UNIQUE,
    mime_type  VARCHAR(20) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE recipe_tags (
    user_id   INTEGER NOT NULL,
    recipe_id INTEGER NOT NULL,
    tag_id    INTEGER NOT NULL,
    PRIMARY KEY (recipe_id, tag_id),
    CONSTRAINT recipe_tags_recipe_id_fkey
        FOREIGN KEY (user_id, recipe_id) REFERENCES recipes (user_id, id) ON DELETE CASCADE,
    CONSTRAINT recipe_tags_tag_id_fkey
        FOREIGN KEY (user_id, tag_id) REFERENCES tags (user_id, id) ON DELETE CASCADE
);

CREATE INDEX recipe_tags_tag_id_idx ON recipe_tags (tag_id);

CREATE TABLE recipe_materials (
    user_id     INTEGER NOT NULL,
    recipe_id   INTEGER NOT NULL,
    material_id INTEGER NOT NULL,
    quantity    INTEGER CHECK (quantity IS NULL OR quantity::numeric > 0),
    notes       VARCHAR(300),
    position    INTEGER NOT NULL,
    CONSTRAINT recipe_materials_position_positive CHECK (position > 0),
    PRIMARY KEY (recipe_id, material_id),
    CONSTRAINT recipe_materials_recipe_id_fkey
        FOREIGN KEY (user_id, recipe_id) REFERENCES recipes (user_id, id) ON DELETE CASCADE,
    CONSTRAINT recipe_materials_material_id_fkey
        FOREIGN KEY (user_id, material_id) REFERENCES materials (user_id, id)
);

CREATE INDEX recipe_materials_material_id_idx ON recipe_materials (material_id);

CREATE TABLE favorites (
    user_id    INTEGER NOT NULL,
    recipe_id  INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, recipe_id),
    CONSTRAINT favorites_recipe_id_fkey
        FOREIGN KEY (user_id, recipe_id) REFERENCES recipes (user_id, id) ON DELETE CASCADE
);

CREATE INDEX favorites_recipe_id_idx ON favorites (recipe_id);


CREATE TABLE recipe_versions (
    id             SERIAL PRIMARY KEY,
    recipe_id      INTEGER NOT NULL,
    version_number INTEGER NOT NULL CHECK (version_number > 0),
    UNIQUE (recipe_id, version_number),
    UNIQUE (recipe_id, id)
);

ALTER TABLE recipes
    ADD CONSTRAINT recipes_current_version_fkey
        FOREIGN KEY (id, current_version_id) REFERENCES recipe_versions (recipe_id, id)
        DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE stitch_types (
    id           INTEGER PRIMARY KEY,
    abbreviation VARCHAR(10) NOT NULL UNIQUE,
    name         VARCHAR(60) NOT NULL UNIQUE
);

INSERT INTO stitch_types (id, abbreviation, name) VALUES
(1, 'corr', 'Correntinha'),
(2, 'pbx', 'Ponto baixíssimo'),
(3, 'pb', 'Ponto baixo'),
(4, 'mpa', 'Meio ponto alto'),
(5, 'pa', 'Ponto alto'),
(6, 'pad', 'Ponto alto duplo'),
(7, 'aum', 'Aumento'),
(8, 'dim', 'Diminuição');

CREATE TABLE recipe_sections (
    id         SERIAL PRIMARY KEY,
    version_id INTEGER NOT NULL REFERENCES recipe_versions (id) ON DELETE CASCADE,
    node_key   VARCHAR(64) NOT NULL,
    position   INTEGER NOT NULL CHECK (position > 0),
    name       VARCHAR(120) NOT NULL CHECK (BTRIM(name) <> ''),
    units      INTEGER NOT NULL CHECK (units > 0),
    note       VARCHAR(1000),
    UNIQUE (version_id, id),
    UNIQUE (version_id, node_key),
    UNIQUE (version_id, position)
);

CREATE TABLE glossary_entries (
    id           SERIAL PRIMARY KEY,
    version_id   INTEGER NOT NULL REFERENCES recipe_versions (id) ON DELETE CASCADE,
    node_key     VARCHAR(64) NOT NULL,
    position     INTEGER NOT NULL CHECK (position > 0),
    term         VARCHAR(80) NOT NULL CHECK (BTRIM(term) <> ''),
    abbreviation VARCHAR(20),
    definition   VARCHAR(2000),
    UNIQUE (version_id, id),
    UNIQUE (version_id, node_key),
    UNIQUE (version_id, position)
);

CREATE UNIQUE INDEX glossary_entries_term_key ON glossary_entries (version_id, LOWER(term));

CREATE TABLE section_steps (
    id                  SERIAL PRIMARY KEY,
    version_id          INTEGER NOT NULL,
    section_id          INTEGER NOT NULL,
    parent_step_id      INTEGER,
    node_key            VARCHAR(64) NOT NULL,
    position            INTEGER NOT NULL CHECK (position > 0),
    kind                VARCHAR(10) NOT NULL CHECK (kind IN ('row', 'guidance', 'row_block')),
    row_count           INTEGER CHECK (row_count > 0),
    expected_stitches   INTEGER CHECK (expected_stitches >= 0),
    repeat_mode         VARCHAR(5) CHECK (repeat_mode IN ('fixed', 'until')),
    repeat_count        INTEGER CHECK (repeat_count > 0),
    condition_text      VARCHAR(300) CHECK (BTRIM(condition_text) <> ''),
    text                VARCHAR(2000) CHECK (BTRIM(text) <> ''),
    requires_completion BOOLEAN,
    note                VARCHAR(1000),
    UNIQUE (version_id, id),
    UNIQUE (version_id, section_id, id),
    UNIQUE (version_id, node_key),
    FOREIGN KEY (version_id, section_id)
        REFERENCES recipe_sections (version_id, id) ON DELETE CASCADE,
    FOREIGN KEY (version_id, section_id, parent_step_id)
        REFERENCES section_steps (version_id, section_id, id) ON DELETE CASCADE,
    CONSTRAINT section_steps_fields_by_kind CHECK (
        (kind = 'row'
            AND (row_count IS NULL) <> (condition_text IS NULL)
            AND repeat_mode IS NULL AND repeat_count IS NULL
            AND text IS NULL AND requires_completion IS NULL)
        OR (kind = 'guidance'
            AND text IS NOT NULL AND requires_completion IS NOT NULL
            AND row_count IS NULL AND expected_stitches IS NULL
            AND repeat_mode IS NULL AND repeat_count IS NULL AND condition_text IS NULL)
        OR (kind = 'row_block' AND parent_step_id IS NULL
            AND repeat_mode IS NOT NULL
            AND row_count IS NULL AND expected_stitches IS NULL
            AND text IS NULL AND requires_completion IS NULL
            AND (repeat_mode = 'fixed') = (repeat_count IS NOT NULL)
            AND (repeat_mode = 'until') = (condition_text IS NOT NULL))
    )
);

CREATE UNIQUE INDEX section_steps_position_key
    ON section_steps (section_id, position) WHERE parent_step_id IS NULL;
CREATE UNIQUE INDEX section_steps_child_position_key
    ON section_steps (parent_step_id, position) WHERE parent_step_id IS NOT NULL;

CREATE TABLE row_instructions (
    id                    SERIAL PRIMARY KEY,
    version_id            INTEGER NOT NULL,
    step_id               INTEGER NOT NULL,
    parent_instruction_id INTEGER,
    node_key              VARCHAR(64) NOT NULL,
    position              INTEGER NOT NULL CHECK (position > 0),
    kind                  VARCHAR(6) NOT NULL CHECK (kind IN ('stitch', 'action', 'group')),
    stitch_type_id        INTEGER,
    glossary_entry_id     INTEGER,
    quantity              INTEGER CHECK (quantity > 0),
    text                  VARCHAR(300) CHECK (BTRIM(text) <> ''),
    same_point            BOOLEAN,
    repeat_mode           VARCHAR(5) CHECK (repeat_mode IN ('fixed', 'until')),
    repeat_count          INTEGER CHECK (repeat_count > 0),
    condition_text        VARCHAR(300) CHECK (BTRIM(condition_text) <> ''),
    note                  VARCHAR(1000),
    UNIQUE (version_id, step_id, id),
    UNIQUE (version_id, node_key),
    FOREIGN KEY (version_id, step_id)
        REFERENCES section_steps (version_id, id) ON DELETE CASCADE,
    FOREIGN KEY (version_id, step_id, parent_instruction_id)
        REFERENCES row_instructions (version_id, step_id, id) ON DELETE CASCADE,
    CONSTRAINT row_instructions_glossary_fkey
        FOREIGN KEY (version_id, glossary_entry_id)
        REFERENCES glossary_entries (version_id, id) DEFERRABLE INITIALLY DEFERRED,
    CONSTRAINT row_instructions_stitch_type_fkey
        FOREIGN KEY (stitch_type_id) REFERENCES stitch_types (id),
    CONSTRAINT row_instructions_fields_by_kind CHECK (
        (kind = 'stitch'
            AND (stitch_type_id IS NULL) <> (glossary_entry_id IS NULL)
            AND quantity IS NOT NULL
            AND text IS NULL AND same_point IS NULL AND repeat_mode IS NULL
            AND repeat_count IS NULL AND condition_text IS NULL)
        OR (kind = 'action'
            AND text IS NOT NULL
            AND stitch_type_id IS NULL AND glossary_entry_id IS NULL AND same_point IS NULL
            AND repeat_mode IS NULL AND repeat_count IS NULL AND condition_text IS NULL)
        OR (kind = 'group' AND parent_instruction_id IS NULL
            AND same_point IS NOT NULL AND repeat_mode IS NOT NULL
            AND stitch_type_id IS NULL AND glossary_entry_id IS NULL
            AND quantity IS NULL AND text IS NULL
            AND (repeat_mode = 'fixed') = (repeat_count IS NOT NULL)
            AND (repeat_mode = 'until') = (condition_text IS NOT NULL))
    )
);

CREATE UNIQUE INDEX row_instructions_position_key
    ON row_instructions (step_id, position) WHERE parent_instruction_id IS NULL;
CREATE UNIQUE INDEX row_instructions_child_position_key
    ON row_instructions (parent_instruction_id, position) WHERE parent_instruction_id IS NOT NULL;
CREATE INDEX row_instructions_glossary_idx
    ON row_instructions (version_id, glossary_entry_id) WHERE glossary_entry_id IS NOT NULL;


CREATE TABLE executions (
    id             SERIAL PRIMARY KEY,
    user_id        INTEGER NOT NULL,
    recipe_id      INTEGER NOT NULL,
    version_id     INTEGER NOT NULL,
    status         VARCHAR(20) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'completed')),
    progress       INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    revision       INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
    started_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at   TIMESTAMPTZ,
    cursor_step_id INTEGER,
    cursor_unit    INTEGER CHECK (cursor_unit > 0),
    cursor_pass    INTEGER CHECK (cursor_pass > 0),
    cursor_row     INTEGER CHECK (cursor_row > 0),
    CHECK ((status = 'completed' AND progress = 100 AND completed_at IS NOT NULL)
        OR status <> 'completed'),
    CONSTRAINT executions_cursor_complete CHECK (
        (cursor_step_id IS NULL AND cursor_unit IS NULL
            AND cursor_pass IS NULL AND cursor_row IS NULL)
        OR (cursor_step_id IS NOT NULL AND version_id IS NOT NULL
            AND cursor_unit IS NOT NULL AND cursor_pass IS NOT NULL)
    ),
    CONSTRAINT executions_id_version_key UNIQUE (id, version_id),
    CONSTRAINT executions_recipe_id_fkey
        FOREIGN KEY (user_id, recipe_id) REFERENCES recipes (user_id, id) ON DELETE CASCADE,
    CONSTRAINT executions_version_fkey
        FOREIGN KEY (recipe_id, version_id)
        REFERENCES recipe_versions (recipe_id, id) DEFERRABLE INITIALLY DEFERRED,
    CONSTRAINT executions_cursor_step_fkey
        FOREIGN KEY (version_id, cursor_step_id)
        REFERENCES section_steps (version_id, id) DEFERRABLE INITIALLY DEFERRED
);

CREATE INDEX executions_user_id_idx ON executions (user_id);
CREATE INDEX executions_version_idx ON executions (recipe_id, version_id)
    WHERE version_id IS NOT NULL;

CREATE TABLE execution_rows (
    execution_id                 INTEGER NOT NULL,
    version_id                   INTEGER NOT NULL,
    step_id                      INTEGER NOT NULL,
    unit                         INTEGER NOT NULL CHECK (unit > 0),
    pass                         INTEGER NOT NULL CHECK (pass > 0),
    row_index                    INTEGER NOT NULL CHECK (row_index > 0),
    status                       VARCHAR(11) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'completed')),
    current_instruction_id       INTEGER,
    current_inner_instruction_id INTEGER,
    current_repetition           INTEGER CHECK (current_repetition > 0),
    completed_at                 TIMESTAMPTZ,
    PRIMARY KEY (execution_id, step_id, unit, pass, row_index),
    UNIQUE (execution_id, version_id, step_id, unit, pass, row_index),
    FOREIGN KEY (execution_id, version_id)
        REFERENCES executions (id, version_id) ON DELETE CASCADE,
    FOREIGN KEY (version_id, step_id)
        REFERENCES section_steps (version_id, id) DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (version_id, step_id, current_instruction_id)
        REFERENCES row_instructions (version_id, step_id, id) DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (version_id, step_id, current_inner_instruction_id)
        REFERENCES row_instructions (version_id, step_id, id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE execution_groups (
    execution_id   INTEGER NOT NULL,
    version_id     INTEGER NOT NULL,
    step_id        INTEGER NOT NULL,
    unit           INTEGER NOT NULL,
    pass           INTEGER NOT NULL,
    row_index      INTEGER NOT NULL,
    instruction_id INTEGER NOT NULL,
    repetitions    INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
    condition_met  BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (execution_id, step_id, unit, pass, row_index, instruction_id),
    FOREIGN KEY (execution_id, version_id, step_id, unit, pass, row_index)
        REFERENCES execution_rows (execution_id, version_id, step_id, unit, pass, row_index)
        ON DELETE CASCADE,
    FOREIGN KEY (version_id, step_id, instruction_id)
        REFERENCES row_instructions (version_id, step_id, id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE execution_guidances (
    execution_id INTEGER NOT NULL,
    version_id   INTEGER NOT NULL,
    step_id      INTEGER NOT NULL,
    unit         INTEGER NOT NULL CHECK (unit > 0),
    pass         INTEGER NOT NULL CHECK (pass > 0),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (execution_id, step_id, unit, pass),
    FOREIGN KEY (execution_id, version_id)
        REFERENCES executions (id, version_id) ON DELETE CASCADE,
    FOREIGN KEY (version_id, step_id)
        REFERENCES section_steps (version_id, id) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE execution_loops (
    execution_id INTEGER NOT NULL,
    version_id   INTEGER NOT NULL,
    step_id      INTEGER NOT NULL,
    unit         INTEGER NOT NULL CHECK (unit > 0),
    rounds       INTEGER NOT NULL DEFAULT 1 CHECK (rounds > 0),
    ended        BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (execution_id, step_id, unit),
    FOREIGN KEY (execution_id, version_id)
        REFERENCES executions (id, version_id) ON DELETE CASCADE,
    FOREIGN KEY (version_id, step_id)
        REFERENCES section_steps (version_id, id) DEFERRABLE INITIALLY DEFERRED
);


ALTER TABLE executions ADD CONSTRAINT executions_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE favorites ADD CONSTRAINT favorites_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE recipes ADD CONSTRAINT recipes_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE categories ADD CONSTRAINT categories_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE tags ADD CONSTRAINT tags_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
ALTER TABLE materials ADD CONSTRAINT materials_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;

ALTER TABLE recipe_versions ADD CONSTRAINT recipe_versions_recipe_id_fkey
    FOREIGN KEY (recipe_id) REFERENCES recipes (id) ON DELETE CASCADE;
