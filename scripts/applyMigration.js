require('dotenv').config();
const mysql = require('mysql2/promise');

async function applyMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '123456',
    database: process.env.DB_NAME || 'gestion_bulletins'
  });

  try {
    await connection.execute(`
      ALTER TABLE semester_results 
      ADD COLUMN totalCreditsRequired INT DEFAULT 0 COMMENT 'Total des crédits requis pour le semestre' 
      AFTER totalCredits
    `);
    console.log('✅ Migration appliquée avec succès : colonne totalCreditsRequired ajoutée');
  } catch (error) {
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('ℹ️ La colonne totalCreditsRequired existe déjà');
    } else {
      console.error('❌ Erreur lors de la migration:', error.message);
    }
  } finally {
    await connection.end();
  }
}

applyMigration();
