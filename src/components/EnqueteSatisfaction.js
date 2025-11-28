import React, { useState, useEffect, useCallback } from 'react';
import { enqueteService } from '../services/enqueteService';

const EnqueteSatisfaction = ({ clientId }) => {
  const [enquetes, setEnquetes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEnquete, setSelectedEnquete] = useState(null);
  const [formData, setFormData] = useState({
    note: 0,
    commentaire: ''
  });

  const loadEnquetes = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await enqueteService.getEnquetesByClient(clientId);
      setEnquetes(data);
    } catch (error) {
      console.error('Erreur chargement enquêtes:', error);
    } finally {
      setIsLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadEnquetes();
  }, [loadEnquetes]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.note === 0) {
      alert('Veuillez sélectionner une note');
      return;
    }

    try {
      await enqueteService.repondreEnquete(
        selectedEnquete.id_enquete,
        formData.note,
        formData.commentaire
      );

      alert('Merci pour votre retour !');
      setSelectedEnquete(null);
      setFormData({ note: 0, commentaire: '' });
      loadEnquetes();
    } catch (error) {
      console.error('Erreur soumission enquête:', error);
      alert('Erreur lors de la soumission de votre réponse');
    }
  };

  const ouvrirEnquete = (enquete) => {
    setSelectedEnquete(enquete);
    setFormData({
      note: enquete.note || 0,
      commentaire: enquete.commentaire || ''
    });
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (enquetes.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <p className="text-gray-600">Aucune enquête de satisfaction en attente</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-semibold mb-4">Enquêtes de satisfaction</h3>
      
      {enquetes.map((enquete) => (
        <div key={enquete.id_enquete} className="bg-white rounded-lg shadow-md p-4 border border-gray-200">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h4 className="font-semibold text-lg">
                {enquete.reservation?.chambre?.nom || 'Chambre'} - {enquete.reservation?.chambre?.type}
              </h4>
              <p className="text-sm text-gray-600 mt-1">
                Séjour du {new Date(enquete.reservation.date_arrivee).toLocaleDateString('fr-CA')} au {new Date(enquete.reservation.date_depart).toLocaleDateString('fr-CA')}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Enquête envoyée le {new Date(enquete.date_envoi).toLocaleDateString('fr-CA')}
              </p>

              {enquete.note ? (
                <div className="mt-3 bg-green-50 p-3 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium">Votre note:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span key={star} className={star <= enquete.note ? 'text-yellow-500' : 'text-gray-300'}>
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                  {enquete.commentaire && (
                    <p className="text-sm text-gray-700 italic">
                      "{enquete.commentaire}"
                    </p>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => ouvrirEnquete(enquete)}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Répondre à l'enquête
                </button>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Modal de réponse */}
      {selectedEnquete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">Enquête de satisfaction</h3>
                <button
                  onClick={() => {
                    setSelectedEnquete(null);
                    setFormData({ note: 0, commentaire: '' });
                  }}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="mb-4 bg-gray-50 p-3 rounded-lg">
                <p className="font-semibold">{selectedEnquete.reservation?.chambre?.nom}</p>
                <p className="text-sm text-gray-600">
                  Séjour du {new Date(selectedEnquete.reservation.date_arrivee).toLocaleDateString('fr-CA')} au {new Date(selectedEnquete.reservation.date_depart).toLocaleDateString('fr-CA')}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Comment évaluez-vous votre séjour ? *
                  </label>
                  <div className="flex gap-2 justify-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setFormData({ ...formData, note: star })}
                        className="text-4xl focus:outline-none hover:scale-110 transition-transform"
                      >
                        <span className={star <= formData.note ? 'text-yellow-500' : 'text-gray-300'}>
                          ★
                        </span>
                      </button>
                    ))}
                  </div>
                  {formData.note > 0 && (
                    <p className="text-center text-sm text-gray-600 mt-2">
                      {formData.note === 1 && 'Très insatisfait'}
                      {formData.note === 2 && 'Insatisfait'}
                      {formData.note === 3 && 'Neutre'}
                      {formData.note === 4 && 'Satisfait'}
                      {formData.note === 5 && 'Très satisfait'}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Commentaire (optionnel)
                  </label>
                  <textarea
                    value={formData.commentaire}
                    onChange={(e) => setFormData({ ...formData, commentaire: e.target.value })}
                    rows="4"
                    placeholder="Partagez votre expérience avec nous..."
                    className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEnquete(null);
                      setFormData({ note: 0, commentaire: '' });
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Envoyer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnqueteSatisfaction;
