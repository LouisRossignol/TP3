import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

const ListePromotions = ({ isOpen, onClose }) => {
  const [promotions, setPromotions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadPromotions();
    }
  }, [isOpen]);

  const loadPromotions = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('promotion')
        .select('*')
        .order('date_debut', { ascending: false });

      if (error) throw error;
      
      setPromotions(data || []);
    } catch (error) {
      console.error('Erreur chargement promotions:', error);
      alert('Erreur lors du chargement des promotions');
    } finally {
      setIsLoading(false);
    }
  };

  const deletePromotion = async (id) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette promotion ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('promotion')
        .delete()
        .eq('id_promotion', id);

      if (error) throw error;

      alert('Promotion supprimée avec succès');
      loadPromotions();
    } catch (error) {
      console.error('Erreur suppression promotion:', error);
      alert('Erreur lors de la suppression de la promotion');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

  const isPromotionActive = (promotion) => {
    const now = new Date();
    const debut = new Date(promotion.date_debut);
    const fin = new Date(promotion.date_fin);
    return now >= debut && now <= fin;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              Liste des Promotions ({promotions.length})
            </h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : promotions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg">Aucune promotion trouvée</p>
              <p className="text-sm mt-2">Créez votre première promotion en cliquant sur "Ajouter une Promotion"</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nom
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Réduction
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Début
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date Fin
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {promotions.map((promotion) => {
                    const isActive = isPromotionActive(promotion);
                    return (
                      <tr key={promotion.id_promotion} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">
                          {promotion.nom}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {promotion.type ? (
                            <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                              {promotion.type}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {promotion.pourcentage !== null ? (
                            <span className="font-semibold text-green-600">
                              -{promotion.pourcentage}%
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {formatDate(promotion.date_debut)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {formatDate(promotion.date_fin)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {isActive ? (
                            <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">
                              Inactive
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 max-w-xs truncate">
                          {promotion.description || '-'}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <button
                            onClick={() => deletePromotion(promotion.id_promotion)}
                            className="text-red-600 hover:text-red-800 font-medium"
                          >
                            Supprimer
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ListePromotions;