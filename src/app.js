const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const authRoutes = require('./routes/auth.routes');
const studentRoutes = require('./routes/student.routes');
const groupRoutes = require('./routes/group.routes');
const gradeRoutes = require('./routes/grade.routes');
const bulletinRoutes = require('./routes/bulletin.routes');
const importExportRoutes = require('./routes/importExport.routes');
const absenceRoutes = require('./routes/absence.routes');
const statsRoutes = require('./routes/stats.routes');
const semesterRoutes = require('./routes/semester.routes');
const ueRoutes = require('./routes/ue.routes');
const subjectRoutes = require('./routes/subject.routes');
const studentGradesRoutes = require('./routes/studentGrades.routes');
const groupUERoutes = require('./routes/groupUE.routes');
const teacherGroupRoutes = require('./routes/teacherGroup.routes');
const activityRoutes = require('./routes/activity.routes');

const errorMiddleware = require('./middlewares/error.middleware');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
// teacherGroupRoutes AVANT groupRoutes pour éviter que /:id capture /my/groups
app.use('/api', teacherGroupRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/bulletins', bulletinRoutes);
app.use('/api/import-export', importExportRoutes);
app.use('/api/absences', absenceRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/semesters', semesterRoutes);
app.use('/api/ues', ueRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/student', studentGradesRoutes);
app.use('/api', groupUERoutes);
app.use('/api/activities', activityRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'API Bulletins ASUR opérationnelle' });
});

// Gestion d'erreurs
app.use(errorMiddleware);

module.exports = app;
