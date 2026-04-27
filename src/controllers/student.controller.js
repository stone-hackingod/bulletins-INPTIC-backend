const { Student, Group, User } = require('../models');
const bcrypt = require('bcryptjs');
const emailService = require('../services/emailService');
const ActivityService = require('../services/activityService');

// Récupérer tous les étudiants
const getAllStudents = async (req, res, next) => {
  try {
    const { groupId, academicYear } = req.query;
    const where = {};
    
    // Si academicYear est fourni, on filtre via les groupes de cette année
    let groupWhere = {};
    if (academicYear) groupWhere.academicYear = academicYear;
    
    const includeOptions = [{
      model: Group,
      where: Object.keys(groupWhere).length > 0 ? groupWhere : undefined,
      required: false
    }];
    
    // Si groupId spécifique est demandé
    if (groupId) {
      where.groupId = groupId;
    }
    
    const students = await Student.findAll({ 
      where,
      include: includeOptions
    });
    res.json({ success: true, data: students });
  } catch (error) {
    next(error);
  }
};

// Récupérer un étudiant par ID
const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findByPk(req.params.id, {
      include: [{ model: Group }]
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Étudiant non trouvé' });
    }
    res.json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

// Créer un étudiant
const createStudent = async (req, res, next) => {
  try {
    const { matricule, groupId, firstName, lastName, birthDate, birthPlace, bacType, originSchool } = req.body;
    
    // Vérifier que le groupe existe si groupId est fourni
    if (groupId) {
      const group = await Group.findByPk(groupId);
      if (!group) {
        return res.status(400).json({ success: false, message: 'Groupe non trouvé' });
      }
    }
    
    const existingStudent = await Student.findOne({ where: { matricule } });
    if (existingStudent) {
      return res.status(400).json({ success: false, message: 'Matricule déjà existant' });
    }
    
    const student = await Student.create({
      matricule,
      groupId,
      firstName,
      lastName,
      birthDate,
      birthPlace,
      bacType,
      originSchool
    });

    // Créer automatiquement un compte utilisateur pour l'étudiant
    const defaultPassword = matricule; // Mot de passe par défaut = matricule
    const hashedPassword = await bcrypt.hash(defaultPassword, 10);
    const email = `${matricule}@student.inptic.ga`;

    try {
      await User.create({
        email,
        password: hashedPassword,
        role: 'student',
        firstName,
        lastName,
        active: true
      });
      console.log(`✅ Compte utilisateur créé pour l'étudiant: ${email} / mot de passe: ${defaultPassword}`);
    } catch (userError) {
      console.log(`⚠️ Impossible de créer le compte utilisateur: ${userError.message}`);
    }
    
    // Récupérer l'étudiant avec son groupe pour la réponse
    const studentWithGroup = await Student.findByPk(student.id, {
      include: [{ model: Group }]
    });

    // Envoyer une notification email à l'admin (async, non bloquant)
    emailService.notifyNewStudent(studentWithGroup, req.user).catch(err => {
      console.error('Erreur notification email new student:', err);
    });

    // Logger l'activité de création d'étudiant
    ActivityService.logCreateStudent(studentWithGroup, req.user).catch(err => {
      console.error('Erreur logging activité create student:', err);
    });
    
    res.status(201).json({ 
      success: true, 
      data: studentWithGroup,
      message: `Étudiant créé. Compte utilisateur: ${email} / mot de passe: ${defaultPassword}`
    });
  } catch (error) {
    next(error);
  }
};

// Modifier un étudiant
const updateStudent = async (req, res, next) => {
  try {
    const student = await Student.findByPk(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Étudiant non trouvé' });
    }
    
    // Vérifier que le groupe existe si groupId est fourni
    if (req.body.groupId) {
      const group = await Group.findByPk(req.body.groupId);
      if (!group) {
        return res.status(400).json({ success: false, message: 'Groupe non trouvé' });
      }
    }
    
    await student.update(req.body);
    
    // Récupérer l'étudiant mis à jour avec son groupe
    const updatedStudent = await Student.findByPk(student.id, {
      include: [{ model: Group }]
    });
    
    res.json({ success: true, data: updatedStudent });
  } catch (error) {
    next(error);
  }
};

// Supprimer un étudiant
const deleteStudent = async (req, res, next) => {
  try {
    const student = await Student.findByPk(req.params.id, {
      include: [{ model: Group }]
    });
    if (!student) {
      return res.status(404).json({ success: false, message: 'Étudiant non trouvé' });
    }

    await student.destroy();

    // Envoyer une notification email à l'admin (async, non bloquant)
    emailService.notifyDeleteStudent(student, req.user).catch(err => {
      console.error('Erreur notification email delete student:', err);
    });

    res.json({ success: true, message: 'Étudiant supprimé' });
  } catch (error) {
    next(error);
  }
};

// Créer les comptes utilisateurs pour les étudiants existants sans compte
const createMissingStudentAccounts = async (req, res, next) => {
  try {
    // Récupérer tous les étudiants
    const students = await Student.findAll();
    const results = {
      created: [],
      skipped: [],
      errors: []
    };

    for (const student of students) {
      const email = `${student.matricule}@student.inptic.ga`;
      
      // Vérifier si le compte existe déjà
      const existingUser = await User.findOne({ where: { email } });
      
      if (existingUser) {
        results.skipped.push({ matricule: student.matricule, email, reason: 'Compte déjà existant' });
        continue;
      }

      try {
        // Créer le compte utilisateur
        const defaultPassword = student.matricule;
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        
        await User.create({
          email,
          password: hashedPassword,
          role: 'student',
          firstName: student.firstName,
          lastName: student.lastName,
          active: true
        });
        
        results.created.push({ matricule: student.matricule, email, password: defaultPassword });
      } catch (error) {
        results.errors.push({ matricule: student.matricule, email, error: error.message });
      }
    }

    res.json({
      success: true,
      message: `Comptes créés: ${results.created.length}, Skippés: ${results.skipped.length}, Erreurs: ${results.errors.length}`,
      data: results
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  createMissingStudentAccounts
};
