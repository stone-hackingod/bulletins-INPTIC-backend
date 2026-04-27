# Service de Notifications par Email - Brevo

## 🎯 Objectif

Ce système envoie automatiquement des emails à l'administrateur pour chaque activité importante sur le système de gestion des bulletins.

## 🔧 Configuration

### 1. Créer un compte Brevo (Sendinblue)

1. Va sur [https://www.brevo.com](https://www.brevo.com)
2. Crée un compte gratuit (300 emails/jour)
3. Vérifie ton email et ton numéro de téléphone

### 2. Obtenir la clé API

1. Connecte-toi à Brevo
2. Va dans **SMTP & API** → **Clés API**
3. Clique sur **"Générer une nouvelle clé"**
4. Nomme-la "Système Bulletins LP ASUR"
5. Copie la clé (commence par `xkeysib-...`)

### 3. Configurer le domaine d'envoi

1. Va dans **"Paramètres"** → **"Envoyer des emails"**
2. Ajoute ton domaine : `inptic.ga`
3. Configure les enregistrements DNS (SPF, DKIM, DMARC)
4. Attends la validation (peut prendre quelques heures)

### 4. Mettre à jour le fichier `.env`

```bash
# Copie le fichier d'exemple
cp .env.example .env

# Édite le fichier .env
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
ADMIN_EMAIL=admin@inptic.ga
FROM_EMAIL=noreply@inptic.ga
FROM_NAME=Système Bulletins LP ASUR
```

## 📧 Types de notifications

### 1. 🔐 Connexions
- **Déclencheur**: Chaque connexion utilisateur réussie
- **Contenu**: Email, nom, rôle, IP, date/heure
- **Design**: Bleu avec icône de cadenas

### 2. 👨‍🎓 Nouveaux étudiants
- **Déclencheur**: Création d'un nouvel étudiant
- **Contenu**: Matricule, nom, groupe, créateur, identifiants du compte
- **Design**: Vert avec icône d'étudiant

### 3. 📝 Nouvelles notes
- **Déclencheur**: Saisie ou modification d'une note
- **Contenu**: Étudiant, matière, note, coefficient, saisie par
- **Design**: Violet avec icône de note

### 4. ⚠️ Modifications importantes
- **Déclencheur**: Actions sensibles (suppression, modification de rôles, etc.)
- **Contenu**: Type d'action, détails, utilisateur, date
- **Design**: Rouge avec icône d'avertissement

### 5. 🚨 Erreurs système
- **Déclencheur**: Erreurs critiques dans l'application
- **Contenu**: Type d'erreur, message, contexte, stack trace
- **Design**: Rouge avec icône d'alerte

## 🛠️ Ajouter de nouvelles notifications

### Étape 1: Créer la méthode dans `emailService.js`

```javascript
async notifyCustomAction(data, user) {
  const subject = "🔔 Action personnalisée";
  const htmlContent = this.getCustomTemplate(data, user);
  return this.sendEmail(this.adminEmail, subject, htmlContent);
}
```

### Étape 2: Créer le template HTML

```javascript
getCustomTemplate(data, user) {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: #3b82f6; color: white; padding: 20px; text-align: center;">
        <h1>🔔 Action Personnalisée</h1>
      </div>
      <div style="padding: 20px; background: #f8fafc;">
        <!-- Ton contenu ici -->
      </div>
    </div>
  `;
}
```

### Étape 3: Appeler la notification dans un contrôleur

```javascript
const emailService = require('../services/emailService');

// Dans ta fonction
emailService.notifyCustomAction(data, req.user).catch(err => {
  console.error('Erreur notification email:', err);
});
```

## 📊 Monitoring

### Logs dans la console

```
✅ Email envoyé avec succès: { to: "admin@inptic.ga", subject: "Nouvelle connexion", messageId: "abc123" }
❌ Erreur envoi email: { code: "invalid_api_key", message: "API key invalid" }
📧 [MODE DÉMO] Email non envoyé (pas de clé API): { to: "admin@inptic.ga", subject: "Nouvelle connexion" }
```

### Limites Brevo (Plan Gratuit)

- **300 emails par jour**
- **Pas plus de 2 emails/seconde par destinataire**
- **Taille maximale**: 25MB par email

## 🔍 Débogage

### Mode démo (sans clé API)
Si `BREVO_API_KEY` n'est pas configuré, les emails s'affichent dans la console sans être envoyés.

### Erreurs communes

1. **Clé API invalide**: Vérifie que la clé commence par `xkeysib-`
2. **Domaine non validé**: Configure les enregistrements DNS
3. **Limite atteinte**: Attends le lendemain ou upgrade ton plan
4. **Email bloqué**: Vérifie le contenu du template (pas de spam)

## 🚀 Déploiement

### Variables d'environnement sur Vercel/Render

```bash
BREVO_API_KEY=xkeysib-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
ADMIN_EMAIL=admin@inptic.ga
FROM_EMAIL=noreply@inptic.ga
FROM_NAME=Système Bulletins LP ASUR
```

### Sécurité

- **Jamais** commiter la clé API dans Git
- Utiliser des variables d'environnement
- Limiter les permissions de la clé API (SMTP uniquement)

## 📈 Améliorations possibles

1. **Templates dynamiques**: Utiliser Handlebars ou EJS
2. **Emails groupés**: Envoyer un résumé quotidien
3. **Notifications SMS**: Via Brevo SMS API
4. **Dashboard**: Interface pour gérer les notifications
5. **Filtres**: Configurer quelles notifications envoyer

---

## 🎨 Exemples d'emails reçus

### Email de connexion
```
🔐 Nouvelle Connexion

Un utilisateur vient de se connecter

Email:      teacher@inptic.ga
Nom:        Jean Dupont
Rôle:       TEACHER
IP:         192.168.1.100
Date:       26/04/2026 17:30:45
```

### Email de nouvel étudiant
```
👨‍🎓 Nouvel Étudiant

Un nouvel étudiant a été ajouté au système

Matricule:   DARB1
Nom:        NKOMA KOUMBA
Prénom:     Dorian
Groupe:     LP ASUR 2024
Ajouté par: admin@inptic.ga
Date:       26/04/2026 17:30:45

💡 Info: Un compte utilisateur a été automatiquement créé.
Email: DARB1@student.inptic.ga
Mot de passe: DARB1
```
