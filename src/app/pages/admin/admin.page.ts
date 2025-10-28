import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { 
  IonContent, 
  IonHeader, 
  IonTitle, 
  IonToolbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonSpinner,
  IonToast,
  IonGrid,
  IonRow,
  IonCol,
  IonProgressBar,
  IonCheckbox
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { 
  refresh, 
  download, 
  play, 
  stop, 
  sync, 
  checkmark, 
  alert, 
  informationCircle,
  arrowBack,
  cloudUpload,
  document,
  eye,
  trashBin, analytics, list } from 'ionicons/icons';
import { OctoparseService, OctoparseTaskInfo, ScrapedProduct } from '../../services/octoparse';
import { SupabaseService } from '../../services/supabase';
import { JsonImportService, ImportResult, ImportStats } from '../../services/json-import';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.page.html',
  styleUrls: ['./admin.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    IonHeader, 
    IonTitle, 
    IonToolbar,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonSpinner,
    IonToast,
    IonGrid,
    IonRow,
    IonCol,
    IonProgressBar,
    IonCheckbox,
    RouterModule,
    CommonModule, 
    FormsModule
  ]
})
export class AdminPage implements OnInit {
  taskInfo: OctoparseTaskInfo | null = null;
  scrapedData: ScrapedProduct[] = [];
  loading = false;
  scraping = false;
  exporting = false;
  isToastOpen = false;
  toastMessage = '';
  toastColor = 'success';

  // Variables pour l'import JSON
  selectedFile: File | null = null;
  importStats: ImportStats | null = null;
  importResult: ImportResult | null = null;
  importing = false;
  previewData: any[] = [];
  showPreview = false;
  skipDuplicates = true;

  constructor(
    private octoparseService: OctoparseService,
    private supabaseService: SupabaseService,
    private jsonImportService: JsonImportService
  ) {
    addIcons({arrowBack,refresh,alert,informationCircle,play,stop,sync,cloudUpload,analytics,document,trashBin,eye,list,download,checkmark});
  }

  ngOnInit() {
    this.loadTaskInfo();
    this.loadScrapedData();
    this.testSupabaseRLS();
  }

  // Test des permissions RLS au démarrage
  async testSupabaseRLS() {
    try {
      console.log('🔍 Test des permissions RLS Supabase...');
      const rlsTest = await this.supabaseService.testRLSPermissions();
      
      if (rlsTest.canInsert) {
        console.log('✅ Permissions RLS OK - L\'import peut fonctionner');
      } else {
        console.error('❌ Erreur RLS détectée:', rlsTest.error);
        this.showToast(
          '⚠️ Problème de permissions Supabase détecté. Consultez RLS-FIX-INSTRUCTIONS.md', 
          'warning'
        );
      }
    } catch (error) {
      console.error('❌ Erreur lors du test RLS:', error);
    }
  }

  // Charger les informations de la tâche
  async loadTaskInfo() {
    if (!this.octoparseService.isConfigured()) {
      this.showToast('Octoparse n\'est pas configuré', 'warning');
      return;
    }

    try {
      this.loading = true;
      const taskInfo = await this.octoparseService.getTaskInfo().toPromise();
      this.taskInfo = taskInfo || null;
    } catch (error) {
      console.error('Erreur lors du chargement des infos de tâche:', error);
      this.showToast('Erreur lors du chargement des informations', 'danger');
      this.taskInfo = null;
    } finally {
      this.loading = false;
    }
  }

  // Charger les données scrapées
  async loadScrapedData() {
    if (!this.octoparseService.isConfigured()) return;

    try {
      this.loading = true;
      this.scrapedData = await this.octoparseService.getAllScrapedData();
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
      this.showToast('Erreur lors du chargement des données', 'danger');
    } finally {
      this.loading = false;
    }
  }

