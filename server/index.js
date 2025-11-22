const express = require('express');
const cors = require('cors');
const pool = require('./db');
const cron = require('node-cron');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// --- ROTAS EMPRESAS ---
app.get('/empresas', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM empresas ORDER BY nome');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/empresas', async (req, res) => {
  const { nome, cnpj, responsavel, telefone, email, endereco, cidade, uf } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO empresas (nome, cnpj, responsavel, telefone, email, endereco, cidade, uf) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [nome, cnpj, responsavel, telefone, email, endereco, cidade, uf]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ROTAS CONTRATOS ---
app.get('/contratos', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, e.nome as empresa_nome 
      FROM contratos c 
      JOIN empresas e ON c.empresa_id = e.id 
      ORDER BY c.criado_em DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/contratos', async (req, res) => {
  const { empresa_id, descricao, valor_mensal, dia_vencimento, forma_pagamento } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO contratos (empresa_id, descricao, valor_mensal, dia_vencimento, forma_pagamento) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [empresa_id, descricao, valor_mensal, dia_vencimento, forma_pagamento]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ROTAS FATURAS ---
app.get('/faturas', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT f.*, c.descricao as contrato_descricao, e.nome as empresa_nome 
      FROM faturas f 
      JOIN contratos c ON f.contrato_id = c.id 
      JOIN empresas e ON c.empresa_id = e.id 
      ORDER BY f.data_vencimento ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/faturas/:id/pagar', async (req, res) => {
  const { id } = req.params;
  const { data_pagamento } = req.body;
  try {
    const result = await pool.query(
      "UPDATE faturas SET status = 'paga', data_pagamento = $1 WHERE id = $2 RETURNING *",
      [data_pagamento || new Date(), id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ROTINA DE ALERTAS (CRON) ---
// Executa todos os dias às 08:00
cron.schedule('0 8 * * *', async () => {
  console.log('A verificar faturas para gerar alertas...');
  const client = await pool.connect();
  try {
    // Lógica simplificada de alertas
    const hoje = new Date();
    
    // 1. Alerta de Vencimento Hoje
    const vencendoHoje = await client.query(
      "SELECT * FROM faturas WHERE data_vencimento = CURRENT_DATE AND status = 'aberta'"
    );
    
    for (const fatura of vencendoHoje.rows) {
      await client.query(
        "INSERT INTO alertas_cobranca (fatura_id, tipo_alerta) VALUES ($1, 'no_vencimento')",
        [fatura.id]
      );
      console.log(`Alerta gerado para fatura ${fatura.id} (Vence hoje)`);
    }
    
    // Outras regras (atraso, pré-vencimento) seriam implementadas aqui
  } catch (err) {
    console.error('Erro no cron job:', err);
  } finally {
    client.release();
  }
});

app.listen(PORT, () => {
  console.log(`Servidor a correr na porta ${PORT}`);
});
