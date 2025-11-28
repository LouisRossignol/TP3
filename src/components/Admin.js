import "../App.css";
import FormulaireChambre from "./FormulaireChambre";
import FormulairePromotion from "./FormulairePromotion";
import ListePromotions from "./ListePromotions";
import GestionEnquetes from "./GestionEnquetes";
import { useAdminDashboard } from '../hooks/useAdminDashboard';
import { useState, useRef, useEffect } from 'react';
import VisualCalendar from './VisualCalendar';

const HotelDashboard = () => {
    // Démarrer en vue mois sur le mois actuel
    const [selectedDate, setSelectedDate] = useState(() => {
        const today = new Date();
        // S'assurer qu'on est au début du mois actuel
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });
    const [selectedRooms, setSelectedRooms] = useState([]);
    const selectedRoomsRef = useRef([]);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [showChambreForm, setShowChambreForm] = useState(false);
    const [showPromotionForm, setShowPromotionForm] = useState(false);
    const [showListePromotions, setShowListePromotions] = useState(false);
    const [showGestionEnquetes, setShowGestionEnquetes] = useState(false);
    
    // Mettre à jour la ref quand selectedRooms change
    useEffect(() => {
        const roomsChanged = JSON.stringify(selectedRoomsRef.current) !== JSON.stringify(selectedRooms);
        selectedRoomsRef.current = selectedRooms;
        if (roomsChanged && selectedRooms.length >= 0) {
            setRefreshTrigger(prev => prev + 1);
        }
    }, [selectedRooms]);
    
    const { dashboardData, loading, error, acceptReservation, refuseReservation, refreshData } = useAdminDashboard('mois', selectedDate, selectedRoomsRef);
    
    // Rafraîchir les données quand les rooms sélectionnées changent
    useEffect(() => {
        if (refreshTrigger > 0) {
            refreshData();
        }
    }, [refreshTrigger, refreshData]);
    
    const navigateDate = (direction) => {
        const newDate = new Date(selectedDate);
        // Seulement navigation par mois
        newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
        setSelectedDate(newDate);
    };
    
    const goToToday = () => {
        const today = new Date();
        const currentMonthDate = new Date(today.getFullYear(), today.getMonth(), 1);
        setSelectedDate(currentMonthDate);
    };
    
    const toggleRoom = (roomId) => {
        setSelectedRooms(prev => 
            prev.includes(roomId) 
                ? prev.filter(id => id !== roomId)
                : [...prev, roomId]
        );
    };
    
    const selectAllRooms = () => {
        setSelectedRooms(dashboardData.allRooms?.map(r => r.id_chambre) || []);
    };
    
    const deselectAllRooms = () => {
        setSelectedRooms([]);
    };
    
    const getPeriodTitle = () => {
        // Utiliser directement selectedDate au lieu de dateRange.start
        // pour éviter les problèmes de fuseau horaire
        return `${selectedDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`;
    };
    
    const handleAcceptReservation = async (reservationId) => {
        if (window.confirm('Voulez-vous confirmer cette réservation ?')) {
            await acceptReservation(reservationId);
        }
    };
    
    const handleRefuseReservation = async (reservationId) => {
        if (window.confirm('Voulez-vous refuser cette réservation ?')) {
            await refuseReservation(reservationId);
        }
    };

    const handleChambreAdded = () => {
        refreshData();
    };

    const handlePromotionAdded = () => {
        refreshData();
    };
    
    if (loading) {
        return (
            <div className="p-6 flex justify-center items-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="p-6">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                    <p className="font-bold">Erreur de chargement</p>
                    <p>{error}</p>
                </div>
            </div>
        );
    }
    
    const { pendingReservations, calendarData, allRooms, occupation } = dashboardData;
    const total = occupation.occupees + occupation.libres;
    const taux = total > 0 ? ((occupation.occupees / total) * 100).toFixed(2) : "0.00";
    
    return (
        <section className="p-6 bg-white-100">
            {/* Titre principal et boutons */}
            <div className="mb-6 flex justify-between items-center">
                <h1 className="text-3xl font-bold text-gray-800">Tableau de bord administrateur</h1>
                <div className="flex gap-3">
                    <button
                        onClick={() => setShowChambreForm(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Ajouter une Chambre
                    </button>
                    <button
                        onClick={() => setShowPromotionForm(true)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        Ajouter une Promotion
                    </button>
                    <button
                        onClick={() => setShowListePromotions(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                        Voir les Promotions
                    </button>
                    <button
                        onClick={() => setShowGestionEnquetes(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                        </svg>
                        Enquêtes de satisfaction
                    </button>
                </div>
            </div>
            
            
            <VisualCalendar
                calendarData={calendarData}
                selectedPeriod="mois"
                allRooms={allRooms}
                selectedRooms={selectedRooms}
                toggleRoom={toggleRoom}
                selectAllRooms={selectAllRooms}
                deselectAllRooms={deselectAllRooms}
                getPeriodTitle={getPeriodTitle}
                dashboardData={dashboardData}
                navigateDate={navigateDate}
                goToToday={goToToday}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">

                {/* Réservations en attente */}
                <div className="md:col-span-3 bg-white p-6 rounded-lg shadow-md mb-6">
                    <h2 className="text-xl font-bold text-slate-800 mb-4">
                        Réservations en attente ({pendingReservations?.length || 0})
                    </h2>
                    {!pendingReservations || pendingReservations.length === 0 ? (
                        <div className="text-center py-4 text-gray-500">
                            <p>Aucune réservation en attente</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {pendingReservations.map((reservation, index) => {
                                // Vérifier s'il y a conflit avec une réservation confirmée
                                const hasConfirmedConflict = dashboardData.reservations.some(confirmedRes => {
                                    if (confirmedRes.libre || confirmedRes.chambre !== reservation.chambre) return false;
                                    
                                    const pendingStart = new Date(reservation.date_arrivee);
                                    const pendingEnd = new Date(reservation.date_depart);
                                    const confirmedStart = new Date(confirmedRes.date_arrivee);
                                    const confirmedEnd = new Date(confirmedRes.date_depart);
                                    
                                    // Il y a conflit si les périodes se chevauchent
                                    return pendingStart < confirmedEnd && confirmedStart < pendingEnd;
                                });

                                // Vérifier s'il y a conflit avec d'autres réservations en attente
                                const conflictingPending = pendingReservations.filter((otherRes, otherIndex) => {
                                    if (otherIndex === index || otherRes.chambre !== reservation.chambre) return false;
                                    
                                    const pendingStart = new Date(reservation.date_arrivee);
                                    const pendingEnd = new Date(reservation.date_depart);
                                    const otherStart = new Date(otherRes.date_arrivee);
                                    const otherEnd = new Date(otherRes.date_depart);
                                    
                                    // Il y a conflit si les périodes se chevauchent
                                    return pendingStart < otherEnd && otherStart < pendingEnd;
                                });

                                const hasPendingConflict = conflictingPending.length > 0;
                                const hasAnyConflict = hasConfirmedConflict || hasPendingConflict;
                                
                                // Déterminer le type de conflit pour l'affichage
                                let conflictType = 'none';
                                let conflictMessage = '';
                                if (hasConfirmedConflict && hasPendingConflict) {
                                    conflictType = 'multiple';
                                    conflictMessage = 'Conflits multiples détectés';
                                } else if (hasConfirmedConflict) {
                                    conflictType = 'confirmed';
                                    conflictMessage = 'Conflit avec réservation confirmée';
                                } else if (hasPendingConflict) {
                                    conflictType = 'pending';
                                    conflictMessage = `Conflit avec ${conflictingPending.length} autre${conflictingPending.length > 1 ? 's' : ''} réservation${conflictingPending.length > 1 ? 's' : ''} en attente`;
                                }
                                
                                return (
                                    <div key={reservation.id_reservation} className={`border p-4 rounded-lg relative ${
                                        conflictType === 'multiple' 
                                            ? 'border-purple-500 bg-purple-50' 
                                            : conflictType === 'confirmed'
                                            ? 'border-red-400 bg-red-50' 
                                            : conflictType === 'pending'
                                            ? 'border-yellow-500 bg-yellow-50'
                                            : 'border-orange-200 bg-orange-50'
                                    }`}>
                                        {hasAnyConflict && (
                                            <div className={`absolute -top-2 -right-2 text-white text-xs px-2 py-1 rounded-full font-bold ${
                                                conflictType === 'multiple' 
                                                    ? 'bg-purple-600' 
                                                    : conflictType === 'confirmed'
                                                    ? 'bg-red-600'
                                                    : 'bg-yellow-600'
                                            }`}>
                                                {conflictType === 'multiple' ? 'MULT!' : conflictType === 'pending' ? 'DOUBLE!' : 'CONFLIT!'}
                                            </div>
                                        )}
                                        <div className="mb-3">
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-gray-800">{reservation.chambre}</h3>
                                                {hasAnyConflict && (
                                                    <div className={`w-3 h-3 rounded-full ${
                                                        conflictType === 'multiple' 
                                                            ? 'bg-purple-600' 
                                                            : conflictType === 'confirmed'
                                                            ? 'bg-red-600'
                                                            : 'bg-yellow-600'
                                                    }`} title={conflictMessage}></div>
                                                )}
                                            </div>
                                            <p className="text-gray-600">{reservation.client}</p>
                                            {reservation.email && (
                                                <p className="text-sm text-gray-500">{reservation.email}</p>
                                            )}
                                            {hasAnyConflict && (
                                                <div className={`mt-2 p-2 rounded text-xs ${
                                                    conflictType === 'multiple' 
                                                        ? 'bg-purple-100 text-purple-800 border border-purple-200' 
                                                        : conflictType === 'confirmed'
                                                        ? 'bg-red-100 text-red-800 border border-red-200'
                                                        : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                                                }`}>
                                                    <div className="font-semibold">{conflictMessage}</div>
                                                    {hasPendingConflict && (
                                                        <div className="mt-1">
                                                            Réservations en conflit:
                                                            {conflictingPending.map((conf, i) => (
                                                                <div key={i} className="ml-2">
                                                                    • {conf.client} ({new Date(conf.date_arrivee).toLocaleDateString()} - {new Date(conf.date_depart).toLocaleDateString()})
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="mb-3 text-sm">
                                            <p className="text-gray-600">
                                                <span className="font-medium">Arrivée:</span> {new Date(reservation.date_arrivee).toLocaleDateString('fr-FR')}
                                            </p>
                                            <p className="text-gray-600">
                                                <span className="font-medium">Départ:</span> {new Date(reservation.date_depart).toLocaleDateString('fr-FR')}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                Demandée le: {new Date(reservation.date_reservation).toLocaleDateString('fr-FR')}
                                            </p>
                                            {hasAnyConflict && (
                                                <p className={`text-xs mt-2 font-semibold ${
                                                    conflictType === 'multiple' 
                                                        ? 'text-purple-600' 
                                                        : conflictType === 'confirmed'
                                                        ? 'text-red-600'
                                                        : 'text-yellow-600'
                                                }`}>
                                                    ⚠️ {conflictMessage}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => handleAcceptReservation(reservation.id_reservation)}
                                                className={`flex-1 px-3 py-2 rounded text-sm transition-colors ${
                                                    hasAnyConflict 
                                                        ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                                                        : 'bg-green-600 hover:bg-green-700 text-white'
                                                }`}
                                                disabled={hasAnyConflict}
                                                title={hasAnyConflict ? `Impossible d'accepter : ${conflictMessage.toLowerCase()}` : "Accepter la réservation"}
                                            >
                                                Accepter
                                            </button>
                                            <button
                                                onClick={() => handleRefuseReservation(reservation.id_reservation)}
                                                className="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-sm transition-colors"
                                            >
                                                Refuser
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Colonne droite : Taux d'occupation*/}
                <div className="md:col-span-1 flex flex-col gap-6">

                    {/* Taux d'occupation */}
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <h2 className="text-xl font-bold text-slate-800 mb-4">Taux d'occupation</h2>
                        <div className="flex flex-col sm:flex-row justify-between gap-4">
                            <p className="text-gray-700">Occupées : <span className="font-semibold">{occupation.occupees}</span></p>
                            <p className="text-gray-700">Libres : <span className="font-semibold">{occupation.libres}</span></p>
                            <p className="text-gray-700">Taux : <span className="font-semibold">{taux}%</span></p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal pour ajouter une chambre */}
            <FormulaireChambre
                isOpen={showChambreForm}
                onClose={() => setShowChambreForm(false)}
                onChambreAdded={handleChambreAdded}
            />
            
            {/* Modal pour ajouter une promotion */}
            <FormulairePromotion
                isOpen={showPromotionForm}
                onClose={() => setShowPromotionForm(false)}
                onPromotionAdded={handlePromotionAdded}
            />
            
            {/* Modal pour voir la liste des promotions */}
            <ListePromotions
                isOpen={showListePromotions}
                onClose={() => setShowListePromotions(false)}
            />
            
            {/* Modal pour la gestion des enquêtes */}
            {showGestionEnquetes && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg w-full max-w-[95vw] max-h-[95vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
                            <h2 className="text-2xl font-bold">Enquêtes de satisfaction</h2>
                            <button
                                onClick={() => setShowGestionEnquetes(false)}
                                className="text-gray-500 hover:text-gray-700 text-3xl"
                            >
                                ×
                            </button>
                        </div>
                        <GestionEnquetes />
                    </div>
                </div>
            )}
        </section>
    );
};



export default HotelDashboard;