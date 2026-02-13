import React from 'react';
import { DeliverySlot } from '../types';
import { Calendar, Clock, MapPin } from 'lucide-react';

interface SlotPickerProps {
  slots: DeliverySlot[];
  selectedSlotId: string | null;
  onSelectSlot: (slot: DeliverySlot) => void;
}

export const SlotPicker: React.FC<SlotPickerProps> = ({ slots, selectedSlotId, onSelectSlot }) => {
  // Group slots by date for better display
  const groupedSlots = slots.reduce((acc, slot) => {
    const date = new Date(slot.startTime).toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(slot);
    return acc;
  }, {} as Record<string, DeliverySlot[]>);

  return (
    <div className="space-y-8">
      {Object.keys(groupedSlots).map((date) => {
        const daySlots = groupedSlots[date];
        return (
          <div key={date} className="animate-fade-in">
            <div className="flex items-center mb-4 text-slate-700">
              <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
              <h3 className="text-lg font-semibold">{date}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {daySlots.map((slot) => {
                const start = new Date(slot.startTime);
                const end = new Date(slot.endTime);
                const timeString = `${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
                const isSelected = selectedSlotId === slot.id;

                return (
                  <button
                    key={slot.id}
                    onClick={() => slot.isAvailable && onSelectSlot(slot)}
                    disabled={!slot.isAvailable}
                    className={`
                      relative flex flex-col p-4 rounded-xl border transition-all duration-200 text-left
                      ${!slot.isAvailable 
                        ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed' 
                        : isSelected
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg scale-[1.02]'
                          : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-md cursor-pointer'
                      }
                    `}
                  >
                    <div className="flex justify-between items-start w-full mb-2">
                      <div className="flex items-center">
                        <Clock className={`w-4 h-4 mr-2 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`} />
                        <span className={`font-semibold ${isSelected ? 'text-white' : 'text-slate-900'}`}>{timeString}</span>
                      </div>
                      {!slot.isAvailable && (
                        <span className="text-xs font-bold px-2 py-1 bg-slate-200 text-slate-500 rounded-full">
                          Full
                        </span>
                      )}
                    </div>
                    <div className="flex items-center text-sm">
                      <MapPin className={`w-4 h-4 mr-2 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`} />
                      <span className={isSelected ? 'text-indigo-100' : 'text-slate-500'}>{slot.bayNumber}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};