import React, { useState, useRef } from 'react';
import { PurchaseOrder, DeliverySlot, Booking } from '../types';
import { Plus, Trash2, Calendar, Clock, Package, Archive, CheckCircle, XCircle, Upload, FileDown, Edit2, X, Save, CalendarDays } from 'lucide-react';

interface DispatcherDashboardProps {
  purchaseOrders: PurchaseOrder[];
  slots: DeliverySlot[];
  bookings?: Booking[];
  onAddPO: (po: Omit<PurchaseOrder, 'id' | 'status'>) => void;
  onImportPOs: (pos: Omit<PurchaseOrder, 'id' | 'status'>[]) => void;
  onDeletePO: (id: string) => void;
  onDeleteMultiplePOs: (ids: string[]) => void;
  onAddSlot: (slot: Omit<DeliverySlot, 'id' | 'isAvailable'>) => void;
  onDeleteSlot: (id: string) => void;
  onToggleSlotAvailability: (id: string) => void;
  onUpdateBooking?: (bookingId: string, updates: Partial<Booking>) => void;
  onCancelBooking?: (bookingId: string) => void;
}

export const DispatcherDashboard: React.FC<DispatcherDashboardProps> = ({
  purchaseOrders,
  slots,
  bookings = [],
  onAddPO,
  onImportPOs,
  onDeletePO,
  onDeleteMultiplePOs,
  onAddSlot,
  onDeleteSlot,
  onToggleSlotAvailability,
  onUpdateBooking,
  onCancelBooking,
}) => {
  const [activeTab, setActiveTab] = useState<'POS' | 'SLOTS' | 'BOOKINGS'>('POS');
  const [selectedPOIds, setSelectedPOIds] = useState<Set<string>>(new Set());
  
  // Form State for PO
  const [newPO, setNewPO] = useState({ poNumber: '', supplier: '', expectedDate: '', itemCount: 0, items: '' });
  
  // Form State for Slot
  const [newSlot, setNewSlot] = useState({ date: '', startTime: '08:00', endTime: '10:00', bayNumber: 'Bay 1' });
  
  // Editing Booking State
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{slotId: string, fullPallets: number, mixedPallets: number}>({ slotId: '', fullPallets: 0, mixedPallets: 0 });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAddPO = (e: React.FormEvent) => {
    e.preventDefault();
    onAddPO({
      poNumber: newPO.poNumber,
      supplier: newPO.supplier,
      expectedDate: newPO.expectedDate,
      itemCount: Number(newPO.itemCount),
      items: newPO.items.split(',').map(s => s.trim()),
    });
    setNewPO({ poNumber: '', supplier: '', expectedDate: '', itemCount: 0, items: '' });
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(`${newSlot.date}T${newSlot.startTime}`);
    const end = new Date(`${newSlot.date}T${newSlot.endTime}`);
    
    onAddSlot({
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      bayNumber: newSlot.bayNumber,
    });
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      const importedPOs: Omit<PurchaseOrder, 'id' | 'status'>[] = [];

      lines.forEach((line, index) => {
        if (!line.trim()) return;
        const cols = line.split(',').map(c => c.trim());
        
        // Skip header row if detected
        if (index === 0 && (cols[0].toLowerCase().includes('po') || cols[0].toLowerCase().includes('number'))) return;

        if (cols.length >= 3) {
          importedPOs.push({
            poNumber: cols[0],
            supplier: cols[1],
            expectedDate: cols[2],
            itemCount: parseInt(cols[3]) || 0,
            items: cols.slice(4).filter(i => i) // Assume remaining columns are items
          });
        }
      });

      if (importedPOs.length > 0) {
        onImportPOs(importedPOs);
        alert(`Successfully imported ${importedPOs.length} Purchase Orders.`);
      } else {
        alert('No valid Purchase Orders found. Please check the CSV format.');
      }
      
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const headers = "PO Number,Supplier,Expected Date (YYYY-MM-DD),Item Count,Item 1,Item 2";
    const example = "PO-8888,Express Supply Co,2024-06-15,100,Widgets,Gadgets";
    const csvContent = `${headers}\n${example}`;
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = "po_import_template.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Bulk Selection Handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedPOIds(new Set(purchaseOrders.map(po => po.id)));
    } else {
      setSelectedPOIds(new Set());
    }
  };

  const handleSelectPO = (id: string) => {
    const newSelected = new Set(selectedPOIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedPOIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${selectedPOIds.size} orders?`)) {
      onDeleteMultiplePOs(Array.from(selectedPOIds));
      setSelectedPOIds(new Set());
    }
  };

  // Booking Actions
  const startEditing = (booking: Booking) => {
    setEditingBookingId(booking.id);
    setEditForm({
      slotId: booking.slotId,
      fullPallets: booking.fullPallets,
      mixedPallets: booking.mixedPallets
    });
  };

  const saveBooking = () => {
    if (editingBookingId && onUpdateBooking) {
      onUpdateBooking(editingBookingId, editForm);
      setEditingBookingId(null);
    }
  };

  const groupedSlots = slots.reduce((acc, slot) => {
    const date = new Date(slot.startTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    if (!acc[date]) acc[date] = [];
    acc[date].push(slot);
    return acc;
  }, {} as Record<string, DeliverySlot[]>);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Dispatcher Command Center</h1>
        <div className="bg-white p-1 rounded-lg border border-slate-200 flex">
          <button
            onClick={() => setActiveTab('POS')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${activeTab === 'POS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            Manage POs
          </button>
          <button
            onClick={() => setActiveTab('SLOTS')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${activeTab === 'SLOTS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            Manage Slots
          </button>
           <button
            onClick={() => setActiveTab('BOOKINGS')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${activeTab === 'BOOKINGS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
          >
            Bookings
          </button>
        </div>
      </div>

      {activeTab === 'POS' && (
        <div className="space-y-8 animate-fade-in">
          {/* Actions Bar */}
          <div className="flex justify-end space-x-4">
             {selectedPOIds.size > 0 && (
                <button
                  onClick={handleBulkDelete}
                  className="flex items-center px-4 py-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium animate-fade-in"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected ({selectedPOIds.size})
                </button>
             )}
             <button 
                onClick={downloadTemplate}
                className="flex items-center px-4 py-2 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors text-sm font-medium"
             >
                <FileDown className="w-4 h-4 mr-2" />
                Download Template
             </button>
             <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center px-4 py-2 bg-white border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-50 transition-colors text-sm font-medium shadow-sm"
             >
                <Upload className="w-4 h-4 mr-2" />
                Import CSV
             </button>
             <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleCSVUpload} 
                accept=".csv" 
                className="hidden" 
             />
          </div>

          {/* Add PO Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <Plus className="w-5 h-5 mr-2 text-indigo-600" />
              Add New Purchase Order
            </h3>
            <form onSubmit={handleAddPO} className="grid grid-cols-1 md:grid-cols-6 gap-4 items-end">
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">PO Number</label>
                <input required type="text" placeholder="PO-1234" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newPO.poNumber} onChange={e => setNewPO({...newPO, poNumber: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Supplier</label>
                <input required type="text" placeholder="Supplier Name" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newPO.supplier} onChange={e => setNewPO({...newPO, supplier: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Expected Date</label>
                <input required type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newPO.expectedDate} onChange={e => setNewPO({...newPO, expectedDate: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Item Count</label>
                <input required type="number" min="1" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newPO.itemCount} onChange={e => setNewPO({...newPO, itemCount: Number(e.target.value)})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Items (comma sep)</label>
                <input type="text" placeholder="Widgets, Gadgets" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newPO.items} onChange={e => setNewPO({...newPO, items: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">Add PO</button>
              </div>
            </form>
          </div>

          {/* PO List */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-4 w-10">
                    <input 
                      type="checkbox" 
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                      checked={purchaseOrders.length > 0 && selectedPOIds.size === purchaseOrders.length}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th className="px-6 py-4">PO Number</th>
                  <th className="px-6 py-4">Supplier</th>
                  <th className="px-6 py-4">Expected</th>
                  <th className="px-6 py-4">Items</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className={`hover:bg-slate-50 ${selectedPOIds.has(po.id) ? 'bg-indigo-50 hover:bg-indigo-100' : ''}`}>
                    <td className="px-6 py-4">
                      <input 
                        type="checkbox" 
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                        checked={selectedPOIds.has(po.id)}
                        onChange={() => handleSelectPO(po.id)}
                      />
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">{po.poNumber}</td>
                    <td className="px-6 py-4 text-slate-600">{po.supplier}</td>
                    <td className="px-6 py-4 text-slate-600">{po.expectedDate}</td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{po.itemCount} items ({po.items.slice(0, 2).join(', ')}...)</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-bold 
                        ${po.status === 'OPEN' ? 'bg-blue-100 text-blue-700' : 
                          po.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 
                          'bg-slate-200 text-slate-600'}`}>
                        {po.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button onClick={() => onDeletePO(po.id)} className="text-red-400 hover:text-red-600 transition-colors">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {purchaseOrders.length === 0 && (
              <div className="p-8 text-center text-slate-500">No purchase orders found. Add one above or import from CSV.</div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'SLOTS' && (
        <div className="space-y-8 animate-fade-in">
          {/* Add Slot Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-indigo-600" />
              Add Delivery Slot
            </h3>
            <form onSubmit={handleAddSlot} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Date</label>
                <input required type="date" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newSlot.date} onChange={e => setNewSlot({...newSlot, date: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Start Time</label>
                <input required type="time" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newSlot.startTime} onChange={e => setNewSlot({...newSlot, startTime: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">End Time</label>
                <input required type="time" className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newSlot.endTime} onChange={e => setNewSlot({...newSlot, endTime: e.target.value})} />
              </div>
              <div className="md:col-span-1">
                <label className="block text-xs font-semibold text-slate-500 mb-1">Bay</label>
                <select className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" value={newSlot.bayNumber} onChange={e => setNewSlot({...newSlot, bayNumber: e.target.value})}>
                  <option>Bay 1</option>
                  <option>Bay 2</option>
                  <option>Bay 3</option>
                  <option>Bay 4</option>
                </select>
              </div>
              <div className="md:col-span-1">
                <button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">Create Slot</button>
              </div>
            </form>
          </div>

          {/* Slots Calendar View */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.keys(groupedSlots).sort((a,b) => new Date(a).getTime() - new Date(b).getTime()).map(date => (
              <div key={date} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                  <h4 className="font-bold text-slate-700">{date}</h4>
                  <span className="text-xs font-medium text-slate-500">{groupedSlots[date].length} Slots</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {groupedSlots[date].sort((a,b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()).map(slot => (
                    <div key={slot.id} className="p-4 flex items-center justify-between group hover:bg-slate-50 transition-colors">
                       <div className="flex flex-col">
                          <div className="flex items-center text-sm font-semibold text-slate-900">
                            <Clock className="w-3 h-3 mr-1 text-slate-400" />
                            {new Date(slot.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} - {new Date(slot.endTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                          </div>
                          <div className="flex items-center text-xs text-slate-500 mt-1">
                            <Archive className="w-3 h-3 mr-1" />
                            {slot.bayNumber}
                          </div>
                          {!slot.isAvailable && (
                            <span className="text-xs font-bold text-amber-600 mt-1">Booked</span>
                          )}
                       </div>
                       <div className="flex items-center space-x-2">
                          <button 
                            onClick={() => onToggleSlotAvailability(slot.id)}
                            title={slot.isAvailable ? "Mark Unavailable" : "Mark Available"}
                            className={`p-1.5 rounded-md transition-colors ${slot.isAvailable ? 'text-green-500 hover:bg-green-50' : 'text-slate-400 hover:bg-slate-100'}`}
                          >
                             {slot.isAvailable ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          </button>
                          <button 
                            onClick={() => onDeleteSlot(slot.id)}
                            className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'BOOKINGS' && (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
             <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <tr>
                  <th className="px-6 py-4">PO Details</th>
                  <th className="px-6 py-4">Slot</th>
                  <th className="px-6 py-4">Consignment</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((booking) => {
                  const po = purchaseOrders.find(p => p.id === booking.poId);
                  const slot = slots.find(s => s.id === booking.slotId);
                  const isEditing = editingBookingId === booking.id;

                  if (!po || !slot) return null; // Should handle this case better, but for now skip

                  return (
                    <tr key={booking.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{po.poNumber}</div>
                        <div className="text-xs text-slate-500">{po.supplier}</div>
                      </td>
                      <td className="px-6 py-4">
                        {isEditing ? (
                          <select 
                            className="w-full px-2 py-1 border border-slate-300 rounded text-sm"
                            value={editForm.slotId}
                            onChange={(e) => setEditForm({...editForm, slotId: e.target.value})}
                          >
                             <option value={booking.slotId}>
                                {new Date(slot.startTime).toLocaleString([], {weekday: 'short', month: 'short', day:'numeric', hour:'2-digit', minute:'2-digit'})} (Current)
                             </option>
                             {slots.filter(s => s.isAvailable).map(s => (
                               <option key={s.id} value={s.id}>
                                  {new Date(s.startTime).toLocaleString([], {weekday: 'short', month: 'short', day:'numeric', hour:'2-digit', minute:'2-digit'})} - {s.bayNumber}
                               </option>
                             ))}
                          </select>
                        ) : (
                          <>
                            <div className="text-sm font-medium text-slate-800">
                              {new Date(slot.startTime).toLocaleDateString(undefined, {weekday: 'short', month: 'short', day:'numeric'})}
                            </div>
                            <div className="text-xs text-slate-500">
                              {new Date(slot.startTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} - {slot.bayNumber}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-6 py-4">
                         {isEditing ? (
                           <div className="flex gap-2">
                             <div>
                               <label className="text-[10px] text-slate-400 block">Full</label>
                               <input 
                                 type="number" 
                                 className="w-16 px-2 py-1 border border-slate-300 rounded text-sm" 
                                 value={editForm.fullPallets}
                                 onChange={e => setEditForm({...editForm, fullPallets: parseInt(e.target.value) || 0})}
                               />
                             </div>
                             <div>
                               <label className="text-[10px] text-slate-400 block">Mixed</label>
                               <input 
                                 type="number" 
                                 className="w-16 px-2 py-1 border border-slate-300 rounded text-sm" 
                                 value={editForm.mixedPallets}
                                 onChange={e => setEditForm({...editForm, mixedPallets: parseInt(e.target.value) || 0})}
                               />
                             </div>
                           </div>
                         ) : (
                           <div className="text-sm text-slate-600">
                             {booking.fullPallets} Full, {booking.mixedPallets} Mixed
                           </div>
                         )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                         {booking.email}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-2">
                             <button 
                               onClick={saveBooking} 
                               className="p-1.5 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200"
                               title="Save"
                             >
                               <Save className="w-4 h-4" />
                             </button>
                             <button 
                               onClick={() => setEditingBookingId(null)} 
                               className="p-1.5 bg-slate-100 text-slate-600 rounded hover:bg-slate-200"
                               title="Cancel"
                             >
                               <X className="w-4 h-4" />
                             </button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                             <button 
                               onClick={() => startEditing(booking)} 
                               className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                               title="Edit Booking"
                             >
                               <Edit2 className="w-4 h-4" />
                             </button>
                             <button 
                               onClick={() => {
                                 if (window.confirm('Are you sure you want to cancel this booking? This will release the slot and reopen the PO.')) {
                                   onCancelBooking?.(booking.id);
                                 }
                               }} 
                               className="p-1.5 text-red-400 hover:bg-red-50 rounded transition-colors"
                               title="Cancel Booking"
                             >
                               <Trash2 className="w-4 h-4" />
                             </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {bookings.length === 0 && (
              <div className="p-12 text-center text-slate-500">
                <CalendarDays className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                <p>No active bookings found.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};