/**
 * Script pour exécuter la migration 005: Ajouter totalCreditsRequired à semester_results
 * Exécution: node scripts/runMigration005.js
 */

const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

async function runMigration() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'gestion_bulletins'
  });

  try {
    console.log('Connexion à la base de données...');
    
    // Vérifier si la colonne existe déjà
    const [columns] = await connection.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'gestion_bulletins'}' 
      AND TABLE_NAME = 'semester_results' 
      AND COLUMN_NAME = 'totalCreditsRequired'
    `);

    if (columns.length > 0) {
      console.log('✅ La colonne totalCreditsRequired existe déjà dans semester_results');
    } else {
      console.log('Ajout de la colonne totalCreditsRequired...');
      await connection.query(`
        ALTER TABLE semester_results 
        ADD COLUMN totalCreditsRequired INT DEFAULT 0 COMMENT 'Total des crédits requis pour le semestre' 
        AFTER totalCredits
      `);
      console.log('✅ Colonne totalCreditsRequired ajoutée avec succès à semester_results');
    }

  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution de la migration:', error.message);
    if (error.code === 'ER_DUP_FIELDNAME') {
      console.log('✅ La colonne existe déjà (erreur ignorée)');
    } else {
      throw error;
    }
  } finally {
    await connection.end();
    console.log('Connexion fermée.');
  }
}

runMigration()
  .then(() => {
    console.log('Migration terminée avec succès!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Échec de la migration:', err);
    process.exit(1);
  });