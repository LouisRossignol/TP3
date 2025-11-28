import React from 'react';

const VisualCalendar = ({ 
    calendarData, 
    selectedPeriod, 
    allRooms, 
    selectedRooms, 
    toggleRoom, 
    selectAllRooms, 
    deselectAllRooms, 
    getPeriodTitle, 
    dashboardData,
    navigateDate,
    goToToday
}) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {/* Sélecteur de chambres */}
            <div className="md:col-span-1 bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold mb-4 text-slate-800">Filtrer par chambres</h3>
                <div className="flex gap-2 mb-4">
                    <button
                        onClick={selectAllRooms}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                        Tout sélectionner
                    </button>
                    <button
                        onClick={deselectAllRooms}
                        className="bg-gray-600 hover:bg-gray-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                        Tout désélectionner
                    </button>
                </div>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                    {allRooms?.map(room => (
                        <label key={room.id_chambre} className="flex items-center space-x-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={selectedRooms.includes(room.id_chambre)}
                                onChange={() => toggleRoom(room.id_chambre)}
                                className="rounded text-blue-600 focus:ring-blue-500"
                            />
                            <span className="text-sm">
                                {room.nom}
                                {room.type && (
                                    <span className="text-gray-500 ml-1">({room.type})</span>
                                )}
                            </span>
                        </label>
                    ))}
                </div>
                {selectedRooms.length > 0 && (
                    <p className="text-sm text-blue-600 mt-3">
                        {selectedRooms.length} chambre{selectedRooms.length > 1 ? 's' : ''} sélectionnée{selectedRooms.length > 1 ? 's' : ''}
                    </p>
                )}
            </div>

            {/* Calendrier visuel */}
            <div className="md:col-span-3 bg-white p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-bold text-slate-800">
                            🗓️ {dashboardData.dateRange ? getPeriodTitle() : 'Chargement...'}
                        </h2>
                        <div className="text-sm text-gray-600 bg-blue-50 px-3 py-1 rounded-full">
                            {new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}
                        </div>
                    </div>
                    
                    {/* Navigation des mois */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => navigateDate('prev')}
                            className="bg-gray-500 hover:bg-gray-600 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                            title="Mois précédent"
                        >
                            ←
                        </button>
                        
                        <button
                            onClick={goToToday}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors"
                            title="Revenir au mois actuel"
                        >
                            Aujourd'hui
                        </button>
                        
                        <button
                            onClick={() => navigateDate('next')}
                            className="bg-gray-500 hover:bg-gray-600 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                            title="Mois suivant"
                        >
                            →
                        </button>
                    </div>
                </div>
                {!calendarData || calendarData.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        <p>Aucune donnée de calendrier disponible</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        {/* Calendrier en grille pour la vue mois */}
                        {selectedPeriod === 'mois' && (
                            <div className="border border-gray-200 rounded-lg overflow-hidden">
                                <div className="grid grid-cols-7 bg-gradient-to-r from-slate-50 to-slate-100">
                                    {['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'].map((day, index) => (
                                        <div key={day} className={`p-3 text-center font-semibold text-slate-700 border-r border-gray-200 last:border-r-0 ${
                                            index === 0 || index === 6 ? 'bg-blue-50 text-blue-700' : ''
                                        }`}>
                                            <div className="hidden md:block">{day}</div>
                                            <div className="md:hidden">{day.substring(0, 3)}</div>
                                        </div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-7">
                                {/* Cases du calendrier */}
                                {calendarData.map((dayData, index) => {
                                    const isWeekend = dayData.dayOfWeek === 0 || dayData.dayOfWeek === 6;
                                    const isPast = dayData.date && new Date(dayData.date) < new Date().setHours(0, 0, 0, 0);
                                    
                                    return (
                                        <div key={index} className={`min-h-28 p-2 border-r border-b border-gray-200 last:border-r-0 transition-all hover:bg-gray-50 ${
                                            dayData.isEmpty 
                                                ? 'bg-gray-50' 
                                                : dayData.isToday 
                                                    ? 'bg-blue-100 border-blue-300 shadow-inner ring-2 ring-blue-200' 
                                                    : isPast
                                                        ? 'bg-gray-50'
                                                        : isWeekend
                                                            ? 'bg-blue-25'
                                                            : 'bg-white'
                                        }`}>
                                            {!dayData.isEmpty && (
                                                <>
                                                    <div className={`text-sm font-bold mb-2 flex items-center justify-between ${
                                                        dayData.isToday 
                                                            ? 'text-blue-700' 
                                                            : isPast
                                                                ? 'text-gray-400'
                                                                : isWeekend
                                                                    ? 'text-blue-600'
                                                                    : 'text-gray-900'
                                                    }`}>
                                                        <span className={`${
                                                            dayData.isToday 
                                                                ? 'bg-blue-600 text-white px-2 py-1 rounded-full text-xs'
                                                                : ''
                                                        }`}>
                                                            {dayData.dayNumber}
                                                        </span>
                                                        {dayData.isToday && (
                                                            <span className="text-xs bg-blue-600 text-white px-1.5 py-0.5 rounded">
                                                                Aujourd'hui
                                                            </span>
                                                        )}
                                                    </div>
                                                <div className="space-y-1">
                                                    {dayData.rooms.map(room => (
                                                        <div
                                                            key={room.id_chambre}
                                                            className={`text-xs p-1 rounded relative ${
                                                                room.status === 'occupied' 
                                                                    ? room.hasConflict
                                                                        ? 'bg-yellow-200 text-yellow-800 border border-red-400'
                                                                        : 'bg-red-200 text-red-800'
                                                                    : room.status === 'pending'
                                                                        ? room.hasConflict
                                                                            ? 'bg-orange-200 text-orange-800 border border-red-400'
                                                                            : 'bg-orange-200 text-orange-800'
                                                                        : 'bg-green-200 text-green-800'
                                                            }`}
                                                            title={`${room.nom} - ${
                                                                room.status === 'occupied' ? 'Occupée' : 
                                                                room.status === 'pending' ? 'En attente' : 'Libre'
                                                            }${room.hasConflict ? ' - CONFLIT!' : ''}`}
                                                        >
                                                            {room.nom.split(' ')[1] || room.nom}
                                                            {(room.hasConflict || room.conflictType) && (
                                                                <span className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${
                                                                    room.conflictType === 'multiple' ? 'bg-purple-600' :
                                                                    room.conflictType === 'confirmed' ? 'bg-red-600' :
                                                                    room.conflictType === 'pending' ? 'bg-yellow-600' :
                                                                    'bg-red-600'
                                                                }`} title="Conflit détecté"></span>
                                                            )}
                                                        </div>
                                                    ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                                </div>
                            </div>
                        )}
                        
                        {/* Légende améliorée */}
                        <div className="mt-6 border-t pt-4">
                            <h3 className="text-sm font-semibold text-gray-700 mb-3">📋 Légende</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 bg-green-200 rounded border"></div>
                                    <span>Libre</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 bg-orange-200 rounded border"></div>
                                    <span>En attente</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 bg-red-200 rounded border"></div>
                                    <span>Occupée</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-4 h-4 bg-blue-100 border-2 border-blue-300 rounded"></div>
                                    <span>Aujourd'hui</span>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs mt-2">
                                <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                                    <span>Conflit confirmée</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-yellow-600 rounded-full"></div>
                                    <span>Conflit en attente</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <div className="w-3 h-3 bg-purple-600 rounded-full"></div>
                                    <span>Conflits multiples</span>
                                </div>
                            </div>
                        </div>
                        
                        {/* Vue liste pour jour/semaine */}
                        {selectedPeriod !== 'mois' && (
                            <div className="space-y-4">
                                {calendarData.filter(dayData => !dayData.isEmpty).map((dayData, index) => (
                                    <div key={index} className="border rounded-lg p-4">
                                        <h4 className={`font-semibold mb-3 ${
                                            dayData.isToday ? 'text-blue-600' : 'text-gray-800'
                                        }`}>
                                            {new Date(dayData.date).toLocaleDateString('fr-FR', { 
                                                weekday: 'long', 
                                                year: 'numeric', 
                                                month: 'long', 
                                                day: 'numeric' 
                                            })}
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                                            {dayData.rooms.map(room => (
                                                <div
                                                    key={room.id_chambre}
                                                    className={`p-2 rounded border relative ${
                                                        room.status === 'occupied' 
                                                            ? room.hasConflict
                                                                ? 'bg-yellow-50 border-red-400 border-2'
                                                                : 'bg-red-50 border-red-300'
                                                            : room.status === 'pending'
                                                                ? room.hasConflict
                                                                    ? 'bg-orange-50 border-red-400 border-2'
                                                                    : 'bg-orange-50 border-orange-300'
                                                                : 'bg-green-50 border-green-300'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <div className="font-medium text-sm">{room.nom}</div>
                                                        {room.hasConflict && (
                                                            <div className="w-3 h-3 bg-red-600 rounded-full" title="Conflit détecté"></div>
                                                        )}
                                                    </div>
                                                    <div className={`text-xs ${
                                                        room.status === 'occupied' ? 'text-red-600' : 
                                                        room.status === 'pending' ? 'text-orange-600' : 'text-green-600'
                                                    }`}>
                                                        {room.status === 'occupied' ? 'Occupée' : 
                                                         room.status === 'pending' ? 'En attente' : 'Libre'}
                                                        {room.hasConflict && (
                                                            <span className="font-bold text-red-600 ml-1">- CONFLIT!</span>
                                                        )}
                                                    </div>
                                                    {room.confirmedReservation && (
                                                        <div className="text-xs text-gray-600 mt-1">
                                                            {room.confirmedReservation.client?.prenom} {room.confirmedReservation.client?.nom}
                                                        </div>
                                                    )}
                                                    {room.pendingReservations && room.pendingReservations.length > 0 && (
                                                        <div className="text-xs text-orange-600 mt-1">
                                                            {room.pendingReservations.length} réservation{room.pendingReservations.length > 1 ? 's' : ''} en attente
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default VisualCalendar;