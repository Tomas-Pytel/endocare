-- ===============================================================================
-- INFORMAČNÝ SYSTÉM: EndoCare (Endokrinologická ambulancia)
-- DB DIALEKT: PostgreSQL 14+
-- VERZIA: Optimalizovaná pre semestrálnu prácu (17 tabuliek)
-- ===============================================================================

-- 1. VYČISTENIE DATABÁZY (pre testovacie účely - zmazanie v správnom poradí)
DROP TABLE IF EXISTS code_list_version CASCADE;
DROP TABLE IF EXISTS patient_consent CASCADE;
DROP TABLE IF EXISTS medication_request CASCADE;
DROP TABLE IF EXISTS drug CASCADE;
DROP TABLE IF EXISTS encounter_diagnosis CASCADE;
DROP TABLE IF EXISTS condition CASCADE;
DROP TABLE IF EXISTS icd10 CASCADE;
DROP TABLE IF EXISTS observation CASCADE;
DROP TABLE IF EXISTS lab_order_item CASCADE;
DROP TABLE IF EXISTS lab_order CASCADE;
DROP TABLE IF EXISTS reference_range CASCADE;
DROP TABLE IF EXISTS observation_code CASCADE;
DROP TABLE IF EXISTS encounter CASCADE;
DROP TABLE IF EXISTS appointment CASCADE;
DROP TABLE IF EXISTS slot CASCADE;
DROP TABLE IF EXISTS patient CASCADE;
DROP TABLE IF EXISTS audit_log CASCADE;
DROP TABLE IF EXISTS app_user CASCADE;
DROP TABLE IF EXISTS role CASCADE;
DROP FUNCTION IF EXISTS fn_observation_interpret() CASCADE;
DROP FUNCTION IF EXISTS fn_audit_log_immutable() CASCADE;


-- ===============================================================================
-- MODUL 1: IDENTITY A AUDIT (RBAC, Auditný log)
-- ===============================================================================

CREATE TABLE role (
    id          SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        VARCHAR(20) NOT NULL UNIQUE,   -- ADMIN, DOCTOR, NURSE, RECEPTION
    name        VARCHAR(50) NOT NULL
);
COMMENT ON TABLE role IS 'Číselník rolí. Roly sa prenášajú v bezstavovom JWT tokene.';

CREATE TABLE app_user (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    role_id             SMALLINT     NOT NULL REFERENCES role(id) ON DELETE RESTRICT,
    email               VARCHAR(255) NOT NULL UNIQUE,
    password_hash       VARCHAR(255) NOT NULL,          -- bcrypt / argon2id
    given_name          VARCHAR(100) NOT NULL,
    family_name         VARCHAR(100) NOT NULL,
    license_number      VARCHAR(20),                    -- číslo licencie lekára / sestry
    specialty           VARCHAR(100),                   -- napr. endokrinológia
    status              VARCHAR(10)  NOT NULL DEFAULT 'active'
                        CHECK (status IN ('active', 'disabled')),
    last_login_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);
COMMENT ON TABLE app_user IS 'Prihlasovací účet zamestnancov ambulancie.';

CREATE TABLE audit_log (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_user_id  BIGINT REFERENCES app_user(id) ON DELETE RESTRICT,
    actor_role     VARCHAR(20),
    action         VARCHAR(20) NOT NULL
                   CHECK (action IN ('CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGIN_FAILED', 'EXPORT')),
    outcome        VARCHAR(10) NOT NULL DEFAULT 'SUCCESS' CHECK (outcome IN ('SUCCESS', 'DENIED', 'ERROR')),
    resource_type  VARCHAR(50),
    resource_id    BIGINT,
    patient_id     BIGINT,                              -- bez FK: audit musí prežiť vymazanie entity
    ip_address     INET,
    detail         JSONB                                -- metadáta (napr. zmenené polia)
);
COMMENT ON TABLE audit_log IS 'Append-only audit podľa požiadavky NF-02. UPDATE a DELETE blokuje trigger.';
CREATE INDEX idx_audit_patient_time ON audit_log(patient_id, occurred_at DESC);
CREATE INDEX idx_audit_user_time    ON audit_log(actor_user_id, occurred_at DESC);

