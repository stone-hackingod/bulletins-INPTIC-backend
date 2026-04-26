const express = require('express');
const router = express.Router();
const groupController = require('../controllers/group.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const roleMiddleware = require('../middlewares/role.middleware');

// Routes accessibles à admin, secrétariat et enseignants (lecture seule)
router.get('/', authMiddleware, roleMiddleware(['admin', 'secretariat', 'teacher']), groupController.getAllGroups);
router.get('/academic-years', authMiddleware, roleMiddleware(['admin', 'secretariat', 'teacher']), groupController.getAcademicYears);
router.get('/:id', authMiddleware, roleMiddleware(['admin', 'secretariat']), groupController.getGroupById);

// Routes réservées à l'admin (modification)
router.post('/', authMiddleware, roleMiddleware('admin'), groupController.createGroup);
router.put('/:id', authMiddleware, roleMiddleware('admin'), groupController.updateGroup);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), groupController.deleteGroup);

module.exports = router;
