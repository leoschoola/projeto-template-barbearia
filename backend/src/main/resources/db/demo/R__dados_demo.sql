-- Dados de demonstração. Só roda no profile dev (spring.flyway.locations inclui db/demo).
-- Migração "repeatable": cada INSERT só acontece se o registro ainda não existir.
-- Senha das contas demo: senha123 (hash BCrypt, custo 10).

INSERT INTO users (nome, email, senha, telefone, role)
SELECT 'Cliente Demo', 'cliente@fahcortes.com',
       '$2a$10$f2gP7Eam9Fb.uzqUaerhbez6YFwR1lVmwz8DohBDw3Jn3MwZm.0He', '(11) 98888-7777', 'USER'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'cliente@fahcortes.com');

INSERT INTO users (nome, email, senha, telefone, role)
SELECT 'Rafael Souza', 'barbeiro@fahcortes.com',
       '$2a$10$f2gP7Eam9Fb.uzqUaerhbez6YFwR1lVmwz8DohBDw3Jn3MwZm.0He', '(11) 97777-6666', 'BARBEIRO'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'barbeiro@fahcortes.com');

-- Barbeiros (o primeiro é vinculado à conta de barbeiro demo)
INSERT INTO barbeiros (nome, especialidade, experiencia, ativo, usuario_id)
SELECT 'Rafael Souza', 'Degradê e navalhado', '8 anos de experiência', TRUE,
       (SELECT id FROM users WHERE email = 'barbeiro@fahcortes.com')
WHERE NOT EXISTS (SELECT 1 FROM barbeiros WHERE nome = 'Rafael Souza');

INSERT INTO barbeiros (nome, especialidade, experiencia, ativo)
SELECT 'Lucas Ferreira', 'Barba e bigode', '5 anos de experiência', TRUE
WHERE NOT EXISTS (SELECT 1 FROM barbeiros WHERE nome = 'Lucas Ferreira');

INSERT INTO barbeiros (nome, especialidade, experiencia, ativo)
SELECT 'Mateus Oliveira', 'Cortes clássicos', '10 anos de experiência', TRUE
WHERE NOT EXISTS (SELECT 1 FROM barbeiros WHERE nome = 'Mateus Oliveira');

INSERT INTO barbeiros (nome, especialidade, experiencia, ativo)
SELECT 'Gabriel Santos', 'Platinado e coloração', '4 anos de experiência', TRUE
WHERE NOT EXISTS (SELECT 1 FROM barbeiros WHERE nome = 'Gabriel Santos');

-- Serviços
INSERT INTO servicos (descricao, tempo, valor) SELECT 'Corte de cabelo', 40, 45.00
WHERE NOT EXISTS (SELECT 1 FROM servicos WHERE descricao = 'Corte de cabelo');
INSERT INTO servicos (descricao, tempo, valor) SELECT 'Barba completa', 30, 35.00
WHERE NOT EXISTS (SELECT 1 FROM servicos WHERE descricao = 'Barba completa');
INSERT INTO servicos (descricao, tempo, valor) SELECT 'Corte + barba', 60, 70.00
WHERE NOT EXISTS (SELECT 1 FROM servicos WHERE descricao = 'Corte + barba');
INSERT INTO servicos (descricao, tempo, valor) SELECT 'Sobrancelha', 15, 15.00
WHERE NOT EXISTS (SELECT 1 FROM servicos WHERE descricao = 'Sobrancelha');
INSERT INTO servicos (descricao, tempo, valor) SELECT 'Platinado', 120, 150.00
WHERE NOT EXISTS (SELECT 1 FROM servicos WHERE descricao = 'Platinado');

-- Planos
INSERT INTO planos (nome, subtitulo, preco, icone) SELECT 'Bronze', 'Para quem corta todo mês', 79.90, 'fa-bolt'
WHERE NOT EXISTS (SELECT 1 FROM planos WHERE nome = 'Bronze');
INSERT INTO planos (nome, subtitulo, preco, icone) SELECT 'Prata', 'Cabelo e barba sempre em dia', 129.90, 'fa-star'
WHERE NOT EXISTS (SELECT 1 FROM planos WHERE nome = 'Prata');
INSERT INTO planos (nome, subtitulo, preco, icone) SELECT 'Ouro', 'A experiência completa', 199.90, 'fa-crown'
WHERE NOT EXISTS (SELECT 1 FROM planos WHERE nome = 'Ouro');

INSERT INTO plano_beneficios (plano_id, ordem, beneficio)
SELECT p.id, b.ordem, b.beneficio
FROM planos p
JOIN (
    SELECT 'Bronze' AS plano, 0 AS ordem, '2 cortes por mês' AS beneficio
    UNION ALL SELECT 'Bronze', 1, 'Agendamento prioritário'
    UNION ALL SELECT 'Prata', 0, 'Cortes ilimitados'
    UNION ALL SELECT 'Prata', 1, '2 barbas por mês'
    UNION ALL SELECT 'Prata', 2, '10% de desconto em produtos'
    UNION ALL SELECT 'Ouro', 0, 'Cortes e barbas ilimitados'
    UNION ALL SELECT 'Ouro', 1, 'Sobrancelha inclusa'
    UNION ALL SELECT 'Ouro', 2, '20% de desconto em produtos'
    UNION ALL SELECT 'Ouro', 3, 'Bebida cortesia'
) b ON b.plano = p.nome
WHERE NOT EXISTS (SELECT 1 FROM plano_beneficios pb WHERE pb.plano_id = p.id AND pb.ordem = b.ordem);

-- Produtos
INSERT INTO produtos (nome, descricao, preco, estoque) SELECT 'Pomada modeladora', 'Efeito matte, fixação forte', 39.90, 25
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'Pomada modeladora');
INSERT INTO produtos (nome, descricao, preco, estoque) SELECT 'Óleo para barba', 'Hidrata e perfuma', 34.90, 30
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'Óleo para barba');
INSERT INTO produtos (nome, descricao, preco, estoque) SELECT 'Shampoo antiqueda', '250 ml', 44.90, 15
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'Shampoo antiqueda');
INSERT INTO produtos (nome, descricao, preco, estoque) SELECT 'Balm pós-barba', 'Acalma a pele', 29.90, 20
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'Balm pós-barba');

-- Unidades
INSERT INTO unidades (nome, endereco, telefone, horario_funcionamento)
SELECT 'Unidade Centro', 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP', '(11) 3333-1000', 'Seg a Sáb, 9h às 20h'
WHERE NOT EXISTS (SELECT 1 FROM unidades WHERE nome = 'Unidade Centro');
INSERT INTO unidades (nome, endereco, telefone, horario_funcionamento)
SELECT 'Unidade Pinheiros', 'Rua dos Pinheiros, 500 - Pinheiros, São Paulo - SP', '(11) 3333-2000', 'Seg a Sáb, 10h às 21h'
WHERE NOT EXISTS (SELECT 1 FROM unidades WHERE nome = 'Unidade Pinheiros');
