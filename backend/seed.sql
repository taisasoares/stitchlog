BEGIN;

TRUNCATE recipe_images, favorites, executions, recipe_materials, materials,
         recipe_tags, tags, recipes, categories, users
RESTART IDENTITY CASCADE;

INSERT INTO users (name, email, password_hash) VALUES
('Taisa Artesã', 'taisa@example.com', '$2b$12$fAU8yq8CdsHNizj63CeJUO.acoR3o6XZ5TMA9eIrBYw25LqxSydom'),
('Gabriel Crochê', 'gabriel@example.com', '$2b$12$fAU8yq8CdsHNizj63CeJUO.acoR3o6XZ5TMA9eIrBYw25LqxSydom');

INSERT INTO categories (user_id, name) VALUES
(1, 'Amigurumi'),
(1, 'Acessórios'),
(2, 'Decoração'),
(2, 'Amigurumi');

INSERT INTO recipes (title, description, difficulty, category_id, user_id) VALUES
('Amigurumi Urso Pelúcia', 'Um ursinho feito com fio de veludo e agulha 4,5 mm.', 'Intermediário', 1, 1),
('Cachecol de Lã Clássico', 'Cachecol simples para iniciantes usando ponto alto.', 'Iniciante', 2, 1),
('Manta de Sofá Boho', 'Manta texturizada com franjas e pontos variados.', 'Avançado', 3, 2);

INSERT INTO tags (user_id, name) VALUES
(1, 'presente'),
(1, 'iniciante'),
(1, 'inverno'),
(2, 'casa'),
(2, 'presente');

INSERT INTO recipe_tags (user_id, recipe_id, tag_id) VALUES
(1, 1, 1),
(1, 2, 2),
(1, 2, 3),
(2, 3, 4);

INSERT INTO materials (user_id, name) VALUES
(1, 'Fio de veludo'),
(1, 'Lã acrílica'),
(1, 'Agulha de crochê 4,5 mm'),
(1, 'Agulha de crochê 5 mm'),
(1, 'Tesoura'),
(2, 'Barbante de algodão'),
(2, 'Agulha de crochê 5 mm');

INSERT INTO recipe_materials (user_id, recipe_id, material_id, quantity, notes, position) VALUES
(1, 1, 1, 2, 'caramelo', 1),
(1, 1, 3, 1, NULL, 2),
(1, 1, 5, 1, NULL, 3),
(1, 2, 2, 3, 'azul', 1),
(1, 2, 4, 1, NULL, 2),
(2, 3, 6, 8, 'cru', 1),
(2, 3, 7, 1, NULL, 2);

INSERT INTO favorites (user_id, recipe_id) VALUES
(1, 2),
(2, 3);

COMMIT;
