import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Product } from './supabase';

export interface CartItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartSubject = new BehaviorSubject<CartItem[]>([]);
  public cart$ = this.cartSubject.asObservable();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        const cart = JSON.parse(savedCart);
        this.cartSubject.next(cart);
      } catch (error) {
        console.error('Erreur lors du chargement du panier:', error);
      }
    }
  }

  private saveToStorage(): void {
    localStorage.setItem('cart', JSON.stringify(this.cartSubject.value));
  }

  getCartItems(): CartItem[] {
    return this.cartSubject.value;
  }

  addToCart(product: Product): void {
    const currentCart = this.cartSubject.value;
    const existingItem = currentCart.find(item => item.id === product.id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      const newItem: CartItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1
      };
      currentCart.push(newItem);
    }

    this.cartSubject.next([...currentCart]);
    this.saveToStorage();
  }

  removeFromCart(productId: number): void {
    const currentCart = this.cartSubject.value;
    const updatedCart = currentCart.filter(item => item.id !== productId);
    this.cartSubject.next(updatedCart);
    this.saveToStorage();
  }

  updateQuantity(productId: number, quantity: number): void {
    if (quantity <= 0) {
      this.removeFromCart(productId);
      return;
    }

    const currentCart = this.cartSubject.value;
    const item = currentCart.find(item => item.id === productId);
    
    if (item) {
      item.quantity = quantity;
      this.cartSubject.next([...currentCart]);
      this.saveToStorage();
    }
  }

  increaseQuantity(productId: number): void {
    const currentCart = this.cartSubject.value;
    const item = currentCart.find(item => item.id === productId);
    
    if (item) {
      item.quantity += 1;
      this.cartSubject.next([...currentCart]);
      this.saveToStorage();
    }
  }

  decreaseQuantity(productId: number): void {
    const currentCart = this.cartSubject.value;
    const item = currentCart.find(item => item.id === productId);
    
    if (item) {
      if (item.quantity <= 1) {
        this.removeFromCart(productId);
      } else {
        item.quantity -= 1;
        this.cartSubject.next([...currentCart]);
        this.saveToStorage();
      }
    }
  }

  getItemQuantity(productId: number): number {
    const item = this.cartSubject.value.find(item => item.id === productId);
    return item ? item.quantity : 0;
  }

  getTotalItems(): number {
    return this.cartSubject.value.reduce((total, item) => total + item.quantity, 0);
  }

  getTotalPrice(): number {
    return this.cartSubject.value.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  clearCart(): void {
    this.cartSubject.next([]);
    this.saveToStorage();
  }

  isInCart(productId: number): boolean {
    return this.cartSubject.value.some(item => item.id === productId);
  }
}