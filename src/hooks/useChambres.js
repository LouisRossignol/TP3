import { useState, useEffect, useCallback } from 'react';
import { chambresService } from '../services/supabaseServices';

// Hook personnalisé pour gérer les chambres
export const useChambres = (options = {}) => {
  const [chambres, setChambres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    type = null,
    minPrice = null,
    maxPrice = null,
    minCapacity = null,
    autoFetch = true
  } = options;

  const fetchChambres = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      
      try {
        // Récupération depuis Supabase
        if (type) {
          data = await chambresService.getByType(type);
        } else if (minPrice !== null && maxPrice !== null) {
          data = await chambresService.getByPriceRange(minPrice, maxPrice);
        } else if (minCapacity !== null) {
          data = await chambresService.getByCapacity(minCapacity);
        } else {
          data = await chambresService.getAll();
        }
      } catch (supabaseError) {
        console.error('Erreur lors du chargement des chambres:', supabaseError);
        data = [];
      }
      
      setChambres(data);
    } catch (err) {
      setError(err.message);
      console.error('Erreur lors du chargement des chambres:', err);
    } finally {
      setLoading(false);
    }
  }, [type, minPrice, maxPrice, minCapacity]);

  useEffect(() => {
    if (autoFetch) {
      fetchChambres();
    }
  }, [autoFetch, fetchChambres]);

  const refresh = () => {
    fetchChambres();
  };

  return {
    chambres,
    loading,
    error,
    refresh,
    fetchChambres
  };
};

// Hook pour une chambre spécifique
export const useChambre = (id) => {
  const [chambre, setChambre] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchChambre = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        setError(null);
        const data = await chambresService.getById(id);
        setChambre(data);
      } catch (err) {
        setError(err.message);
        console.error('Erreur lors du chargement de la chambre:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchChambre();
  }, [id]);

  return { chambre, loading, error };
};

const hooks = { useChambres, useChambre };
export default hooks;