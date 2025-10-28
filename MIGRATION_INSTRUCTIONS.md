# Migration de la Table Products - Supabase

## 📋 Instructions pour Mettre à Jour la Table

### 1. **Accéder à Supabase Dashboard**

- Allez sur [supabase.com](https://supabase.com)
- Connectez-vous à votre projet : `vhhhckbdcnoztezkaceh`

### 2. **Exécuter la Migration SQL**

- Cliquez sur **"SQL Editor"** dans le menu gauche
- Copiez et exécutez le contenu du fichier `supabase-migration.sql`

### 3. **Nouveaux Champs Ajoutés**

- `brand` (TEXT) - Marque du produit
- `original_price` (DECIMAL) - Prix initial avant réduction
- `discount_amount` (DECIMAL) - Montant de la réduction
- `sale_duration` (TEXT) - Durée de la promotion
- `rating_count` (INTEGER) - Nombre d'avis clients
- `delivery_info` (TEXT) - Informations de livraison
- `product_url` (TEXT) - URL vers la page produit

### 4. **Vérification**

Après exécution, vérifiez que les colonnes ont été ajoutées :

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'products';
```

### 5. **Test d'Import**

Une fois la migration terminée, retournez dans l'application et testez l'import JSON.

## ⚠️ Important

- La migration est **non-destructive** (ajoute seulement des colonnes)
- Les données existantes sont **préservées**
- Les politiques RLS existantes s'appliquent automatiquement

## 🚀 Après Migration

Votre table `products` supportera maintenant toutes les données Decathlon enrichies !
