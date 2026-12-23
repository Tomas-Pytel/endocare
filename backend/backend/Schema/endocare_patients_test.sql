-- Fiktívne testovacie dáta: 200 pacientov (100 mužov, 100 žien) s jedinečnou kombináciou mena a priezviska.
INSERT INTO patient (given_name, family_name, birth_date, sex, insurer_code, email)
SELECT
    CASE WHEN n % 2 = 0 THEN
        (ARRAY['Ján', 'Peter', 'Martin', 'Tomáš', 'Pavol', 'Michal', 'Marek', 'Lukáš', 'Andrej', 'Matej',
               'Štefan', 'Jozef', 'Milan', 'Dušan', 'Richard', 'Filip', 'Juraj', 'Samuel', 'Adam', 'Daniel'])[1 + i % 20]
    ELSE
        (ARRAY['Mária', 'Anna', 'Zuzana', 'Eva', 'Jana', 'Katarína', 'Lucia', 'Martina', 'Veronika', 'Petra',
               'Monika', 'Michaela', 'Lenka', 'Barbora', 'Andrea', 'Natália', 'Daniela', 'Simona', 'Dominika', 'Tatiana'])[1 + i % 20]
    END,
    -- Posun i / 20 zabezpečí, že rovnaké krstné meno dostane vždy iné priezvisko.
    (ARRAY['Novák', 'Kováč', 'Horváth', 'Švec', 'Tóth', 'Nagy', 'Baláž', 'Žák', 'Molnár', 'Kollár',
           'Polák', 'Kováčik', 'Hudák', 'Urban', 'Bartoš', 'Král', 'Zeman', 'Lukáč', 'Pavlík', 'Krištof',
           'Kubiš', 'Farkaš', 'Černák', 'Valent', 'Hanzel'])[1 + (i + i / 20) % 25]
        || CASE WHEN n % 2 = 1 THEN 'ová' ELSE '' END,
    DATE '1940-01-01' + (n * 7919) % 29000,
    CASE WHEN n % 2 = 0 THEN 'male' ELSE 'female' END,
    (ARRAY['24', '25', '27', NULL])[1 + i % 4],
    'demo-' || n || '@example.invalid'
FROM generate_series(1, 200) AS n
CROSS JOIN LATERAL (SELECT (n - 1) / 2 AS i) AS poradie  -- poradie v rámci pohlavia: 0 až 99
WHERE NOT EXISTS (
    SELECT 1 FROM patient WHERE email LIKE 'demo-%@example.invalid'
);
