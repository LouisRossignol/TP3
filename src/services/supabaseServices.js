import { supabase } from '../supabaseClient';

// Service pour gérer les chambres dans Supabase
export const chambresService = {
  // Récupérer toutes les chambres actives
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .eq('actif', true)
        .order('nom', { ascending: true });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des chambres:', error);
      throw error;
    }
  },

  // Récupérer une chambre par ID
  async getById(id) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .eq('id_chambre', id)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération de la chambre:', error);
      throw error;
    }
  },

  // Créer une nouvelle chambre
  async create(chambre) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .insert([chambre])
        .select();
      
      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur lors de la création de la chambre:', error);
      throw error;
    }
  },

  // Mettre à jour une chambre
  async update(id, chambre) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .update(chambre)
        .eq('id_chambre', id)
        .select();
      
      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur lors de la mise à jour de la chambre:', error);
      throw error;
    }
  },

  // Supprimer une chambre (désactiver)
  async delete(id) {
    try {
      const { error } = await supabase
        .from('chambre')
        .update({ actif: false })
        .eq('id_chambre', id);
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression de la chambre:', error);
      throw error;
    }
  },

  // Filtrer les chambres par type
  async getByType(type) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .eq('type', type)
        .eq('actif', true)
        .order('prix_brut', { ascending: true });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des chambres par type:', error);
      throw error;
    }
  },

  // Rechercher les chambres par plage de prix
  async getByPriceRange(minPrice, maxPrice) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .gte('prix_brut', minPrice)
        .lte('prix_brut', maxPrice)
        .eq('actif', true)
        .order('prix_brut', { ascending: true });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la recherche par prix:', error);
      throw error;
    }
  },

  // Rechercher les chambres par capacité
  async getByCapacity(capacity) {
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .gte('capacite', capacity)
        .eq('actif', true)
        .order('capacite', { ascending: true });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la recherche par capacité:', error);
      throw error;
    }
  }
};

// Service pour gérer les réservations
export const reservationsService = {
  // Récupérer toutes les réservations avec les détails des chambres et clients
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('reservation')
        .select(`
          *,
          chambre (
            nom,
            type,
            prix_brut
          ),
          client (
            prenom,
            nom,
            email
          )
        `)
        .order('date_reservation', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des réservations:', error);
      throw error;
    }
  },

  // Créer une nouvelle réservation
  async create(reservation) {
    try {
      const { data, error } = await supabase
        .from('reservation')
        .insert([reservation])
        .select();
      
      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur lors de la création de la réservation:', error);
      throw error;
    }
  },

  // Récupérer les réservations par client
  async getByClient(clientId) {
    try {
      const { data, error } = await supabase
        .from('reservation')
        .select('*')
        .eq('id_client', clientId)
        .order('date_reservation', { ascending: false });
      
      if (error) throw error;
      
      // Enrichir avec les données des chambres
      if (data && data.length > 0) {
        const enrichedData = await Promise.all(
          data.map(async (reservation) => {
            const { data: chambreData } = await supabase
              .from('chambre')
              .select('nom, type, prix_brut, photos')
              .eq('id_chambre', reservation.id_chambre)
              .single();
            
            return {
              ...reservation,
              chambre: chambreData
            };
          })
        );
        return enrichedData;
      }
      
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des réservations du client:', error);
      throw error;
    }
  },

  // Vérifier la disponibilité d'une chambre
  async checkAvailability(chambreId, dateArrivee, dateDepart) {
    try {
      const { data, error } = await supabase
        .from('reservation')
        .select('id_reservation')
        .eq('id_chambre', chambreId)
        .in('statut', ['confirmee', 'en attente'])
        .or(`and(date_arrivee.lte.${dateDepart},date_depart.gte.${dateArrivee})`);
      
      if (error) throw error;
      return data.length === 0; // true si disponible
    } catch (error) {
      console.error('Erreur lors de la vérification de disponibilité:', error);
      throw error;
    }
  },

  // Mettre à jour une réservation
  async update(id, updateData) {
    try {
      const { data, error } = await supabase
        .from('reservation')
        .update(updateData)
        .eq('id_reservation', id)
        .select();
      
      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur lors de la mise à jour de la réservation:', error);
      throw error;
    }
  },

  // Supprimer une réservation
  async delete(id) {
    try {
      const { error } = await supabase
        .from('reservation')
        .delete()
        .eq('id_reservation', id);
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression de la réservation:', error);
      throw error;
    }
  }
};

// Service pour gérer les clients
export const clientsService = {
  // Récupérer tous les clients
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('client')
        .select('*')
        .order('date_inscription', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des clients:', error);
      throw error;
    }
  },

  // Créer un nouveau client
  async create(client) {
    try {
      const { data, error } = await supabase
        .from('client')
        .insert([client])
        .select();
      
      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur lors de la création du client:', error);
      throw error;
    }
  },

  // Rechercher un client par email
  async getByEmail(email) {
    try {
      const { data, error } = await supabase
        .from('client')
        .select('*')
        .eq('email', email)
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la recherche du client:', error);
      throw error;
    }
  }
};

// Service pour gérer les promotions
export const promotionsService = {
  // Récupérer les promotions actives
  async getActive() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .lte('date_debut', today)
        .gte('date_fin', today)
        .order('pourcentage', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des promotions:', error);
      throw error;
    }
  },

  // Récupérer toutes les promotions
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .order('date_debut', { ascending: false });
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des promotions:', error);
      throw error;
    }
  },

  // Récupérer les promotions actives de type saison et fidélité
  async getActivePromotions() {
    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .in('type', ['saison', 'fidelite'])
        .lte('date_debut', now)
        .gte('date_fin', now);
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erreur lors de la récupération des promotions actives:', error);
      throw error;
    }
  },

  // Récupérer les promotions actives pour des dates de réservation spécifiques
  async getActivePromotionsForDates(dateArrivee, dateDepart) {
    try {
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .in('type', ['saison', 'fidelite'])
        .lte('date_debut', dateDepart)
        .gte('date_fin', dateArrivee);
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erreur lors de la récupération des promotions actives pour les dates:', error);
      throw error;
    }
  },

  async getFlashPromotions(dateArrivee, dateDepart) {
    try {
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .eq('type', 'flash')
        .lte('date_debut', dateDepart)
        .gte('date_fin', dateArrivee);
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erreur lors de la récupération des promotions flash:', error);
      throw error;
    }
  }
};

// Fonction helper pour ajouter une chambre
export const addChambre = async (chambreData) => {
  try {
    // Mapper les données vers le format de la base de données
    const dbChambre = {
      nom: chambreData.name,
      type: chambreData.type,
      capacite: parseInt(chambreData.capacite),
      prix_brut: parseFloat(chambreData.prix),
      description: chambreData.description || '',
      etage: chambreData.localisation || '', // Correction: etage au lieu de localisation
      vue: chambreData.vue || '',
      photos: chambreData.images || [],
      actif: true
    };
    
    // Tentative d'insertion directe pour plus de détails sur l'erreur
    const { data, error } = await supabase
      .from('chambre')
      .insert([dbChambre])
      .select();
    
    if (error) {
      console.error('Erreur Supabase détaillée:', error);
      throw error;
    }
    
    return data[0];
  } catch (error) {
    console.error('Erreur lors de l\'ajout de la chambre:', error);
    throw error;
  }
};

const services = { chambresService, reservationsService, clientsService, promotionsService };
export default services;