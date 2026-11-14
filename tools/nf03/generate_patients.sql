-- Fiktívne testovacie dáta pre overenie požiadavky NF-03.
INSERT INTO patient (given_name, family_name, birth_date, sex, insurer_code, email)
SELECT
    CASE
        WHEN n % 2 = 0 THEN
            (ARRAY[
                'Ján', 'Peter', 'Martin', 'Tomáš', 'Pavol',
                'Michal', 'Marek', 'Lukáš', 'Andrej', 'Matej',
                'Štefan', 'Jozef', 'Milan', 'Dušan', 'Richard',
                'Filip', 'Juraj', 'Samuel', 'Adam', 'Daniel'
            ])[1 + (n / 60) % 20]
        ELSE
            (ARRAY[
                'Mária', 'Anna', 'Zuzana', 'Eva', 'Jana',
                'Katarína', 'Lucia', 'Martina', 'Veronika', 'Petra',
                'Monika', 'Michaela', 'Lenka', 'Barbora', 'Andrea',
                'Natália', 'Daniela', 'Simona', 'Dominika', 'Tatiana'
            ])[1 + (n / 60) % 20]
    END,
    (ARRAY[
        'Novák', 'Kováč', 'Horváth', 'Švec', 'Tóth',
        'Nagy', 'Baláž', 'Žák', 'Molnár', 'Kollár',
        'Polák', 'Kováčik', 'Hudák', 'Urban', 'Bartoš',
        'Blažek', 'Král', 'Zeman', 'Lukáč', 'Marek',
        'Pavlík', 'Šimek', 'Krištof', 'Kubiš', 'Farkaš',
        'Černák', 'Valent', 'Beneš', 'Krajč', 'Hanzel'
    ])[1 + (n / 2) % 30] || CASE WHEN n % 2 = 1 THEN 'ová' ELSE '' END,
    DATE '1940-01-01' + ((n * 7919) % 29000)::INTEGER,
    CASE
        WHEN n % 2 = 0 THEN 'male'
        ELSE 'female'
    END,
    CASE (n / 2) % 4
        WHEN 1 THEN '24'
        WHEN 2 THEN '25'
        WHEN 3 THEN '27'
        ELSE NULL
    END,
    'nf03-' || n || '@example.invalid'
FROM generate_series(1, 10000) AS n
WHERE NOT EXISTS (
    SELECT 1
    FROM patient
    WHERE email LIKE 'nf03-%@example.invalid'
);
