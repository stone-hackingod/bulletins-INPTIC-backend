const { User } = require('../src/models');
const bcrypt = require('bcryptjs');

async function createRealAdmin() {
  try {
    console.log('🔧 Création d\'un compte admin réel...\n');

    // Admin principal (toi)
    const adminData = {
      email: 'stonecodeur@gmail.com',
      password: 'StoneTech2024!', // Change ce mot de passe !
      role: 'admin',
      firstName: 'Stone',
      lastName: 'Tech',
      active: true
    };

    // Vérifier si l'admin existe déjà
    const existingAdmin = await User.findOne({ where: { email: adminData.email } });
    if (existingAdmin) {
      console.log('⚠️ L\'admin stonecodeur@gmail.com existe déjà.');
      
      // Mettre à jour le mot de passe au cas où
      const hashedPassword = await bcrypt.hash(adminData.password, 10);
      await existingAdmin.update({ 
        password: hashedPassword,
        role: 'admin',
        active: true 
      });
      console.log('✅ Mot de passe de l\'admin mis à jour.');
    } else {
      // Créer le nouvel admin
      const hashedPassword = await bcrypt.hash(adminData.password, 10);
      await User.create({
        ...adminData,
        password: hashedPassword
      });
      console.log('✅ Admin principal créé avec succès !');
    }

    console.log('\n📋 Identifiants de connexion:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📧 Email: ${adminData.email}`);
    console.log(`🔑 Mot de passe: ${adminData.password}`);
    console.log(`👤 Rôle: ${adminData.role}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    console.log('\n⚠️ IMPORTANT:');
    console.log('1. Change ce mot de passe après la première connexion !');
    console.log('2. Ajoute ton email dans ADMIN_EMAILS dans le .env');
    console.log('3. Configure ta clé API Brevo');

    console.log('\n🔄 Autres admins existants:');
    const allAdmins = await User.findAll({ where: { role: 'admin' } });
    allAdmins.forEach(admin => {
      console.log(`• ${admin.email} (${admin.active ? '✅ Actif' : '❌ Inactif'})`);
    });

  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'admin:', error);
  } finally {
    process.exit(0);
  }
}

createRealAdmin();
