import { useState, useEffect, useCallback } from 'react';
import { reservationsService, chambresService } from '../services/supabaseServices';
import { enqueteService } from '../services/enqueteService';
import { supabase } from '../supabaseClient';

// Fonctions utilitaires pour les différentes périodes
const getTodayString = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today.toISOString().split('T')[0];
};

// Fonction pour générer les données du calendrier visuel
const generateCalendarData = (dateRange, allChambres, confirmedReservations, pendingReservations, selectedRooms, targetDate) => {
  // Utiliser targetDate directement au lieu de dateRange pour éviter les problèmes de parsing
  const referenceDate = targetDate ? new Date(targetDate) : new Date();
  
  // Filtrer les chambres si une sélection est faite
  const filteredChambres = selectedRooms.length > 0 
    ? allChambres.filter(c => selectedRooms.includes(c.id_chambre))
    : allChambres;
  
  // Pour la vue mois, générer un calendrier complet avec cases vides
  if (dateRange.start && dateRange.end) {
    // Utiliser referenceDate directement pour le mois correct
    const firstDay = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1);
    const lastDay = new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 0);
    
    const calendarData = [];
    
    // Ajouter les cases vides avant le début du mois
    const firstDayOfWeek = firstDay.getDay(); // 0 = dimanche, 1 = lundi, etc.
    for (let i = 0; i < firstDayOfWeek; i++) {
      calendarData.push({
        date: null,
        dayOfWeek: i,
        dayNumber: null,
        isEmpty: true,
        isToday: false,
        rooms: []
      });
    }
    
    // Générer les données pour chaque jour du mois
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const currentDate = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), day);
      const dateStr = currentDate.toISOString().split('T')[0];
      const dayData = {
        date: dateStr,
        dayOfWeek: currentDate.getDay(),
        dayNumber: day,
        isEmpty: false,
        isToday: dateStr === new Date().toISOString().split('T')[0],
        rooms: []
      };
      
      // Pour chaque chambre, vérifier son statut ce jour-là
      filteredChambres.forEach(chambre => {
        const confirmedReservation = confirmedReservations.find(res => {
          const resStart = new Date(res.date_arrivee);
          const resEnd = new Date(res.date_depart);
          return (res.id_chambre === chambre.id_chambre || res.chambre?.nom === chambre.nom) &&
                 currentDate >= resStart && currentDate <= resEnd;
        });
        
        const pendingReservationsForRoom = pendingReservations.filter(res => {
          const resStart = new Date(res.date_arrivee);
          const resEnd = new Date(res.date_depart);
          return (res.id_chambre === chambre.id_chambre || res.chambre?.nom === chambre.nom) &&
                 currentDate >= resStart && currentDate <= resEnd;
        });
        
        const hasConflict = confirmedReservation && pendingReservationsForRoom.length > 0;
        
        dayData.rooms.push({
          id_chambre: chambre.id_chambre,
          nom: chambre.nom,
          type: chambre.type,
          status: confirmedReservation ? 'occupied' : (pendingReservationsForRoom.length > 0 ? 'pending' : 'free'),
          hasConflict: hasConflict,
          confirmedReservation: confirmedReservation,
          pendingReservations: pendingReservationsForRoom
        });
      });
      
      calendarData.push(dayData);
    }
    
    // Compléter la dernière semaine avec des cases vides si nécessaire
    const totalCells = calendarData.length;
    const cellsToAdd = (7 - (totalCells % 7)) % 7;
    for (let i = 0; i < cellsToAdd; i++) {
      calendarData.push({
        date: null,
        dayOfWeek: (totalCells + i) % 7,
        dayNumber: null,
        isEmpty: true,
        isToday: false,
        rooms: []
      });
    }
    
    return calendarData;
  }
  
  // Pour les vues jour/semaine, générer les données normalement
  const startDate = new Date(dateRange.start);
  const endDate = new Date(dateRange.end);
  const calendarData = [];
  for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
    const dateStr = date.toISOString().split('T')[0];
    const dayData = {
      date: dateStr,
      dayOfWeek: date.getDay(),
      dayNumber: date.getDate(),
      isEmpty: false,
      isToday: dateStr === new Date().toISOString().split('T')[0],
      rooms: []
    };
    
    // Pour chaque chambre, vérifier son statut ce jour-là
    filteredChambres.forEach(chambre => {
      const confirmedReservation = confirmedReservations.find(res => {
        const resStart = new Date(res.date_arrivee);
        const resEnd = new Date(res.date_depart);
        return (res.id_chambre === chambre.id_chambre || res.chambre?.nom === chambre.nom) &&
               date >= resStart && date <= resEnd;
      });
      
      const pendingReservationsForRoom = pendingReservations.filter(res => {
        const resStart = new Date(res.date_arrivee);
        const resEnd = new Date(res.date_depart);
        return (res.id_chambre === chambre.id_chambre || res.chambre?.nom === chambre.nom) &&
               date >= resStart && date <= resEnd;
      });
      
      const hasConflict = confirmedReservation && pendingReservationsForRoom.length > 0;
      
      dayData.rooms.push({
        id_chambre: chambre.id_chambre,
        nom: chambre.nom,
        type: chambre.type,
        status: confirmedReservation ? 'occupied' : (pendingReservationsForRoom.length > 0 ? 'pending' : 'free'),
        hasConflict: hasConflict,
        confirmedReservation: confirmedReservation,
        pendingReservations: pendingReservationsForRoom
      });
    });
    
    calendarData.push(dayData);
  }
  
  return calendarData;
};
const hasDateConflict = (res1, res2) => {
  const start1 = new Date(res1.date_arrivee);
  const end1 = new Date(res1.date_depart);
  const start2 = new Date(res2.date_arrivee);
  const end2 = new Date(res2.date_depart);
  
  // Il y a conflit si les périodes se chevauchent
  return start1 < end2 && start2 < end1;
};

