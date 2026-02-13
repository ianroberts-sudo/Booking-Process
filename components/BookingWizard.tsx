import React, { useState } from 'react';
import { PurchaseOrder, DeliverySlot, BookingStep, ExtractedInfo } from '../types';
import { analyzePaperwork } from '../services/geminiService';
import { FileUpload } from './FileUpload';
import { SlotPicker } from './SlotPicker';
import { ArrowLeft, ArrowRight, Check, Package, Calendar, FileText, PackageSearch, Layers, Mail } from 'lucide-react';

interface BookingWizardProps {
  purchaseOrders: PurchaseOrder[];
  slots: DeliverySlot[];
  onComplete: (po: PurchaseOrder, slot: DeliverySlot, fullPallets: number, mixedPallets: number, email: string) => void;
  onCancel: () => void;
}

export const BookingWizard: React.FC<BookingWizardProps> = ({ 
  purchaseOrders, 
  slots, 
  onComplete, 
  onCancel 
}) => {
  const [step, setStep] = useState<BookingStep>(BookingStep.UPLOAD);
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [extractedInfo, setExtractedInfo] = useState<ExtractedInfo | null>(null);
  const [matchedPO, setMatchedPO] = useState<PurchaseOrder | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<DeliverySlot | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Pallet state
  const [fullPallets, setFullPallets] = useState<number>(0);
  const [mixedPallets, setMixedPallets] = useState<number>(0);

  // Email state
  const [email, setEmail] = useState<string>('');

  const handleFileSelect = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setError(null);
    setIsAnalyzing(true);
    setMatchedPO(null);

    try {
      // Analyze file (Image or Spreadsheet)
      const info = await analyzePaperwork(uploadedFile);
      setExtractedInfo(info);

      if (info.poNumber) {
        // Validate against props data
        const po = purchaseOrders.find(p => 
          p.poNumber.toLowerCase().includes(info.poNumber!.toLowerCase()) || 
          info.poNumber!.toLowerCase().includes(p.poNumber.toLowerCase())
        );

        if (po) {
          if (po.status === 'BOOKED' || po.status === 'DELIVERED') {
             setError(`PO ${po.poNumber} is already ${po.status}. Please check your paperwork.`);
          } else {
             setMatchedPO(po);
             setStep(BookingStep.VALIDATE);
          }
        } else {
          setError(`Purchase Order "${info.poNumber}" not found in our system. Only approved POs can be booked.`);
        }
      } else {
        setError("Could not detect a PO Number. Please upload a clearer image/file or enter manually.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to analyze document. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleNext = () => {
    if (step === BookingStep.VALIDATE && matchedPO) {
      setStep(BookingStep.SLOT_SELECTION);
    } else if (step === BookingStep.SLOT_SELECTION && selectedSlot) {
      setStep(BookingStep.REVIEW);
    }
  };

  const handleBook = () => {
    if (matchedPO && selectedSlot && email) {
      onComplete(matchedPO, selectedSlot, fullPallets, mixedPallets, email);
    }
  };

  // Step Renders
  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-10">
      {[1, 2, 3, 4].map((num) => {
        const isActive = step >= num;
        const isCurrent = step === num;
        return (
          <div key={num} className="flex items-center">
            <div 
              className={`
                w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors duration-300 border-2
                ${isCurrent ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-110' : isActive ? 'bg-green-500 text-white border-green-500' : 'bg-white text-slate-400 border-slate-200'}
              `}
            >
              {isActive && !isCurrent ? <Check className="w-5 h-5" /> : num}
            </div>
            {num < 4 && (
              <div className={`w-12 h-1 mx-2 rounded-full transition-colors duration-300 ${isActive && step > num ? 'bg-green-500' : 'bg-slate-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-fade-in-up">
      {renderStepIndicator()}

      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden flex flex-col min-h-[600px]">
        <div className="flex-grow">
          {/* Step 1: Upload */}
          {step === BookingStep.UPLOAD && (
            <div className="p-8">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Upload Delivery Paperwork</h2>
              <p className="text-slate-500 mb-8">Upload your manifest or invoice. Our AI will automatically validate your Purchase Order.</p>
              
              <FileUpload 
                onFileSelect={handleFileSelect} 
                isAnalyzing={isAnalyzing}
                error={error}
              />
              
              <div className="mt-8 pt-6 border-t border-slate-100">
                <p className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Accepted Formats</p>
                <p className="text-sm text-slate-600">PDF, JPG, PNG, Excel, CSV</p>
                
                <div className="mt-4 p-4 bg-slate-50 rounded-lg text-xs text-slate-500">
                   <span className="font-bold">Demo Tip:</span> Try uploading an image or spreadsheet that contains "PO-7821" or "PO-9002".
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Validate PO */}
          {step === BookingStep.VALIDATE && matchedPO && (
            <div className="p-8">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Verify Purchase Order</h2>
              
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between mb-8">
                <div className="flex items-start">
                    <div className="p-3 bg-green-100 rounded-full mr-4 text-green-700">
                      <Check className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-green-900">PO Found & Validated</h3>
                      <p className="text-green-700 text-sm">We successfully matched the paperwork to an open order.</p>
                    </div>
                </div>
                <div className="mt-4 md:mt-0 px-4 py-2 bg-white rounded-lg border border-green-100 shadow-sm text-center">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Confidence Score</span>
                    <span className="text-lg font-bold text-green-600">{(extractedInfo?.confidence || 0.9) * 100}%</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">PO Number</p>
                  <p className="text-xl font-bold text-slate-900">{matchedPO.poNumber}</p>
                </div>
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Supplier</p>
                  <p className="text-xl font-bold text-slate-900">{matchedPO.supplier}</p>
                </div>
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Expected Delivery</p>
                  <p className="text-xl font-bold text-slate-900">{matchedPO.expectedDate}</p>
                </div>
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Manifest Items</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {matchedPO.items.map((item, i) => (
                      <span key={i} className="px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded text-sm font-medium">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pallet Input Section */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                   <Layers className="w-5 h-5 mr-2 text-indigo-600" />
                   Consignment Details
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-2">Full Pallets</label>
                    <div className="relative">
                       <input 
                         type="number" 
                         min="0"
                         value={fullPallets}
                         onChange={(e) => setFullPallets(Math.max(0, parseInt(e.target.value) || 0))}
                         className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg text-slate-800"
                       />
                       <Package className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Homogenous goods</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-600 mb-2">Mixed Pallets</label>
                    <div className="relative">
                       <input 
                         type="number" 
                         min="0"
                         value={mixedPallets}
                         onChange={(e) => setMixedPallets(Math.max(0, parseInt(e.target.value) || 0))}
                         className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-lg text-slate-800"
                       />
                       <PackageSearch className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Mixed SKUs</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Select Slot */}
          {step === BookingStep.SLOT_SELECTION && (
            <div className="p-8">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Select a Delivery Slot</h2>
              <p className="text-slate-500 mb-6">Choose an available time and bay for your delivery.</p>
              
              <div className="h-[450px] overflow-y-auto pr-2 custom-scrollbar">
                <SlotPicker 
                    slots={slots} 
                    selectedSlotId={selectedSlot?.id || null} 
                    onSelectSlot={setSelectedSlot} 
                />
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {step === BookingStep.REVIEW && matchedPO && selectedSlot && (
            <div className="p-8">
              <h2 className="text-2xl font-bold text-slate-800 mb-6">Confirm Booking Details</h2>
              
              <div className="bg-slate-50 rounded-xl p-8 space-y-8 border border-slate-200">
                <div className="flex items-start">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 mr-4 shadow-sm">
                    <FileText className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Purchase Order</p>
                    <p className="text-xl font-bold text-slate-900 mt-1">{matchedPO.poNumber}</p>
                    <p className="text-slate-600">{matchedPO.supplier}</p>
                  </div>
                </div>

                <div className="h-px bg-slate-200 w-full" />

                <div className="flex items-start">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 mr-4 shadow-sm">
                    <Calendar className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Delivery Slot</p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                      {new Date(selectedSlot.startTime).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric'})}
                    </p>
                    <div className="flex items-center mt-1 text-slate-600 font-medium">
                      <span>{new Date(selectedSlot.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(selectedSlot.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      <span className="mx-2">•</span>
                      <span className="text-indigo-600">{selectedSlot.bayNumber}</span>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-200 w-full" />

                <div className="flex items-start">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 mr-4 shadow-sm">
                    <Layers className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div>
                      <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Consignment</p>
                      <p className="text-slate-900 font-medium mt-1">
                        {fullPallets} Full Pallet{fullPallets !== 1 ? 's' : ''}, {mixedPallets} Mixed Pallet{mixedPallets !== 1 ? 's' : ''}
                      </p>
                      <p className="text-sm text-slate-500 mt-1 flex items-center">
                        Total {matchedPO.itemCount} items verified from <span className="italic ml-1">{file?.name}</span>
                      </p>
                  </div>
                </div>

                <div className="h-px bg-slate-200 w-full" />

                <div className="flex items-start">
                  <div className="p-3 bg-white rounded-lg border border-slate-200 mr-4 shadow-sm">
                    <Mail className="w-6 h-6 text-indigo-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-wide">Confirmation Email</p>
                    <input
                      type="email"
                      placeholder="driver@logistics.com"
                      className="mt-2 w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                    <p className="text-xs text-slate-400 mt-1">We will send the booking reference here.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 px-8 py-6 border-t border-slate-100 flex justify-between items-center sticky bottom-0 z-10">
          <button
            onClick={step === BookingStep.UPLOAD ? onCancel : () => setStep(step - 1)}
            className="flex items-center px-6 py-3 rounded-lg text-slate-600 hover:bg-slate-200 hover:text-slate-900 font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {step === BookingStep.UPLOAD ? 'Cancel' : 'Back'}
          </button>

          {step === BookingStep.REVIEW ? (
            <button
              onClick={handleBook}
              disabled={!email}
              className={`flex items-center px-8 py-3 rounded-lg font-bold shadow-lg transition-all transform 
                ${email ? 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-200 hover:-translate-y-0.5' : 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'}
              `}
            >
              Confirm Booking
              <Check className="w-5 h-5 ml-2" />
            </button>
          ) : step !== BookingStep.UPLOAD && (
             <button
              onClick={handleNext}
              disabled={
                (step === BookingStep.VALIDATE && (!matchedPO)) ||
                (step === BookingStep.SLOT_SELECTION && !selectedSlot)
              }
              className={`
                flex items-center px-8 py-3 rounded-lg font-bold shadow-md transition-all
                ${(step === BookingStep.VALIDATE && (!matchedPO)) || (step === BookingStep.SLOT_SELECTION && !selectedSlot)
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-200 transform hover:-translate-y-0.5'
                }
              `}
            >
              Next Step
              <ArrowRight className="w-5 h-5 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};