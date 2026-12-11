-- Ak má generovaný pacient návštevu alebo iné záznamy, mazanie zlyhá na FK
-- (zámerne, klinické dáta sa nemažú).
DELETE FROM patient WHERE email LIKE 'nf03-%@example.invalid';