const getWeekRange = () => {
  const today = new Date();
  const firstDay = new Date(today);
  const lastDay = new Date(today);
  
  // Premier jour de la semaine (Lundi)
  const dayOfWeek = today.getDay();
  const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  firstDay.setDate(diff);
  firstDay.setHours(0, 0, 0, 0);
  
  // Dernier jour de la semaine (Dimanche)
  lastDay.setDate(firstDay.getDate() + 6);
  lastDay.setHours(23, 59, 59, 999);
  
  return {
    start: firstDay.toISOString().split('T')[0],
    end: lastDay.toISOString().split('T')[0]
  };
};

const getMonthRange = (targetDate = null) => {
  const date = targetDate ? new Date(targetDate) : new Date();
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  
  return {
    start: firstDay.toISOString().split('T')[0],
    end: lastDay.toISOString().split('T')[0]
  };
};

export const useAdminDashboard = (period = 'jour', targetDate = null, selectedRoomsRef = { current: [] }) => {
  const [dashboardData, setDashboardData] = useState({
    reservations: [],
    pendingReservations: [],
    calendarData: [], // Nouveau : données pour le calendrier visuel
    allRooms: [], // Liste de toutes les chambres
    finances: { revenus: 0, depenses: 0 },
    occupation: { occupees: 0, libres: 0 },
    period: period,
    dateRange: null
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Déterminer la plage de dates selon la période
      let dateRange;
      switch (period) {
        case 'semaine':
          dateRange = getWeekRange(targetDate);
          break;
        case 'mois':
          dateRange = getMonthRange(targetDate);
          break;
        case 'jour':
        default:
          const dayStr = getTodayString(targetDate);
          dateRange = { start: dayStr, end: dayStr };
          break;
      }

      // Récupérer toutes les réservations
      const allReservations = await reservationsService.getAll();
      
      // Séparer les réservations confirmées et en attente
      const confirmedReservations = allReservations.filter(r => r.statut === 'confirmee');
      const pendingReservations = allReservations.filter(r => r.statut === 'en attente');
      
      // Filtrer les réservations confirmées pour la période sélectionnée
      const periodReservations = confirmedReservations.filter(reservation => {
        
        const dateArrivee = new Date(reservation.date_arrivee);
        const dateDepart = new Date(reservation.date_depart);
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        
        // La réservation est active dans la période si elle chevauche avec la plage de dates
        return (dateArrivee <= endDate && dateDepart >= startDate);
      });

      // Récupérer toutes les chambres pour le calendrier complet
      const allChambres = await chambresService.getAll();
      
      // Créer un calendrier avec toutes les chambres et leur statut
      const calendarData = allChambres.map(chambre => {
        // Chercher si cette chambre a une réservation confirmée dans la période
        const reservationActive = periodReservations.find(res => 
          res.id_chambre === chambre.id_chambre || 
          res.chambre?.nom === chambre.nom
        );
        
        // Chercher les réservations en attente pour cette chambre qui pourraient avoir un conflit
        const reservationsEnAttenteConflits = pendingReservations.filter(pendingRes => {
          // Vérifier si c'est pour la même chambre
          const sameChambre = pendingRes.id_chambre === chambre.id_chambre || 
            pendingRes.chambre?.nom === chambre.nom;
          
          if (!sameChambre) return false;
          
          // S'il y a une réservation confirmée, vérifier le conflit de dates
          if (reservationActive) {
            return hasDateConflict(pendingRes, reservationActive);
          }
          
          // S'il n'y a pas de réservation confirmée, vérifier si la réservation en attente est dans la période
          const pendingStart = new Date(pendingRes.date_arrivee);
          const pendingEnd = new Date(pendingRes.date_depart);
          const periodStart = new Date(dateRange.start);
          const periodEnd = new Date(dateRange.end);
          
          return pendingStart <= periodEnd && pendingEnd >= periodStart;
        });
        
        return {
          id_chambre: chambre.id_chambre,
          chambre: chambre.nom,
          type: chambre.type,
          prix: chambre.prix_brut,
          libre: !reservationActive,
          client: reservationActive ? 
            `${reservationActive.client?.prenom || ''} ${reservationActive.client?.nom || 'Client'}`.trim() : 
            null,
          date_arrivee: reservationActive?.date_arrivee || null,
          date_depart: reservationActive?.date_depart || null,
          id_reservation: reservationActive?.id_reservation || null,
          conflits: reservationsEnAttenteConflits.map(conflit => ({
            id_reservation: conflit.id_reservation,
            client: `${conflit.client?.prenom || ''} ${conflit.client?.nom || 'Client'}`.trim(),
            date_arrivee: conflit.date_arrivee,
            date_depart: conflit.date_depart,
            hasConflict: !!reservationActive // true s'il y a conflit avec une réservation confirmée
          }))
        };
      }).sort((a, b) => {
        // Trier : chambres libres en premier, puis par nom
        if (a.libre && !b.libre) return -1;
        if (!a.libre && b.libre) return 1;
        return a.chambre.localeCompare(b.chambre);
      });
      
      // Générer les données du calendrier visuel
      const calendarVisualData = generateCalendarData(
        dateRange,
        allChambres,
        confirmedReservations,
        pendingReservations,
        selectedRoomsRef.current,
        targetDate
      );

      // Calculer les revenus (réservations confirmées qui se terminent dans la période)
      const revenusperiode = allReservations
        .filter(reservation => {
          if (reservation.statut !== 'confirmee') return false;
          const dateDepart = new Date(reservation.date_depart);
          const startDate = new Date(dateRange.start);
          const endDate = new Date(dateRange.end);
          return dateDepart >= startDate && dateDepart <= endDate;
        })
        .reduce((total, reservation) => {
          const dateArrivee = new Date(reservation.date_arrivee);
          const dateDepart = new Date(reservation.date_depart);
          const jours = Math.ceil((dateDepart - dateArrivee) / (1000 * 60 * 60 * 24));
          return total + (reservation.chambre?.prix_brut || 0) * jours;
        }, 0);

      setDashboardData({
        reservations: calendarData, // Maintenant c'est toutes les chambres avec leur statut
        pendingReservations: pendingReservations.map(reservation => ({
          id_reservation: reservation.id_reservation,
          chambre: reservation.chambre?.nom || `Chambre ${reservation.id_chambre}`,
          client: `${reservation.client?.prenom || ''} ${reservation.client?.nom || 'Client'}`.trim(),
          email: reservation.client?.email || '',
          date_arrivee: reservation.date_arrivee,
          date_depart: reservation.date_depart,
          date_reservation: reservation.date_reservation
        })),
        calendarData: calendarVisualData, // Données pour le calendrier visuel
        allRooms: allChambres.map(c => ({ // Liste de toutes les chambres pour le sélecteur
          id_chambre: c.id_chambre,
          nom: c.nom,
          type: c.type
        })),
        finances: {
          revenus: revenusperiode,
          depenses: 0 // À implémenter selon la logique métier
        },
        occupation: {
          occupees: calendarData.filter(c => !c.libre).length,
          libres: calendarData.filter(c => c.libre).length
        },
        period: period,
        dateRange: dateRange
      });

    } catch (err) {
      console.error('Erreur lors de la récupération des données du tableau de bord:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
    }, [period, targetDate, selectedRoomsRef]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const acceptReservation = async (reservationId) => {
    try {
      setError(null);
      
      // Récupérer les informations de la réservation
      const { data: reservation, error: resError } = await supabase
        .from('reservation')
        .select('prix_total, id_client')
        .eq('id_reservation', reservationId)
        .single();

      if (resError) throw resError;

      // Calculer les points de fidélité (2$ = 1 point)
      const pointsGagnes = Math.floor(reservation.prix_total / 2);

      // Récupérer les points actuels du client
      const { data: client, error: clientError } = await supabase
        .from('client')
        .select('points_fidelite')
        .eq('id_client', reservation.id_client)
        .single();

      if (clientError) throw clientError;

      const nouveauxPoints = (client.points_fidelite || 0) + pointsGagnes;

      // Mettre à jour la réservation et les points du client
      await reservationsService.update(reservationId, { statut: 'confirmee' });
      
      await supabase
        .from('client')
        .update({ points_fidelite: nouveauxPoints })
        .eq('id_client', reservation.id_client);
      
      // Créer immédiatement l'enquête de satisfaction
      try {
        await enqueteService.createEnquete(reservationId);
      } catch (enqueteError) {
        console.error('Erreur lors de la création de l\'enquête:', enqueteError);
        // Ne pas bloquer l'acceptation de la réservation si l'enquête échoue
      }
      
      // Recharger les données pour mettre à jour l'affichage
      await fetchDashboardData();
    } catch (err) {
      console.error('Erreur lors de l\'acceptation de la réservation:', err);
      setError(err.message);
    }
  };

  const refuseReservation = async (reservationId) => {
    try {
      setError(null);
      await reservationsService.update(reservationId, { statut: 'annulee' });
      // Recharger les données pour mettre à jour l'affichage
      await fetchDashboardData();
    } catch (err) {
      console.error('Erreur lors du refus de la réservation:', err);
      setError(err.message);
    }
  };

  return {
    dashboardData,
    loading,
    error,
    refreshData: fetchDashboardData,
    acceptReservation,
    refuseReservation
  };
};