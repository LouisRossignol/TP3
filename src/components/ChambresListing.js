import React, { useState, useEffect } from 'react';
import { chambresService } from '../services/supabaseServices';
import DetailsChambre from './DetailsChambre';

// Images par défaut aléatoires pour les chambres
const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=400&h=250&fit=crop',
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=400&h=250&fit=crop'
];

const ChambresListing = ({ filtreTitre = '', filtreType = '', onChambreSelect }) => {
  const [chambres, setChambres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filteredChambres, setFilteredChambres] = useState([]);
  const [selectedChambre, setSelectedChambre] = useState(null);

  // Fonction pour obtenir une image aléatoire
  const getRandomImage = (chambreId) => {
    const index = chambreId ? parseInt(chambreId.toString().slice(-1)) % DEFAULT_IMAGES.length : 0;
    return DEFAULT_IMAGES[index];
  };

  // Fonction pour obtenir l'image d'une chambre avec fallback
  const getChambreImage = (chambre) => {
    if (chambre.photos && chambre.photos.length > 0 && chambre.photos[0]) {
      return chambre.photos[0];
    }
    return getRandomImage(chambre.id_chambre);
  };

  // Charger les chambres depuis Supabase avec fallback
  useEffect(() => {
    let isMounted = true;
    
    const fetchChambres = async () => {
      if (!isMounted) return;
      
      try {
        setLoading(true);
        setError(null);
        
        // Timeout pour éviter les blocages
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 5000)
        );
        
        const dataPromise = chambresService.getAll();
        
        let data = await Promise.race([
          dataPromise,
          timeoutPromise
        ]);
        
        // Filtrer les chambres actives
        data = data.filter(chambre => chambre.actif);
        
        // Appliquer le filtre de type si spécifié
        if (filtreType) {
          data = data.filter(chambre => chambre.type === filtreType);
        }
        
        if (!isMounted) return;
        
        setChambres(data);
        setError(null);
        
      } catch (err) {
        if (!isMounted) return;
        
        // Données de fallback en cas d'erreur
        const fallbackData = [
          {
            id_chambre: '1',
            nom: 'Chambre 101',
            type: 'deluxe',
            capacite: 2,
            etage: 1,
            vue: 'Vue sur la mer',
            description: 'Chambre deluxe avec vue imprenable sur l\'océan',
            photos: [],
            prix_brut: 325.00,
            actif: true
          },
          {
            id_chambre: '2',
            nom: 'Chambre 102',
            type: 'standard',
            capacite: 2,
            etage: 1,
            vue: 'Vue sur jardin',
            description: 'Chambre standard confortable avec vue sur le jardin',
            photos: [],
            prix_brut: 250.00,
            actif: true
          },
          {
            id_chambre: '3',
            nom: 'Suite Présidentielle',
            type: 'suite',
            capacite: 4,
            etage: 5,
            vue: 'Vue panoramique',
            description: 'Suite luxueuse avec vue panoramique',
            photos: [],
            prix_brut: 850.00,
            actif: true
          },
          {
            id_chambre: '4',
            nom: 'Chambre Familiale',
            type: 'familiale',
            capacite: 6,
            etage: 2,
            vue: 'Vue sur cour',
            description: 'Chambre spacieuse parfaite pour les familles',
            photos: [],
            prix_brut: 400.00,
            actif: true
          }
        ].filter(chambre => !filtreType || chambre.type === filtreType);
        
        setChambres(fallbackData);
        setError('Connexion limitée - Affichage des données de démonstration');
        
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchChambres();
    
    return () => {
      isMounted = false;
    };
  }, [filtreType]); // Seulement filtreType comme dépendance

  // Filtrer les chambres selon le titre
  useEffect(() => {
    if (!filtreTitre.trim()) {
      setFilteredChambres(chambres);
    } else {
      const filtered = chambres.filter(chambre =>
        chambre.nom.toLowerCase().includes(filtreTitre.toLowerCase()) ||
        chambre.description?.toLowerCase().includes(filtreTitre.toLowerCase()) ||
        chambre.vue?.toLowerCase().includes(filtreTitre.toLowerCase())
      );
      setFilteredChambres(filtered);
    }
  }, [chambres, filtreTitre]);

  const handleChambreClick = (chambre) => {
    setSelectedChambre(chambre);
    if (onChambreSelect) {
      onChambreSelect(chambre);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(price);
  };

  const getTypeDisplayName = (type) => {
    const typeNames = {
      'standard': 'Standard',
      'deluxe': 'Deluxe',
      'suite': 'Suite',
      'familiale': 'Familiale'
    };
    return typeNames[type] || type;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Chargement des chambres...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
        <p className="font-bold">Erreur</p>
        <p>{error}</p>
      </div>
    );
  }

  if (filteredChambres.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-lg mb-2">
          {filtreTitre || filtreType ? 
            'Aucune chambre ne correspond à vos critères de recherche.' : 
            'Aucune chambre disponible pour le moment.'
          }
        </div>
        {(filtreTitre || filtreType) && (
          <p className="text-gray-400 text-sm">
            Essayez de modifier vos critères de recherche.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Si une chambre est sélectionnée, afficher ses détails */}
      {selectedChambre ? (
        <DetailsChambre 
          chambre={selectedChambre} 
          onRetour={() => setSelectedChambre(null)} 
        />
      ) : (
        /* Sinon, afficher la liste des chambres */
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{filteredChambres.map((chambre) => (
          <div
            key={chambre.id_chambre}
            className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer"
            onClick={() => handleChambreClick(chambre)}
          >
            {/* Image de la chambre */}
            <div className="relative h-48 bg-gray-200">
              <img
                src={getChambreImage(chambre)}
                alt={chambre.nom}
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Si l'image échoue, utiliser une image aléatoire différente
                  const randomIndex = Math.floor(Math.random() * DEFAULT_IMAGES.length);
                  e.target.src = DEFAULT_IMAGES[randomIndex];
                }}
              />
              
              {/* Badge du type de chambre */}
              <div className="absolute top-3 right-3 bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-semibold">
                {getTypeDisplayName(chambre.type)}
              </div>
            </div>

            {/* Contenu de la carte */}
            <div className="p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-bold text-gray-800">{chambre.nom}</h3>
                <span className="text-2xl font-bold text-blue-600">
                  {formatPrice(chambre.prix_brut)}
                </span>
              </div>

              {/* Détails de la chambre */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <span className="font-medium">Capacité:</span>
                  <span className="ml-2">{chambre.capacite} personne{chambre.capacite > 1 ? 's' : ''}</span>
                </div>
                
                <div className="flex items-center text-sm text-gray-600">
                  <span className="font-medium">Étage:</span>
                  <span className="ml-2">{chambre.etage}</span>
                </div>
                
                {chambre.vue && (
                  <div className="flex items-center text-sm text-gray-600">
                    <span className="font-medium">Vue:</span>
                    <span className="ml-2">{chambre.vue}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              {chambre.description && (
                <p className="text-gray-600 text-sm leading-relaxed mb-4 line-clamp-3">
                  {chambre.description}
                </p>
              )}

              {/* Bouton d'action */}
              <button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200"
                onClick={(e) => {
                  e.stopPropagation();
                  handleChambreClick(chambre);
                }}
              >
                Voir les détails
              </button>
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
};

export default ChambresListing;