  // Démarrer le scraping
  async startScraping() {
    if (!this.octoparseService.isConfigured()) {
      this.showToast('Octoparse n\'est pas configuré', 'warning');
      return;
    }

    try {
      this.scraping = true;
      await this.octoparseService.startScraping().toPromise();
      this.showToast('Scraping démarré avec succès', 'success');
      
      // Recharger les infos après 2 secondes
      setTimeout(() => {
        this.loadTaskInfo();
      }, 2000);
    } catch (error) {
      console.error('Erreur lors du démarrage du scraping:', error);
      this.showToast('Erreur lors du démarrage', 'danger');
    } finally {
      this.scraping = false;
    }
  }

  // Arrêter le scraping
  async stopScraping() {
    if (!this.octoparseService.isConfigured()) return;

    try {
      this.scraping = true;
      await this.octoparseService.stopScraping().toPromise();
      this.showToast('Scraping arrêté', 'success');
      this.loadTaskInfo();
    } catch (error) {
      console.error('Erreur lors de l\'arrêt du scraping:', error);
      this.showToast('Erreur lors de l\'arrêt', 'danger');
    } finally {
      this.scraping = false;
    }
  }

  // Rafraîchir les données
  async refreshData() {
    await Promise.all([
      this.loadTaskInfo(),
      this.loadScrapedData()
    ]);
    this.showToast('Données rafraîchies', 'success');
  }

  // Exporter vers Supabase
  async exportToSupabase() {
    try {
      this.exporting = true;
      const success = await this.octoparseService.exportToSupabase(this.supabaseService);
      
      if (success) {
        this.showToast('Export vers Supabase réussi', 'success');
      } else {
        this.showToast('Erreur lors de l\'export', 'danger');
      }
    } catch (error) {
      console.error('Erreur lors de l\'export:', error);
      this.showToast('Erreur lors de l\'export', 'danger');
    } finally {
      this.exporting = false;
    }
  }

  // Obtenir la couleur du badge selon le statut
  getStatusColor(status: string): string {
    switch (status?.toLowerCase()) {
      case 'running':
      case 'en cours':
        return 'primary';
      case 'completed':
      case 'terminé':
        return 'success';
      case 'stopped':
      case 'arrêté':
        return 'warning';
      case 'error':
      case 'erreur':
        return 'danger';
      default:
        return 'medium';
    }
  }

  // Obtenir le texte du statut en français
  getStatusText(status: string): string {
    switch (status?.toLowerCase()) {
      case 'running':
        return 'En cours';
      case 'completed':
        return 'Terminé';
      case 'stopped':
        return 'Arrêté';
      case 'error':
        return 'Erreur';
      case 'waiting':
        return 'En attente';
      default:
        return status || 'Inconnu';
    }
  }

  // Vérifier si Octoparse est configuré
  isOctoparseConfigured(): boolean {
    return this.octoparseService.isConfigured();
  }

  // Afficher un toast
  showToast(message: string, color: string = 'success') {
    this.toastMessage = message;
    this.toastColor = color;
    this.isToastOpen = true;
  }

  // Fermer le toast
  setToastOpen(isOpen: boolean) {
    this.isToastOpen = isOpen;
  }

  // === MÉTHODES D'IMPORT JSON ===

  // Sélectionner un fichier JSON
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (!file) return;

    const validation = this.jsonImportService.validateFile(file);
    if (!validation.valid) {
      this.showToast(validation.error!, 'danger');
      return;
    }

    this.selectedFile = file;
    this.importStats = null;
    this.importResult = null;
    this.previewData = [];
    this.showPreview = false;
    
