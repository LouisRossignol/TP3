import { supabase } from '../supabaseClient';

export const enqueteService = {
  // Créer une enquête pour une réservation
  async createEnquete(idReservation) {
    try {
      // Récupérer la date de départ de la réservation
      const { data: reservation, error: resError } = await supabase
        .from('reservation')
        .select('date_depart')
        .eq('id_reservation', idReservation)
        .single();

      if (resError) throw resError;

      // Calculer la date d'envoi (1 jour après la date de départ)
      const dateDepart = new Date(reservation.date_depart);
      const dateEnvoi = new Date(dateDepart);
      dateEnvoi.setDate(dateEnvoi.getDate() + 1);
      const dateEnvoiStr = dateEnvoi.toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('enquetesatisfaction')
        .insert([{
          id_reservation: idReservation,
          date_envoi: dateEnvoiStr
        }])
        .select();

      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur création enquête:', error);
      throw error;
    }
  },

  // Vérifier et créer les enquêtes pour les réservations terminées depuis 1 jour
  async verifierEtCreerEnquetes() {
    try {
      // Date d'hier
      const hier = new Date();
      hier.setDate(hier.getDate() - 1);
      const hierStr = hier.toISOString().split('T')[0];

      // Récupérer les réservations confirmées terminées hier
      const { data: reservations, error: reservError } = await supabase
        .from('reservation')
        .select('id_reservation, date_depart')
        .eq('statut', 'confirmee')
        .eq('date_depart', hierStr);

      if (reservError) throw reservError;

      if (!reservations || reservations.length === 0) {
        return { created: 0, skipped: 0 };
      }

      // Pour chaque réservation, vérifier si l'enquête existe déjà
      const results = await Promise.all(reservations.map(async (reservation) => {
        const { data: existingEnquete, error: checkError } = await supabase
          .from('enquetesatisfaction')
          .select('id_enquete')
          .eq('id_reservation', reservation.id_reservation)
          .single();

        if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = pas de résultat
          console.error('Erreur vérification enquête:', checkError);
          return { status: 'skipped' };
        }

        // Si l'enquête n'existe pas, la créer
        if (!existingEnquete) {
          try {
            await this.createEnquete(reservation.id_reservation);
            return { status: 'created' };
          } catch (error) {
            console.error('Erreur création enquête pour', reservation.id_reservation, error);
            return { status: 'skipped' };
          }
        } else {
          return { status: 'skipped' };
        }
      }));

      const created = results.filter(r => r.status === 'created').length;
      const skipped = results.filter(r => r.status === 'skipped').length;

      return { created, skipped, total: reservations.length };
    } catch (error) {
      console.error('Erreur vérification enquêtes:', error);
      throw error;
    }
  },

  // Récupérer les enquêtes d'un client
  async getEnquetesByClient(idClient) {
    try {
      const { data, error } = await supabase
        .from('enquetesatisfaction')
        .select(`
          *,
          reservation!inner(
            id_reservation,
            id_client,
            id_chambre,
            date_arrivee,
            date_depart,
            chambre(nom, type)
          )
        `)
        .eq('reservation.id_client', idClient)
        .order('date_envoi', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Erreur récupération enquêtes client:', error);
      throw error;
    }
  },

  // Soumettre une réponse à l'enquête
  async repondreEnquete(idEnquete, note, commentaire) {
    try {
      const { data, error } = await supabase
        .from('enquetesatisfaction')
        .update({
          note: note,
          commentaire: commentaire
        })
        .eq('id_enquete', idEnquete)
        .select();

      if (error) throw error;
      return data[0];
    } catch (error) {
      console.error('Erreur soumission enquête:', error);
      throw error;
    }
  },

  // Récupérer toutes les enquêtes (pour gestionnaire)
  async getAllEnquetes() {
    try {
      const { data, error } = await supabase
        .from('enquetesatisfaction')
        .select(`
          *,
          reservation(
            id_reservation,
            date_arrivee,
            date_depart,
            chambre(nom, type),
            client(prenom, nom, email, telephone)
          )
        `)
        .order('date_envoi', { ascending: false });

      if (error) {
        console.error('Erreur Supabase getAllEnquetes:', error);
        throw error;
      }
      
      return data || [];
    } catch (error) {
      console.error('Erreur récupération toutes enquêtes:', error);
      throw error;
    }
  }
};
