import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSocket } from '../utils/socket';
import MapTracker from '../components/MapTracker';
import { ArrowLeft, Clock, Package, Truck, User, Phone, AlertCircle } from 'lucide-react';
import api from '../utils/api';

const TrackingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [delivery, setDelivery] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDeliveryData = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/deliveries/${id}`);
        setDelivery(response.data);
        
        // Get latest tracking
        if (response.data.status !== 'pending') {
          const trackingResponse = await api.get(`/tracking/delivery/${id}/latest`);
          setTracking(trackingResponse.data);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching delivery:', error);
        setError('Failed to load delivery information');
        setLoading(false);
      }
    };

    fetchDeliveryData();

    // Socket listeners for real-time updates
    try {
      const socket = getSocket();
      
      socket.on('update-location', (data) => {
        if (data.deliveryId === id) {
          setTracking(data);
        }
      });

      socket.on('status-update', (data) => {
        if (data.deliveryId === id) {
          fetchDeliveryData();
        }
      });

      return () => {
        socket.off('update-location');
        socket.off('status-update');
      };
    } catch (error) {
      console.error('Socket error:', error);
    }
  }, [id]);

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      assigned: 'bg-blue-100 text-blue-800 border-blue-300',
      'picked-up': 'bg-purple-100 text-purple-800 border-purple-300',
      'in-transit': 'bg-indigo-100 text-indigo-800 border-indigo-300',
      delivered: 'bg-green-100 text-green-800 border-green-300',
      cancelled: 'bg-red-100 text-red-800 border-red-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading tracking information...</p>
        </div>
      </div>
    );
  }

  if (error || !delivery) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Delivery Not Found</h2>
          <p className="text-gray-600 mb-6">{error || 'The delivery you are looking for does not exist.'}</p>
          <button
            onClick={() => navigate(-1)}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-all"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Header */}
      <div className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back
            </button>
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900">Track Delivery</h1>
              <p className="text-sm text-gray-600">ID: #{delivery._id.slice(-8)}</p>
            </div>
            <div className="w-20"></div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Banner */}
        <div className={`rounded-2xl p-6 mb-8 border-2 ${getStatusColor(delivery.status)} animate-fade-in`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold capitalize mb-2">
                Status: {delivery.status.replace('-', ' ')}
              </h2>
              <p className="text-sm opacity-75">
                Last updated: {new Date(delivery.updatedAt).toLocaleString()}
              </p>
            </div>
            <Package className="w-16 h-16 opacity-50" />
          </div>
        </div>

        {/* Map Tracker */}
        <div className="mb-8 animate-fade-in delay-100">
          <MapTracker delivery={delivery} tracking={tracking} />
        </div>

        {/* Delivery Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Package Details */}
          <div className="bg-white rounded-2xl shadow-xl p-6 animate-fade-in delay-200">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <Package className="w-6 h-6 mr-2 text-blue-600" />
              Package Details
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Description:</span>
                <span className="font-semibold text-gray-900">{delivery.packageDetails.description}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Weight:</span>
                <span className="font-semibold text-gray-900">{delivery.packageDetails.weight} kg</span>
              </div>
              <div className="flex justify-between py-2 border-b border-gray-100">
                <span className="text-gray-600">Priority:</span>
                <span className={`font-semibold capitalize ${
                  delivery.priority === 'urgent' ? 'text-red-600' : 
                  delivery.priority === 'high' ? 'text-orange-600' : 'text-blue-600'
                }`}>
                  {delivery.priority}
                </span>
              </div>
              {delivery.packageDetails.dimensions && (
                <div className="flex justify-between py-2 border-b border-gray-100">
                  <span className="text-gray-600">Dimensions:</span>
                  <span className="font-semibold text-gray-900">
                    {delivery.packageDetails.dimensions.length} × {delivery.packageDetails.dimensions.width} × {delivery.packageDetails.dimensions.height} cm
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Driver & Vehicle Info */}
          {delivery.driver && (
            <div className="bg-white rounded-2xl shadow-xl p-6 animate-fade-in delay-300">
              <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
                <Truck className="w-6 h-6 mr-2 text-blue-600" />
                Driver & Vehicle
              </h3>
              <div className="space-y-4">
                <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-200">
                  <div className="flex items-center mb-2">
                    <User className="w-5 h-5 text-blue-600 mr-2" />
                    <h4 className="font-semibold text-blue-900">Driver Information</h4>
                  </div>
                  <p className="text-sm text-blue-700 font-medium">{delivery.driver.name}</p>
                  <div className="flex items-center mt-2 text-sm text-blue-600">
                    <Phone className="w-4 h-4 mr-1" />
                    {delivery.driver.phone}
                  </div>
                </div>
                
                {delivery.vehicle && (
                  <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200">
                    <div className="flex items-center mb-2">
                      <Truck className="w-5 h-5 text-purple-600 mr-2" />
                      <h4 className="font-semibold text-purple-900">Vehicle Information</h4>
                    </div>
                    <p className="text-sm text-purple-700 font-medium">{delivery.vehicle.vehicleNumber}</p>
                    <p className="text-xs text-purple-600 mt-1 capitalize">
                      {delivery.vehicle.type} • Capacity: {delivery.vehicle.capacity} kg
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div className="mt-8 bg-white rounded-2xl shadow-xl p-6 animate-fade-in delay-400">
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Clock className="w-6 h-6 mr-2 text-blue-600" />
            Delivery Timeline
          </h3>
          <div className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-green-600"></div>
              </div>
              <div className="ml-4 flex-1">
                <p className="font-semibold text-gray-900">Scheduled Pickup</p>
                <p className="text-sm text-gray-600">{new Date(delivery.scheduledPickupTime).toLocaleString()}</p>
              </div>
            </div>
            
            {delivery.actualPickupTime && (
              <div className="flex items-start">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <div className="w-4 h-4 rounded-full bg-blue-600"></div>
                </div>
                <div className="ml-4 flex-1">
                  <p className="font-semibold text-gray-900">Picked Up</p>
                  <p className="text-sm text-gray-600">{new Date(delivery.actualPickupTime).toLocaleString()}</p>
                </div>
              </div>
            )}
            
            <div className="flex items-start">
              <div className={`flex-shrink-0 w-10 h-10 rounded-full ${delivery.status === 'delivered' ? 'bg-green-100' : 'bg-gray-100'} flex items-center justify-center`}>
                <div className={`w-4 h-4 rounded-full ${delivery.status === 'delivered' ? 'bg-green-600' : 'bg-gray-400'}`}></div>
              </div>
              <div className="ml-4 flex-1">
                <p className="font-semibold text-gray-900">Expected Delivery</p>
                <p className="text-sm text-gray-600">{new Date(delivery.scheduledDeliveryTime).toLocaleString()}</p>
              </div>
            </div>
            
            {delivery.actualDeliveryTime && (
              <div className="flex items-start">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                  <div className="w-4 h-4 rounded-full bg-green-600"></div>
                </div>
                <div className="ml-4 flex-1">
                  <p className="font-semibold text-gray-900">Delivered</p>
                  <p className="text-sm text-gray-600">{new Date(delivery.actualDeliveryTime).toLocaleString()}</p>
                </div>
              </div>
            )}
          </div>
        </div>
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

        .animate-fade-in {
          animation: fade-in 0.6s ease-out forwards;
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

        .delay-400 {
          animation-delay: 0.4s;
        }
      `}</style>
    </div>
  );
};

export default TrackingPage;
