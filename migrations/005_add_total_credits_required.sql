-- Migration 005: Ajouter la colonne totalCreditsRequired à la table semester_results
-- Cette colonne stocke le total des crédits requis pour le semestre
-- totalCredits continue de stocker les crédits acquis par l'étudiant

ALTER TABLE semester_results 
ADD COLUMN totalCreditsRequired INT DEFAULT 0 COMMENT 'Total des crédits requis pour le semestre' 
AFTER totalCredits;
