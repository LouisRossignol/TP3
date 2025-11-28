import { useState, useEffect, useCallback } from 'react';
import { reservationsService } from '../services/supabaseServices';

export const useReservations = (clientId = null) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReservations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data = [];
      
      // Vérifier que clientId est valide avant de faire l'appel
      if (clientId && clientId !== 'undefined' && clientId !== 'null') {
        try {
          // Timeout pour éviter les blocages
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          );
          
          data = await Promise.race([
            reservationsService.getByClient(clientId),
            timeoutPromise
          ]);
        } catch (err) {
          data = []; // Fallback vers liste vide
        }
      } else if (clientId === null) {
        try {
          // Timeout pour éviter les blocages  
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          );
          
          data = await Promise.race([
            reservationsService.getAll(),
            timeoutPromise
          ]);
        } catch (err) {
          data = []; // Fallback vers liste vide
        }
      }
      
      setReservations(data || []);
    } catch (err) {
      console.error('Erreur lors de la récupération des réservations:', err);
      setError(err.message);
      setReservations([]);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  const createReservation = async (reservationData) => {
    try {
      setError(null);
      
      // Vérifier que les données sont valides
      if (!reservationData || !reservationData.id_chambre) {
        throw new Error('Données de réservation invalides');
      }
      
      // Timeout pour éviter les blocages
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout création réservation')), 10000)
      );
      
      const newReservation = await Promise.race([
        reservationsService.create(reservationData),
        timeoutPromise
      ]);
      
      // Recharger les réservations pour inclure la nouvelle
      await fetchReservations();
      return newReservation;
    } catch (err) {
      console.error('Erreur lors de la création de la réservation:', err);
      setError(err.message || 'Erreur lors de la création de la réservation');
      throw err;
    }
  };

  const updateReservation = async (id, updateData) => {
    try {
      setError(null);
      const updatedReservation = await reservationsService.update(id, updateData);
      
      // Mettre à jour la liste localement
      setReservations(prev => 
        prev.map(res => res.id_reservation === id ? updatedReservation : res)
      );
      
      return updatedReservation;
    } catch (err) {
      console.error('Erreur lors de la mise à jour de la réservation:', err);
      setError(err.message);
      throw err;
    }
  };

  const deleteReservation = async (id) => {
    try {
      setError(null);
      await reservationsService.delete(id);
      
      // Retirer de la liste localement
      setReservations(prev => prev.filter(res => res.id_reservation !== id));
    } catch (err) {
      console.error('Erreur lors de la suppression de la réservation:', err);
      setError(err.message);
      throw err;
    }
  };

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  return {
    reservations,
    loading,
    error,
    createReservation,
    updateReservation,
    deleteReservation,
    refetch: fetchReservations
  };
};