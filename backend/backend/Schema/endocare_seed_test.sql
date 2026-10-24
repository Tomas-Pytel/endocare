-- SYNTETICKÉ TESTOVACIE DÁTA – nie reálni pacienti, číselníky a referenčné rozsahy
-- nie sú klinicky overené. Nepoužívať v produkcii.

INSERT INTO app_user (
    role_id,
    email,
    password_hash,
    given_name,
    family_name,
    license_number,
    specialty
)
SELECT
    r.id,
    u.email,
    crypt('Test123!', gen_salt('bf', 12)),
    u.given_name,
    u.family_name,
    u.license_number,
    u.specialty
FROM (
    VALUES
        ('doctor1@endocare.local', 'Eva', 'Kováčová', 'DOCTOR', '654321', 'Endokrinológia'),
        ('doctor2@endocare.local', 'Peter', 'Hrubý', 'DOCTOR', '765432', 'Endokrinológia'),
        ('nurse@endocare.local', 'Anna', 'Šikovná', 'NURSE', NULL, NULL),
        ('reception@endocare.local', 'Lucia', 'Milá', 'RECEPTION', NULL, NULL)
) AS u(email, given_name, family_name, role_code, license_number, specialty)
JOIN role r ON r.code = u.role_code
ON CONFLICT (email) DO NOTHING;

INSERT INTO observation_code (code, display_sk, category, unit, decimals) VALUES
    ('2345-7',  'Glukóza',                         'laboratory',  'mmol/l', 1),
    ('3016-3',  'TSH',                             'laboratory',  'mIU/l',  2),
    ('4548-4',  'Glykovaný hemoglobín (HbA1c)',    'laboratory',  '%',      1),
    ('3024-7',  'Voľný tyroxín (fT4)',             'laboratory',  'pmol/l', 1),
    ('29463-7', 'Hmotnosť',                        'vital-signs', 'kg',     1),
    ('8302-2',  'Výška',                           'vital-signs', 'cm',     0),
    ('8480-6',  'Systolický tlak',                 'vital-signs', 'mmHg',   0),
    ('8462-4',  'Diastolický tlak',                'vital-signs', 'mmHg',   0),
    ('8867-4',  'Pulz',                            'vital-signs', '/min',   0);

INSERT INTO reference_range (code_id, sex, age_min_days, low, high)
SELECT oc.id, NULL, 0, rr.low, rr.high
FROM (
    VALUES
        ('2345-7', 3.9::NUMERIC, 6.1::NUMERIC),
        ('3016-3', 0.4::NUMERIC, 4.0::NUMERIC),
        ('4548-4', 4.0::NUMERIC, 6.0::NUMERIC),
        ('3024-7', 12::NUMERIC,  22::NUMERIC),
        ('8480-6', 90::NUMERIC,  130::NUMERIC),
        ('8462-4', 60::NUMERIC,  85::NUMERIC),
        ('8867-4', 60::NUMERIC,  90::NUMERIC)
) AS rr(code, low, high)
JOIN observation_code oc ON oc.code = rr.code;

INSERT INTO icd10 (code, display_sk) VALUES
    ('E03.9', 'Hypotyreóza, nešpecifikovaná'),
    ('E04.1', 'Netoxický solitárny uzol štítnej žľazy'),
    ('E05.0', 'Tyreotoxikóza s difúznou strumou'),
    ('E06.3', 'Autoimunitná tyreoiditída'),
    ('E10.9', 'Diabetes mellitus 1. typu bez komplikácií'),
    ('E11.9', 'Diabetes mellitus 2. typu bez komplikácií'),
    ('E55.9', 'Nedostatok vitamínu D, nešpecifikovaný'),
    ('E66.9', 'Obezita, nešpecifikovaná');

INSERT INTO drug (sukl_code, name, atc_code, active_substance, strength) VALUES
    ('0000001', 'Euthyrox 25',   'H03AA01', 'levotyroxín',     '25 µg'),
    ('0000002', 'Euthyrox 50',   'H03AA01', 'levotyroxín',     '50 µg'),
    ('0000003', 'Euthyrox 75',   'H03AA01', 'levotyroxín',     '75 µg'),
    ('0023456', 'Vigantol',      'A11CC05', 'cholekalciferol', '0,5 mg/ml'),
    ('0034567', 'Metformin 500', 'A10BA02', 'metformín',       '500 mg');

INSERT INTO patient (given_name, family_name, birth_date, sex, insurer_code, birth_number) VALUES
    ('Mária',  'Testovacia',  DATE '1988-04-12', 'female', '24', '885412/0001'),
    ('Ján',    'Testovací',   DATE '1975-11-03', 'male',   '25', '751103/0002'),
    ('Eva',    'Syntetická',  DATE '1994-07-21', 'female', '27', '945721/0003'),
    ('Peter',  'Skúšobný',    DATE '1962-01-30', 'male',   '24', NULL),
    ('Zuzana', 'Fiktívna',    DATE '2001-12-09', 'female', NULL, '016209/0005');

WITH weekdays AS (
    SELECT day::DATE AS slot_day
    FROM generate_series(
        CURRENT_DATE::TIMESTAMP,
        (CURRENT_DATE + 41)::TIMESTAMP,
        INTERVAL '1 day'
    ) AS days(day)
    WHERE EXTRACT(ISODOW FROM day) BETWEEN 1 AND 5
),
slot_times AS (
    SELECT TIME '08:00' + make_interval(mins => n * 30) AS slot_time
    FROM generate_series(0, 7) AS morning(n)
    UNION ALL
    SELECT TIME '13:00' + make_interval(mins => n * 30)
    FROM generate_series(0, 1) AS afternoon(n)
)
INSERT INTO slot (doctor_id, start_at, end_at, status)
SELECT
    u.id,
    (w.slot_day + t.slot_time) AT TIME ZONE 'Europe/Bratislava',
    ((w.slot_day + t.slot_time) AT TIME ZONE 'Europe/Bratislava') + INTERVAL '30 minutes',
    'free'
FROM app_user u
JOIN role r ON r.id = u.role_id AND r.code = 'DOCTOR'
CROSS JOIN weekdays w
CROSS JOIN slot_times t;
