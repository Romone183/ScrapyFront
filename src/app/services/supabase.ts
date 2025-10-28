import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  category: string;
  in_stock: boolean;
  created_at?: string;
  updated_at?: string;
  // Champs supplémentaires pour les données Decathlon/Octoparse
  brand?: string;
  original_price?: number;
  discount_amount?: number;
  sale_duration?: string;
  rating_count?: number;
  delivery_info?: string;
  product_url?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(environment.supabase.url, environment.supabase.key, {
      auth: {
        persistSession: false
      }
    });
  }

  // Récupérer tous les produits
  async getProducts(): Promise<Product[]> {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des produits:', error);
      throw error;
    }

    return data || [];
  }

  // Diagnostic RLS - vérifier si l'insertion est possible
  async testRLSPermissions(): Promise<{ canInsert: boolean; error?: string }> {
    try {
      // Tenter d'insérer un produit de test
      const testProduct = {
        name: 'TEST_RLS_CHECK_' + Date.now(),
        description: 'Test RLS permissions',
        price: 1,
        image: '',
        rating: 0,
        category: 'Test',
        in_stock: true
      };

      const { data, error } = await this.supabase
        .from('products')
        .insert([testProduct])
        .select()
        .single();

      if (error) {
        console.error('RLS Test Failed:', error);
        return { 
          canInsert: false, 
          error: `RLS Error: ${error.message} (Code: ${error.code})` 
        };
      }

      // Supprimer le produit de test
      if (data?.id) {
        await this.supabase
          .from('products')
          .delete()
          .eq('id', data.id);
      }

      return { canInsert: true };
    } catch (error) {
      return { 
        canInsert: false, 
        error: `Test failed: ${error}` 
      };
    }
  }

  // Récupérer un produit par ID
  async getProductById(id: number): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Erreur lors de la récupération du produit:', error);
      throw error;
    }

    return data;
  }

  // Rechercher des produits
  async searchProducts(searchTerm: string): Promise<Product[]> {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,category.ilike.%${searchTerm}%`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la recherche de produits:', error);
      throw error;
    }

    return data || [];
  }

  // Filtrer par catégorie
  async getProductsByCategory(category: string): Promise<Product[]> {
    const { data, error } = await this.supabase
      .from('products')
      .select('*')
      .eq('category', category)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erreur lors de la récupération des produits par catégorie:', error);
      throw error;
    }

    return data || [];
  }

  // Ajouter un nouveau produit (pour l'administration)
  async addProduct(product: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Promise<Product> {
    const { data, error } = await this.supabase
      .from('products')
      .insert([product])
      .select()
      .single();

    if (error) {
      console.error('Erreur lors de l\'ajout du produit:', error);
      throw error;
    }

    return data;
  }

  // Mettre à jour un produit (pour l'administration)
  async updateProduct(id: number, updates: Partial<Product>): Promise<Product> {
    const { data, error } = await this.supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erreur lors de la mise à jour du produit:', error);
      throw error;
    }

    return data;
  }

  // Supprimer un produit (pour l'administration)
  async deleteProduct(id: number): Promise<void> {
    const { error } = await this.supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erreur lors de la suppression du produit:', error);
      throw error;
    }
  }

  // Obtenir le client Supabase pour d'autres opérations
  getClient(): SupabaseClient {
    return this.supabase;
  }
}
