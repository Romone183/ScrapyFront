# Intégration Octoparse pour ScrapyFront

Ce guide vous explique comment configurer et utiliser Octoparse pour scraper des données de produits.

## 1. Configuration d'Octoparse

### Prérequis

- Compte Octoparse avec accès API
- Tâche de scraping créée et configurée
- API Key et Task ID disponibles

### Configuration dans l'application

1. **Mettre à jour les variables d'environnement** :

```typescript
// src/environments/environment.ts
export const environment = {
  production: false,
  supabase: {
    /* ... */
  },
  octoparse: {
    apiUrl: "https://dataapi.octoparse.com",
    apiKey: "VOTRE_CLE_API_OCTOPARSE",
    taskId: "VOTRE_ID_TACHE",
  },
};
```

2. **Obtenir les clés d'API** :
   - Connectez-vous à votre compte Octoparse
   - Allez dans "Settings" > "API Access"
   - Copiez votre API Key
   - Trouvez l'ID de votre tâche dans la liste des tâches

## 2. Structure des données scrapées

### Format attendu

L'application s'adapte automatiquement aux colonnes de votre scraping, mais reconnaît ces noms standards :

| Colonne recommandée | Alternatives           | Description          |
| ------------------- | ---------------------- | -------------------- |
| `name`              | `title`, `productName` | Nom du produit       |
| `price`             | `cost`, `amount`       | Prix du produit      |
| `description`       | `desc`, `details`      | Description          |
| `image`             | `imageUrl`, `photo`    | URL de l'image       |
| `category`          | `type`                 | Catégorie            |
| `rating`            | `stars`, `score`       | Note (0-5)           |
| `availability`      | `stock`, `inStock`     | Disponibilité        |
| `url`               | `link`, `productUrl`   | Lien vers le produit |

### Exemple de données scrapées

```json
[
  {
    "name": "iPhone 15 Pro",
    "price": "1199.99",
    "description": "Smartphone Apple dernière génération",
    "image": "https://example.com/iphone15.jpg",
    "category": "Électronique",
    "rating": "4.8",
    "availability": "in stock",
    "url": "https://store.apple.com/iphone-15-pro"
  }
]
```

## 3. Fonctionnalités disponibles

### Service OctoparseService

#### Méthodes principales :

- `getScrapedData(offset, size)` : Récupère les données par pagination
- `getAllScrapedData()` : Récupère toutes les données disponibles
- `getTaskInfo()` : Informations sur la tâche de scraping
- `startScraping()` : Démarre une session de scraping
- `stopScraping()` : Arrête le scraping en cours
- `exportToSupabase()` : Exporte vers la base de données

#### Gestion des erreurs :

- Fallback automatique vers Supabase si Octoparse échoue
- Données de démonstration si aucune source n'est disponible
- Logs détaillés pour le debugging

### Page d'administration

Accessible via `/admin`, elle permet de :

- ✅ Voir le statut de la tâche de scraping
- ✅ Démarrer/arrêter le scraping manuellement
- ✅ Visualiser les données scrapées
- ✅ Exporter vers Supabase
- ✅ Rafraîchir les données

## 4. Workflow de données

### Priorité de chargement

1. **Octoparse** (si configuré et disponible)
2. **Supabase** (fallback)
3. **Données de démonstration** (dernier recours)

### Transformation automatique

Les données Octoparse sont automatiquement transformées au format interne :

- Parsing intelligent des prix (suppression des symboles)
- Normalisation des notes (0-5)
- Détection du stock ("out of stock" → false)
- Génération d'IDs temporaires

## 5. Configuration de tâche Octoparse

### Recommandations pour le scraping :

1. **Colonnes essentielles** :

   - Nom/titre du produit
   - Prix (format numérique si possible)
   - Image (URL complète)
   - Disponibilité

2. **Paramètres de tâche** :

   - **Type** : Web Scraping
   - **Fréquence** : Selon vos besoins
   - **Pagination** : Activée si nécessaire
   - **Timeout** : 30-60 secondes

3. **Gestion des erreurs** :
   - Retry automatique activé
   - Skip en cas d'erreur sur un élément
   - Logs détaillés

### Exemple de configuration XPath :

```xpath
// Nom du produit
//h1[@class='product-title'] | //h2[@class='item-name']

// Prix
//span[@class='price'] | //div[@class='cost']

// Image
//img[@class='product-image']/@src

// Description
//div[@class='description'] | //p[@class='details']
```

## 6. API Endpoints utilisés

### Octoparse Data API :

- `POST /api/alldata/GetDataOfTaskByOffset` - Récupération des données
- `POST /api/task/getTaskList` - Liste des tâches
- `POST /api/task/startTask` - Démarrer une tâche
- `POST /api/task/stopTask` - Arrêter une tâche

### Headers requis :

```javascript
{
  'Authorization': 'bearer YOUR_API_KEY',
  'Content-Type': 'application/json'
}
```

## 7. Monitoring et debugging

### Logs disponibles :

- Console du navigateur pour les erreurs
- Statut de la tâche en temps réel
- Nombre de données récupérées

### Indicateurs de santé :

- ✅ Configuration OK : API Key et Task ID valides
- ⚠️ Configuration manquante : Variables d'environnement
- ❌ Erreur API : Problème de connexion ou d'authentification

## 8. Limites et considérations

### Limitations API Octoparse :

- Limite de requêtes par minute selon votre plan
- Taille maximale des données par requête
- Délai entre les exécutions de tâches

### Recommandations :

- ⚡ Utilisez la pagination pour les gros volumes
- 🔄 Planifiez les exécutions selon vos besoins
- 💾 Sauvegardez en base pour éviter les re-scraping
- 🛡️ Respectez les robots.txt et politiques des sites

## 9. Dépannage

### Problèmes courants :

1. **"Configuration manquante"**

   - Vérifiez vos variables d'environnement
   - Assurez-vous que l'API Key est valide

2. **"Aucune donnée"**

   - Vérifiez que votre tâche a des résultats
   - Lancez manuellement la tâche depuis Octoparse

3. **"Erreur API"**

   - Vérifiez votre connexion internet
   - Contrôlez les limites de votre plan Octoparse

4. **"Format de données incorrect"**
   - Adaptez le mapping dans `mapToProduct()`
   - Vérifiez les noms de colonnes

### Support :

- 📚 Documentation Octoparse API
- 🐛 Issues GitHub du projet
- 💬 Support technique Octoparse
