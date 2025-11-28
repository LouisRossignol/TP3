import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useReservations } from '../hooks/useReservations';
import EnqueteSatisfaction from './EnqueteSatisfaction';
import "../App.css";

const ClientDashboard = () => {
  const { clientData, isAuthenticated } = useAuth();
  const { reservations, loading: reservationsLoading } = useReservations(clientData?.id_client);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-CA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-CA', {
      style: 'currency',
      currency: 'CAD'
    }).format(price);
  };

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

  const formatPostalCode = (postalCode) => {
    if (!postalCode) return 'Non renseigné';
    
    // Supprimer les espaces et convertir en majuscules
    const cleaned = postalCode.replace(/\s/g, '').toUpperCase();
    
    // Appliquer le format canadien A1A 1A1
    if (cleaned.length === 6) {
      return `${cleaned.substring(0, 3)} ${cleaned.substring(3)}`;
    }
    
    // Si le format n'est pas standard, retourner en majuscules
    return cleaned;
  };

  const getStatusBadgeClass = (statut) => {
    switch (statut) {
      case 'confirmee':
        return 'bg-green-100 text-green-800';
      case 'en attente':
        return 'bg-yellow-100 text-yellow-800';
      case 'annulee':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="p-6 bg-gray-100">
        <div className="text-center">
          <p className="text-gray-600">Vous devez être connecté pour accéder à votre profil.</p>
        </div>
      </section>
    );
  }

  if (!clientData) {
    return (
      <section className="p-6 bg-gray-100">
        <div className="text-center">
          <p className="text-gray-600">Chargement de votre profil...</p>
        </div>
      </section>
    );
  }
  return (
    <section className="p-6 bg-gray-100">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* colonne gauche sur toute la hauteur */}
        <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-md overflow-y-auto max-h-[500px]">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Historique des réservations</h2>
          {reservationsLoading ? (
            <p className="text-gray-500">Chargement des réservations...</p>
          ) : reservations.length > 0 ? (
            <div className="space-y-3">
              {reservations.map((reservation) => (
                <div key={reservation.id_reservation} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-sm">{reservation.chambre?.nom || 'Chambre inconnue'}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeClass(reservation.statut)}`}>
                      {reservation.statut}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-1">
                    Du {formatDate(reservation.date_arrivee)} au {formatDate(reservation.date_depart)}
                  </p>
                  <p className="text-xs text-gray-600 mb-1">
                    Type: {reservation.chambre?.type}
                  </p>
                  <p className="text-sm font-semibold text-blue-600">
                    {formatPrice(reservation.prix_total)}
                  </p>
                  <p className="text-xs text-gray-500">
                    Réservé le {formatDate(reservation.date_reservation)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">Aucune réservation enregistrée.</p>
          )}
        </div>

        {/* Colonne droite : Profil du client et Programme de fidélité empilés */}
        <div className="md:col-span-2 flex flex-col gap-6">

          {/* Profil du client */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold text-slate-800 mb-4">Informations du profil</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-gray-700">Prénom : <span className="font-semibold">{clientData.prenom}</span></p>
                <p className="text-gray-700">Nom : <span className="font-semibold">{clientData.nom}</span></p>
                <p className="text-gray-700">Email : <span className="font-semibold">{clientData.email}</span></p>
                <p className="text-gray-700">Téléphone : <span className="font-semibold">{formatPhoneNumber(clientData.telephone)}</span></p>
              </div>
              <div>
                <p className="text-gray-700">Adresse :</p>
                <p className="text-sm text-gray-600 ml-2">
                  {clientData.num_civic} {clientData.nom_rue}<br/>
                  {clientData.ville}, {formatPostalCode(clientData.code_postal)}
                </p>
                <p className="text-gray-700 mt-2">Type : <span className="font-semibold">{clientData.type}</span></p>
                <p className="text-gray-700">Membre depuis : <span className="font-semibold">
                  {formatDate(clientData.date_inscription)}
                </span></p>
              </div>
            </div>
          </div>

          {/* Programme de fidélité */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-bold text-slate-800 mb-4">Programme de fidélité</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="bg-blue-100 p-4 rounded-lg">
                  <h3 className="text-2xl font-bold text-blue-600">{clientData.points_fidelite || 0}</h3>
                  <p className="text-sm text-gray-600">Points accumulés</p>
                </div>
              </div>
              <div className="text-center">
                <div className="bg-green-100 p-4 rounded-lg">
                  <h3 className="text-lg font-bold text-green-600">
                    {clientData.points_fidelite >= 1000 ? 'Gold' : 
                     clientData.points_fidelite >= 500 ? 'Silver' : 'Bronze'}
                  </h3>
                  <p className="text-sm text-gray-600">Niveau de fidélité</p>
                </div>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 p-4 rounded-lg">
                  <h3 className="text-lg font-bold text-purple-600">{reservations.length}</h3>
                  <p className="text-sm text-gray-600">Réservations</p>
                </div>
              </div>
            </div>
            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-semibold mb-2">Avantages disponibles :</h3>
              <ul className="text-sm text-gray-700 space-y-1">
                {clientData.points_fidelite >= 1000 && (
                  <li className="flex items-center"><span className="text-green-500 mr-2">✓</span>Surclassement gratuit (selon disponibilité)</li>
                )}
                {clientData.points_fidelite >= 500 && (
                  <li className="flex items-center"><span className="text-green-500 mr-2">✓</span>Check-in/Check-out prioritaire</li>
                )}
                {clientData.points_fidelite >= 100 && (
                  <li className="flex items-center"><span className="text-green-500 mr-2">✓</span>Wi-Fi gratuit</li>
                )}
                <li className="flex items-center"><span className="text-green-500 mr-2">✓</span>1 point = 2$ dépensé</li>
              </ul>
            </div>
          </div>

          {/* Enquêtes de satisfaction */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <EnqueteSatisfaction clientId={clientData.id_client} />
          </div>

        </div>
      </div>
    </section>
  );
};


export default ClientDashboard;