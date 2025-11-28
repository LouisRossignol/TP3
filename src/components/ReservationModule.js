import React, { useState } from 'react';
import { useReservations } from '../hooks/useReservations';
import { useChambres } from '../hooks/useChambres';
import { useAuth } from '../contexts/AuthContext';

const ReservationModule = () => {
  const { clientData, isAuthenticated, loading: authLoading } = useAuth();
  
  // Attendre que l'auth soit initialisée avant d'appeler useReservations
  const clientId = clientData?.id_client;
  const { reservations, loading: reservationsLoading, error: reservationsError, createReservation } = useReservations(clientId);
  const { chambres, loading: chambresLoading } = useChambres();
  
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    id_chambre: '',
    date_arrivee: '',
    date_depart: ''
  });
  const [submitting, setSubmitting] = useState(false);
  
  // États pour le tri
  const [sortConfig, setSortConfig] = useState({
    key: 'date_reservation',
    direction: 'desc'
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Vérifications d'authentification
    if (authLoading) {
      alert('Authentification en cours, veuillez patienter...');
      return;
    }
    
    if (!isAuthenticated || !clientData) {
      alert('Vous devez être connecté pour faire une réservation');
      return;
    }

    // Vérifications de validation
    if (!formData.id_chambre || !formData.date_arrivee || !formData.date_depart) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    setSubmitting(true);
    try {
      // Calculer le nombre de nuits
      const dateArrivee = new Date(formData.date_arrivee);
      const dateDepart = new Date(formData.date_depart);
      
      if (dateDepart < dateArrivee) {
        alert('La date de départ ne peut pas être avant la date d\'arrivée');
        setSubmitting(false);
        return;
      }
      
      const nbNuits = Math.max(1, Math.ceil((dateDepart - dateArrivee) / (1000 * 60 * 60 * 24)));

      // Trouver la chambre sélectionnée pour le prix
      const chambreSelectionnee = chambres.find(c => c.id_chambre === formData.id_chambre);
      
      if (!chambreSelectionnee) {
        throw new Error('Chambre non trouvée');
      }

      // Calculer le prix total
      const prixTotal = chambreSelectionnee.prix_brut * nbNuits;

      const reservationData = {
        id_client: clientData.id_client,
        id_chambre: formData.id_chambre,
        date_reservation: new Date().toISOString(),
        date_arrivee: formData.date_arrivee,
        date_depart: formData.date_depart,
        prix_total: prixTotal,
        statut: 'en attente'
      };

      await createReservation(reservationData);
      
      // Réinitialiser le formulaire
      setFormData({
        id_chambre: '',
        date_arrivee: '',
        date_depart: ''
      });
      setShowForm(false);
      
      alert('Réservation créée avec succès !');
    } catch (error) {
      console.error('Erreur lors de la création de la réservation:', error);
      alert('Erreur lors de la création de la réservation: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Fonctions de filtrage et tri
  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Filtrer et trier les réservations
  const filteredAndSortedReservations = React.useMemo(() => {
    // Pas de filtrage pour l'instant, juste tri
    let filtered = [...reservations];

    // Tri
    filtered.sort((a, b) => {
      let aValue = a[sortConfig.key];
      let bValue = b[sortConfig.key];
      
      if (sortConfig.key === 'date_arrivee' || sortConfig.key === 'date_depart' || sortConfig.key === 'date_reservation') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      }
      
      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1;
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1;
      }
      return 0;
    });

    return filtered;
  }, [reservations, sortConfig]);

  // Fonctions utilitaires
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-CA');
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(price);
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return '↕️';
    }
    return sortConfig.direction === 'asc' ? '↑' : '↓';
  };

  // États de chargement et d'erreur - après tous les hooks
  if (authLoading) {
    return (
      <div className="p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Vérification de l'authentification...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="p-6">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <p className="font-bold">Authentification requise</p>
          <p>Vous devez être connecté pour accéder aux réservations.</p>
        </div>
      </div>
    );
  }

  if (reservationsLoading || chambresLoading) {
    return (
      <div className="p-6 flex justify-center items-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Chargement des réservations...</span>
      </div>
    );
  }

  if (reservationsError) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p className="font-bold">Erreur de chargement</p>
          <p>{reservationsError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Mes Réservations</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            {showForm ? 'Annuler' : 'Nouvelle Réservation'}
          </button>
        </div>

        {/* Formulaire de nouvelle réservation */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Nouvelle Réservation</h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Chambre</label>
                <select
                  name="id_chambre"
                  value={formData.id_chambre}
                  onChange={handleChange}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Sélectionner une chambre</option>
                  {chambres?.map(chambre => (
                    <option key={chambre.id_chambre} value={chambre.id_chambre}>
                      {chambre.nom} - {formatPrice(chambre.prix_brut)}/nuit
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Date d'arrivée</label>
                <input
                  type="date"
                  name="date_arrivee"
                  value={formData.date_arrivee}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Date de départ</label>
                <input
                  type="date"
                  name="date_depart"
                  value={formData.date_depart}
                  onChange={handleChange}
                  min={formData.date_arrivee || new Date().toISOString().split('T')[0]}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div className="md:col-span-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full md:w-auto px-6 py-2 rounded-md transition-colors ${
                    submitting 
                      ? 'bg-gray-400 cursor-not-allowed' 
                      : 'bg-green-600 hover:bg-green-700'
                  } text-white`}
                >
                  {submitting ? 'Création en cours...' : 'Créer la réservation'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Liste des réservations */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold">
              Réservations ({filteredAndSortedReservations.length})
            </h3>
          </div>

          {filteredAndSortedReservations.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg">Aucune réservation trouvée</p>
              <p>Créez votre première réservation en cliquant sur "Nouvelle Réservation".</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('chambre')}
                    >
                      Chambre {getSortIcon('chambre')}
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('date_arrivee')}
                    >
                      Arrivée {getSortIcon('date_arrivee')}
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('date_depart')}
                    >
                      Départ {getSortIcon('date_depart')}
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('prix_total')}
                    >
                      Prix total {getSortIcon('prix_total')}
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('statut')}
                    >
                      Statut {getSortIcon('statut')}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredAndSortedReservations.map((reservation) => (
                    <tr key={reservation.id_reservation} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {reservation.chambre?.nom || `Chambre ${reservation.id_chambre}`}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(reservation.date_arrivee)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(reservation.date_depart)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPrice(reservation.prix_total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          reservation.statut === 'confirmé' ? 'bg-green-100 text-green-800' :
                          reservation.statut === 'en attente' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {reservation.statut}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReservationModule;