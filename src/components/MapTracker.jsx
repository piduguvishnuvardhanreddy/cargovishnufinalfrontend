import React from 'react';
import { MapPin, Navigation, Truck, Package, AlertCircle } from 'lucide-react';

const MapTracker = ({ delivery, tracking }) => {

  // Simple map visualization without external dependencies
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance.toFixed(2);
  };

  const pickupCoords = delivery?.pickupLocation?.coordinates;
  const deliveryCoords = delivery?.deliveryLocation?.coordinates;
  const driverCoords = tracking?.location?.coordinates;

  const hasPickup = pickupCoords && pickupCoords.length === 2;
  const hasDelivery = deliveryCoords && deliveryCoords.length === 2;
  const hasDriver = driverCoords && driverCoords.length === 2;

  const distance = hasPickup && hasDelivery 
    ? calculateDistance(pickupCoords[1], pickupCoords[0], deliveryCoords[1], deliveryCoords[0])
    : 0;

  const driverToDeliveryDistance = hasDriver && hasDelivery
    ? calculateDistance(driverCoords[1], driverCoords[0], deliveryCoords[1], deliveryCoords[0])
    : 0;

  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
      {/* Map Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
        <h3 className="text-xl font-bold text-white flex items-center">
          <Navigation className="w-6 h-6 mr-2" />
          Live Tracking - Delivery #{delivery?._id?.slice(-6)}
        </h3>
        <p className="text-blue-100 text-sm mt-1">Real-time GPS tracking</p>
      </div>

      {/* Map Container */}
      <div className="relative bg-gradient-to-br from-blue-50 to-purple-50 h-96 overflow-hidden">
        {/* Simple Visual Map */}
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <div className="relative w-full h-full">
            {/* Grid Background */}
            <div className="absolute inset-0 opacity-10">
              <div className="grid grid-cols-8 grid-rows-8 h-full w-full">
                {[...Array(64)].map((_, i) => (
                  <div key={i} className="border border-gray-400"></div>
                ))}
              </div>
            </div>

            {/* Pickup Location */}
            {hasPickup && (
              <div 
                className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-bounce-slow"
                style={{ left: '20%', top: '30%' }}
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-green-400 rounded-full w-12 h-12 animate-ping opacity-75"></div>
                  <div className="relative bg-green-500 rounded-full p-3 shadow-lg">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                    <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
                      Pickup
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Delivery Location */}
            {hasDelivery && (
              <div 
                className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-bounce-slow delay-200"
                style={{ left: '80%', top: '70%' }}
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-red-400 rounded-full w-12 h-12 animate-ping opacity-75"></div>
                  <div className="relative bg-red-500 rounded-full p-3 shadow-lg">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                    <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
                      Delivery
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Driver Location */}
            {hasDriver && (
              <div 
                className="absolute transform -translate-x-1/2 -translate-y-1/2 animate-pulse"
                style={{ 
                  left: `${20 + (driverToDeliveryDistance / distance) * 60}%`, 
                  top: `${30 + (driverToDeliveryDistance / distance) * 40}%` 
                }}
              >
                <div className="relative">
                  <div className="absolute inset-0 bg-blue-400 rounded-full w-14 h-14 animate-ping opacity-75"></div>
                  <div className="relative bg-blue-600 rounded-full p-3 shadow-xl">
                    <Truck className="w-7 h-7 text-white" />
                  </div>
                  <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap">
                    <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                      Driver
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Route Line */}
            {hasPickup && hasDelivery && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                <defs>
                  <linearGradient id="routeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <line 
                  x1="20%" 
                  y1="30%" 
                  x2="80%" 
                  y2="70%" 
                  stroke="url(#routeGradient)" 
                  strokeWidth="3" 
                  strokeDasharray="10,5"
                  className="animate-dash"
                />
              </svg>
            )}

            {/* No Data Message */}
            {!hasPickup && !hasDelivery && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 font-medium">No location data available</p>
                  <p className="text-gray-400 text-sm mt-2">Waiting for GPS coordinates...</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tracking Info */}
      <div className="p-6 bg-white border-t border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Pickup Info */}
          <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200">
            <div className="flex items-center mb-2">
              <Package className="w-5 h-5 text-green-600 mr-2" />
              <h4 className="font-semibold text-green-900">Pickup Location</h4>
            </div>
            <p className="text-sm text-green-700">{delivery?.pickupLocation?.address || 'Not set'}</p>
            {hasPickup && (
              <p className="text-xs text-green-600 mt-1">
                📍 {pickupCoords[1].toFixed(4)}, {pickupCoords[0].toFixed(4)}
              </p>
            )}
          </div>

          {/* Driver Info */}
          <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-200">
            <div className="flex items-center mb-2">
              <Truck className="w-5 h-5 text-blue-600 mr-2" />
              <h4 className="font-semibold text-blue-900">Driver Status</h4>
            </div>
            <p className="text-sm text-blue-700">
              {hasDriver ? 'Tracking Active' : 'Waiting for driver...'}
            </p>
            {hasDriver && (
              <>
                <p className="text-xs text-blue-600 mt-1">
                  📍 {driverCoords[1].toFixed(4)}, {driverCoords[0].toFixed(4)}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  🚗 {driverToDeliveryDistance} km to destination
                </p>
              </>
            )}
          </div>

          {/* Delivery Info */}
          <div className="bg-red-50 rounded-xl p-4 border-2 border-red-200">
            <div className="flex items-center mb-2">
              <MapPin className="w-5 h-5 text-red-600 mr-2" />
              <h4 className="font-semibold text-red-900">Delivery Location</h4>
            </div>
            <p className="text-sm text-red-700">{delivery?.deliveryLocation?.address || 'Not set'}</p>
            {hasDelivery && (
              <p className="text-xs text-red-600 mt-1">
                📍 {deliveryCoords[1].toFixed(4)}, {deliveryCoords[0].toFixed(4)}
              </p>
            )}
          </div>
        </div>

        {/* Distance Info */}
        {hasPickup && hasDelivery && (
          <div className="mt-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 border-2 border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Distance</p>
                <p className="text-2xl font-bold text-blue-600">{distance} km</p>
              </div>
              {hasDriver && (
                <div className="text-right">
                  <p className="text-sm text-gray-600">Remaining</p>
                  <p className="text-2xl font-bold text-purple-600">{driverToDeliveryDistance} km</p>
                </div>
              )}
              <div className="text-right">
                <p className="text-sm text-gray-600">Status</p>
                <p className="text-lg font-semibold text-green-600 capitalize">
                  {delivery?.status?.replace('-', ' ')}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes bounce-slow {
          0%, 100% {
            transform: translate(-50%, -50%) translateY(0);
          }
          50% {
            transform: translate(-50%, -50%) translateY(-10px);
          }
        }

        @keyframes dash {
          to {
            stroke-dashoffset: -30;
          }
        }

        .animate-bounce-slow {
          animation: bounce-slow 2s infinite;
        }

        .delay-200 {
          animation-delay: 0.2s;
        }

        .animate-dash {
          animation: dash 1s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default MapTracker;
