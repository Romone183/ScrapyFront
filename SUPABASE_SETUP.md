# Configuration Supabase pour ScrapyFront

Ce guide vous explique comment configurer Supabase pour gérer les produits de votre application.

## 1. Création du projet Supabase

1. Allez sur [supabase.com](https://supabase.com)
2. Créez un compte ou connectez-vous
3. Créez un nouveau projet
4. Notez l'URL et la clé API anonyme de votre projet

## 2. Configuration de l'environnement

Remplacez les valeurs dans les fichiers d'environnement :

### `src/environments/environment.ts`

```typescript
export const environment = {
  production: false,
  supabase: {
    url: "https://your-project-ref.supabase.co",
    key: "your-anon-public-key",
  },
};
```

### `src/environments/environment.prod.ts`

```typescript
export const environment = {
  production: true,
  supabase: {
    url: "https://your-project-ref.supabase.co",
    key: "your-anon-public-key",
  },
};
```

## 3. Création de la table des produits

Exécutez cette requête SQL dans l'éditeur SQL de Supabase :

```sql
-- Créer la table products
CREATE TABLE public.products (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    image TEXT,
    rating DECIMAL(2,1) DEFAULT 0,
    category TEXT,
    in_stock BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ajouter des données de démonstration
INSERT INTO public.products (name, description, price, image, rating, category, in_stock) VALUES
('Smartphone Galaxy S24', 'Dernier smartphone Samsung avec appareil photo haute résolution', 899.99, 'https://via.placeholder.com/300x300?text=Galaxy+S24', 4.5, 'Électronique', true),
('MacBook Pro 14"', 'Ordinateur portable Apple avec puce M3', 2199.99, 'https://via.placeholder.com/300x300?text=MacBook+Pro', 4.8, 'Électronique', true),
('AirPods Pro', 'Écouteurs sans fil avec réduction de bruit active', 279.99, 'https://via.placeholder.com/300x300?text=AirPods+Pro', 4.6, 'Audio', true),
('Nike Air Max 270', 'Chaussures de sport confortables et stylées', 149.99, 'https://via.placeholder.com/300x300?text=Nike+Air+Max', 4.3, 'Vêtements', false),
('PlayStation 5', 'Console de jeu dernière génération', 499.99, 'https://via.placeholder.com/300x300?text=PlayStation+5', 4.7, 'Gaming', true),
('iPad Air', 'Tablette Apple avec écran Liquid Retina', 649.99, 'https://via.placeholder.com/300x300?text=iPad+Air', 4.4, 'Électronique', true);

-- Activer RLS (Row Level Security)
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre la lecture publique
CREATE POLICY "Allow public read access" ON public.products
    FOR SELECT USING (true);

-- Optionnel : Politique pour permettre l'insertion (pour l'administration)
CREATE POLICY "Allow authenticated insert" ON public.products
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Optionnel : Politique pour permettre la mise à jour (pour l'administration)
CREATE POLICY "Allow authenticated update" ON public.products
    FOR UPDATE USING (auth.role() = 'authenticated');
```

## 4. Fonctionnalités disponibles

### Service SupabaseService

Le service offre les méthodes suivantes :

- `getProducts()` : Récupère tous les produits
- `getProductById(id)` : Récupère un produit par son ID
- `searchProducts(searchTerm)` : Recherche des produits par nom, description ou catégorie
- `getProductsByCategory(category)` : Filtre par catégorie
- `addProduct(product)` : Ajoute un nouveau produit (admin)
- `updateProduct(id, updates)` : Met à jour un produit (admin)
- `deleteProduct(id)` : Supprime un produit (admin)

### Fallback automatique

Si Supabase n'est pas disponible ou mal configuré, l'application utilise automatiquement des données de démonstration locales.

## 5. Structure de la base de données

### Table `products`

| Colonne     | Type          | Description                        |
| ----------- | ------------- | ---------------------------------- |
| id          | BIGSERIAL     | Identifiant unique auto-incrémenté |
| name        | TEXT          | Nom du produit                     |
| description | TEXT          | Description du produit             |
| price       | DECIMAL(10,2) | Prix du produit                    |
| image       | TEXT          | URL de l'image du produit          |
| rating      | DECIMAL(2,1)  | Note du produit (0-5)              |
| category    | TEXT          | Catégorie du produit               |
| in_stock    | BOOLEAN       | Disponibilité en stock             |
| created_at  | TIMESTAMP     | Date de création                   |
| updated_at  | TIMESTAMP     | Date de dernière modification      |

## 6. Sécurité

- Row Level Security (RLS) est activé
- Lecture publique autorisée pour les produits
- Écriture réservée aux utilisateurs authentifiés (optionnel)
- Clé API anonyme sécurisée pour les lectures publiques

## 7. Extensions possibles

### Gestion des catégories

```sql
CREATE TABLE public.categories (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);
```

### Gestion du stock

```sql
ALTER TABLE public.products ADD COLUMN stock_quantity INTEGER DEFAULT 0;
```

### Images multiples

```sql
CREATE TABLE public.product_images (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT REFERENCES public.products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);
```
