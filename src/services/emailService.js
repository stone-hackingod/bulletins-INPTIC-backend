const axios = require('axios');

class EmailService {
  constructor() {
    this.apiKey = process.env.BREVO_API_KEY;
    // Supporter plusieurs admins (séparés par des virgules)
    this.adminEmails = this.parseAdminEmails(process.env.ADMIN_EMAILS || 'admin@inptic.ga');
    this.fromEmail = process.env.FROM_EMAIL || 'noreply@inptic.ga';
    this.fromName = process.env.FROM_NAME || 'Système Bulletins LP ASUR';
    
    this.baseURL = 'https://api.brevo.com/v3';
    
    // Système de batching pour les notes
    this.gradeBatch = [];
    this.gradeBatchSize = 5; // Envoyer après 5 notes
    this.batchTimeout = null;
    
    if (!this.apiKey) {
      console.warn('⚠️ BREVO_API_KEY non configuré - Les emails ne seront pas envoyés');
    }
    
    console.log(`📧 Service email initialisé - Admins: ${this.adminEmails.join(', ')}`);
    console.log(`📊 Batching des notes activé (envoi après ${this.gradeBatchSize} notes)`);
  }

  parseAdminEmails(emailsString) {
    return emailsString.split(',').map(email => email.trim()).filter(email => email);
  }

  async sendEmail(to, subject, htmlContent, textContent = null) {
    if (!this.apiKey) {
      console.log('📧 [MODE DÉMO] Email non envoyé (pas de clé API):', { to, subject });
      return { success: true, message: 'Mode démo - Email non envoyé' };
    }

    try {
      const payload = {
        sender: {
          name: this.fromName,
          email: this.fromEmail
        },
        to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
        subject,
        htmlContent,
        textContent: textContent || this.stripHtml(htmlContent)
      };

      const response = await axios.post(`${this.baseURL}/smtp/email`, payload, {
        headers: {
          'api-key': this.apiKey,
          'Content-Type': 'application/json'
        }
      });

      console.log('✅ Email envoyé avec succès:', { to, subject, messageId: response.data.messageId });
      return { success: true, messageId: response.data.messageId };

    } catch (error) {
      console.error('❌ Erreur envoi email:', error.response?.data || error.message);
      return { success: false, error: error.response?.data || error.message };
    }
  }

