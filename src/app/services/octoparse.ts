import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

// Interface pour les données scrapées depuis Octoparse
export interface OctoparseScrapedData {
  [key: string]: any; // Structure flexible selon vos colonnes de scraping
}

// Interface pour la réponse de l'API Octoparse
export interface OctoparseApiResponse {
  error: number;
  data: {
    offset: number;
    total: number;
    restTotal: number;
    dataList: OctoparseScrapedData[];
  };
}

// Interface pour un produit scrapé (adaptez selon vos colonnes)
export interface ScrapedProduct {
  name?: string;
  title?: string;
  price?: string | number;
  description?: string;
  image?: string;
  imageUrl?: string;
  url?: string;
  category?: string;
  rating?: string | number;
  availability?: string;
  [key: string]: any; // Pour d'autres colonnes personnalisées
}

// Interface pour les informations de tâche
export interface OctoparseTaskInfo {
  taskId: string;
  taskName: string;
  status: string;
  dataNum: number;
  lastRunTime: string;
}

@Injectable({
  providedIn: 'root'
})
export class OctoparseService {
  private baseUrl = environment.octoparse.apiUrl;
  private apiKey = environment.octoparse.apiKey;
  private taskId = environment.octoparse.taskId;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      'Authorization': `bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    });
  }

  // Récupérer les données scrapées
  getScrapedData(offset: number = 0, size: number = 100): Observable<OctoparseApiResponse> {
    const url = `${this.baseUrl}/api/alldata/GetDataOfTaskByOffset`;
    const params = {
      taskId: this.taskId,
      offset: offset,
      size: size
    };

    return this.http.post<OctoparseApiResponse>(url, params, { headers: this.getHeaders() })
      .pipe(
        catchError(error => {
          console.error('Erreur lors de la récupération des données Octoparse:', error);
          throw error;
        })
      );
  }

  // Récupérer toutes les données disponibles
  async getAllScrapedData(): Promise<ScrapedProduct[]> {
    try {
      const response = await this.getScrapedData(0, 1000).toPromise();
      if (response && response.error === 0) {
        return this.transformDataToProducts(response.data.dataList);
      }
      return [];
    } catch (error) {
      console.error('Erreur lors de la récupération de toutes les données:', error);
      return [];
    }
  }

  // Transformer les données brutes en format produit
  private transformDataToProducts(rawData: OctoparseScrapedData[]): ScrapedProduct[] {
    return rawData.map(item => this.mapToProduct(item));
  }

  // Mapper un élément de données brutes vers un produit
  private mapToProduct(data: OctoparseScrapedData): ScrapedProduct {
    // Adaptez cette fonction selon la structure de vos données scrapées
    return {
      name: data['name'] || data['title'] || data['productName'] || '',
      price: this.parsePrice(data['price'] || data['cost'] || data['amount'] || '0'),
      description: data['description'] || data['desc'] || data['details'] || '',
      image: data['image'] || data['imageUrl'] || data['photo'] || '',
      url: data['url'] || data['link'] || data['productUrl'] || '',
      category: data['category'] || data['type'] || 'Général',
      rating: this.parseRating(data['rating'] || data['stars'] || data['score'] || '0'),
      availability: data['availability'] || data['stock'] || data['inStock'] || 'unknown',
      // Conserver toutes les données originales
      ...data
    };
  }

  // Parser le prix depuis une chaîne
  private parsePrice(priceStr: string | number): number {
    if (typeof priceStr === 'number') return priceStr;
    if (!priceStr) return 0;
    
    // Enlever les symboles de devise et espaces
    const cleanPrice = priceStr.toString().replace(/[€$£¥,\s]/g, '');
    const price = parseFloat(cleanPrice);
    return isNaN(price) ? 0 : price;
  }

  // Parser la note depuis une chaîne
  private parseRating(ratingStr: string | number): number {
    if (typeof ratingStr === 'number') return ratingStr;
    if (!ratingStr) return 0;
    
    const rating = parseFloat(ratingStr.toString());
    return isNaN(rating) ? 0 : Math.min(rating, 5); // Limiter à 5
  }

  // Récupérer les informations de la tâche
  getTaskInfo(): Observable<OctoparseTaskInfo> {
    const url = `${this.baseUrl}/api/task/getTaskList`;
    
    return this.http.post<any>(url, {}, { headers: this.getHeaders() })
      .pipe(
        map(response => {
          if (response && response.error === 0 && response.data) {
            const task = response.data.find((t: any) => t.taskId === this.taskId);
            if (task) {
              return {
                taskId: task.taskId,
                taskName: task.taskName,
                status: task.status,
                dataNum: task.dataNum,
                lastRunTime: task.lastRunTime
              };
            }
          }
          throw new Error('Tâche non trouvée');
        }),
        catchError(error => {
          console.error('Erreur lors de la récupération des infos de tâche:', error);
          throw error;
        })
      );
  }

  // Démarrer une tâche de scraping
  startScraping(): Observable<any> {
    const url = `${this.baseUrl}/api/task/startTask`;
    const params = { taskId: this.taskId };

    return this.http.post(url, params, { headers: this.getHeaders() })
      .pipe(
        catchError(error => {
          console.error('Erreur lors du démarrage du scraping:', error);
          throw error;
        })
      );
  }

  // Arrêter une tâche de scraping
  stopScraping(): Observable<any> {
    const url = `${this.baseUrl}/api/task/stopTask`;
    const params = { taskId: this.taskId };

    return this.http.post(url, params, { headers: this.getHeaders() })
      .pipe(
        catchError(error => {
          console.error('Erreur lors de l\'arrêt du scraping:', error);
          throw error;
        })
      );
  }

  // Exporter les données vers Supabase (optionnel)
  async exportToSupabase(supabaseService: any): Promise<boolean> {
    try {
      const scrapedProducts = await this.getAllScrapedData();
      
      for (const product of scrapedProducts) {
        // Convertir en format Supabase
        const supabaseProduct = {
          name: product.name || 'Produit sans nom',
          description: product.description || '',
          price: product.price || 0,
          image: product.image || '',
          rating: product.rating || 0,
          category: product.category || 'Général',
          in_stock: this.determineStock(product.availability || product['availability'])
        };

        await supabaseService.addProduct(supabaseProduct);
      }

      return true;
    } catch (error) {
      console.error('Erreur lors de l\'export vers Supabase:', error);
      return false;
    }
  }

  // Déterminer le statut du stock
  private determineStock(availability?: string): boolean {
    if (!availability) return true;
    
    const available = availability.toLowerCase();
    return !available.includes('out') && 
           !available.includes('rupture') && 
           !available.includes('épuisé') && 
           !available.includes('unavailable');
  }

  // Vérifier si le service est configuré
  isConfigured(): boolean {
    return !!(this.apiKey && this.apiKey !== 'YOUR_OCTOPARSE_API_KEY' && 
              this.taskId && this.taskId !== 'YOUR_TASK_ID');
  }
}
