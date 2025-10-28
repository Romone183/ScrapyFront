-- Script pour corriger les politiques RLS (Row Level Security) Supabase
-- Exécuter ce script dans l'éditeur SQL de Supabase Dashboard

-- 1. Vérifier l'état actuel de RLS sur la table products
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'products';

-- 2. Voir les politiques existantes
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'products';

-- 3. Désactiver temporairement RLS pour permettre l'insertion
-- (Option 1: Désactiver complètement RLS - moins sécurisé mais plus simple)
ALTER TABLE products DISABLE ROW LEVEL SECURITY;

-- OU Option 2: Créer des politiques permissives pour l'insertion
-- (Recommandé pour la production)

-- Réactiver RLS d'abord si elle était désactivée
-- ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Créer une politique pour permettre les insertions publiques
-- CREATE POLICY "Enable insert for all users" ON products
--   FOR INSERT 
--   WITH CHECK (true);

-- Créer une politique pour permettre la lecture publique
-- CREATE POLICY "Enable read for all users" ON products
--   FOR SELECT 
--   USING (true);

-- Créer une politique pour permettre les mises à jour publiques
-- CREATE POLICY "Enable update for all users" ON products
--   FOR UPDATE 
--   USING (true)
--   WITH CHECK (true);

-- Créer une politique pour permettre les suppressions publiques
-- CREATE POLICY "Enable delete for all users" ON products
--   FOR DELETE 
--   USING (true);

-- 4. Vérifier que les politiques ont été appliquées
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'products';

-- 5. Test d'insertion simple pour vérifier
-- INSERT INTO products (name, description, price, image, rating, category, in_stock)
-- VALUES ('Test Product', 'Description test', 10.99, '', 4.5, 'Test', true);

-- 6. Supprimer le produit de test
-- DELETE FROM products WHERE name = 'Test Product';

-- Note: Pour une sécurité maximale en production, créez des politiques
-- spécifiques basées sur l'authentification utilisateur plutôt que 
-- des politiques ouvertes à tous.