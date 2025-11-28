import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { promotionsService } from '../services/supabaseServices';

const DetailsChambre = ({ chambre, onRetour }) => {
  const { clientData } = useAuth();
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [pricingEtape2, setPricingEtape2] = useState(null);
  const [etapeReservation, setEtapeReservation] = useState(1); // 1: dates et infos, 2: confirmation avec promotions
  const [promotionsFlash, setPromotionsFlash] = useState([]);
  const [selectedFlashPromos, setSelectedFlashPromos] = useState([]);
  const [formReservation, setFormReservation] = useState({
    date_arrivee: '',
    date_depart: '',
    nb_personne: 1
  });

  const today = new Date().toISOString().split('T')[0];

  const calculatePriceWithPromotions = async (prixBrut, nbNuits, dateArrivee, dateDepart, flashPromosIds = []) => {
    let prixTotal = prixBrut * nbNuits;
    let reductions = [];
    let prixCourant = prixTotal;

    try {
      // Récupérer les promotions valides pour la période de réservation
      const promotionsValides = await promotionsService.getActivePromotionsForDates(dateArrivee, dateDepart);

      // Appliquer les promotions automatiques (saison, fidelite) une après l'autre
      promotionsValides.forEach(promo => {
        const reduction = (prixCourant * promo.pourcentage) / 100;
        prixCourant = Math.max(0, prixCourant - reduction);
        reductions.push({
          id: promo.id_promotion,
          nom: promo.nom,
          type: promo.type,
          pourcentage: promo.pourcentage,
          montant: reduction,
          prixApres: prixCourant
        });
      });

      // Appliquer les promotions flash sélectionnées
      if (flashPromosIds.length > 0) {
        const flashPromos = await promotionsService.getFlashPromotions(dateArrivee, dateDepart);
        const selectedFlash = flashPromos.filter(promo => flashPromosIds.includes(promo.id_promotion));
        
        selectedFlash.forEach(promo => {
          const reduction = (prixCourant * promo.pourcentage) / 100;
          prixCourant = Math.max(0, prixCourant - reduction);
          reductions.push({
            id: promo.id_promotion,
            nom: promo.nom,
            type: promo.type,
            pourcentage: promo.pourcentage,
            montant: reduction,
            prixApres: prixCourant
          });
        });
      }
    } catch (error) {
      console.error('Erreur lors du calcul des promotions:', error);
    }

    const totalReduction = prixTotal - prixCourant;

    return {
      prixBrut: prixBrut,
      nbNuits: nbNuits,
      sousTotal: prixTotal,
      reductions: reductions,
      totalReduction: totalReduction,
      prixFinal: prixCourant
    };
  };

  const handleFlashPromoToggle = async (promoId) => {
    const newSelected = selectedFlashPromos.includes(promoId)
      ? selectedFlashPromos.filter(id => id !== promoId)
      : [...selectedFlashPromos, promoId];
    
    setSelectedFlashPromos(newSelected);

    // Recalculer le prix avec les promotions flash sélectionnées
    const dateArr = new Date(formReservation.date_arrivee);
    const dateDep = new Date(formReservation.date_depart);
    const nbNuits = Math.max(1, Math.ceil((dateDep - dateArr) / (1000 * 60 * 60 * 24)));
    
    const pricing = await calculatePriceWithPromotions(
      chambre.prix_brut,
      nbNuits,
      formReservation.date_arrivee,
      formReservation.date_depart,
      newSelected
    );
    
    setPricingEtape2(pricing);
  };

  const handleSuivant = async (e) => {
    e.preventDefault();

    // Charger les promotions flash disponibles
    try {
      const flashPromos = await promotionsService.getFlashPromotions(
        formReservation.date_arrivee,
        formReservation.date_depart
      );
      setPromotionsFlash(flashPromos);
    } catch (error) {
      console.error('Erreur chargement promotions flash:', error);
      setPromotionsFlash([]);
    }

    // Calculer le pricing avec les promotions avant de passer à l'étape 2
    const dateArr = new Date(formReservation.date_arrivee);
    const dateDep = new Date(formReservation.date_depart);
    const nbNuits = Math.max(1, Math.ceil((dateDep - dateArr) / (1000 * 60 * 60 * 24)));
    
    const pricing = await calculatePriceWithPromotions(
      chambre.prix_brut, 
      nbNuits, 
      formReservation.date_arrivee, 
      formReservation.date_depart
    );
    
    setPricingEtape2(pricing);
    setEtapeReservation(2);
  };

  const handleReservation = async (e) => {
    e.preventDefault();

    if (!clientData) {
      alert('Vous devez être connecté pour réserver');
      return;
    }

    if (!pricingEtape2) {
      alert('Erreur: le calcul des prix n\'est pas disponible');
      return;
    }

    try {
      const reservationData = {
        id_client: clientData.id_client,
        id_chambre: chambre.id_chambre,
        date_arrivee: formReservation.date_arrivee,
        date_depart: formReservation.date_depart,
        prix_total: pricingEtape2.prixFinal,
        statut: 'en attente'
      };

      const { error } = await supabase
        .from('reservation')
        .insert([reservationData])
        .select();

      if (error) throw error;

      let message = `Réservation envoyée avec succès !\n${pricingEtape2.nbNuits} nuit(s)\n`;
      if (pricingEtape2.reductions.length > 0) {
        message += `Prix brut: ${pricingEtape2.sousTotal.toFixed(2)}$\n`;
        pricingEtape2.reductions.forEach(r => {
          message += `- ${r.nom} (${r.type}): -${r.montant.toFixed(2)}$ (-${r.pourcentage}%)\n`;
        });
        message += `Prix final: ${pricingEtape2.prixFinal.toFixed(2)}$\n`;
      } else {
        message += `Prix total: ${pricingEtape2.prixFinal.toFixed(2)}$\n`;
      }
      message += 'Elle sera confirmée par un gestionnaire.';

      alert(message);
      setShowReservationForm(false);
      setEtapeReservation(1);
      setPricingEtape2(null);
      setFormReservation({
        date_arrivee: '',
        date_depart: '',
        nb_personne: 1
      });
    } catch (error) {
      console.error('Erreur création réservation:', error);
      alert('Erreur lors de la création de la réservation: ' + error.message);
    }
  };

  if (!chambre) return null;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <button
        onClick={onRetour}
        className="mb-6 flex items-center gap-2 text-blue-600 hover:text-blue-800"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
        </svg>
        Retour à la liste
      </button>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Galerie d'images */}
        {chambre.photos && chambre.photos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 p-4">
            {chambre.photos.map((photo, index) => (
              <img
                key={index}
                src={photo}
                alt={`${chambre.nom} - ${index + 1}`}
                className="w-full h-64 object-cover rounded-lg"
              />
            ))}
          </div>
        )}

        {/* Informations détaillées */}
        <div className="p-6">
          <h1 className="text-3xl font-bold mb-4">{chambre.nom}</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h3 className="text-xl font-semibold mb-3">Informations générales</h3>
              <div className="space-y-2">
                <p className="text-gray-700">
                  <span className="font-medium">Type:</span> {chambre.type}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Capacité:</span> {chambre.capacite} personne(s)
                </p>
                {chambre.etage && (
                  <p className="text-gray-700">
                    <span className="font-medium">Étage:</span> {chambre.etage}
                  </p>
                )}
                {chambre.vue && (
                  <p className="text-gray-700">
                    <span className="font-medium">Vue:</span> {chambre.vue}
                  </p>
                )}
                <p className="text-gray-700">
                  <span className="font-medium">Statut:</span>{' '}
                  <span className="text-green-600 font-semibold">
                    {chambre.actif ? 'Disponible' : 'Non disponible'}
                  </span>
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-3">Tarif</h3>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-4xl font-bold text-blue-600 mb-2">
                  {chambre.prix_brut}$
                </p>
                <p className="text-gray-600">par nuit</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {chambre.description && (
            <div className="mb-6">
              <h3 className="text-xl font-semibold mb-3">Description</h3>
              <p className="text-gray-700 leading-relaxed">{chambre.description}</p>
            </div>
          )}

          {/* Bouton de réservation */}
          {clientData ? (
            <div className="mt-6">
              <button
                onClick={() => {
                  setEtapeReservation(1);
                  setPricingEtape2(null);
                  setShowReservationForm(true);
                }}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
              >
                Réserver cette chambre
              </button>
            </div>
          ) : (
            <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-yellow-800">Vous devez être connecté pour réserver cette chambre.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de réservation */}
      {showReservationForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">
                  {etapeReservation === 1 ? 'Réserver - Étape 1/2' : 'Réserver - Étape 2/2'}
                </h3>
                <button
                  onClick={() => {
                    setShowReservationForm(false);
                    setEtapeReservation(1);
                  }}
                  className="text-gray-500 hover:text-gray-700 text-2xl"
                >
                  ×
                </button>
              </div>

              <form onSubmit={etapeReservation === 1 ? handleSuivant : handleReservation} className="space-y-4">
                {etapeReservation === 1 && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date d'arrivée *
                      </label>
                      <input
                        type="date"
                        value={formReservation.date_arrivee}
                        onChange={(e) => setFormReservation({...formReservation, date_arrivee: e.target.value})}
                        min={today}
                        required
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date de départ *
                      </label>
                      <input
                        type="date"
                        value={formReservation.date_depart}
                        onChange={(e) => setFormReservation({...formReservation, date_depart: e.target.value})}
                        min={formReservation.date_arrivee || today}
                        required
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nombre de personnes *
                      </label>
                      <input
                        type="number"
                        value={formReservation.nb_personne}
                        onChange={(e) => setFormReservation({...formReservation, nb_personne: e.target.value})}
                        min="1"
                        max={chambre.capacite}
                        required
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Capacité maximale: {chambre.capacite} personne(s)
                      </p>
                    </div>
                  </>
                )}

                {/* Étape 1: Affichage du sous-total uniquement */}
                {etapeReservation === 1 && formReservation.date_arrivee && formReservation.date_depart && (() => {
                  const dateArr = new Date(formReservation.date_arrivee);
                  const dateDep = new Date(formReservation.date_depart);
                  const nbNuits = Math.max(1, Math.ceil((dateDep - dateArr) / (1000 * 60 * 60 * 24)));
                  
                  if (nbNuits > 0) {
                    const sousTotal = chambre.prix_brut * nbNuits;
                    return (
                      <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                        <p className="text-sm text-gray-600">Prix par nuit: <span className="font-semibold">{chambre.prix_brut}$</span></p>
                        <hr className="my-2" />
                        <p className="text-sm text-gray-600">
                          Nombre de nuits: <span className="font-semibold">{nbNuits}</span>
                        </p>
                        <p className="text-lg font-bold text-gray-800">
                          Sous-total: {sousTotal.toFixed(2)}$
                        </p>
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* Étape 2: Affichage avec promotions */}
                {etapeReservation === 2 && pricingEtape2 && (
                  <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                    <div className="mb-3 pb-3 border-b border-gray-300">
                      <p className="text-sm text-gray-600 mb-1">Date d'arrivée: <span className="font-semibold">{new Date(formReservation.date_arrivee).toLocaleDateString('fr-CA')}</span></p>
                      <p className="text-sm text-gray-600 mb-1">Date de départ: <span className="font-semibold">{new Date(formReservation.date_depart).toLocaleDateString('fr-CA')}</span></p>
                      <p className="text-sm text-gray-600">Nombre de personnes: <span className="font-semibold">{formReservation.nb_personne}</span></p>
                    </div>
                    
                    <p className="text-sm text-gray-600">Prix par nuit: <span className="font-semibold">{chambre.prix_brut}$</span></p>
                    <p className="text-sm text-gray-600">
                      Nombre de nuits: <span className="font-semibold">{pricingEtape2.nbNuits}</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      Sous-total: <span className="font-semibold">{pricingEtape2.sousTotal.toFixed(2)}$</span>
                    </p>

                    {/* Promotions Flash disponibles */}
                    {promotionsFlash.length > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-3">
                        <p className="text-sm font-bold text-yellow-800 mb-2">⚡ Promotions Flash disponibles</p>
                        <div className="space-y-2">
                          {promotionsFlash.map((promo) => (
                            <label key={promo.id_promotion} className="flex items-center gap-2 cursor-pointer p-2 hover:bg-yellow-100 rounded">
                              <input
                                type="checkbox"
                                checked={selectedFlashPromos.includes(promo.id_promotion)}
                                onChange={() => handleFlashPromoToggle(promo.id_promotion)}
                                className="w-4 h-4"
                              />
                              <div className="flex-1">
                                <span className="text-sm font-semibold text-yellow-900">{promo.nom}</span>
                                <span className="text-xs text-yellow-700 ml-2">-{promo.pourcentage}%</span>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {pricingEtape2.reductions.length > 0 && (
                      <>
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-2">
                          <p className="text-sm font-bold text-green-800 mb-2">🎉 Promotions appliquées</p>
                          {pricingEtape2.reductions.map((reduction, idx) => (
                            <div key={idx} className="mb-1">
                              <p className="text-sm font-semibold text-green-900">• {reduction.nom}</p>
                              <div className="text-xs text-green-700 flex justify-between ml-4">
                                <span>Type: {reduction.type}</span>
                                <span className="font-semibold">-{reduction.montant.toFixed(2)}$ (-{reduction.pourcentage}%)</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <hr className="my-2" />
                      </>
                    )}
                    
                    {pricingEtape2.reductions.length === 0 && (
                      <div className="bg-gray-100 border border-gray-200 rounded-lg p-2 mt-2">
                        <p className="text-xs text-gray-600 text-center">Aucune promotion applicable pour cette réservation</p>
                      </div>
                    )}
                    
                    <p className="text-lg font-bold text-blue-600">
                      Prix final: {pricingEtape2.prixFinal.toFixed(2)}$
                    </p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  {etapeReservation === 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowReservationForm(false);
                          setEtapeReservation(1);
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Suivant
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setEtapeReservation(1)}
                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                      >
                        Retour
                      </button>
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        Confirmer la réservation
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DetailsChambre;