  // Notification pour nouvelle connexion
  async notifyNewLogin(user, ip = null) {
    const subject = `🔐 Nouvelle connexion - ${user.email}`;
    const htmlContent = this.getLoginTemplate(user, ip);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Notification pour nouvel étudiant
  async notifyNewStudent(student, creator) {
    const subject = `👨‍🎓 Nouvel étudiant ajouté - ${student.firstName} ${student.lastName}`;
    const htmlContent = this.getNewStudentTemplate(student, creator);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Notification pour suppression d'étudiant
  async notifyDeleteStudent(student, deleter) {
    const subject = `🗑️ Étudiant supprimé - ${student.firstName} ${student.lastName}`;
    const htmlContent = this.getDeleteStudentTemplate(student, deleter);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Notification pour suppression d'utilisateur
  async notifyDeleteUser(user, deleter) {
    const subject = `🗑️ Utilisateur supprimé - ${user.email}`;
    const htmlContent = this.getDeleteUserTemplate(user, deleter);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Notification pour nouvelle note (batching - envoi après 5 notes)
  async notifyNewGrade(grade, creator) {
    // Ajouter la note au batch
    this.gradeBatch.push({
      grade,
      creator,
      timestamp: new Date()
    });

    console.log(`� Note ajoutée au batch (${this.gradeBatch.length}/${this.gradeBatchSize})`);

    // Si le batch est plein, envoyer l'email
    if (this.gradeBatch.length >= this.gradeBatchSize) {
      await this.sendGradeBatch();
    } else {
      // Sinon, programmer un envoi après 5 minutes si pas d'autres notes
      if (this.batchTimeout) {
        clearTimeout(this.batchTimeout);
      }
      this.batchTimeout = setTimeout(() => {
        if (this.gradeBatch.length > 0) {
          this.sendGradeBatch();
        }
      }, 5 * 60 * 1000); // 5 minutes
    }
  }

  // Envoyer le batch de notes
  async sendGradeBatch() {
    if (this.gradeBatch.length === 0) return;

    const subject = `📝 Rapport de notes - ${this.gradeBatch.length} note(s) saisie(s)`;
    const htmlContent = this.getGradeBatchTemplate(this.gradeBatch);

    console.log(`📧 Envoi du batch de ${this.gradeBatch.length} notes aux admins`);

    await this.sendEmail(this.adminEmails, subject, htmlContent);

    // Vider le batch
    this.gradeBatch = [];
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = null;
    }
  }

  // Notification pour modification importante
  async notifyImportantChange(action, details, user) {
    const subject = `⚠️ Modification importante - ${action}`;
    const htmlContent = this.getImportantChangeTemplate(action, details, user);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Notification pour erreur système
  async notifySystemError(error, context = null) {
    const subject = `🚨 Erreur système - ${error.name || 'Erreur inconnue'}`;
    const htmlContent = this.getErrorTemplate(error, context);
    return this.sendEmail(this.adminEmails, subject, htmlContent);
  }

  // Templates HTML
  getNewLoginTemplate(user, ip) {
    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Nouvelle Connexion</h1>
        </div>
        <div style="padding: 32px; background: #ffffff;">
          <h2 style="color: #1a202c; margin: 0 0 24px 0; font-size: 18px; font-weight: 500;">Nouvelle connexion détectée</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568; width: 140px;">Email</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${user.email}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Nom</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${user.firstName} ${user.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Rôle</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
                <span style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 500; letter-spacing: 0.5px;">
                  ${user.role.toUpperCase()}
                </span>
              </td>
            </tr>
            ${ip ? `
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Adresse IP</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748; font-family: 'Courier New', monospace;">${ip}</td>
            </tr>
            ` : ''}
            <tr>
              <td style="padding: 12px 0; font-weight: 600; color: #4a5568;">Date & Heure</td>
              <td style="padding: 12px 0; color: #2d3748;">${new Date().toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
            </tr>
          </table>
        </div>
        <div style="padding: 24px 32px; background: #f7fafc; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #718096; margin: 0; font-size: 13px;">Système de Gestion des Bulletins LP ASUR</p>
        </div>
      </div>
    `;
  }

  getNewStudentTemplate(student, creator) {
    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Nouvel Étudiant</h1>
        </div>
        <div style="padding: 32px; background: #ffffff;">
          <h2 style="color: #1a202c; margin: 0 0 24px 0; font-size: 18px; font-weight: 500;">Un nouvel étudiant a été ajouté au système</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568; width: 140px;">Matricule</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748; font-family: 'Courier New', monospace;">${student.matricule}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Nom</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Prénom</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.firstName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Groupe</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.Group?.name || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Créé par</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${creator?.email || 'Système'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; font-weight: 600; color: #4a5568;">Date & Heure</td>
              <td style="padding: 12px 0; color: #2d3748;">${new Date().toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
            </tr>
          </table>
          <div style="margin-top: 24px; padding: 20px; background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%); border-left: 4px solid #10b981; border-radius: 6px;">
            <div style="color: #065f46; font-weight: 600; margin-bottom: 8px;">Informations de connexion</div>
            <div style="color: #047857; font-size: 14px; line-height: 1.6;">
              Email: <span style="font-family: 'Courier New', monospace;">${student.matricule}@student.inptic.ga</span><br>
              Mot de passe: <span style="font-family: 'Courier New', monospace;">${student.matricule}</span>
            </div>
          </div>
        </div>
        <div style="padding: 24px 32px; background: #f7fafc; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #718096; margin: 0; font-size: 13px;">Système de Gestion des Bulletins LP ASUR</p>
        </div>
      </div>
    `;
  }

  getNewGradeTemplate(grade, creator) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #7c3aed; color: white; padding: 20px; text-align: center;">
          <h1>📝 Nouvelle Note</h1>
        </div>
        <div style="padding: 20px; background: #f8fafc;">
          <h2 style="color: #7c3aed;">Une nouvelle note a été saisie</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Étudiant:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${grade.Student?.firstName} ${grade.Student?.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Matière:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${grade.Subject?.name || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Note:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">
                <span style="background: #7c3aed; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">
                  ${grade.value}/20
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Coefficient:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${grade.coefficient || 1}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Saisie par:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${creator?.email || 'Système'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Date:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${new Date().toLocaleString('fr-FR')}</td>
            </tr>
          </table>
        </div>
        <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 12px;">
          <p>Ce message a été généré automatiquement par le système de gestion des bulletins</p>
        </div>
      </div>
    `;
  }

  getImportantChangeTemplate(action, details, user) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #dc2626; color: white; padding: 20px; text-align: center;">
          <h1>⚠️ Modification Importante</h1>
        </div>
        <div style="padding: 20px; background: #f8fafc;">
          <h2 style="color: #dc2626;">${action}</h2>
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <pre style="margin: 0; white-space: pre-wrap; font-family: monospace; font-size: 12px;">${JSON.stringify(details, null, 2)}</pre>
          </div>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Effectué par:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${user?.email || 'Système'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Date:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${new Date().toLocaleString('fr-FR')}</td>
            </tr>
          </table>
        </div>
        <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 12px;">
          <p>Ce message a été généré automatiquement par le système de gestion des bulletins</p>
        </div>
      </div>
    `;
  }

  getErrorTemplate(error, context) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #dc2626; color: white; padding: 20px; text-align: center;">
          <h1>🚨 Erreur Système</h1>
        </div>
        <div style="padding: 20px; background: #f8fafc;">
          <h2 style="color: #dc2626;">Une erreur est survenue</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Type:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${error.name || 'Erreur'}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Message:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${error.message}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Date:</td>
              <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${new Date().toLocaleString('fr-FR')}</td>
            </tr>
          </table>
          ${context ? `
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>Contexte:</strong><br>
            <pre style="margin: 5px 0; white-space: pre-wrap; font-family: monospace; font-size: 12px;">${JSON.stringify(context, null, 2)}</pre>
          </div>
          ` : ''}
          ${error.stack ? `
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>Stack Trace:</strong><br>
            <pre style="margin: 5px 0; white-space: pre-wrap; font-family: monospace; font-size: 10px; max-height: 200px; overflow-y: auto;">${error.stack}</pre>
          </div>
          ` : ''}
        </div>
        <div style="padding: 20px; text-align: center; color: #6b7280; font-size: 12px;">
          <p>Ce message a été généré automatiquement par le système de gestion des bulletins</p>
        </div>
      </div>
    `;
  }

  getGradeBatchTemplate(batch) {
    const gradesHtml = batch.map(item => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 16px; border-bottom: 1px solid #e2e8f0;">
          <div style="font-weight: 600; color: #1a202c; margin-bottom: 4px;">${item.grade.Student?.firstName} ${item.grade.Student?.lastName}</div>
          <div style="color: #718096; font-size: 13px;">${item.grade.Subject?.name || 'N/A'}</div>
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e2e8f0; text-align: center;">
          <span style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white; padding: 8px 16px; border-radius: 20px; font-weight: 600; font-size: 14px;">
            ${item.grade.value}/20
          </span>
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #4a5568; font-weight: 500;">
          ${item.grade.coefficient || 1}
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #4a5568; font-size: 13px;">
          ${item.creator?.email || 'Système'}
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #718096; font-size: 13px;">
          ${new Date(item.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </td>
      </tr>
    `).join('');

    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 800px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Rapport de Notes</h1>
        </div>
        <div style="padding: 32px; background: #ffffff;">
          <h2 style="color: #1a202c; margin: 0 0 8px 0; font-size: 18px; font-weight: 500;">${batch.length} note(s) saisie(s) récemment</h2>
          <p style="color: #718096; margin: 0 0 24px 0; font-size: 14px; line-height: 1.6;">
            Ce rapport regroupe les notes saisies lors de la dernière session de travail.
          </p>
          <table style="width: 100%; border-collapse: collapse; background: white; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
            <thead>
              <tr style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color: white;">
                <th style="padding: 16px; text-align: left; font-weight: 600; font-size: 13px;">Étudiant / Matière</th>
                <th style="padding: 16px; text-align: center; font-weight: 600; font-size: 13px;">Note</th>
                <th style="padding: 16px; text-align: center; font-weight: 600; font-size: 13px;">Coeff</th>
                <th style="padding: 16px; text-align: center; font-weight: 600; font-size: 13px;">Saisie par</th>
                <th style="padding: 16px; text-align: center; font-weight: 600; font-size: 13px;">Heure</th>
              </tr>
            </thead>
            <tbody>
              ${gradesHtml}
            </tbody>
          </table>
          <div style="margin-top: 24px; padding: 20px; background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%); border-left: 4px solid #8b5cf6; border-radius: 6px;">
            <div style="color: #5b21b6; font-weight: 600; margin-bottom: 8px;">Système de regroupement</div>
            <div style="color: #6d28d9; font-size: 14px; line-height: 1.6;">
              Les notes sont regroupées pour éviter de surcharger votre boîte mail.<br>
              Vous recevrez un rapport après chaque 5 notes saisies ou après 5 minutes d'inactivité.
            </div>
          </div>
        </div>
        <div style="padding: 24px 32px; background: #f7fafc; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #718096; margin: 0; font-size: 13px;">Système de Gestion des Bulletins LP ASUR</p>
        </div>
      </div>
    `;
  }

  getDeleteStudentTemplate(student, deleter) {
    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Étudiant Supprimé</h1>
        </div>
        <div style="padding: 32px; background: #ffffff;">
          <h2 style="color: #1a202c; margin: 0 0 24px 0; font-size: 18px; font-weight: 500;">Un étudiant a été supprimé du système</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568; width: 140px;">Matricule</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748; font-family: 'Courier New', monospace;">${student.matricule}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Nom</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Prénom</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.firstName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Groupe</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${student.Group?.name || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Supprimé par</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${deleter?.email || 'Système'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; font-weight: 600; color: #4a5568;">Date & Heure</td>
              <td style="padding: 12px 0; color: #2d3748;">${new Date().toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
            </tr>
          </table>
          <div style="margin-top: 24px; padding: 20px; background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); border-left: 4px solid #ef4444; border-radius: 6px;">
            <div style="color: #991b1b; font-weight: 600; margin-bottom: 8px;">Action irréversible</div>
            <div style="color: #b91c1c; font-size: 14px; line-height: 1.6;">
              Les notes, bulletins et résultats associés ont également été supprimés.
            </div>
          </div>
        </div>
        <div style="padding: 24px 32px; background: #f7fafc; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #718096; margin: 0; font-size: 13px;">Système de Gestion des Bulletins LP ASUR</p>
        </div>
      </div>
    `;
  }

  getDeleteUserTemplate(user, deleter) {
    return `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); padding: 32px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 600; letter-spacing: -0.5px;">Utilisateur Supprimé</h1>
        </div>
        <div style="padding: 32px; background: #ffffff;">
          <h2 style="color: #1a202c; margin: 0 0 24px 0; font-size: 18px; font-weight: 500;">Un utilisateur a été supprimé du système</h2>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568; width: 140px;">Email</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${user.email}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Nom complet</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${user.firstName} ${user.lastName}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Rôle</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0;">
                <span style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 500; letter-spacing: 0.5px;">
                  ${user.role.toUpperCase()}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #4a5568;">Supprimé par</td>
              <td style="padding: 12px 0; border-bottom: 1px solid #e2e8f0; color: #2d3748;">${deleter?.email || 'Système'}</td>
            </tr>
            <tr>
              <td style="padding: 12px 0; font-weight: 600; color: #4a5568;">Date & Heure</td>
              <td style="padding: 12px 0; color: #2d3748;">${new Date().toLocaleString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
            </tr>
          </table>
          <div style="margin-top: 24px; padding: 20px; background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); border-left: 4px solid #ef4444; border-radius: 6px;">
            <div style="color: #991b1b; font-weight: 600; margin-bottom: 8px;">Action irréversible</div>
            <div style="color: #b91c1c; font-size: 14px; line-height: 1.6;">
              L'utilisateur ne peut plus se connecter au système.
            </div>
          </div>
        </div>
        <div style="padding: 24px 32px; background: #f7fafc; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #718096; margin: 0; font-size: 13px;">Système de Gestion des Bulletins LP ASUR</p>
        </div>
      </div>
    `;
  }

  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '');
  }
}

module.exports = new EmailService();
