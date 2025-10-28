import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonIcon, IonGrid, IonRow, IonCol, IonToast, IonBadge, IonThumbnail, IonSearchbar, IonSpinner, LoadingController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, cart, star, starHalf, starOutline, arrowBack } from 'ionicons/icons';
import { SupabaseService, Product } from '../../services/supabase';
import { OctoparseService, ScrapedProduct } from '../../services/octoparse';
import { CartService, CartItem } from '../../services/cart.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-products',
  templateUrl: './products.page.html',
  styleUrls: ['./products.page.scss'],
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
    IonGrid,
    IonRow,
    IonCol,
    IonToast,
    IonBadge,
    IonThumbnail,
    IonSearchbar,
    IonSpinner,
    RouterModule,
    CommonModule,
    FormsModule
]
})
export class ProductsPage implements OnInit, OnDestroy {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  cart: CartItem[] = [];
  cartItemCount = 0;
  isToastOpen = false;
  toastMessage = '';
  searchTerm = '';
  loading = false;

  private cartSubscription: Subscription | null = null;

  constructor(
    private supabaseService: SupabaseService,
    private octoparseService: OctoparseService,
    private cartService: CartService
  ) {
    addIcons({arrowBack,cart,add,star,starHalf,starOutline});
  }

  ngOnInit() {
    this.loadProducts();
    this.loadCart();
    
    // S'abonner aux changements du panier
    this.cartSubscription = this.cartService.cart$.subscribe((cart: CartItem[]) => {
      this.cart = cart;
      this.cartItemCount = this.getCartItemCount();
    });
  }

  ngOnDestroy() {
    if (this.cartSubscription) {
      this.cartSubscription.unsubscribe();
    }
  }

  async loadProducts() {
    try {
      this.loading = true;
      
      // Essayer d'abord Octoparse si configuré
      if (this.octoparseService.isConfigured()) {
        console.log('Chargement depuis Octoparse...');
        const scrapedProducts = await this.octoparseService.getAllScrapedData();
        if (scrapedProducts.length > 0) {
          this.products = this.convertScrapedToProducts(scrapedProducts);
          this.filteredProducts = [...this.products];
          console.log(`${scrapedProducts.length} produits chargés depuis Octoparse`);
          return;
        }
      }

      // Fallback vers Supabase
      console.log('Chargement depuis Supabase...');
      this.products = await this.supabaseService.getProducts();
      this.filteredProducts = [...this.products];
      console.log(`${this.products.length} produits chargés depuis Supabase`);
      
    } catch (error) {
      console.error('Erreur lors du chargement des produits:', error);
      this.showToast('Erreur lors du chargement des produits');
      // Fallback vers des données de démonstration
      this.loadDemoProducts();
    } finally {
      this.loading = false;
    }
  }

  // Convertir les produits scrapés vers le format Product
  private convertScrapedToProducts(scrapedProducts: ScrapedProduct[]): Product[] {
    return scrapedProducts.map(scraped => ({
      id: this.generateTempId(),
      name: scraped.name || 'Produit sans nom',
      description: scraped.description || '',
      price: typeof scraped.price === 'number' ? scraped.price : 0,
      image: scraped.image || 'https://via.placeholder.com/300x300?text=No+Image',
      rating: typeof scraped.rating === 'number' ? scraped.rating : 0,
      category: scraped.category || 'Général',
      in_stock: scraped.availability !== 'out of stock'
    }));
  }

  // Générer un ID temporaire pour les produits scrapés
  private generateTempId(): number {
    return Date.now() + Math.floor(Math.random() * 1000);
  }

  loadDemoProducts() {
    // Données de démonstration si Supabase n'est pas disponible
    this.products = [
      {
        id: 1,
        name: 'Smartphone Galaxy S24',
        description: 'Dernier smartphone Samsung avec appareil photo haute résolution',
        price: 899.99,
        image: 'https://via.placeholder.com/300x300?text=Galaxy+S24',
        rating: 4.5,
        category: 'Électronique',
        in_stock: true
      },
      {
        id: 2,
        name: 'MacBook Pro 14"',
        description: 'Ordinateur portable Apple avec puce M3',
        price: 2199.99,
        image: 'https://via.placeholder.com/300x300?text=MacBook+Pro',
        rating: 4.8,
        category: 'Électronique',
        in_stock: true
      },
      {
        id: 3,
        name: 'AirPods Pro',
        description: 'Écouteurs sans fil avec réduction de bruit active',
        price: 279.99,
        image: 'https://via.placeholder.com/300x300?text=AirPods+Pro',
        rating: 4.6,
        category: 'Audio',
        in_stock: true
      },
      {
        id: 4,
        name: 'Nike Air Max 270',
        description: 'Chaussures de sport confortables et stylées',
        price: 149.99,
        image: 'https://via.placeholder.com/300x300?text=Nike+Air+Max',
        rating: 4.3,
        category: 'Vêtements',
        in_stock: false
      },
      {
        id: 5,
        name: 'PlayStation 5',
        description: 'Console de jeu dernière génération',
        price: 499.99,
        image: 'https://via.placeholder.com/300x300?text=PlayStation+5',
        rating: 4.7,
        category: 'Gaming',
        in_stock: true
      },
      {
        id: 6,
        name: 'iPad Air',
        description: 'Tablette Apple avec écran Liquid Retina',
        price: 649.99,
        image: 'https://via.placeholder.com/300x300?text=iPad+Air',
        rating: 4.4,
        category: 'Électronique',
        in_stock: true
      }
    ];
    this.filteredProducts = [...this.products];
  }

  loadCart() {
    // Le panier est maintenant géré par le service
    this.cart = this.cartService.getCartItems();
    this.cartItemCount = this.getCartItemCount();
  }

  addToCart(product: Product) {
    if (!product.in_stock) {
      this.showToast('Ce produit n\'est pas en stock');
      return;
    }

    this.cartService.addToCart(product);
    this.showToast(`${product.name} ajouté au panier`);
  }

  getCartItemCount(): number {
    return this.cart.reduce((total, item) => total + item.quantity, 0);
  }

  getStars(rating: number): string[] {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;

    for (let i = 0; i < fullStars; i++) {
      stars.push('star');
    }

    if (hasHalfStar) {
      stars.push('star-half');
    }

    while (stars.length < 5) {
      stars.push('star-outline');
    }

    return stars;
  }

  async filterProducts() {
    if (!this.searchTerm.trim()) {
      this.filteredProducts = [...this.products];
    } else {
      try {
        // Utiliser la recherche Supabase si disponible
        this.filteredProducts = await this.supabaseService.searchProducts(this.searchTerm);
      } catch (error) {
        // Fallback vers filtrage local
        this.filteredProducts = this.products.filter(product =>
          product.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
          product.description.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
          product.category.toLowerCase().includes(this.searchTerm.toLowerCase())
        );
      }
    }
  }

  showToast(message: string) {
    this.toastMessage = message;
    this.isToastOpen = true;
  }

  setToastOpen(isOpen: boolean) {
    this.isToastOpen = isOpen;
  }
}
