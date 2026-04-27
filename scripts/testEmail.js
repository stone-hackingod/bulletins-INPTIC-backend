require('dotenv').config();
const emailService = require('../src/services/emailService');

async function testEmail() {
  console.log('🧪 Test d\'envoi d\'email...\n');

  try {
    // Test 1: Email de connexion
    console.log('📧 Test 1: Email de connexion');
    const testUser = {
      id: 1,
      email: 'test@inptic.ga',
      firstName: 'Test',
      lastName: 'User',
      role: 'admin'
    };
    
    await emailService.notifyNewLogin(testUser, '192.168.1.1');
    console.log('✅ Email de connexion envoyé\n');

    // Test 2: Email de création d'étudiant
    console.log('📧 Test 2: Email de création d\'étudiant');
    const testStudent = {
      id: 1,
      matricule: 'TEST001',
      firstName: 'Jean',
      lastName: 'Dupont',
      Group: { name: 'LP ASUR' }
    };
    
    const testCreator = {
      email: 'admin@inptic.ga',
      firstName: 'Admin',
      lastName: 'System'
    };
    
    await emailService.notifyNewStudent(testStudent, testCreator);
    console.log('✅ Email de création d\'étudiant envoyé\n');

    // Test 3: Email de note (batching)
    console.log('📧 Test 3: Email de note (batching)');
    const testGrade = {
      id: 1,
      value: 15,
      coefficient: 1,
      type: 'CC',
      Student: {
        firstName: 'Jean',
        lastName: 'Dupont'
      },
      Subject: {
        name: 'Développement Web'
      }
    };
    
    await emailService.notifyNewGrade(testGrade, testCreator);
    console.log('✅ Note ajoutée au batch\n');

    // Attendre un peu puis envoyer le batch
    console.log('⏳ Attente de 2 secondes avant envoi du batch...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    await emailService.sendGradeBatch();
    console.log('✅ Batch de notes envoyé\n');

    console.log('🎉 Tous les tests d\'email sont terminés !');
    console.log('📬 Vérifie ta boîte mail : stonecodeur@gmail.com et admin@inptic.ga');
    
  } catch (error) {
    console.error('❌ Erreur lors du test d\'email:', error);
  } finally {
    process.exit(0);
  }
}

testEmail();
