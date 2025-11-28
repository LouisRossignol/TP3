import React, { useState, useEffect, useCallback } from 'react';
import { enqueteService } from '../services/enqueteService';

const GestionEnquetes = () => {
  const [enquetes, setEnquetes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'answered', 'pending'
  const [stats, setStats] = useState({
    total: 0,
    answered: 0,
    pending: 0,
    averageNote: 0
  });

  const formatPhoneNumber = (phoneNumber) => {
    if (!phoneNumber) return 'Non renseigné';
    
    // Supprimer tous les caractères non numériques
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    // Appliquer le format canadien (XXX) XXX-XXXX
    if (cleaned.length === 10) {
      return `(${cleaned.substring(0, 3)}) ${cleaned.substring(3, 6)}-${cleaned.substring(6)}`;
    }
    
    // Si le format n'est pas standard, retourner tel quel
    return phoneNumber;
  };

  const loadEnquetes = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await enqueteService.getAllEnquetes();
      setEnquetes(data);
    } catch (error) {
      console.error('Erreur chargement enquêtes:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEnquetes();
  }, [loadEnquetes]);

  const calculateStats = useCallback(() => {
    const answered = enquetes.filter(e => e.note !== null);
    const pending = enquetes.filter(e => e.note === null);
    const totalNotes = answered.reduce((sum, e) => sum + (e.note || 0), 0);
    const averageNote = answered.length > 0 ? (totalNotes / answered.length).toFixed(1) : 0;

    setStats({
      total: enquetes.length,
      answered: answered.length,
      pending: pending.length,
      averageNote: averageNote
    });
  }, [enquetes]);

  useEffect(() => {
    calculateStats();
  }, [calculateStats]);

  const getFilteredEnquetes = () => {
    switch (filter) {
      case 'answered':
        return enquetes.filter(e => e.note !== null);
      case 'pending':
        return enquetes.filter(e => e.note === null);
      default:
        return enquetes;
    }
  };

  const getNoteColor = (note) => {
    if (note >= 4) return 'text-green-600';
    if (note >= 3) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredEnquetes = getFilteredEnquetes();

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-800 mb-6">Gestion des enquêtes de satisfaction</h1>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-sm text-gray-600 mb-1">Total enquêtes</h3>
            <p className="text-3xl font-bold text-blue-600">{stats.total}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-sm text-gray-600 mb-1">Réponses reçues</h3>
            <p className="text-3xl font-bold text-green-600">{stats.answered}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-sm text-gray-600 mb-1">En attente</h3>
            <p className="text-3xl font-bold text-orange-600">{stats.pending}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-md">
            <h3 className="text-sm text-gray-600 mb-1">Note moyenne</h3>
            <div className="flex items-center gap-2">
              <p className="text-3xl font-bold text-yellow-600">{stats.averageNote}</p>
              <span className="text-yellow-500 text-2xl">★</span>
            </div>
          </div>
        </div>

        {/* Filtres */}
        <div className="bg-white p-4 rounded-lg shadow-md mb-6">
          <div className="flex gap-3">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'all' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Toutes ({stats.total})
            </button>
            <button
              onClick={() => setFilter('answered')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'answered' 
                  ? 'bg-green-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Répondues ({stats.answered})
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === 'pending' 
                  ? 'bg-orange-600 text-white' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              En attente ({stats.pending})
            </button>
          </div>
        </div>

        {/* Liste des enquêtes */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredEnquetes.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">Aucune enquête trouvée</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEnquetes.map((enquete) => (
              <div key={enquete.id_enquete} className="bg-white rounded-lg shadow-md p-6">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  {/* Informations client et réservation */}
                  <div className="md:col-span-5">
                    <h3 className="font-bold text-lg mb-2">
                      {enquete.reservation?.client?.prenom} {enquete.reservation?.client?.nom}
                    </h3>
                    <p className="text-sm text-gray-600 mb-1">
                      📧 {enquete.reservation?.client?.email}
                    </p>
                    <p className="text-sm text-gray-600 mb-1">
                      📞 {formatPhoneNumber(enquete.reservation?.client?.telephone)}
                    </p>
                    <div className="mt-3 p-2 bg-gray-50 rounded">
                      <p className="text-sm font-medium">
                        🏨 {enquete.reservation?.chambre?.nom} ({enquete.reservation?.chambre?.type})
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        Du {new Date(enquete.reservation?.date_arrivee).toLocaleDateString('fr-CA')} au {new Date(enquete.reservation?.date_depart).toLocaleDateString('fr-CA')}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Enquête envoyée: {new Date(enquete.date_envoi).toLocaleDateString('fr-CA')}
                      </p>
                    </div>
                  </div>

                  {/* Réponse ou statut en attente */}
                  <div className="md:col-span-7">
                    {enquete.note ? (
                      <div className="h-full flex flex-col">
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-sm font-medium text-gray-700">Évaluation:</span>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <span
                                key={star}
                                className={`text-2xl ${
                                  star <= enquete.note ? 'text-yellow-500' : 'text-gray-300'
                                }`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                          <span className={`text-2xl font-bold ${getNoteColor(enquete.note)}`}>
                            {enquete.note}/5
                          </span>
                        </div>
                        {enquete.commentaire && (
                          <div className="flex-1 bg-blue-50 p-4 rounded-lg border-l-4 border-blue-600">
                            <p className="text-sm font-medium text-gray-700 mb-2">Commentaire du client:</p>
                            <p className="text-gray-800 italic">"{enquete.commentaire}"</p>
                          </div>
                        )}
                        {!enquete.commentaire && (
                          <div className="flex-1 flex items-center justify-center bg-gray-50 rounded-lg">
                            <p className="text-gray-500 text-sm">Aucun commentaire laissé</p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="h-full flex items-center justify-center bg-orange-50 rounded-lg p-6">
                        <div className="text-center">
                          <span className="text-4xl mb-2 block">⏳</span>
                          <p className="text-orange-700 font-medium">En attente de réponse</p>
                          <p className="text-sm text-orange-600 mt-1">
                            Le client n'a pas encore répondu à cette enquête
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default GestionEnquetes;
