-- Criação da base de dados para A2 SST

-- 1. Tabela EMPRESAS
CREATE TABLE IF NOT EXISTS empresas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    cnpj VARCHAR(20),
    responsavel VARCHAR(255),
    telefone VARCHAR(20),
    email VARCHAR(255),
    endereco TEXT,
    cidade VARCHAR(100),
    uf VARCHAR(2),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabela CONTRATOS
CREATE TABLE IF NOT EXISTS contratos (
    id SERIAL PRIMARY KEY,
    empresa_id INTEGER REFERENCES empresas(id) ON DELETE CASCADE,
    descricao VARCHAR(255) NOT NULL,
    valor_mensal DECIMAL(10, 2) NOT NULL,
    dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
    forma_pagamento VARCHAR(50),
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabela FATURAS
CREATE TABLE IF NOT EXISTS faturas (
    id SERIAL PRIMARY KEY,
    contrato_id INTEGER REFERENCES contratos(id) ON DELETE SET NULL,
    competencia DATE NOT NULL, -- Armazena o dia 1 do mês de competência
    valor DECIMAL(10, 2) NOT NULL,
    data_vencimento DATE NOT NULL,
    data_pagamento DATE,
    status VARCHAR(20) CHECK (status IN ('aberta', 'paga', 'atrasada', 'cancelada')) DEFAULT 'aberta',
    observacoes TEXT,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabela ALERTAS_COBRANCA
CREATE TABLE IF NOT EXISTS alertas_cobranca (
    id SERIAL PRIMARY KEY,
    fatura_id INTEGER REFERENCES faturas(id) ON DELETE CASCADE,
    tipo_alerta VARCHAR(50) NOT NULL, -- 'antes_vencimento', 'no_vencimento', 'atraso'
    enviado_via VARCHAR(50) DEFAULT 'sistema',
    enviado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para melhor performance
CREATE INDEX idx_empresas_nome ON empresas(nome);
CREATE INDEX idx_faturas_status ON faturas(status);
CREATE INDEX idx_faturas_vencimento ON faturas(data_vencimento);
