import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../redux/slices/authSlice';
import { getDeliveries, getDeliveryStats, assignDelivery } from '../redux/slices/deliverySlice';
import { getVehicles, addVehicle, reset as resetVehicle } from '../redux/slices/vehicleSlice';
import { getActiveDeliveriesTracking } from '../redux/slices/trackingSlice';
import { getSocket } from '../utils/socket';
import {
  Truck,
  Package,
  LogOut,
  Plus,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  X,
} from 'lucide-react';
import api from '../utils/api';

const AdminDashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { deliveries, stats } = useSelector((state) => state.delivery);
  const { vehicles, isLoading: vehicleLoading } = useSelector((state) => state.vehicle);
  const { activeDeliveries } = useSelector((state) => state.tracking);

  const [activeTab, setActiveTab] = useState('overview');
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [vehicleForm, setVehicleForm] = useState({
    vehicleNumber: '',
    type: 'truck',
    capacity: '',
    fuelType: 'diesel',
  });

  const [assignForm, setAssignForm] = useState({
    driverId: '',
    vehicleId: '',
  });

  useEffect(() => {
    dispatch(getDeliveries());
    dispatch(getDeliveryStats());
    dispatch(getVehicles());
    dispatch(getActiveDeliveriesTracking());
    fetchDriversAndCustomers();

    // Socket listeners
    try {
      const socket = getSocket();
      
      socket.on('update-location', (data) => {
        console.log('Location update:', data);
        dispatch(getActiveDeliveriesTracking());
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
  }, [dispatch]);

  const fetchDriversAndCustomers = async () => {
    try {
      const [driversRes, customersRes] = await Promise.all([
        api.get('/users/drivers'),
        api.get('/users/customers'),
      ]);
      setDrivers(driversRes.data);
      setCustomers(customersRes.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    console.log('Submitting vehicle form:', vehicleForm);
    
    // Reset alerts
    setShowSuccessAlert(false);
    setShowErrorAlert(false);
    setErrorMessage('');
    
    try {
      const result = await dispatch(addVehicle(vehicleForm)).unwrap();
      console.log('✅ Vehicle added successfully:', result);
      
      // Close modal and reset form
      setShowVehicleModal(false);
      setVehicleForm({
        vehicleNumber: '',
        type: 'truck',
        capacity: '',
        fuelType: 'diesel',
      });
      
      // Show success alert
      setShowSuccessAlert(true);
      setTimeout(() => setShowSuccessAlert(false), 5000);
      
      // Refresh vehicles list
      await dispatch(getVehicles());
      console.log('✅ Vehicles list refreshed');
    } catch (error) {
      console.error('❌ Error adding vehicle:', error);
      
      // Set error message
      const errorMsg = typeof error === 'string' ? error : error?.message || 'Failed to add vehicle';
      setErrorMessage(errorMsg);
      
      // Show error alert
      setShowErrorAlert(true);
      setTimeout(() => {
        setShowErrorAlert(false);
        setErrorMessage('');
      }, 5000);
    }
  };

  // Reset vehicle state when modal closes
  useEffect(() => {
    if (!showVehicleModal) {
      dispatch(resetVehicle());
    }
  }, [showVehicleModal, dispatch]);

  const handleAssignDelivery = (e) => {
    e.preventDefault();
    dispatch(
      assignDelivery({
        id: selectedDelivery._id,
        driverId: assignForm.driverId,
        vehicleId: assignForm.vehicleId,
      })
    );
    setShowAssignModal(false);
    setSelectedDelivery(null);
    setAssignForm({ driverId: '', vehicleId: '' });
  };

  const openAssignModal = (delivery) => {
    setSelectedDelivery(delivery);
    setShowAssignModal(true);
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Success Alert */}
      {showSuccessAlert && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in">
          <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4 shadow-lg max-w-md flex items-center justify-between">
            <div className="flex items-center">
              <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
              <p className="text-sm text-green-700 font-medium">Vehicle added successfully!</p>
            </div>
            <button onClick={() => setShowSuccessAlert(false)} className="text-green-500 hover:text-green-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Error Alert */}
      {showErrorAlert && errorMessage && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in">
          <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4 shadow-lg max-w-md flex items-center justify-between">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <p className="text-sm text-red-700 font-medium">{errorMessage}</p>
            </div>
            <button onClick={() => { setShowErrorAlert(false); setErrorMessage(''); }} className="text-red-500 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <Truck className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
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

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Deliveries</p>
                <p className="text-3xl font-bold text-gray-900">{stats?.totalDeliveries || 0}</p>
              </div>
              <Package className="w-12 h-12 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">In Transit</p>
                <p className="text-3xl font-bold text-gray-900">{stats?.inTransitDeliveries || 0}</p>
              </div>
              <TrendingUp className="w-12 h-12 text-indigo-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-3xl font-bold text-gray-900">{stats?.completedDeliveries || 0}</p>
              </div>
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Avg Time (min)</p>
                <p className="text-3xl font-bold text-gray-900">{stats?.avgDeliveryTime || 0}</p>
              </div>
              <Clock className="w-12 h-12 text-purple-600" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              {['overview', 'deliveries', 'vehicles', 'users'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 text-sm font-medium capitalize ${
                    activeTab === tab
                      ? 'border-b-2 border-blue-600 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div>
                <h3 className="text-lg font-semibold mb-4">Active Deliveries Map</h3>
                <div className="bg-gray-100 rounded-lg h-96 flex items-center justify-center">
                  <p className="text-gray-500">
                    Map integration with Mapbox/Google Maps showing {activeDeliveries.length} active deliveries
                  </p>
                </div>
              </div>
            )}

            {/* Deliveries Tab */}
            {activeTab === 'deliveries' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">All Deliveries</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Driver</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {deliveries.map((delivery) => (
                        <tr key={delivery._id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            #{delivery._id.slice(-6)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {delivery.customer?.name || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {delivery.driver?.name || 'Unassigned'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(delivery.status)}`}>
                              {delivery.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">
                            {delivery.priority}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            {delivery.status === 'pending' && (
                              <button
                                onClick={() => openAssignModal(delivery)}
                                className="text-blue-600 hover:text-blue-900"
                              >
                                Assign
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Vehicles Tab */}
            {activeTab === 'vehicles' && (
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold">Fleet Management</h3>
                  <button
                    onClick={() => setShowVehicleModal(true)}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Vehicle
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {vehicles.map((vehicle) => (
                    <div key={vehicle._id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-lg">{vehicle.vehicleNumber}</h4>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          vehicle.status === 'available' ? 'bg-green-100 text-green-800' :
                          vehicle.status === 'in-use' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {vehicle.status}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">Type: {vehicle.type}</p>
                      <p className="text-sm text-gray-600">Capacity: {vehicle.capacity} kg</p>
                      <p className="text-sm text-gray-600">Fuel: {vehicle.fuelType}</p>
                      {vehicle.currentDriver && (
                        <p className="text-sm text-gray-600 mt-2">
                          Driver: {vehicle.currentDriver.name}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div>
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-4">Drivers ({drivers.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {drivers.map((driver) => (
                      <div key={driver._id} className="border rounded-lg p-4">
                        <h4 className="font-semibold">{driver.name}</h4>
                        <p className="text-sm text-gray-600">{driver.email}</p>
                        <p className="text-sm text-gray-600">{driver.phone}</p>
                        {driver.licenseNumber && (
                          <p className="text-sm text-gray-600">License: {driver.licenseNumber}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-4">Customers ({customers.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {customers.map((customer) => (
                      <div key={customer._id} className="border rounded-lg p-4">
                        <h4 className="font-semibold">{customer.name}</h4>
                        <p className="text-sm text-gray-600">{customer.email}</p>
                        <p className="text-sm text-gray-600">{customer.phone}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Vehicle Modal */}
      {showVehicleModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Add New Vehicle</h3>
                <p className="text-sm text-gray-600 mt-1">Enter vehicle details to add to your fleet</p>
              </div>
              <button
                onClick={() => setShowVehicleModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleAddVehicle} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Vehicle Number *
                </label>
                <input
                  type="text"
                  value={vehicleForm.vehicleNumber}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleNumber: e.target.value.toUpperCase() })}
                  required
                  placeholder="e.g., ABC-123, TRK-001, MH 12 AB 1234"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all hover:border-gray-400"
                />
                <p className="text-xs text-gray-500 mt-1">
                  ✓ Any format allowed • Duplicates allowed • Spaces allowed
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Vehicle Type *
                </label>
                <select
                  value={vehicleForm.type}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, type: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  <option value="truck">🚛 Truck</option>
                  <option value="van">🚐 Van</option>
                  <option value="bike">🏍️ Bike</option>
                  <option value="car">🚗 Car</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Capacity (kg) *
                </label>
                <input
                  type="number"
                  value={vehicleForm.capacity}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, capacity: e.target.value })}
                  required
                  min="1"
                  step="1"
                  placeholder="e.g., 5000"
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter weight capacity in kilograms
                </p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Fuel Type *
                </label>
                <select
                  value={vehicleForm.fuelType}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, fuelType: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                >
                  <option value="petrol">⛽ Petrol</option>
                  <option value="diesel">🛢️ Diesel</option>
                  <option value="electric">🔋 Electric</option>
                  <option value="hybrid">♻️ Hybrid</option>
                </select>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl hover:bg-gray-200 transition-all duration-200 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={vehicleLoading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 font-medium shadow-lg hover:shadow-xl transform hover:scale-105"
                >
                  {vehicleLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5 mr-2" />
                      Add Vehicle
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Delivery Modal */}
      {showAssignModal && selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold mb-4">
              Assign Delivery #{selectedDelivery._id.slice(-6)}
            </h3>
            <form onSubmit={handleAssignDelivery} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Driver</label>
                <select
                  value={assignForm.driverId}
                  onChange={(e) => setAssignForm({ ...assignForm, driverId: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Driver</option>
                  {drivers.map((driver) => (
                    <option key={driver._id} value={driver._id}>
                      {driver.name} - {driver.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle</label>
                <select
                  value={assignForm.vehicleId}
                  onChange={(e) => setAssignForm({ ...assignForm, vehicleId: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Vehicle</option>
                  {vehicles
                    .filter((v) => v.status === 'available')
                    .map((vehicle) => (
                      <option key={vehicle._id} value={vehicle._id}>
                        {vehicle.vehicleNumber} - {vehicle.type} ({vehicle.capacity}kg)
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                >
                  Assign
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAssignModal(false);
                    setSelectedDelivery(null);
                  }}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style jsx>{`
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

        @keyframes fade-in {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .animate-slide-in {
          animation: slide-in 0.4s ease-out forwards;
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }

        .animate-scale-in {
          animation: scale-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default AdminDashboard;
