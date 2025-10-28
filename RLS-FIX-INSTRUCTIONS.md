# 🚨 CORRECTION ERREUR RLS SUPABASE - Table Products

## **Problème Détecté**

Erreur `42501 new row violates row-level security policy` lors de l'insertion de produits.

## **Solution : Corriger les Politiques RLS**

---

## 📋 Instructions Étape par Étape

### 1. **Accéder à Supabase Dashboard**

- Allez sur [supabase.com](https://supabase.com)
- Connectez-vous à votre projet : `vhhhckbdcnoztezkaceh`

### 2. **🔴 ÉTAPE CRITIQUE : Corriger RLS (À FAIRE EN PREMIER)**

- Cliquez sur **"SQL Editor"** dans le menu gauche
- **EXÉCUTEZ IMMÉDIATEMENT** le script `supabase-rls-fix.sql`
- ⚠️ **Cette correction est OBLIGATOIRE avant tout import**

### 3. **Ajouter les Nouvelles Colonnes**

- Exécutez ensuite le script `supabase-migration.sql`

---

## 🔧 Correction RLS Rapide

Si vous voulez corriger immédiatement, exécutez cette commande dans l'éditeur SQL :

```sql
-- Solution rapide : Désactiver RLS pour la table products
ALTER TABLE products DISABLE ROW LEVEL SECURITY;
```

---

## 📊 Nouveaux Champs Après Migration

| Champ             | Type    | Description                          |
| ----------------- | ------- | ------------------------------------ |
| `brand`           | TEXT    | Marque du produit (HEAD, BABOLAT...) |
| `original_price`  | DECIMAL | Prix avant réduction                 |
| `discount_amount` | DECIMAL | Montant de la réduction              |
| `sale_duration`   | TEXT    | Durée de la promotion                |
| `rating_count`    | INTEGER | Nombre d'avis clients                |
| `delivery_info`   | TEXT    | Info livraison                       |
| `product_url`     | TEXT    | URL page produit                     |

---

## ✅ Vérification

Après correction, vérifiez :

```sql
-- RLS désactivé ?
SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'products';

-- Colonnes ajoutées ?
SELECT column_name FROM information_schema.columns WHERE table_name = 'products';
```

---

## 🚀 Ordre d'Exécution

1. **🔴 PRIORITÉ** : `supabase-rls-fix.sql`
2. **📦 MIGRATION** : `supabase-migration.sql`
3. **🧪 TEST** : Import JSON dans l'application

**L'erreur RLS sera résolue et l'import fonctionnera !** ✅
