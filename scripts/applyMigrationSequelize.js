require('dotenv').config();
const { sequelize } = require('../src/config/database');

async function applyMigration() {
  try {
    await sequelize.authenticate();
    console.log('✅ Connexion à la base de données réussie');

    await sequelize.query(`
      ALTER TABLE semester_results 
      ADD COLUMN totalCreditsRequired INT DEFAULT 0 COMMENT 'Total des crédits requis pour le semestre' 
      AFTER totalCredits
    `);
    console.log('✅ Migration 005 appliquée avec succès : colonne totalCreditsRequired ajoutée');
  } catch (error) {
    if (error.original && error.original.code === 'ER_DUP_FIELDNAME') {
      console.log('ℹ️ La colonne totalCreditsRequired existe déjà');
    } else {
      console.error('❌ Erreur lors de la migration:', error.message);
      console.error('Détails:', error);
    }
  } finally {
    await sequelize.close();
  }
}

applyMigration();
