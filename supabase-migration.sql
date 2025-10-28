-- Migration pour ajouter les champs supplémentaires à la table products
-- Exécuter ce script dans l'éditeur SQL de Supabase

-- Ajouter les nouveaux champs à la table products
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS brand TEXT,
ADD COLUMN IF NOT EXISTS original_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS sale_duration TEXT,
ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS delivery_info TEXT,
ADD COLUMN IF NOT EXISTS product_url TEXT;

-- Ajouter des index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_original_price ON products(original_price);
CREATE INDEX IF NOT EXISTS idx_products_rating_count ON products(rating_count);

-- Mettre à jour les politiques RLS si nécessaire
-- (Les politiques existantes devraient s'appliquer automatiquement aux nouveaux champs)

-- Vérifier la structure de la table
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'products' 
ORDER BY ordinal_position;