import React, { useState } from 'react';
import { AppView, PurchaseOrder, DeliverySlot, Booking } from './types';
import { BookingWizard } from './components/BookingWizard';
import { DispatcherDashboard } from './components/DispatcherDashboard';
import { Truck, Plus, CalendarCheck, CheckCircle2, PackageSearch, LayoutDashboard, Settings } from 'lucide-react';
import { MOCK_PURCHASE_ORDERS, MOCK_SLOTS } from './constants';

function App() {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  
  // State lifted from constants for management
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(MOCK_PURCHASE_ORDERS);
  const [slots, setSlots] = useState<DeliverySlot[]>(MOCK_SLOTS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [lastBookedEmail, setLastBookedEmail] = useState<string | null>(null);

  const handleBookingComplete = (matchedPO: PurchaseOrder, selectedSlot: DeliverySlot, fullPallets: number, mixedPallets: number, email: string) => {
    // 1. Mark PO as BOOKED
    setPurchaseOrders(prev => prev.map(po => 
      po.id === matchedPO.id ? { ...po, status: 'BOOKED' } : po
    ));
    
    // 2. Mark Slot as Unavailable (Booked)
    setSlots(prev => prev.map(s => 
      s.id === selectedSlot.id ? { ...s, isAvailable: false } : s
    ));

    // 3. Create Booking Record
    const newBooking: Booking = {
      id: Math.random().toString(36).substr(2, 9),
      poId: matchedPO.id,
      slotId: selectedSlot.id,
      timestamp: Date.now(),
      status: 'CONFIRMED',
      fullPallets,
      mixedPallets,
      email
    };
    setBookings(prev => [...prev, newBooking]);

    setLastBookedEmail(email);

    console.log(`Booking confirmed: PO ${matchedPO.poNumber}, Slot ${selectedSlot.startTime}, Full Pallets: ${fullPallets}, Mixed Pallets: ${mixedPallets}, Email: ${email}`);

    setView(AppView.SUCCESS);
  };

  const handleUpdateBooking = (bookingId: string, updates: Partial<Booking>) => {
    setBookings(prev => prev.map(b => {
      if (b.id !== bookingId) return b;
      
      const updatedBooking = { ...b, ...updates };

      // Handle Slot Change
      if (updates.slotId && updates.slotId !== b.slotId) {
        // Free up old slot
        setSlots(slots => slots.map(s => s.id === b.slotId ? { ...s, isAvailable: true } : s));
        // Book new slot
        setSlots(slots => slots.map(s => s.id === updates.slotId ? { ...s, isAvailable: false } : s));
      }

      return updatedBooking;
    }));
  };

  const handleCancelBooking = (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    // 1. Reset PO
    setPurchaseOrders(prev => prev.map(po => 
      po.id === booking.poId ? { ...po, status: 'OPEN' } : po
    ));

    // 2. Free up Slot
    setSlots(prev => prev.map(s => 
      s.id === booking.slotId ? { ...s, isAvailable: true } : s
    ));

    // 3. Remove Booking
    setBookings(prev => prev.filter(b => b.id !== bookingId));
  };

  const handleCancel = () => {
    setView(AppView.DASHBOARD);
  };

  // Dispatcher Actions
  const handleAddPO = (po: Omit<PurchaseOrder, 'id' | 'status'>) => {
    const newPO: PurchaseOrder = {
      ...po,
      id: Math.random().toString(36).substr(2, 9),
      status: 'OPEN',
    };
    setPurchaseOrders([...purchaseOrders, newPO]);
  };

  const handleImportPOs = (importedPOs: Omit<PurchaseOrder, 'id' | 'status'>[]) => {
    const newPOs: PurchaseOrder[] = importedPOs.map(po => ({
        ...po,
        id: Math.random().toString(36).substr(2, 9),
        status: 'OPEN' as const
    }));
    setPurchaseOrders(prev => [...prev, ...newPOs]);
  };

  const handleDeletePO = (id: string) => {
    setPurchaseOrders(purchaseOrders.filter(p => p.id !== id));
  };

  const handleDeleteMultiplePOs = (ids: string[]) => {
    setPurchaseOrders(purchaseOrders.filter(p => !ids.includes(p.id)));
  };

  const handleAddSlot = (slotData: Omit<DeliverySlot, 'id' | 'isAvailable'>) => {
    const newSlot: DeliverySlot = {
      ...slotData,
      id: Math.random().toString(36).substr(2, 9),
      isAvailable: true,
    };
    setSlots([...slots, newSlot]);
  };

  const handleDeleteSlot = (id: string) => {
    setSlots(slots.filter(s => s.id !== id));
  };

  const handleToggleSlotAvailability = (id: string) => {
    setSlots(slots.map(s => s.id === id ? { ...s, isAvailable: !s.isAvailable } : s));
  };

  const Dashboard = () => (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-12">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">DockFlow Dashboard</h1>
          <p className="text-slate-500 mt-2">Manage your inbound deliveries and dock scheduling</p>
        </div>
        <button
          onClick={() => setView(AppView.NEW_BOOKING)}
          className="flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-lg shadow-indigo-200 transition-all transform hover:-translate-y-0.5"
        >
          <Plus className="w-5 h-5 mr-2" />
          New Booking
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-xl mr-4">
            <Truck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wide">Incoming Today</p>
            <p className="text-3xl font-bold text-slate-900">
              {purchaseOrders.filter(p => p.status === 'BOOKED').length}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center">
          <div className="p-4 bg-orange-50 text-orange-600 rounded-xl mr-4">
            <CalendarCheck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wide">Slots Available</p>
            <p className="text-3xl font-bold text-slate-900">
              {slots.filter(s => s.isAvailable).length}
            </p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center">
          <div className="p-4 bg-green-50 text-green-600 rounded-xl mr-4">
            <PackageSearch className="w-8 h-8" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-wide">Pending POs</p>
            <p className="text-3xl font-bold text-slate-900">
               {purchaseOrders.filter(p => p.status === 'OPEN').length}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-lg font-bold text-slate-800">Available POs for Booking</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
              <tr>
                <th className="px-8 py-4">PO Number</th>
                <th className="px-8 py-4">Supplier</th>
                <th className="px-8 py-4">Expected Date</th>
                <th className="px-8 py-4">Items</th>
                <th className="px-8 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.slice(0, 5).map((row, i) => (
                <tr key={i} className="hover:bg-slate-50 transition-colors">
                  <td className="px-8 py-4 font-semibold text-slate-900">{row.poNumber}</td>
                  <td className="px-8 py-4 text-slate-600">{row.supplier}</td>
                  <td className="px-8 py-4 text-slate-600">{row.expectedDate}</td>
                  <td className="px-8 py-4 text-slate-600">{row.itemCount}</td>
                  <td className="px-8 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      row.status === 'BOOKED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const SuccessView = () => (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl p-10 text-center border border-slate-100 animate-scale-up">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Booking Confirmed!</h2>
        <p className="text-slate-500 mb-1">
          The delivery slot has been successfully reserved.
        </p>
        <p className="text-slate-500 mb-8 font-medium">
          A confirmation email has been sent to <span className="text-indigo-600">{lastBookedEmail}</span>.
        </p>
        <button
          onClick={() => setView(AppView.DASHBOARD)}
          className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold transition-colors"
        >
          Return to Dashboard
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={() => setView(AppView.DASHBOARD)}>
            <div className="bg-indigo-600 p-2 rounded-lg mr-3">
              <Truck className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">DockFlow</span>
          </div>
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setView(view === AppView.DISPATCHER ? AppView.DASHBOARD : AppView.DISPATCHER)}
              className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium transition-colors ${view === AppView.DISPATCHER ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {view === AppView.DISPATCHER ? <LayoutDashboard className="w-4 h-4 mr-2" /> : <Settings className="w-4 h-4 mr-2" />}
              {view === AppView.DISPATCHER ? 'Driver View' : 'Dispatcher View'}
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm">
              JD
            </div>
          </div>
        </div>
      </header>

      <main>
        {view === AppView.DASHBOARD && <Dashboard />}
        {view === AppView.NEW_BOOKING && (
          <BookingWizard 
            purchaseOrders={purchaseOrders}
            slots={slots}
            onComplete={handleBookingComplete} 
            onCancel={handleCancel} 
          />
        )}
        {view === AppView.SUCCESS && <SuccessView />}
        {view === AppView.DISPATCHER && (
          <DispatcherDashboard
            purchaseOrders={purchaseOrders}
            slots={slots}
            bookings={bookings}
            onAddPO={handleAddPO}
            onImportPOs={handleImportPOs}
            onDeletePO={handleDeletePO}
            onDeleteMultiplePOs={handleDeleteMultiplePOs}
            onAddSlot={handleAddSlot}
            onDeleteSlot={handleDeleteSlot}
            onToggleSlotAvailability={handleToggleSlotAvailability}
            onUpdateBooking={handleUpdateBooking}
            onCancelBooking={handleCancelBooking}
          />
        )}
      </main>
    </div>
  );
}

export default App;