    this.analyzeJsonFile();
  }

  // Analyser le fichier JSON
  async analyzeJsonFile() {
    if (!this.selectedFile) return;

    try {
      this.loading = true;
      const data = await this.jsonImportService.readJsonFile(this.selectedFile);
      
      this.importStats = this.jsonImportService.analyzeJsonData(data);
      this.previewData = this.jsonImportService.previewData(data, 5);
      
      this.showToast(`Fichier analysé: ${this.importStats.validRows} produits valides trouvés`, 'success');
    } catch (error) {
      this.showToast(`Erreur lors de l'analyse: ${error}`, 'danger');
      this.selectedFile = null;
    } finally {
      this.loading = false;
    }
  }

  // Prévisualiser les données
  togglePreview() {
    this.showPreview = !this.showPreview;
  }

  // Supprimer le fichier sélectionné
  removeSelectedFile() {
    this.selectedFile = null;
    this.importStats = null;
    this.importResult = null;
    this.previewData = [];
    this.showPreview = false;
  }

  // Importer vers Supabase
  async importJsonToSupabase() {
    if (!this.selectedFile) return;

    try {
      this.importing = true;
      const data = await this.jsonImportService.readJsonFile(this.selectedFile);
      
      this.importResult = await this.jsonImportService.importToSupabase(data, {
        skipDuplicates: this.skipDuplicates,
        batchSize: 50
      });

      if (this.importResult.success) {
        this.showToast(this.importResult.message, 'success');
        // Recharger les données des produits
        setTimeout(() => {
          this.loadScrapedData();
        }, 1000);
      } else {
        this.showToast(this.importResult.message, 'warning');
      }
    } catch (error) {
      this.showToast(`Erreur lors de l'import: ${error}`, 'danger');
    } finally {
      this.importing = false;
    }
  }

  // Obtenir le nom de fichier court
  getShortFileName(fileName: string): string {
    if (fileName.length <= 30) return fileName;
    return fileName.substring(0, 15) + '...' + fileName.substring(fileName.length - 12);
  }

  // Formater la taille du fichier
  formatFileSize(bytes: number): string {
    return this.jsonImportService.formatFileSize(bytes);
  }

  // Obtenir les catégories sous forme de tableau
  getCategoriesArray(): { name: string; count: number }[] {
    if (!this.importStats?.categories) return [];
    
    return Object.entries(this.importStats.categories)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }

  // === MÉTHODES DE TEST POUR LE FICHIER DATASCRAPER.JSON ===

  // Fonction pour tester avec le fichier local dataScraper.json
  async testWithLocalFile() {
    try {
      this.importing = true;
      this.importStats = null;
      this.previewData = [];
      
      console.log('🔍 Analyse du fichier dataScraper.json...');
      
      // Charger le fichier dataScraper.json depuis le dossier assets
      const response = await fetch('/assets/dataScraper.json');
      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }
      
      const jsonData = await response.json();
      console.log('📁 Données chargées:', jsonData.length, 'éléments');
      
      // Analyser les données
      this.importStats = this.jsonImportService.analyzeJsonData(jsonData);
      console.log('📊 Statistiques d\'analyse:', this.importStats);
      
      // Créer un aperçu des données avec mapping Decathlon
      this.previewData = jsonData
        .filter((item: any) => item.Description && item.Description.trim() !== '') // Filtrer les éléments vides
        .slice(0, 10) // Prendre plus d'exemples
        .map((item: any) => ({
          name: item.Description || 'Nom manquant',
          price: this.parsePrice(item.Prix_actuel || '0'),
          category: this.extractCategory(item),
          description: this.buildDescription(item),
          in_stock: true,
          brand: item.Marque || '',
          image: item.Image_URL || ''
        }));
      
      console.log('👀 Aperçu des données:', this.previewData);
      
      this.showToast(
        `Analyse terminée: ${this.importStats.validRows} produits valides trouvés sur ${this.importStats.totalRows}`,
        'success'
      );
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'analyse:', error);
      this.showToast('Erreur lors du chargement du fichier: ' + error, 'danger');
    } finally {
      this.importing = false;
    }
  }

  // Construire une description enrichie
  private buildDescription(item: any): string {
    let description = item.Description || '';
    const extras = [];
    
    if (item.Marque) extras.push(`Marque: ${item.Marque}`);
    if (item.Prix_initial && item.Prix_initial !== item.Prix_actuel) {
      extras.push(`Prix initial: ${item.Prix_initial}`);
    }
    if (item.Baisse_du_prix) extras.push(`Réduction: ${item.Baisse_du_prix}`);
    if (item.Livraison) extras.push(`${item.Livraison}`);
    
    return extras.length > 0 ? `${description} | ${extras.join(' | ')}` : description;
  }

  // Import direct du fichier dataScraper.json vers Supabase
  async importDataScraperFile() {
    try {
      this.importing = true;
      this.importResult = null;
      
      console.log('🚀 Début de l\'import du fichier dataScraper.json');
      
      // Charger le fichier
      const response = await fetch('/assets/dataScraper.json');
      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} - ${response.statusText}`);
      }
      
      const jsonData = await response.json();
      console.log('📁 Fichier chargé:', jsonData.length, 'éléments');
      
      // Vérifier la connexion Supabase
      console.log('🔌 Test de connexion Supabase...');
      const testConnection = await this.supabaseService.getProducts();
      console.log('✅ Connexion Supabase OK, produits existants:', testConnection.length);
      
      // Analyser d'abord les données pour avoir des statistiques
      this.importStats = this.jsonImportService.analyzeJsonData(jsonData);
      console.log('📊 Analyse terminée:', this.importStats);
      
      // Afficher un toast avec les statistiques
      this.showToast(
        `Analyse: ${this.importStats.validRows} produits valides sur ${this.importStats.totalRows}. Import en cours...`,
        'primary'
      );
      
      // Attendre un peu pour que l'utilisateur voie le message
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Importer vers Supabase avec options
      console.log('💾 Début de l\'import en base...');
      this.importResult = await this.jsonImportService.importToSupabase(jsonData, {
        skipDuplicates: this.skipDuplicates,
        batchSize: 20 // Réduire la taille des lots pour éviter les timeouts
      });
      
      console.log('📋 Résultat de l\'import:', this.importResult);
      
      if (this.importResult.success) {
        this.showToast(
          `✅ Import réussi! ${this.importResult.importedItems}/${this.importResult.totalItems} produits importés`,
          'success'
        );
        
        // Afficher un résumé détaillé
        console.log('🎉 Import terminé avec succès!');
        console.log(`- Produits importés: ${this.importResult.importedItems}`);
        console.log(`- Total traité: ${this.importResult.totalItems}`);
        console.log(`- Erreurs: ${this.importResult.errors.length}`);
        
      } else {
        this.showToast(
          `⚠️ Import partiel: ${this.importResult.message}`,
          'warning'
        );
        console.warn('Import avec erreurs:', this.importResult);
      }
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'import:', error);
      this.showToast(
        `Erreur lors de l'import: ${error}`,
        'danger'
      );
      
      // Créer un résultat d'erreur pour l'affichage
      this.importResult = {
        success: false,
        totalItems: 0,
        importedItems: 0,
        errors: [{ row: 0, data: {}, error: String(error) }],
        message: `Erreur fatale: ${error}`
      };
      
    } finally {
      this.importing = false;
      console.log('🏁 Import terminé');
    }
  }

  // Fonction utilitaire pour parser le prix Decathlon
  private parsePrice(priceStr: string): number {
    if (!priceStr || priceStr.trim() === '') return 0;
    const cleanPrice = priceStr.replace(/[€$£¥\s]/g, '').replace(',', '.');
    const price = parseFloat(cleanPrice);
    return isNaN(price) ? 0 : price;
  }

  // Fonction utilitaire pour extraire la catégorie
  private extractCategory(item: any): string {
    const description = item.Description || '';
    const brand = item.Marque || '';
    
    const categoryKeywords = {
      'Tennis': ['raquette', 'tennis'],
      'Vêtements': ['polo', 'tshirt', 't-shirt'],
      'Chaussures': ['chaussure', 'basket'],
      'Fitness': ['fitness', 'musculation'],
      'Sport': ['sport']
    };
    
    const text = (description + ' ' + brand).toLowerCase();
    
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return category;
      }
    }
    
    return 'Sport';
  }
}
