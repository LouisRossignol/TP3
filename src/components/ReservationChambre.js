import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { promotionsService } from '../services/supabaseServices';

const ReservationChambre = () => {
  const { clientData } = useAuth();
  const [chambres, setChambres] = useState([]);
  const [chambresDisponibles, setChambresDisponibles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showReservationForm, setShowReservationForm] = useState(false);
  const [selectedChambre, setSelectedChambre] = useState(null);
  const [pricingEtape2, setPricingEtape2] = useState(null);
  const [etapeReservation, setEtapeReservation] = useState(1); // 1: dates et infos, 2: confirmation avec promotions
  const [promotionsFlash, setPromotionsFlash] = useState([]);
  const [selectedFlashPromos, setSelectedFlashPromos] = useState([]);
  
  // Filtres
  const [dateArrivee, setDateArrivee] = useState('');
  const [dateDepart, setDateDepart] = useState('');
  const [nbPersonnes, setNbPersonnes] = useState('');
  const [typeChambre, setTypeChambre] = useState('');

  // Formulaire de réservation
  const [formReservation, setFormReservation] = useState({
    date_arrivee: '',
    date_depart: '',
    nb_personne: 1
  });

  useEffect(() => {
    loadChambres();
  }, []);

  const loadChambres = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('chambre')
        .select('*')
        .eq('actif', true)
        .order('prix_brut', { ascending: true });

      if (error) throw error;
      
      setChambres(data || []);
      setChambresDisponibles(data || []);
    } catch (error) {
      console.error('Erreur chargement chambres:', error);
      alert('Erreur lors du chargement des chambres');
    } finally {
      setIsLoading(false);
    }
  };

  const checkDisponibilite = async () => {
    if (!dateArrivee || !dateDepart) {
      alert('Veuillez sélectionner des dates');
      return;
    }

    if (new Date(dateDepart) < new Date(dateArrivee)) {
      alert('La date de départ ne peut pas être avant la date d\'arrivée');
      return;
    }

    setIsLoading(true);
    try {
      // Récupérer toutes les réservations confirmées qui chevauchent la période
      const { data: reservations, error } = await supabase
        .from('reservation')
        .select('id_chambre')
        .eq('statut', 'confirmee')
        .or(`and(date_arrivee.lte.${dateDepart},date_depart.gte.${dateArrivee})`);

      if (error) throw error;

      // IDs des chambres réservées
      const chambresReservees = reservations.map(r => r.id_chambre);

      // Filtrer les chambres disponibles
      let disponibles = chambres.filter(c => !chambresReservees.includes(c.id_chambre));

      // Appliquer les autres filtres
      if (nbPersonnes) {
        disponibles = disponibles.filter(c => c.capacite >= parseInt(nbPersonnes));
      }
      if (typeChambre) {
        disponibles = disponibles.filter(c => c.type === typeChambre);
      }

      setChambresDisponibles(disponibles);
      
      if (disponibles.length === 0) {
        alert('Aucune chambre disponible pour ces critères');
      }
    } catch (error) {
      console.error('Erreur vérification disponibilité:', error);
      alert('Erreur lors de la vérification de disponibilité');
    } finally {
      setIsLoading(false);
    }
  };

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
      selectedChambre.prix_brut,
      nbNuits,
      formReservation.date_arrivee,
      formReservation.date_depart,
      newSelected
    );
    
    setPricingEtape2(pricing);
  };

  const ouvrirFormulaireReservation = (chambre) => {
    if (!clientData) {
      alert('Vous devez être connecté pour réserver');
      return;
    }

    setSelectedChambre(chambre);
    setFormReservation({
      date_arrivee: dateArrivee || '',
      date_depart: dateDepart || '',
      nb_personne: nbPersonnes || 1
    });
    setEtapeReservation(1);
    setPricingEtape2(null);
    setShowReservationForm(true);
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
      selectedChambre.prix_brut, 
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
        id_chambre: selectedChambre.id_chambre,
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
      setSelectedChambre(null);
      setEtapeReservation(1);
      setPricingEtape2(null);
      
      // Recharger les chambres disponibles seulement si des filtres sont définis
      if (dateArrivee && dateDepart) {
        checkDisponibilite();
      }
    } catch (error) {
      console.error('Erreur création réservation:', error);
      alert('Erreur lors de la création de la réservation: ' + error.message);
    }
  };

  const resetFilters = () => {
    setDateArrivee('');
    setDateDepart('');
    setNbPersonnes('');
    setTypeChambre('');
    setChambresDisponibles(chambres);
  };

  const today = new Date().toISOString().split('T')[0];

  if (!clientData) {
    return (
      <div className="p-6 text-center">
        <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <p className="font-bold">Connexion requise</p>
          <p>Vous devez être connecté pour réserver une chambre.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h2 className="text-3xl font-bold mb-6">Réserver une Chambre</h2>

      {/* Filtres de recherche */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        <h3 className="text-xl font-semibold mb-4">Rechercher une chambre disponible</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date d'arrivée *
            </label>
            <input
              type="date"
              value={dateArrivee}
              onChange={(e) => setDateArrivee(e.target.value)}
              min={today}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date de départ *
            </label>
            <input
              type="date"
              value={dateDepart}
              onChange={(e) => setDateDepart(e.target.value)}
              min={dateArrivee || today}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre de personnes
            </label>
            <input
              type="number"
              value={nbPersonnes}
              onChange={(e) => setNbPersonnes(e.target.value)}
              min="1"
              max="8"
              placeholder="1"
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type de chambre
            </label>
            <select
              value={typeChambre}
              onChange={(e) => setTypeChambre(e.target.value)}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les types</option>
              <option value="standard">Standard</option>
              <option value="deluxe">Deluxe</option>
              <option value="suite">Suite</option>
              <option value="familiale">Familiale</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={checkDisponibilite}
            disabled={!dateArrivee || !dateDepart}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Filtrer
          </button>
          <button
            onClick={resetFilters}
            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            Réinitialiser
          </button>
        </div>
      </div>

      {/* Liste des chambres disponibles */}
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : chambresDisponibles.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p className="text-lg">Aucune chambre disponible</p>
          <p className="text-sm mt-2">Essayez d'autres dates ou critères de recherche</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {chambresDisponibles.map((chambre) => (
            <div key={chambre.id_chambre} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              {chambre.photos && chambre.photos[0] && (
                <img
                  src={chambre.photos[0]}
                  alt={chambre.nom}
                  className="w-full h-48 object-cover"
                />
              )}
              
              <div className="p-4">
                <h3 className="text-xl font-semibold mb-2">{chambre.nom}</h3>
                
                <div className="space-y-2 mb-4">
                  <p className="text-gray-600">
                    <span className="font-medium">Type:</span> {chambre.type}
                  </p>
                  <p className="text-gray-600">
                    <span className="font-medium">Capacité:</span> {chambre.capacite} personne(s)
                  </p>
                  {chambre.etage && (
                    <p className="text-gray-600">
                      <span className="font-medium">Étage:</span> {chambre.etage}
                    </p>
                  )}
                  {chambre.vue && (
                    <p className="text-gray-600">
                      <span className="font-medium">Vue:</span> {chambre.vue}
                    </p>
                  )}
                  {chambre.description && (
                    <p className="text-gray-600 text-sm">{chambre.description}</p>
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {chambre.prix_brut}$<span className="text-sm text-gray-500">/nuit</span>
                  </p>
                  <button
                    onClick={() => ouvrirFormulaireReservation(chambre)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Réserver
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de réservation */}
      {showReservationForm && selectedChambre && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">
                  {etapeReservation === 1 ? 'Réservation - Étape 1/2' : 'Réservation - Étape 2/2'}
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

              <div className="mb-4">
                <p className="text-lg font-semibold">{selectedChambre.nom}</p>
                <p className="text-gray-600">{selectedChambre.type}</p>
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
                        max={selectedChambre.capacite}
                        required
                        className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Capacité maximale: {selectedChambre.capacite} personne(s)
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
                    const sousTotal = selectedChambre.prix_brut * nbNuits;
                    return (
                      <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                        <p className="text-sm text-gray-600">Prix par nuit: <span className="font-semibold">{selectedChambre.prix_brut}$</span></p>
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
                    
                    <p className="text-sm text-gray-600">Prix par nuit: <span className="font-semibold">{selectedChambre.prix_brut}$</span></p>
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

export default ReservationChambre;