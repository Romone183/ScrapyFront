import { Injectable } from '@angular/core';
import { SupabaseService, Product } from './supabase';

// Interface pour les résultats d'import
export interface ImportResult {
  success: boolean;
  totalItems: number;
  importedItems: number;
  errors: ImportError[];
  message: string;
}

// Interface pour les erreurs d'import
export interface ImportError {
  row: number;
  data: any;
  error: string;
}

// Interface pour les données JSON d'Octoparse
export interface OctoparseJsonData {
  [key: string]: any;
}

// Interface pour les statistiques d'import
export interface ImportStats {
  totalRows: number;
  validRows: number;
  duplicates: number;
  errors: number;
  categories: { [key: string]: number };
}

@Injectable({
  providedIn: 'root'
})
export class JsonImportService {

  constructor(private supabaseService: SupabaseService) {}

  // Lire un fichier JSON
  async readJsonFile(file: File): Promise<OctoparseJsonData[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          const jsonData = JSON.parse(text);
          
          // Vérifier si c'est un tableau
          if (Array.isArray(jsonData)) {
            resolve(jsonData);
          } else if (jsonData.data && Array.isArray(jsonData.data)) {
            // Format Octoparse avec wrapper { data: [...] }
            resolve(jsonData.data);
          } else {
            reject(new Error('Le fichier JSON doit contenir un tableau de données'));
          }
        } catch (error) {
          reject(new Error('Fichier JSON invalide: ' + error));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('Erreur lors de la lecture du fichier'));
      };
      
      reader.readAsText(file, 'UTF-8');
    });
  }

  // Analyser et valider les données JSON
  analyzeJsonData(data: OctoparseJsonData[]): ImportStats {
    const stats: ImportStats = {
      totalRows: data.length,
      validRows: 0,
      duplicates: 0,
      errors: 0,
      categories: {}
    };

    const seenNames = new Set<string>();

    for (const row of data) {
      const product = this.mapJsonToProduct(row);
      
      if (product.name) {
        if (seenNames.has(product.name.toLowerCase())) {
          stats.duplicates++;
        } else {
          seenNames.add(product.name.toLowerCase());
          stats.validRows++;
          
          const category = product.category || 'Non catégorisé';
          stats.categories[category] = (stats.categories[category] || 0) + 1;
        }
      } else {
        stats.errors++;
      }
    }

    return stats;
  }

  // Mapper les données JSON vers le format Product
  private mapJsonToProduct(data: OctoparseJsonData): Partial<Product> {
    const baseProduct: Partial<Product> = {
      name: this.extractDecathlonName(data),
       description: data['Description'] || this.extractField(data, ['description', 'desc', 'details']),
      price: this.parseDecathlonPrice(data['Prix_actuel'] || data['price'] || '0'),
      image: data['Image_URL'] || this.extractField(data, ['image', 'imageUrl', 'photo', 'img', 'picture']),
      category: this.extractDecathlonCategory(data),
      rating: this.calculateRating(data),
      in_stock: this.parseStock(this.extractField(data, ['availability', 'stock', 'inStock', 'disponible', 'disponibilité'])),
      // Nouveaux champs pour les données Decathlon
      brand: data['Marque'] || this.extractField(data, ['brand', 'marque']),
      original_price: this.parseDecathlonPrice(data['Prix_initial'] || ''),
      discount_amount: this.parseDecathlonDiscount(data['Baisse_du_prix'] || ''),
      sale_duration: data['Durée_de_vente'] || '',
      rating_count: this.parseDecathlonRating(data['Commentaire'] || ''),
      delivery_info: data['Livraison'] || '',
      product_url: data['URL_de_la_page_détaillée'] || this.extractField(data, ['url', 'link'])
    };

    return baseProduct;
  }

  // Construire une description enrichie avec les métadonnées Decathlon
  private buildEnrichedDescription(data: OctoparseJsonData): string {
    let description = data['Description'] || '';
    const metaData: string[] = [];

    // Ajouter les informations supplémentaires
    if (data['Marque']) {
      metaData.push(`Marque: ${data['Marque']}`);
    }

    if (data['Prix_initial'] && data['Prix_initial'] !== data['Prix_actuel']) {
      metaData.push(`Prix initial: ${data['Prix_initial']}`);
    }

    if (data['Baisse_du_prix']) {
      metaData.push(`Réduction: ${data['Baisse_du_prix']}`);
    }

    if (data['Durée_de_vente']) {
      metaData.push(`Promotion: ${data['Durée_de_vente']}`);
    }

    if (data['Livraison']) {
      metaData.push(`Livraison: ${data['Livraison']}`);
    }

    if (data['Commentaire']) {
      metaData.push(`Avis: ${data['Commentaire']}`);
    }

    // Combiner description et métadonnées
    if (metaData.length > 0) {
      description += (description ? '\n\n' : '') + metaData.join(' | ');
    }

    return description;
  }

  // Calculer une note basée sur les avis clients
  private calculateRating(data: OctoparseJsonData): number {
    const ratingCount = this.parseDecathlonRating(data['Commentaire'] || '');
    
    // Estimation basique : plus il y a d'avis, meilleure est probablement la note
    if (ratingCount === 0) return 0;
    if (ratingCount < 10) return 3.5;
    if (ratingCount < 50) return 4.0;
    if (ratingCount < 100) return 4.2;
    return 4.5;
  }

  // Extraire le nom du produit Decathlon
  private extractDecathlonName(data: OctoparseJsonData): string {
    let name = data['Description'] || data['name'] || data['title'] || '';
    
    // Si le nom est vide mais qu'on a une marque, créer un nom générique
    if (!name.trim() && data['Marque']) {
      name = `Produit ${data['Marque']}`;
    }
    
    return name.trim() || 'Produit sans nom';
  }

  // Parser le prix Decathlon (format: "119,99€")
  private parseDecathlonPrice(priceStr: string): number {
    if (!priceStr || priceStr.trim() === '') return 0;
    
    // Enlever les symboles et remplacer la virgule par un point
    const cleanPrice = priceStr.replace(/[€$£¥\s]/g, '').replace(',', '.');
    const price = parseFloat(cleanPrice);
    return isNaN(price) ? 0 : price;
  }

  // Parser la réduction Decathlon (format: "-65,00€")
  private parseDecathlonDiscount(discountStr: string): number {
    if (!discountStr || discountStr.trim() === '') return 0;
    
    // Extraire le montant de la réduction
    const match = discountStr.match(/-?(\d+(?:,\d+)?)/);
    if (match) {
      return parseFloat(match[1].replace(',', '.'));
    }
    return 0;
  }

  // Parser les commentaires Decathlon (format: "(83)")
  private parseDecathlonRating(commentStr: string): number {
    if (!commentStr || commentStr.trim() === '') return 0;
    
    // Extraire le nombre de commentaires
    const match = commentStr.match(/\((\d+)\)/);
    if (match) {
      return parseInt(match[1], 10);
    }
    return 0;
  }

  // Extraire la catégorie à partir de la description
  private extractDecathlonCategory(data: OctoparseJsonData): string {
    if (data['category']) return data['category'];
    
    const description = data['Description'] || '';
    const brand = data['Marque'] || '';
    
    // Définir des catégories basées sur les mots-clés
    const categoryKeywords = {
      'Tennis': ['raquette', 'tennis', 'balle', 'cordage'],
      'Vêtements': ['polo', 'tshirt', 't-shirt', 'short', 'pantalon', 'veste'],
      'Chaussures': ['chaussure', 'basket', 'running', 'foot'],
      'Fitness': ['haltère', 'musculation', 'fitness', 'yoga'],
      'Vélo': ['vélo', 'vtt', 'cyclisme', 'casque'],
      'Natation': ['maillot', 'natation', 'piscine', 'lunettes'],
      'Football': ['ballon', 'football', 'crampon', 'goal']
    };
    
    const text = (description + ' ' + brand).toLowerCase();
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return category;
      }
    }
    
    return 'Sport'; // Catégorie par défaut
  }

  // Extraire un champ avec plusieurs noms possibles
  private extractField(data: OctoparseJsonData, fieldNames: string[]): string {
    for (const fieldName of fieldNames) {
      if (data[fieldName] !== undefined && data[fieldName] !== null && data[fieldName] !== '') {
        return String(data[fieldName]).trim();
      }
    }
    return '';
  }

  // Parser le prix
  private parsePrice(priceStr: string): number {
    if (!priceStr) return 0;
    
    // Enlever les symboles de devise et espaces
    const cleanPrice = priceStr.replace(/[€$£¥,\s]/g, '');
    const price = parseFloat(cleanPrice);
    return isNaN(price) ? 0 : price;
  }

  // Parser la note
  private parseRating(ratingStr: string): number {
    if (!ratingStr) return 0;
    
    const rating = parseFloat(ratingStr);
    return isNaN(rating) ? 0 : Math.min(Math.max(rating, 0), 5);
  }

  // Parser la disponibilité
  private parseStock(stockStr: string): boolean {
    if (!stockStr) return true;
    
    const stock = stockStr.toLowerCase();
    return !stock.includes('out') && 
           !stock.includes('rupture') && 
           !stock.includes('épuisé') && 
           !stock.includes('unavailable') &&
           !stock.includes('indisponible');
  }

  // Importer les données vers Supabase
  async importToSupabase(
    data: OctoparseJsonData[], 
    options: { skipDuplicates?: boolean; batchSize?: number } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: true,
      totalItems: data.length,
      importedItems: 0,
      errors: [],
      message: ''
    };

    const { skipDuplicates = true, batchSize = 50 } = options;

    try {
      // Obtenir les produits existants pour éviter les doublons
      let existingProducts: Product[] = [];
      if (skipDuplicates) {
        existingProducts = await this.supabaseService.getProducts();
      }

      const existingNames = new Set(
        existingProducts.map(p => p.name.toLowerCase())
      );

      // Traiter par lots
      for (let i = 0; i < data.length; i += batchSize) {
        const batch = data.slice(i, i + batchSize);
        
        for (let j = 0; j < batch.length; j++) {
          const rowIndex = i + j + 1;
          const item = batch[j];
          
          try {
            const product = this.mapJsonToProduct(item);
            
            // Validation de base
            if (!product.name) {
              result.errors.push({
                row: rowIndex,
                data: item,
                error: 'Nom du produit manquant'
              });
              continue;
            }

            // Vérifier les doublons
            if (skipDuplicates && existingNames.has(product.name.toLowerCase())) {
              result.errors.push({
                row: rowIndex,
                data: item,
                error: 'Produit déjà existant (doublon ignoré)'
              });
              continue;
            }

            // Créer le produit dans Supabase avec tous les champs
            const newProduct = await this.supabaseService.addProduct({
              name: product.name!,
              description: product.description || '',
              price: product.price || 0,
              image: product.image || '',
              rating: product.rating || 0,
              category: product.category || 'Général',
              in_stock: product.in_stock !== undefined ? product.in_stock : true,
              // Nouveaux champs Decathlon
              brand: product.brand || '',
              original_price: product.original_price || undefined,
              discount_amount: product.discount_amount || undefined,
              sale_duration: product.sale_duration || '',
              rating_count: product.rating_count || 0,
              delivery_info: product.delivery_info || '',
              product_url: product.product_url || ''
            });

            result.importedItems++;
            
            // Ajouter aux noms existants pour éviter les doublons dans le même import
            if (skipDuplicates) {
              existingNames.add(product.name.toLowerCase());
            }

          } catch (error) {
            result.errors.push({
              row: rowIndex,
              data: item,
              error: `Erreur lors de l'insertion: ${error}`
            });
          }
        }

        // Pause entre les lots pour éviter la surcharge
        if (i + batchSize < data.length) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      // Résumé final
      if (result.errors.length > 0) {
        result.success = result.importedItems > 0;
        result.message = `Import terminé: ${result.importedItems}/${result.totalItems} produits importés, ${result.errors.length} erreurs`;
      } else {
        result.message = `Import réussi: ${result.importedItems} produits importés`;
      }

    } catch (error) {
      result.success = false;
      result.message = `Erreur critique lors de l'import: ${error}`;
    }

    return result;
  }

  // Prévisualiser les données avant import
  previewData(data: OctoparseJsonData[], maxItems: number = 5): Partial<Product>[] {
    return data
      .slice(0, maxItems)
      .map(item => this.mapJsonToProduct(item));
  }

  // Valider le format de fichier
  validateFile(file: File): { valid: boolean; error?: string } {
    // Vérifier l'extension
    if (!file.name.toLowerCase().endsWith('.json')) {
      return { valid: false, error: 'Le fichier doit avoir l\'extension .json' };
    }

    // Vérifier la taille (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return { valid: false, error: 'Le fichier ne doit pas dépasser 10 MB' };
    }

    return { valid: true };
  }

  // Détecter les colonnes disponibles dans les données
  detectColumns(data: OctoparseJsonData[]): string[] {
    const columns = new Set<string>();
    
    data.slice(0, Math.min(10, data.length)).forEach(item => {
      Object.keys(item).forEach(key => columns.add(key));
    });

    return Array.from(columns).sort();
  }

  // Formater la taille de fichier
  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}
