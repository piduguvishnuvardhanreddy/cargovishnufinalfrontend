import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../redux/slices/authSlice';
import { getDeliveries, createDelivery } from '../redux/slices/deliverySlice';
import { getLatestTracking } from '../redux/slices/trackingSlice';
import { getSocket } from '../utils/socket';
import {
  Truck,
  Package,
  Plus,
  LogOut,
  MapPin,
  Eye,
} from 'lucide-react';

const CustomerDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { deliveries } = useSelector((state) => state.delivery);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [showTrackingModal, setShowTrackingModal] = useState(false);

  const [deliveryForm, setDeliveryForm] = useState({
    pickupAddress: '',
    pickupLat: '',
    pickupLng: '',
    deliveryAddress: '',
    deliveryLat: '',
    deliveryLng: '',
    description: '',
    weight: '',
    scheduledPickupTime: '',
    scheduledDeliveryTime: '',
    priority: 'medium',
  });

  useEffect(() => {
    dispatch(getDeliveries());

    try {
      const socket = getSocket();
      
      socket.on('update-location', (data) => {
        console.log('Location update:', data);
        if (selectedDelivery && data.deliveryId === selectedDelivery._id) {
          dispatch(getLatestTracking(data.deliveryId));
        }
      });

      socket.on('status-update', (data) => {
        console.log('Status update:', data);
        dispatch(getDeliveries());
      });

      return () => {
        socket.off('update-location');
        socket.off('status-update');
      };
    } catch (error) {
      console.error('Socket error:', error);
    }
  }, [dispatch, selectedDelivery]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleCreateDelivery = (e) => {
    e.preventDefault();
    
    const deliveryData = {
      pickupLocation: {
        address: deliveryForm.pickupAddress,
        coordinates: [parseFloat(deliveryForm.pickupLng), parseFloat(deliveryForm.pickupLat)],
      },
      deliveryLocation: {
        address: deliveryForm.deliveryAddress,
        coordinates: [parseFloat(deliveryForm.deliveryLng), parseFloat(deliveryForm.deliveryLat)],
      },
      packageDetails: {
        description: deliveryForm.description,
        weight: parseFloat(deliveryForm.weight),
      },
      scheduledPickupTime: deliveryForm.scheduledPickupTime,
      scheduledDeliveryTime: deliveryForm.scheduledDeliveryTime,
      priority: deliveryForm.priority,
    };

    dispatch(createDelivery(deliveryData));
    setShowCreateModal(false);
    setDeliveryForm({
      pickupAddress: '',
      pickupLat: '',
      pickupLng: '',
      deliveryAddress: '',
      deliveryLat: '',
      deliveryLng: '',
      description: '',
      weight: '',
      scheduledPickupTime: '',
      scheduledDeliveryTime: '',
      priority: 'medium',
    });
  };

  const viewTracking = (delivery) => {
    // Navigate to dedicated tracking page
    navigate(`/track/${delivery._id}`);
    try {
      const socket = getSocket();
      socket.emit('join-delivery', delivery._id);
    } catch (error) {
      console.error('Socket error:', error);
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

  const activeDeliveries = deliveries.filter(
    (d) => !['delivered', 'cancelled'].includes(d.status)
  );
  const pastDeliveries = deliveries.filter((d) =>
    ['delivered', 'cancelled'].includes(d.status)
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <Truck className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Customer Dashboard</h1>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Deliveries</p>
                <p className="text-3xl font-bold text-gray-900">{activeDeliveries.length}</p>
              </div>
              <Package className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Deliveries</p>
                <p className="text-3xl font-bold text-gray-900">{deliveries.length}</p>
              </div>
              <Truck className="w-12 h-12 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow mb-8">
          <div className="p-6 border-b border-gray-200 flex justify-between items-center">
            <h3 className="text-lg font-semibold">Active Deliveries</h3>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Delivery
            </button>
          </div>
          <div className="p-6">
            {activeDeliveries.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No active deliveries</p>
              </div>
            ) : (
              <div className="space-y-4">
                {activeDeliveries.map((delivery) => (
                  <div key={delivery._id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-lg">
                          Delivery #{delivery._id.slice(-6)}
                        </h4>
                        <span className={`inline-block px-2 py-1 text-xs font-semibold rounded-full mt-1 ${getStatusColor(delivery.status)}`}>
                          {delivery.status}
                        </span>
                      </div>
                      <button
                        onClick={() => viewTracking(delivery)}
                        className="flex items-center px-3 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Track
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex items-start">
                        <MapPin className="w-4 h-4 text-green-600 mr-2 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600">From</p>
                          <p className="text-sm font-medium">{delivery.pickupLocation.address}</p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <MapPin className="w-4 h-4 text-red-600 mr-2 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600">To</p>
                          <p className="text-sm font-medium">{delivery.deliveryLocation.address}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {pastDeliveries.length > 0 && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Past Deliveries</h3>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {pastDeliveries.slice(0, 5).map((delivery) => (
                  <div key={delivery._id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold">Delivery #{delivery._id.slice(-6)}</h4>
                        <p className="text-sm text-gray-600">{delivery.deliveryLocation.address}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(delivery.status)}`}>
                        {delivery.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl my-8">
            <h3 className="text-xl font-semibold mb-4">Create New Delivery</h3>
            <form onSubmit={handleCreateDelivery} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Address</label>
                  <input
                    type="text"
                    value={deliveryForm.pickupAddress}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, pickupAddress: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={deliveryForm.pickupLat}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, pickupLat: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={deliveryForm.pickupLng}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, pickupLng: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Address</label>
                  <input
                    type="text"
                    value={deliveryForm.deliveryAddress}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryAddress: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={deliveryForm.deliveryLat}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryLat: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={deliveryForm.deliveryLng}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, deliveryLng: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Package Description</label>
                  <input
                    type="text"
                    value={deliveryForm.description}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, description: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={deliveryForm.weight}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, weight: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                  <select
                    value={deliveryForm.priority}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, priority: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scheduled Pickup</label>
                  <input
                    type="datetime-local"
                    value={deliveryForm.scheduledPickupTime}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, scheduledPickupTime: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Scheduled Delivery</label>
                  <input
                    type="datetime-local"
                    value={deliveryForm.scheduledDeliveryTime}
                    onChange={(e) => setDeliveryForm({ ...deliveryForm, scheduledDeliveryTime: e.target.value })}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700">
                  Create Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTrackingModal && selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl">
            <h3 className="text-xl font-semibold mb-4">Track Delivery #{selectedDelivery._id.slice(-6)}</h3>
            <div className="bg-gray-100 rounded-lg h-96 flex items-center justify-center mb-4">
              <p className="text-gray-500">Live tracking map would display here</p>
            </div>
            <div className="space-y-2">
              <p><strong>Status:</strong> <span className="capitalize">{selectedDelivery.status}</span></p>
              <p><strong>From:</strong> {selectedDelivery.pickupLocation.address}</p>
              <p><strong>To:</strong> {selectedDelivery.deliveryLocation.address}</p>
              {selectedDelivery.driver && (
                <p><strong>Driver:</strong> {selectedDelivery.driver.name}</p>
              )}
            </div>
            <button
              onClick={() => {
                setShowTrackingModal(false);
                try {
                  const socket = getSocket();
                  socket.emit('leave-delivery', selectedDelivery._id);
                } catch (error) {
                  console.error('Socket error:', error);
                }
              }}
              className="w-full mt-4 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDashboard;
