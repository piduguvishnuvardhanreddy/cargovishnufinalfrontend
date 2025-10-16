import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../redux/slices/authSlice';
import { getDeliveries, updateDeliveryStatus } from '../redux/slices/deliverySlice';
import { getSocket } from '../utils/socket';
import {
  Truck,
  Package,
  MapPin,
  LogOut,
  Navigation,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Play,
  Pause,
  Phone,
  MessageCircle,
  Navigation2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

const DriverDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { deliveries, isLoading, isError, message } = useSelector((state) => state.delivery);

  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isTracking, setIsTracking] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [showError, setShowError] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState('picked-up');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [distance, setDistance] = useState(null);
  const [eta, setETA] = useState(null);

  useEffect(() => {
    // Add error handling for initial data fetch
    const fetchData = async () => {
      try {
        await dispatch(getDeliveries()).unwrap();
      } catch (error) {
        console.error('Error fetching deliveries:', error);
        setShowError(true);
        setTimeout(() => setShowError(false), 5000);
      }
    };
    
    fetchData();

    // Get current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Error getting location:', error);
          setLocationError('Unable to get your location. Please enable location services.');
        }
      );
    }
  }, [dispatch]);

  useEffect(() => {
    let locationInterval;

    if (isTracking && selectedDelivery && currentLocation) {
      // Send location updates every 10 seconds
      locationInterval = setInterval(() => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const location = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              };
              setCurrentLocation(location);

              try {
                const socket = getSocket();
                socket.emit('driver-location', {
                  deliveryId: selectedDelivery._id,
                  location: {
                    coordinates: [location.lng, location.lat],
                  },
                  speed: position.coords.speed || 0,
                  heading: position.coords.heading || 0,
                  status: 'moving',
                });
              } catch (error) {
                console.error('Socket error:', error);
              }
            },
            (error) => {
              console.error('Error getting location:', error);
            }
          );
        }
      }, 10000);
    }

    return () => {
      if (locationInterval) {
        clearInterval(locationInterval);
      }
    };
  }, [isTracking, selectedDelivery, currentLocation]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleStatusUpdate = (deliveryId, newStatus) => {
    dispatch(updateDeliveryStatus({ id: deliveryId, status: newStatus }));

    try {
      const socket = getSocket();
      socket.emit('delivery-status', {
        deliveryId,
        status: newStatus,
        message: `Delivery status updated to ${newStatus}`,
      });
    } catch (error) {
      console.error('Socket error:', error);
    }

    if (newStatus === 'delivered') {
      setIsTracking(false);
      setSelectedDelivery(null);
    }
  };

  const startTracking = (delivery) => {
    setSelectedDelivery(delivery);
    setIsTracking(true);
    setDeliveryStatus(delivery.status);
    if (delivery.status === 'assigned') {
      handleStatusUpdate(delivery._id, 'picked-up');
      setDeliveryStatus('picked-up');
    }
    calculateDistanceAndETA(delivery);
  };

  const stopTracking = () => {
    setIsTracking(false);
    setSelectedDelivery(null);
    setDeliveryStatus('picked-up');
  };

  const calculateDistanceAndETA = (delivery) => {
    if (currentLocation && delivery.deliveryLat && delivery.deliveryLng) {
      const R = 6371; // Earth's radius in km
      const dLat = (delivery.deliveryLat - currentLocation.lat) * Math.PI / 180;
      const dLon = (delivery.deliveryLng - currentLocation.lng) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(currentLocation.lat * Math.PI / 180) * Math.cos(delivery.deliveryLat * Math.PI / 180) *
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const dist = R * c;
      setDistance(dist.toFixed(1));
      
      // Calculate ETA (assuming average speed of 40 km/h)
      const timeInHours = dist / 40;
      const timeInMinutes = Math.round(timeInHours * 60);
      setETA(timeInMinutes);
    }
  };

  const updateDeliveryProgress = (newStatus) => {
    if (selectedDelivery) {
      handleStatusUpdate(selectedDelivery._id, newStatus);
      setDeliveryStatus(newStatus);
      setShowStatusModal(false);
      
      if (newStatus === 'delivered') {
        stopTracking();
      }
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      assigned: 'bg-blue-100 text-blue-800',
      'picked-up': 'bg-purple-100 text-purple-800',
      'in-transit': 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // Safe filtering with null check
  const myDeliveries = Array.isArray(deliveries) 
    ? deliveries.filter((d) => d?.driver?._id === user?._id && d.status !== 'pending' && d.status !== 'delivered' && d.status !== 'cancelled')
    : [];

  const completedDeliveries = Array.isArray(deliveries)
    ? deliveries.filter((d) => d?.driver?._id === user?._id && d.status === 'delivered')
    : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Error Alert */}
      {(showError || isError) && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in">
          <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 shadow-lg max-w-md">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-sm text-red-700">{message || 'Error loading deliveries'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Location Error Alert */}
      {locationError && (
        <div className="fixed top-20 right-4 z-50 animate-slide-in">
          <div className="bg-yellow-50 border-l-4 border-yellow-500 rounded-lg p-4 shadow-lg max-w-md">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-yellow-500 mr-2" />
              <p className="text-sm text-yellow-700">{locationError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white shadow-md backdrop-blur-sm bg-opacity-95 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <Truck className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Driver Dashboard</h1>
                <p className="text-sm text-gray-600">Welcome, {user?.name}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg p-6 transform transition-all duration-300 hover:scale-105 hover:shadow-xl animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="text-white">
                <p className="text-sm opacity-90 mb-1">Active Deliveries</p>
                <p className="text-4xl font-bold">{myDeliveries.length}</p>
                <div className="flex items-center mt-2 text-xs opacity-75">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  <span>In Progress</span>
                </div>
              </div>
              <div className="bg-white bg-opacity-20 p-4 rounded-xl">
                <Package className="w-10 h-10 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg p-6 transform transition-all duration-300 hover:scale-105 hover:shadow-xl animate-fade-in delay-100">
            <div className="flex items-center justify-between">
              <div className="text-white">
                <p className="text-sm opacity-90 mb-1">Completed Today</p>
                <p className="text-4xl font-bold">{completedDeliveries.length}</p>
                <div className="flex items-center mt-2 text-xs opacity-75">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  <span>Delivered</span>
                </div>
              </div>
              <div className="bg-white bg-opacity-20 p-4 rounded-xl">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
            </div>
          </div>

          <div className={`bg-gradient-to-br ${isTracking ? 'from-purple-500 to-purple-600' : 'from-gray-400 to-gray-500'} rounded-2xl shadow-lg p-6 transform transition-all duration-300 hover:scale-105 hover:shadow-xl animate-fade-in delay-200`}>
            <div className="flex items-center justify-between">
              <div className="text-white">
                <p className="text-sm opacity-90 mb-1">Tracking Status</p>
                <p className="text-2xl font-bold">
                  {isTracking ? 'Active' : 'Inactive'}
                </p>
                <div className="flex items-center mt-2 text-xs opacity-75">
                  <Navigation className="w-3 h-3 mr-1" />
                  <span>{isTracking ? 'GPS Enabled' : 'GPS Disabled'}</span>
                </div>
              </div>
              <div className="bg-white bg-opacity-20 p-4 rounded-xl">
                <Navigation className={`w-10 h-10 text-white ${isTracking ? 'animate-pulse' : ''}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Active Delivery - Swiggy-like Tracking */}
        {selectedDelivery && isTracking && (
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden mb-8 animate-fade-in">
            {/* Header with Status */}
            <div className="bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 p-6">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-1">
                    Delivery #{selectedDelivery._id.slice(-6)}
                  </h3>
                  <p className="text-blue-100 text-sm">Real-time tracking active</p>
                </div>
                <div className="bg-white bg-opacity-20 p-3 rounded-xl">
                  <Navigation2 className="w-8 h-8 text-white animate-pulse" />
                </div>
              </div>
            </div>

            {/* Distance & ETA Card */}
            {distance && eta && (
              <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4 border-b-2 border-green-200">
                <div className="flex justify-around items-center">
                  <div className="text-center">
                    <p className="text-sm text-gray-600 mb-1">Distance</p>
                    <p className="text-3xl font-bold text-green-600">{distance} km</p>
                  </div>
                  <div className="h-12 w-px bg-gray-300"></div>
                  <div className="text-center">
                    <p className="text-sm text-gray-600 mb-1">ETA</p>
                    <p className="text-3xl font-bold text-blue-600">{eta} min</p>
                  </div>
                </div>
              </div>
            )}

            {/* Progress Timeline */}
            <div className="p-6 bg-gray-50">
              <div className="relative">
                {/* Timeline Line */}
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-300"></div>
                
                {/* Picked Up */}
                <div className="relative flex items-start mb-8">
                  <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center z-10 ${
                    deliveryStatus === 'picked-up' || deliveryStatus === 'in-transit' || deliveryStatus === 'delivered'
                      ? 'bg-green-500' : 'bg-gray-300'
                  }`}>
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <h4 className="font-semibold text-gray-900">Package Picked Up</h4>
                    <p className="text-sm text-gray-600">{selectedDelivery.pickupLocation.address}</p>
                    {deliveryStatus === 'picked-up' && (
                      <span className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                        Current Status
                      </span>
                    )}
                  </div>
                </div>

                {/* In Transit */}
                <div className="relative flex items-start mb-8">
                  <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center z-10 ${
                    deliveryStatus === 'in-transit' || deliveryStatus === 'delivered'
                      ? 'bg-blue-500 animate-pulse' : 'bg-gray-300'
                  }`}>
                    <Truck className="w-6 h-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <h4 className="font-semibold text-gray-900">In Transit</h4>
                    <p className="text-sm text-gray-600">On the way to destination</p>
                    {deliveryStatus === 'in-transit' && (
                      <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full animate-pulse">
                        Current Status - Moving
                      </span>
                    )}
                  </div>
                </div>

                {/* Delivered */}
                <div className="relative flex items-start">
                  <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center z-10 ${
                    deliveryStatus === 'delivered' ? 'bg-green-500' : 'bg-gray-300'
                  }`}>
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <h4 className="font-semibold text-gray-900">Delivered</h4>
                    <p className="text-sm text-gray-600">{selectedDelivery.deliveryLocation.address}</p>
                    {deliveryStatus === 'delivered' && (
                      <span className="inline-block mt-2 px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                        Completed ✓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Package Details */}
            <div className="p-6 bg-white border-t">
              <h4 className="font-semibold text-gray-900 mb-3">Package Details</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Description</p>
                  <p className="font-medium text-gray-900">{selectedDelivery.packageDetails.description}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Weight</p>
                  <p className="font-medium text-gray-900">{selectedDelivery.packageDetails.weight} kg</p>
                </div>
              </div>
            </div>

            {/* Customer Contact */}
            <div className="p-6 bg-gray-50 border-t">
              <h4 className="font-semibold text-gray-900 mb-3">Customer Contact</h4>
              <div className="flex gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-xl hover:bg-green-700 transition-all transform hover:scale-105">
                  <Phone className="w-5 h-5" />
                  <span>Call Customer</span>
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition-all transform hover:scale-105">
                  <MessageCircle className="w-5 h-5" />
                  <span>Message</span>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-6 bg-white border-t">
              <div className="flex gap-3">
                {deliveryStatus === 'picked-up' && (
                  <button
                    onClick={() => updateDeliveryProgress('in-transit')}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <Play className="w-5 h-5" />
                    <span className="font-semibold">Start Journey</span>
                  </button>
                )}
                {deliveryStatus === 'in-transit' && (
                  <button
                    onClick={() => updateDeliveryProgress('delivered')}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-4 rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-semibold">Mark as Delivered</span>
                  </button>
                )}
                <button
                  onClick={stopTracking}
                  className="px-6 py-4 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition-all font-semibold"
                >
                  <Pause className="w-5 h-5 inline mr-2" />
                  Stop Tracking
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="ml-4 text-gray-600">Loading deliveries...</p>
          </div>
        )}

        {/* My Deliveries */}
        {!isLoading && (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden animate-fade-in delay-300">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
              <h3 className="text-xl font-bold text-white">My Assigned Deliveries</h3>
              <p className="text-blue-100 text-sm mt-1">{myDeliveries.length} active deliveries</p>
            </div>
            <div className="p-6">
              {myDeliveries.length === 0 ? (
                <div className="text-center py-12 animate-fade-in">
                  <div className="bg-gray-100 rounded-full w-24 h-24 flex items-center justify-center mx-auto mb-4">
                    <Package className="w-12 h-12 text-gray-400" />
                  </div>
                  <p className="text-gray-600 font-medium">No active deliveries assigned</p>
                  <p className="text-gray-400 text-sm mt-2">Check back later for new assignments</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myDeliveries.map((delivery, index) => (
                    <div
                      key={delivery._id}
                      className="border-2 border-gray-200 rounded-xl p-5 hover:shadow-lg hover:border-blue-300 transition-all duration-300 transform hover:-translate-y-1 animate-fade-in"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-lg">
                          Delivery #{delivery._id.slice(-6)}
                        </h4>
                        <span
                          className={`inline-block px-2 py-1 text-xs font-semibold rounded-full mt-1 ${getStatusColor(
                            delivery.status
                          )}`}
                        >
                          {delivery.status}
                        </span>
                      </div>
                      <span className="text-sm text-gray-600 capitalize">
                        Priority: {delivery.priority}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                      <div className="flex items-start">
                        <MapPin className="w-4 h-4 text-green-600 mr-2 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600">Pickup</p>
                          <p className="text-sm font-medium">
                            {delivery.pickupLocation.address}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <MapPin className="w-4 h-4 text-red-600 mr-2 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600">Delivery</p>
                          <p className="text-sm font-medium">
                            {delivery.deliveryLocation.address}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="w-4 h-4 mr-1" />
                        Scheduled: {new Date(delivery.scheduledPickupTime).toLocaleString()}
                      </div>
                      {!isTracking && (
                        <button
                          onClick={() => startTracking(delivery)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                        >
                          <Navigation className="w-4 h-4 mr-2" />
                          Start Tracking
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
        )}

        {/* Completed Deliveries */}
        {!isLoading && completedDeliveries.length > 0 && (
          <div className="bg-white rounded-lg shadow mt-8">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Completed Deliveries</h3>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {completedDeliveries.slice(0, 5).map((delivery) => (
                  <div
                    key={delivery._id}
                    className="border rounded-lg p-4 bg-green-50"
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold">
                          Delivery #{delivery._id.slice(-6)}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {delivery.deliveryLocation.address}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Completed</p>
                        <p className="text-xs text-gray-500">
                          {new Date(delivery.actualDeliveryTime).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateX(100px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
        }

        .animate-slide-in {
          animation: slide-in 0.4s ease-out forwards;
        }

        .delay-100 {
          animation-delay: 0.1s;
        }

        .delay-200 {
          animation-delay: 0.2s;
        }

        .delay-300 {
          animation-delay: 0.3s;
        }
      `}</style>
    </div>
  );
};

export default DriverDashboard;