-- Trigger na zabezpečenie append-only vlastnosti Audit Logu
CREATE FUNCTION fn_audit_log_immutable() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_log je append-only: % nie je povolené', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_log_immutable
    BEFORE UPDATE OR DELETE ON audit_log
    FOR EACH ROW EXECUTE FUNCTION fn_audit_log_immutable();


-- ===============================================================================
-- MODUL 2: PACIENT A SÚHLASY
-- ===============================================================================

CREATE TABLE patient (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    uuid           UUID         NOT NULL DEFAULT gen_random_uuid() UNIQUE, -- Bezpečný ext. identifikátor
    birth_number   VARCHAR(11)  UNIQUE,                    -- napr. 980512/1234 (NULL pre cudzincov)
    given_name     VARCHAR(100) NOT NULL,
    family_name    VARCHAR(100) NOT NULL,
    birth_date     DATE         NOT NULL,
    sex            VARCHAR(10)  NOT NULL CHECK (sex IN ('male', 'female', 'other', 'unknown')),
    insurer_code   CHAR(2)      CHECK (insurer_code IN ('24', '25', '27')),  -- Dôvera, VšZP, Union
    phone          VARCHAR(30),
    email          VARCHAR(255),
    address        JSONB,                                  -- {street, city, postal_code, country}
    merged_into_id BIGINT       REFERENCES patient(id) ON DELETE RESTRICT, -- Riešenie duplicít
    active         BOOLEAN      NOT NULL DEFAULT TRUE,     
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
COMMENT ON TABLE patient IS 'Demografia pacienta. Stĺpec uuid slúži na identifikáciu, ak chýba RČ.';
CREATE INDEX idx_patient_family_name ON patient (lower(family_name) text_pattern_ops);

CREATE TABLE patient_consent (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id     BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    scope          VARCHAR(20) NOT NULL CHECK (scope IN ('treatment', 'data_processing', 'ezdravie_share', 'research')),
    granted_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    withdrawn_at   TIMESTAMPTZ
);
COMMENT ON TABLE patient_consent IS 'Evidencia udelených súhlasov podľa GDPR/EHDS.';


-- ===============================================================================
-- MODUL 3: OBJEDNÁVANIE, ČAKÁREŇ A ZDRAVOTNÝ ZÁZNAM
-- ===============================================================================

CREATE TABLE slot (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    doctor_id  BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    start_at   TIMESTAMPTZ NOT NULL,
    end_at     TIMESTAMPTZ NOT NULL,
    status     VARCHAR(10) NOT NULL DEFAULT 'free' CHECK (status IN ('free', 'busy', 'blocked')),
    CHECK (end_at > start_at),
    UNIQUE (doctor_id, start_at)
);
COMMENT ON TABLE slot IS 'Voľné termíny v diári lekára.';

CREATE TABLE appointment (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id       BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    slot_id          BIGINT      NOT NULL REFERENCES slot(id) ON DELETE RESTRICT,
    booked_by_id     BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    status           VARCHAR(10) NOT NULL DEFAULT 'booked'
                     CHECK (status IN ('booked', 'arrived', 'fulfilled', 'cancelled', 'noshow')),
    reason           VARCHAR(255),
    note             VARCHAR(255), -- Poznámka k termínu.
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_appointment_active_slot ON appointment(slot_id) WHERE status NOT IN ('cancelled', 'noshow');

CREATE TABLE encounter (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id          BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    appointment_id      BIGINT      REFERENCES appointment(id) ON DELETE RESTRICT,
    doctor_id           BIGINT      REFERENCES app_user(id) ON DELETE RESTRICT,
    nurse_id            BIGINT      REFERENCES app_user(id) ON DELETE RESTRICT,
    class               VARCHAR(15) NOT NULL DEFAULT 'consultation' CHECK (class IN ('consultation', 'blood_draw')),
    status              VARCHAR(15) NOT NULL DEFAULT 'arrived'
                        CHECK (status IN ('arrived', 'in_progress', 'finished', 'cancelled')),
    arrived_at          TIMESTAMPTZ NOT NULL DEFAULT now(),   -- US-05: Čas zaradenia do čakárne
    started_at          TIMESTAMPTZ,                          -- kedy lekár/sestra otvoril pacienta
    reason              VARCHAR(255),                         -- Dôvod návštevy
    
    medical_report      TEXT,                                 -- US-09: Slovný nález z vyšetrenia / USG
    is_closed           BOOLEAN     NOT NULL DEFAULT FALSE,   -- US-09: Po nastavení na TRUE nemožno záznam upraviť
    closed_at           TIMESTAMPTZ,
    parent_encounter_id BIGINT      REFERENCES encounter(id) ON DELETE RESTRICT -- Riešenie opráv uzavretých záznamov
);
COMMENT ON TABLE encounter IS 'Návšteva ambulancie. Slúži ako čakáreň (status=arrived) aj ako lekársky záznam.';
CREATE INDEX idx_encounter_waiting ON encounter(arrived_at) WHERE status = 'arrived';


-- ===============================================================================
-- MODUL 4: LABORATÓRIUM A POZOROVANIA
-- ===============================================================================

CREATE TABLE observation_code (
    id          SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        VARCHAR(30) NOT NULL UNIQUE,
    display_sk  VARCHAR(100) NOT NULL,
    category    VARCHAR(15) NOT NULL CHECK (category IN ('vital-signs', 'laboratory', 'imaging')),
    unit        VARCHAR(20),
    decimals    SMALLINT
);
COMMENT ON TABLE observation_code IS 'Číselník meraní (LOINC/Lokálne).';

CREATE TABLE reference_range (
    id            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code_id       SMALLINT NOT NULL REFERENCES observation_code(id) ON DELETE RESTRICT,
    sex           VARCHAR(6) CHECK (sex IN ('male', 'female')),
    age_min_days  INT NOT NULL DEFAULT 0,
    age_max_days  INT,
    low           NUMERIC(14, 4),
    high          NUMERIC(14, 4)
);
COMMENT ON TABLE reference_range IS 'Normy podľa veku a pohlavia pre automatické vyhodnotenie farbami.';

CREATE TABLE lab_order (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id       BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    encounter_id     BIGINT      NOT NULL REFERENCES encounter(id) ON DELETE RESTRICT,
    requester_id     BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    status           VARCHAR(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    requested_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    priority         VARCHAR(10) NOT NULL DEFAULT 'routine' CHECK (priority IN ('routine', 'urgent')),
    fasting          BOOLEAN     NOT NULL DEFAULT false,
    specimen_barcode VARCHAR(50),
    collected_at     TIMESTAMPTZ,
    collected_by_id  BIGINT      REFERENCES app_user(id) ON DELETE RESTRICT
);
COMMENT ON TABLE lab_order IS 'Elektronická žiadanka do laboratória (vytvára sestra).';

CREATE TABLE lab_order_item (
    lab_order_id BIGINT   NOT NULL REFERENCES lab_order(id) ON DELETE RESTRICT,
    code_id      SMALLINT NOT NULL REFERENCES observation_code(id) ON DELETE RESTRICT,
    PRIMARY KEY (lab_order_id, code_id)
);

CREATE TABLE observation (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id     BIGINT       NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    code_id        SMALLINT     NOT NULL REFERENCES observation_code(id) ON DELETE RESTRICT,
    encounter_id   BIGINT       REFERENCES encounter(id) ON DELETE RESTRICT,
    lab_order_id   BIGINT       REFERENCES lab_order(id) ON DELETE RESTRICT,
    status         VARCHAR(20)  NOT NULL DEFAULT 'final' CHECK (status IN ('preliminary', 'final', 'corrected', 'entered_in_error')), -- Stav pozorovania
    issued_at      TIMESTAMPTZ  NOT NULL DEFAULT now(), -- Čas vystavenia pozorovania
    performer_id   BIGINT       REFERENCES app_user(id) ON DELETE RESTRICT, -- Používateľ, ktorý zaznamenal pozorovanie
    value_num      NUMERIC(14, 4),
    effective_at   TIMESTAMPTZ  NOT NULL,
    interpretation VARCHAR(2)   CHECK (interpretation IN ('L', 'N', 'H')),  -- US-01, US-07: Farebné zvýraznenie
    ref_low        NUMERIC(14, 4),                       
    ref_high       NUMERIC(14, 4)
);
COMMENT ON TABLE observation IS 'Všetky namerané hodnoty: vitály (tlak, váha), laboratórium (TSH) aj USG objemy.';
CREATE INDEX idx_observation_graph ON observation(patient_id, code_id, effective_at DESC);

-- Trigger: Automatické vyhodnotenie výsledku voči norme (Smart HealthTech funkcia)
CREATE FUNCTION fn_observation_interpret() RETURNS trigger AS $$
DECLARE
    v_sex       VARCHAR(10);
    v_birth     DATE;
    v_age_days  INT;
    r           reference_range%ROWTYPE;
BEGIN
    IF NEW.value_num IS NULL OR NEW.interpretation IS NOT NULL THEN
        RETURN NEW;
    END IF;

    SELECT sex, birth_date INTO v_sex, v_birth FROM patient WHERE id = NEW.patient_id;
    v_age_days := NEW.effective_at::date - v_birth;

    SELECT * INTO r
    FROM reference_range rr
    WHERE rr.code_id = NEW.code_id
      AND (rr.sex IS NULL OR rr.sex = v_sex)
      AND v_age_days >= rr.age_min_days
      AND (rr.age_max_days IS NULL OR v_age_days <= rr.age_max_days)
    LIMIT 1;

    IF FOUND THEN
        NEW.ref_low  := r.low;
        NEW.ref_high := r.high;
        NEW.interpretation := CASE
            WHEN r.low  IS NOT NULL AND NEW.value_num < r.low  THEN 'L'
            WHEN r.high IS NOT NULL AND NEW.value_num > r.high THEN 'H'
            ELSE 'N'
        END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_observation_interpret
    BEFORE INSERT ON observation
    FOR EACH ROW EXECUTE FUNCTION fn_observation_interpret();


-- ===============================================================================
-- MODUL 5: DIAGNÓZY (MKCH-10)
-- ===============================================================================

CREATE TABLE code_list_version (
    code_list   VARCHAR(50) PRIMARY KEY, -- napr. mkch10, sukl_zoznam_liekov
    version     VARCHAR(20) NOT NULL,    -- verzia z mi-ciselniky data/verzie.csv
    sha256      CHAR(64)    NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE code_list_version IS 'Verzie a kontrolné súčty importovaných číselníkov.';

CREATE TABLE icd10 (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        VARCHAR(10)  NOT NULL UNIQUE, -- napr. E11.30, bez značky † alebo *
    display_sk  VARCHAR(255) NOT NULL,
    dual_coding_mark CHAR(1) CHECK (dual_coding_mark IN ('†', '*', '!')), -- † príčina, * prejav, ! doplnkový kód
    is_active   BOOLEAN NOT NULL DEFAULT TRUE -- FALSE, ak kód chýba v aktuálnej verzii
);
COMMENT ON TABLE icd10 IS 'Číselník diagnóz MKCH-10.';

CREATE TABLE condition (
    id                  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id          BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    icd10_id            INT         NOT NULL REFERENCES icd10(id) ON DELETE RESTRICT,
    clinical_status     VARCHAR(10) NOT NULL DEFAULT 'active' CHECK (clinical_status IN ('active', 'resolved')),
    onset_date          DATE,                           -- Dátum začiatku ochorenia.
    note                VARCHAR(255),                   -- Poznámka k diagnóze.
    recorded_by_id      BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at         TIMESTAMPTZ
);
COMMENT ON TABLE condition IS 'Dlhodobé/chronické diagnózy pacienta nezávislé od jednej návštevy.';

CREATE TABLE encounter_diagnosis (
    encounter_id BIGINT NOT NULL REFERENCES encounter(id) ON DELETE RESTRICT,
    condition_id BIGINT NOT NULL REFERENCES condition(id) ON DELETE RESTRICT,
    PRIMARY KEY (encounter_id, condition_id)
);
COMMENT ON TABLE encounter_diagnosis IS 'Diagnóza priradená ku konkrétnej návšteve/vyšetreniu (US-09).';

CREATE TABLE clinical_document (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id   BIGINT      NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    encounter_id BIGINT      NOT NULL REFERENCES encounter(id) ON DELETE RESTRICT,
    author_id    BIGINT      NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    previous_id  BIGINT      REFERENCES clinical_document(id) ON DELETE RESTRICT,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final')),
    content      JSONB       NOT NULL,
    signed_at    TIMESTAMPTZ,
    version      INT         NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE clinical_document IS 'Klinický nález pacienta v rámci návštevy ambulancie.';
CREATE INDEX idx_clinical_document_patient ON clinical_document(patient_id);
CREATE INDEX idx_clinical_document_encounter ON clinical_document(encounter_id);
CREATE INDEX idx_clinical_document_author ON clinical_document(author_id, created_at DESC);


-- ===============================================================================
-- MODUL 6: PREDPIS LIEKOV (ŠÚKL)
-- ===============================================================================

CREATE TABLE drug (
    id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sukl_code        VARCHAR(10)  NOT NULL UNIQUE,
    name             VARCHAR(255) NOT NULL,
    supplement       VARCHAR(255), -- forma, sila a veľkosť balenia podľa ŠÚKL
    atc_code         VARCHAR(7), -- niektoré balenia nemajú ATC kód
    active_substance VARCHAR(255),
    strength         VARCHAR(100),
    is_active        BOOLEAN NOT NULL DEFAULT TRUE
);
COMMENT ON TABLE drug IS 'Číselník liekov ŠÚKL.';

CREATE TABLE medication_request (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id           BIGINT       NOT NULL REFERENCES patient(id) ON DELETE RESTRICT,
    encounter_id         BIGINT       NOT NULL REFERENCES encounter(id) ON DELETE RESTRICT,
    prescriber_id        BIGINT       NOT NULL REFERENCES app_user(id) ON DELETE RESTRICT,
    drug_id              INT          NOT NULL REFERENCES drug(id) ON DELETE RESTRICT,
    previous_request_id  BIGINT       REFERENCES medication_request(id) ON DELETE RESTRICT,  -- US-02: Zopakovať predpis
    status               VARCHAR(16)  NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'stopped', 'completed', 'entered_in_error')),
    dosage_text          VARCHAR(255) NOT NULL,          -- napr. "1 tbl ráno nalačno"
    packs                SMALLINT     NOT NULL DEFAULT 1,
    is_chronic           BOOLEAN      NOT NULL DEFAULT false,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);


-- ===============================================================================
-- ZÁKLADNÉ ČÍSELNÍKOVÉ DÁTA (seed pre naštartovanie aplikácie)
-- ===============================================================================

INSERT INTO role (code, name) VALUES
    ('ADMIN',     'Administrátor'),
    ('DOCTOR',    'Lekár'),
    ('NURSE',     'Sestra'),
    ('RECEPTION', 'Recepčná');

CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO app_user (
    email,
    password_hash,
    given_name,
    family_name,
    status,
    role_id
)
SELECT
    'admin@endocare.local',
    crypt('Admin123!', gen_salt('bf', 12)),
    'Admin',
    'EndoCare',
    'active',
    r.id
FROM role r
WHERE r.code = 'ADMIN'
ON CONFLICT (email) DO NOTHING;