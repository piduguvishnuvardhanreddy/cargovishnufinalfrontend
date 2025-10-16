import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

const initialState = {
  vehicles: [],
  availableVehicles: [],
  isLoading: false,
  isError: false,
  isSuccess: false,
  message: '',
};

// Add vehicle (NEW API - No duplicate check)
export const addVehicleNew = createAsyncThunk(
  'vehicle/addNew',
  async (vehicleData, thunkAPI) => {
    try {
      console.log('🚛 Redux: Calling NEW add vehicle API');
      console.log('📦 Data:', vehicleData);
      
      const response = await api.post('/vehicles/add', vehicleData);
      
      console.log('✅ Redux: Vehicle added successfully', response.data);
      return response.data.vehicle || response.data;
    } catch (error) {
      console.error('❌ Redux: Error adding vehicle', error);
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Add vehicle (OLD - Keep for compatibility)
export const addVehicle = createAsyncThunk(
  'vehicle/add',
  async (vehicleData, thunkAPI) => {
    // Use new API
    return thunkAPI.dispatch(addVehicleNew(vehicleData)).unwrap();
  }
);

// Get all vehicles
export const getVehicles = createAsyncThunk(
  'vehicle/getAll',
  async (_, thunkAPI) => {
    try {
      const response = await api.get('/vehicles');
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Get available vehicles
export const getAvailableVehicles = createAsyncThunk(
  'vehicle/getAvailable',
  async (_, thunkAPI) => {
    try {
      const response = await api.get('/vehicles/available');
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Update vehicle
export const updateVehicle = createAsyncThunk(
  'vehicle/update',
  async ({ id, vehicleData }, thunkAPI) => {
    try {
      const response = await api.put(`/vehicles/${id}`, vehicleData);
      return response.data;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

// Delete vehicle
export const deleteVehicle = createAsyncThunk(
  'vehicle/delete',
  async (id, thunkAPI) => {
    try {
      await api.delete(`/vehicles/${id}`);
      return id;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const vehicleSlice = createSlice({
  name: 'vehicle',
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false;
      state.isSuccess = false;
      state.isError = false;
      state.message = '';
    },
  },
  extraReducers: (builder) => {
    builder
      // New API handlers
      .addCase(addVehicleNew.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      .addCase(addVehicleNew.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.isError = false;
        state.message = '';
        state.vehicles.push(action.payload);
      })
      .addCase(addVehicleNew.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.message = action.payload;
      })
      // Old API handlers (for compatibility)
      .addCase(addVehicle.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
        state.isSuccess = false;
        state.message = '';
      })
      .addCase(addVehicle.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.isError = false;
        state.message = '';
        state.vehicles.push(action.payload);
      })
      .addCase(addVehicle.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.message = action.payload;
      })
      .addCase(getVehicles.pending, (state) => {
        state.isLoading = true;
        state.isError = false;
      })
      .addCase(getVehicles.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.isError = false;
        state.vehicles = action.payload;
      })
      .addCase(getVehicles.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.isSuccess = false;
        state.message = action.payload;
      })
      .addCase(getAvailableVehicles.fulfilled, (state, action) => {
        state.availableVehicles = action.payload;
      })
      .addCase(updateVehicle.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        const index = state.vehicles.findIndex((v) => v._id === action.payload._id);
        if (index !== -1) {
          state.vehicles[index] = action.payload;
        }
      })
      .addCase(deleteVehicle.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.vehicles = state.vehicles.filter((v) => v._id !== action.payload);
      });
  },
});

export const { reset } = vehicleSlice.actions;
export default vehicleSlice.reducer;
