import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { 
  IonContent, 
  IonHeader, 
  IonTitle, 
  IonToolbar,
  IonItem,
  IonLabel,
  IonButton,
  IonIcon,
  IonThumbnail,
  IonList,
  IonCard,
  IonCardContent,
  IonBadge,
  IonGrid,
  IonRow,
  IonCol
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { add, remove, trash, arrowBack } from 'ionicons/icons';
import { CartService, CartItem } from '../../services/cart.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-panier',
  templateUrl: './panier.page.html',
  styleUrls: ['./panier.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    IonHeader, 
    IonTitle, 
    IonToolbar,
    IonItem,
    IonLabel,
    IonButton,
    IonIcon,
    IonThumbnail,
    IonList,
    IonCard,
    IonCardContent,
    IonBadge,
    IonGrid,
    IonRow,
    IonCol,
    RouterModule,
    CommonModule, 
    FormsModule
  ]
})
export class PanierPage implements OnInit, OnDestroy {
  cartItems: CartItem[] = [];
  private cartSubscription: Subscription | null = null;

  constructor(
    private router: Router,
    private cartService: CartService
  ) {
    addIcons({ add, remove, trash, arrowBack });
  }

  ngOnInit() {
    this.loadCart();
    
    // S'abonner aux changements du panier
    this.cartSubscription = this.cartService.cart$.subscribe(cart => {
      this.cartItems = cart;
    });
  }

  ngOnDestroy() {
    if (this.cartSubscription) {
      this.cartSubscription.unsubscribe();
    }
  }

  ionViewWillEnter() {
    this.loadCart();
  }

  loadCart() {
    this.cartItems = this.cartService.getCartItems();
  }

  updateQuantity(item: CartItem, change: number) {
    if (change > 0) {
      this.cartService.increaseQuantity(item.id);
    } else {
      if (item.quantity <= 1) {
        this.removeItem(item);
      } else {
        this.cartService.decreaseQuantity(item.id);
      }
    }
  }

  removeItem(item: CartItem) {
    this.cartService.removeFromCart(item.id);
  }

  clearCart() {
    this.cartService.clearCart();
  }

  getTotalPrice(): number {
    return this.cartService.getTotalPrice();
  }

  getTotalItems(): number {
    return this.cartService.getTotalItems();
  }

  goBack() {
    this.router.navigate(['/products']);
  }

  checkout() {
    // Ici vous pourriez implémenter la logique de commande
    alert('Fonctionnalité de commande à implémenter');
  }
}
